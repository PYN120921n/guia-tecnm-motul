import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PALETA, colorTipo, COLOR_TIPO_DESCONOCIDO } from "./paleta";

describe("paleta", () => {
  it("globals.css (@theme) y paleta.ts definen los mismos colores", () => {
    const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
    const mapa: Record<string, keyof typeof PALETA> = {
      "--color-tinta": "tinta",
      "--color-tinta-2": "tinta2",
      "--color-tinta-3": "tinta3",
      "--color-oro": "oro",
      "--color-oro-vivo": "oroVivo",
      "--color-oro-claro": "oroClaro",
      "--color-oro-profundo": "oroProfundo",
      "--color-papel": "papel",
      "--color-arena": "arena",
      "--color-gris": "gris",
      "--color-gris-claro": "grisClaro",
      "--color-verde": "verde",
      "--color-rojo": "rojo",
      "--color-azul": "azul",
    };
    for (const [variable, clave] of Object.entries(mapa)) {
      const m = css.match(new RegExp(`${variable}:\\s*(#[0-9a-fA-F]{6})`));
      expect(m, variable).not.toBeNull();
      expect(m![1]!.toUpperCase(), variable).toBe(PALETA[clave].toUpperCase());
    }
    expect(Object.keys(mapa)).toHaveLength(Object.keys(PALETA).length);
  });

  it("colorTipo usa un gris azulado para tipos desconocidos", () => {
    expect(colorTipo("Aula")).toBe("#6FA3DE");
    expect(colorTipo("Inventado")).toBe(COLOR_TIPO_DESCONOCIDO);
  });
});
