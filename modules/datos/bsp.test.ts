import { describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { distribuirInterior, repartirBSP, type Rect } from "./bsp";
import { limites } from "./geometria";

const solapan = (a: Rect, b: Rect) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

describe("repartirBSP", () => {
  it("un solo espacio ocupa todo el rectángulo", () => {
    const r = repartirBSP([{ codigo: "a", ancho: 3 }], { x0: 0, y0: 0, x1: 40, y1: 20 });
    expect(r.get("a")).toEqual({ x0: 0, y0: 0, x1: 40, y1: 20 });
  });

  it("dos espacios iguales se parten por la dimensión mayor, con tabique de 2×1.1", () => {
    const r = repartirBSP([{ codigo: "a", ancho: 1 }, { codigo: "b", ancho: 1 }], { x0: 0, y0: 0, x1: 100, y1: 20 });
    expect(r.get("a")).toEqual({ x0: 0, y0: 0, x1: 50 - 1.1, y1: 20 });
    expect(r.get("b")).toEqual({ x0: 50 + 1.1, y0: 0, x1: 100, y1: 20 });
  });

  it("corta donde la suma acumulada se acerca más a la mitad", () => {
    const r = repartirBSP([{ codigo: "a", ancho: 1 }, { codigo: "b", ancho: 1 }, { codigo: "c", ancho: 2 }], { x0: 0, y0: 0, x1: 80, y1: 20 });
    // total 4: [a,b] | [c]; el corte cae en x = 40
    expect(r.get("c")).toEqual({ x0: 40 + 1.1, y0: 0, x1: 80, y1: 20 });
    expect(r.get("a")!.x1).toBeLessThan(r.get("b")!.x0);
  });

  it("en un rectángulo más alto que ancho corta en horizontal", () => {
    const r = repartirBSP([{ codigo: "a", ancho: 1 }, { codigo: "b", ancho: 1 }], { x0: 0, y0: 0, x1: 20, y1: 100 });
    expect(r.get("a")!.y1).toBeCloseTo(50 - 1.1);
    expect(r.get("b")!.y0).toBeCloseTo(50 + 1.1);
  });
});

describe("distribuirInterior con los datos reales", () => {
  const { contenido } = importarOriginal("itsm");

  it("todo espacio recibe un rectángulo dentro de su edificio y sin solaparse con los de su piso", () => {
    let total = 0;
    for (const ed of contenido.edificios) {
      const esp = contenido.espacios.filter((e) => e.edificio_codigo === ed.codigo);
      const mapa = distribuirInterior(ed, esp);
      if (esp.length === 0) continue;
      const l = limites(ed.poligono);
      for (const e of esp) {
        const r = mapa.get(e.codigo);
        expect(r, `${e.codigo} sin rectángulo (¿edificio ${ed.codigo} no rectangular?)`).toBeDefined();
        expect(r!.x0).toBeGreaterThanOrEqual(l.minX);
        expect(r!.y0).toBeGreaterThanOrEqual(l.minY);
        expect(r!.x1).toBeLessThanOrEqual(l.maxX);
        expect(r!.y1).toBeLessThanOrEqual(l.maxY);
        expect(r!.x1 - r!.x0).toBeGreaterThan(0);
        expect(r!.y1 - r!.y0).toBeGreaterThan(0);
        total++;
      }
      for (let i = 0; i < esp.length; i++) {
        for (let j = i + 1; j < esp.length; j++) {
          if (esp[i]!.piso !== esp[j]!.piso) continue;
          expect(solapan(mapa.get(esp[i]!.codigo)!, mapa.get(esp[j]!.codigo)!), `${esp[i]!.codigo} / ${esp[j]!.codigo}`).toBe(false);
        }
      }
    }
    expect(total).toBe(contenido.espacios.length);
  });
});
