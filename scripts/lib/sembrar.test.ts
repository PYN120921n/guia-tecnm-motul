import { describe, expect, it } from "vitest";
import { filasDeContenido } from "./sembrar";
import { importarOriginal } from "./leer-fuentes";

describe("filasDeContenido (preparación del seed)", () => {
  const { contenido } = importarOriginal("itsm");
  const filas = filasDeContenido(contenido, "campus-id", "version-id");
  const porTabla = Object.fromEntries(filas);

  it("sigue el orden de dependencias de las claves foráneas", () => {
    const orden = filas.map(([t]) => t);
    const antes = (a: string, b: string) => expect(orden.indexOf(a as never)).toBeLessThan(orden.indexOf(b as never));
    antes("edificios", "espacios");
    antes("espacios", "personal");
    antes("carreras", "personal");
    antes("carreras", "carrera_lugares");
    antes("grafo_nodos", "grafo_aristas");
    antes("grafo_nodos", "puntos_salida");
  });

  it("agrega campus_id y version_id a cada fila", () => {
    for (const [, lista] of filas) {
      for (const f of lista) expect(f).toMatchObject({ campus_id: "campus-id", version_id: "version-id" });
    }
  });

  it("no envía columnas generadas (es_zona)", () => {
    expect(porTabla["edificios"]!.every((e) => !("es_zona" in e))).toBe(true);
  });
});
