import { describe, expect, it } from "vitest";
import type { Poligono } from "./esquemas";
import { areaFirmada, centroideVertices, distanciaAlBorde, esPoligonoSimple, esRectangulo, limites, puntoEnPoligono } from "./geometria";

const cuadrado: Poligono = [[0, 0], [10, 0], [10, 10], [0, 10]];
const mono: Poligono = [[0, 0], [10, 10], [10, 0], [0, 10]]; // corbatín: se cruza

describe("geometria", () => {
  it("área con signo: el orden de los vértices cambia el signo", () => {
    expect(areaFirmada(cuadrado)).toBe(100);
    expect(areaFirmada([...cuadrado].reverse())).toBe(-100);
  });

  it("límites y centroide de vértices", () => {
    expect(limites(cuadrado)).toEqual({ minX: 0, minY: 0, maxX: 10, maxY: 10 });
    expect(centroideVertices(cuadrado)).toEqual([5, 5]);
  });

  it("esRectangulo acepta ejes alineados (con tolerancia) y rechaza triángulos y diagonales", () => {
    expect(esRectangulo(cuadrado)).toBe(true);
    expect(esRectangulo([[0, 0], [10, 0.4], [10, 10], [0, 10]])).toBe(true);
    expect(esRectangulo([[0, 0], [10, 3], [10, 10], [0, 10]])).toBe(false);
    expect(esRectangulo([[0, 0], [10, 0], [5, 8]])).toBe(false);
  });

  it("distancia al borde y punto en polígono", () => {
    expect(distanciaAlBorde([5, 0], cuadrado)).toBe(0);
    expect(distanciaAlBorde([5, 4], cuadrado)).toBe(4);
    expect(distanciaAlBorde([15, 5], cuadrado)).toBe(5);
    expect(puntoEnPoligono([5, 5], cuadrado)).toBe(true);
    expect(puntoEnPoligono([15, 5], cuadrado)).toBe(false);
  });

  it("detecta polígonos que se cruzan a sí mismos", () => {
    expect(esPoligonoSimple(cuadrado)).toBe(true);
    expect(esPoligonoSimple(mono)).toBe(false);
    expect(esPoligonoSimple([[0, 0], [10, 0], [5, 8]])).toBe(true);
  });
});
