import { describe, expect, it } from "vitest";
import { leerFuentes, importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { ContenidoMapaSchema } from "./esquemas";
import { importarContenidoDesdeCsv } from "./importar-csv";

describe("importación de los CSV originales", () => {
  const { contenido, hallazgos } = importarOriginal("itsm");

  it("importa sin hallazgos y cumple el esquema Zod", () => {
    expect(hallazgos).toEqual([]);
    expect(() => ContenidoMapaSchema.parse(contenido)).not.toThrow();
  });

  it("conteos del original", () => {
    expect({
      edificios: contenido.edificios.length,
      espacios: contenido.espacios.length,
      personal: contenido.personal.length,
      carreras: contenido.carreras.length,
      lugares: contenido.carrera_lugares.length,
      extraescolares: contenido.extraescolares.length,
      nodos: contenido.grafo.nodos.length,
      aristas: contenido.grafo.aristas.length,
      arboles: contenido.arboles.length,
    }).toEqual({ edificios: 20, espacios: 121, personal: 28, carreras: 5, lugares: 16, extraescolares: 6, nodos: 234, aristas: 290, arboles: 178 });
  });

  it("es determinista: dos importaciones dan los mismos ids", () => {
    const otra = importarOriginal("itsm").contenido;
    expect(otra.grafo.nodos.map((n) => n.id)).toEqual(contenido.grafo.nodos.map((n) => n.id));
    expect(importarOriginal("otro-campus").contenido.grafo.nodos[0]!.id).not.toBe(contenido.grafo.nodos[0]!.id);
  });

  it("interpreta los datos como el original", () => {
    const a = contenido.edificios.find((e) => e.codigo === "A")!;
    expect(a.ejemplo).toBe(false); // es el único edificio con datos reales
    expect(contenido.edificios.filter((e) => e.es_zona).length).toBeGreaterThan(0);
    const dir = contenido.espacios.find((e) => e.codigo === "A1-02")!;
    expect(dir.nombre).toBe("Dirección General");
    expect(Array.isArray(dir.horario)).toBe(true);
    const puertas = contenido.grafo.nodos.filter((n) => n.tipo === "puerta");
    expect(puertas).toHaveLength(20);
    expect(puertas.every((n) => n.edificio_codigo)).toBe(true);
    expect(contenido.grafo.nodos.filter((n) => n.tipo === "acceso").every((n) => n.edificio_codigo && !n.edificio_codigo.startsWith("acc_"))).toBe(true);
    const entrada = contenido.puntos_salida.find((p) => p.codigo === "ENTRADA")!;
    expect(contenido.grafo.nodos.find((n) => n.id === entrada.nodo_id)?.tipo).toBe("entrada");
  });

  it("los costos de las aristas son la distancia entre sus nodos", () => {
    const nodos = new Map(contenido.grafo.nodos.map((n) => [n.id, n]));
    for (const a of contenido.grafo.aristas) {
      const na = nodos.get(a.a)!;
      const nb = nodos.get(a.b)!;
      expect(a.costo).toBeCloseTo(Math.hypot(na.x - nb.x, na.y - nb.y), 9);
    }
  });

  it("informa referencias rotas en lugar de ocultarlas", () => {
    const f = leerFuentes();
    const roto = importarContenidoDesdeCsv(
      { ...f, aulas: f.aulas.replace(/A1-02,A,/, "A1-02,NOEXISTE,") },
      { generarId: (c) => c },
    );
    expect(roto.hallazgos.some((h) => h.codigo === "ref_inexistente" && /NOEXISTE/.test(h.mensaje))).toBe(true);
  });

  it("rechaza columnas faltantes y números inválidos con el archivo y la fila", () => {
    const f = leerFuentes();
    expect(() => importarContenidoDesdeCsv({ ...f, arboles: "x,y\n1,2\n" }, { generarId: (c) => c })).toThrow(/arboles\.csv.*faltan columnas/);
    expect(() => importarContenidoDesdeCsv({ ...f, arboles: "x,y,r,tono\n1,2,abc,0.5\n" }, { generarId: (c) => c })).toThrow(/arboles\.csv \(fila 2\)/);
  });
});
