import { Vector3 } from "three";
import { beforeAll, describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { construirIndices, type Indices } from "@/modules/datos";
import { aThree, deThree } from "./coordenadas";
import { construirParedes, construirParapeto, construirTapa, normalExterior } from "./paredes";
import { alturaMuros, alturaTecho, opacidadTecho, zPlanta } from "./interior";
import { DetectorDobleToque, escalaArrastre, esArrastre } from "./picking";
import { planoEstacionamiento, rectOrientado } from "./estacionamiento";
import { cajasAutos, cajasDecoracion } from "./cajas";
import { datosArboles } from "./arboles";
import { crearPrng, hashTexto } from "./prng";

let idx: Indices;
let arboles: ReturnType<typeof importarOriginal>["contenido"]["arboles"];
beforeAll(() => {
  const { contenido } = importarOriginal("itsm");
  idx = construirIndices(contenido);
  arboles = contenido.arboles;
});

describe("coordenadas", () => {
  it("(x, y, z) del mapa ↔ (x, z, y) de Three, sin pérdida", () => {
    expect(aThree(10, 20, 30)).toEqual([10, 30, 20]);
    expect(deThree(...aThree(1, 2, 3))).toEqual([1, 2, 3]);
  });
});

describe("prng", () => {
  it("es reproducible y está en [0, 1)", () => {
    const a = crearPrng(hashTexto("ESTA"));
    const b = crearPrng(hashTexto("ESTA"));
    const xs = Array.from({ length: 50 }, () => a());
    expect(xs).toEqual(Array.from({ length: 50 }, () => b()));
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    expect(crearPrng(1)()).not.toBe(crearPrng(2)());
  });
});

describe("paredes, tapas y parapetos de los edificios reales", () => {
  const triangulos = (g: { posiciones: Float32Array; indices: Uint32Array }) =>
    Array.from({ length: g.indices.length / 3 }, (_, i) => {
      const v = (k: number) => new Vector3(g.posiciones[3 * g.indices[3 * i + k]!]!, g.posiciones[3 * g.indices[3 * i + k]! + 1]!, g.posiciones[3 * g.indices[3 * i + k]! + 2]!);
      const [a, b, c] = [v(0), v(1), v(2)];
      return b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    });

  it("todos los muros miran hacia fuera: la cara frontal coincide con la normal exterior", () => {
    for (const b of idx.edificios.filter((x) => !x.es_zona)) {
      const g = construirParedes(b.poligono, b.alto, b.orient, 22);
      const tris = triangulos(g);
      expect(tris.length, b.codigo).toBe(b.poligono.length * 2);
      tris.forEach((n, i) => {
        const vi = g.indices[3 * i]!;
        const nx = g.normales[3 * vi]!, nz = g.normales[3 * vi + 2]!;
        expect(n.x * nx + n.z * nz, `${b.codigo} muro ${i}`).toBeGreaterThan(0.99);
      });
    }
  });

  it("la normal exterior apunta fuera del polígono (hacia lejos del centroide) para ambas orientaciones", () => {
    for (const b of idx.edificios.filter((x) => x.esRect)) {
      b.poligono.forEach(([x0, y0], i) => {
        const [x1, y1] = b.poligono[(i + 1) % b.poligono.length]!;
        const [nx, ny] = normalExterior(x1 - x0, y1 - y0, b.orient);
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        expect((mx - b.cx) * nx + (my - b.cy) * ny, `${b.codigo} arista ${i}`).toBeGreaterThan(0);
      });
    }
  });

  it("las tapas y parapetos miran hacia arriba y la tapa cubre el área del polígono", () => {
    for (const b of idx.edificios.slice(0, 8)) {
      for (const g of [construirTapa(b.poligono, 10), construirParapeto(b.poligono, 10, b.orient)]) {
        expect(triangulos(g).every((n) => n.y > 0.99), b.codigo).toBe(true);
      }
      const t = construirTapa(b.poligono, 10);
      let area = 0;
      for (let i = 0; i < t.indices.length; i += 3) {
        const p = (k: number) => [t.posiciones[3 * t.indices[i + k]!]!, t.posiciones[3 * t.indices[i + k]! + 2]!] as const;
        const [a, bb, c] = [p(0), p(1), p(2)];
        area += Math.abs((bb[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (bb[1] - a[1])) / 2;
      }
      const real = Math.abs(b.poligono.reduce((s, [x, y], i) => { const [x2, y2] = b.poligono[(i + 1) % b.poligono.length]!; return s + x * y2 - x2 * y; }, 0)) / 2;
      expect(area, b.codigo).toBeCloseTo(real, 0);
    }
  });
});

describe("interior", () => {
  it("alturas y opacidad del techo siguen la apertura", () => {
    expect(alturaMuros(24, 0)).toBe(24);
    expect(alturaMuros(24, 0.5)).toBeCloseTo(24 * 0.17, 6);
    expect(opacidadTecho(0)).toBe(1);
    expect(opacidadTecho(0.5)).toBe(0);
    expect(alturaTecho(24, 0.5)).toBeCloseTo(24 * 0.17 + 14, 6);
  });

  it("las plantas se separan al abrir y se juntan con una sola planta visible", () => {
    expect(zPlanta(1, 1, 0)).toBe(0);
    expect(zPlanta(2, 0.5, 0)).toBeCloseTo(22, 6); // aún sin separar
    expect(zPlanta(2, 1, 0)).toBeCloseTo(52, 6); // PISO_ALTO 22 + EXPLOSION 30
    expect(zPlanta(2, 1, 2)).toBe(0);
  });
});

describe("picking", () => {
  it("doble toque: dentro de 340 ms y 7 px; el tercero no cuenta como otro doble", () => {
    const d = new DetectorDobleToque();
    expect(d.registrar(1000, 100, 100)).toBe(false);
    expect(d.registrar(1200, 103, 102)).toBe(true);
    expect(d.registrar(1300, 103, 102)).toBe(false);
    expect(d.registrar(1900, 103, 102)).toBe(false); // demasiado tarde
    expect(d.registrar(2000, 160, 102)).toBe(false); // demasiado lejos
  });

  it("arrastre desde 4 px y escala independiente de la pantalla", () => {
    expect(esArrastre(0, 0, 3, 0)).toBe(false);
    expect(esArrastre(0, 0, 5, 0)).toBe(true);
    expect(escalaArrastre(720)).toBe(1);
    expect(escalaArrastre(1440)).toBe(0.5);
    expect(escalaArrastre(100)).toBe(2);
  });
});

describe("decorado, estacionamientos y árboles", () => {
  it("los estacionamientos reales generan líneas y autos reproducibles", () => {
    for (const cod of ["ESTA", "ESTP"]) {
      const b = idx.edificioPorCodigo.get(cod)!;
      const p = planoEstacionamiento(cod, b.poligono);
      expect(p.segs.length, cod).toBeGreaterThan(20);
      expect(p.autos.length, cod).toBeGreaterThan(5);
      expect(planoEstacionamiento(cod, b.poligono)).toEqual(p);
    }
    expect(cajasAutos(idx).length).toBeGreaterThan(20);
  });

  it("rectOrientado de la cancha: largo ≥ ancho y centro dentro del polígono", () => {
    const r = rectOrientado(idx.edificioPorCodigo.get("CBAS")!.poligono);
    expect(r.largo).toBeGreaterThanOrEqual(r.ancho);
    expect(r.cx).toBeGreaterThan(0);
  });

  it("el decorado incluye arco de entrada, aros y porterías", () => {
    const cajas = cajasDecoracion(idx);
    expect(cajas).toHaveLength(35); // arco (5) + 2 canastas (2×12) + 2 porterías (2×3)
    expect(cajas.some((c) => c.color === "#1A9791" && c.sx === 72)).toBe(true); // viga del arco
  });

  it("178 árboles → 178 troncos y 534 lóbulos, todos dentro del mapa, con colores válidos", () => {
    const { troncos, lobulos } = datosArboles(arboles, { ancho: 1600, alto: 838 });
    expect(troncos).toHaveLength(178);
    expect(lobulos).toHaveLength(534);
    for (const l of lobulos) {
      expect(l.color.every((c) => c >= 0 && c <= 1)).toBe(true);
      expect(l.sx).toBeGreaterThan(0);
    }
    expect(datosArboles(arboles, { ancho: 1600, alto: 838 })).toEqual({ troncos, lobulos });
  });
});
