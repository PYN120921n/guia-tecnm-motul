import { describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import type { ContenidoMapa } from "./esquemas";
import { resumenCompletitud, validarContenido } from "./validacion";

const base = (): ContenidoMapa => structuredClone(importarOriginal("itsm").contenido);
const codigos = (c: ContenidoMapa) => validarContenido(c).map((h) => h.codigo);

describe("validarContenido", () => {
  it("los datos originales no tienen hallazgos", () => {
    expect(validarContenido(base())).toEqual([]);
  });

  it("detecta polígonos que se cruzan o sin área", () => {
    const c = base();
    c.edificios[0]!.poligono = [[0, 0], [10, 10], [10, 0], [0, 10]];
    expect(codigos(c)).toContain("poligono_invalido");
    const d = base();
    d.edificios[0]!.poligono = [[0, 0], [5, 0], [10, 0]];
    expect(codigos(d)).toContain("poligono_invalido");
  });

  it("detecta códigos repetidos y referencias rotas", () => {
    const c = base();
    c.edificios.push({ ...c.edificios[0]! });
    c.espacios[0]!.edificio_codigo = "NOEXISTE";
    c.personal[0]!.carrera_codigo = "NOEXISTE";
    const r = codigos(c);
    expect(r).toContain("codigo_duplicado");
    expect(r.filter((x) => x === "ref_inexistente").length).toBeGreaterThanOrEqual(2);
  });

  it("detecta un piso fuera de rango", () => {
    const c = base();
    const e = c.espacios.find((x) => c.edificios.find((b) => b.codigo === x.edificio_codigo)!.pisos === 1)!;
    e.piso = 3;
    expect(codigos(c)).toContain("piso_fuera_de_rango");
  });

  it("detecta una puerta inalcanzable y nodos aislados", () => {
    const c = base();
    const puerta = c.grafo.nodos.find((n) => n.tipo === "puerta")!;
    c.grafo.aristas = c.grafo.aristas.filter((a) => a.a !== puerta.id && a.b !== puerta.id);
    const r = codigos(c);
    expect(r).toContain("nodo_aislado");
    expect(r).toContain("puerta_inalcanzable");
    expect(r).toContain("grafo_desconectado");
  });

  it("exige una entrada y un nodo válido para cada punto de salida", () => {
    const c = base();
    c.puntos_salida = [];
    expect(codigos(c)).toContain("sin_entrada");
    const d = base();
    d.puntos_salida[0]!.nodo_id = "00000000-0000-4000-8000-000000000000";
    expect(codigos(d)).toContain("ref_inexistente");
  });

  it("avisa de un edificio sin puerta", () => {
    const c = base();
    c.grafo.nodos = c.grafo.nodos.filter((n) => !(n.tipo === "puerta" && n.edificio_codigo === "A"));
    expect(codigos(c)).toContain("edificio_sin_puerta");
  });
});

describe("resumenCompletitud", () => {
  it("cuenta lo que sigue marcado como EJEMPLO", () => {
    const r = Object.fromEntries(resumenCompletitud(base()).map((f) => [f.tabla, f]));
    expect(r["edificios"]).toEqual({ tabla: "edificios", total: 20, ejemplo: 19 });
    expect(r["personal"]).toEqual({ tabla: "personal", total: 28, ejemplo: 8 });
  });
});
