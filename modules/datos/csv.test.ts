import { describe, expect, it } from "vitest";
import { ErrorCsv, lineas, pares, parsearCsv } from "./csv";

describe("parsearCsv", () => {
  it("lee CRLF, comillas con comas y recorta espacios", () => {
    const filas = parsearCsv('id,nombre,descripcion\r\nA,"Edificio, A", hola \r\nB,Otro,"dice ""hola"""\r\n', "x.csv", ["id", "nombre"]);
    expect(filas).toEqual([
      { id: "A", nombre: "Edificio, A", descripcion: "hola" },
      { id: "B", nombre: "Otro", descripcion: 'dice "hola"' },
    ]);
  });

  it("acepta BOM, LF y omite líneas vacías", () => {
    expect(parsearCsv("\uFEFFa,b\n1,2\n\n3,4\n", "x.csv")).toEqual([{ a: "1", b: "2" }, { a: "3", b: "4" }]);
  });

  it("falla con un mensaje claro si faltan columnas", () => {
    expect(() => parsearCsv("a,b\n1,2\n", "x.csv", ["a", "c"])).toThrow(/x\.csv.*faltan columnas: c/);
  });

  it("falla si una fila tiene el número de campos equivocado", () => {
    expect(() => parsearCsv("a,b\n1,2,3\n", "x.csv")).toThrow(ErrorCsv);
  });
});

describe("lineas y pares", () => {
  it("lineas separa por | y descarta vacíos", () => {
    expect(lineas(" a | b ||c ")).toEqual(["a", "b", "c"]);
    expect(lineas("")).toEqual([]);
  });

  it("pares lee 'x y;x y' y rechaza basura", () => {
    expect(pares("1 2;3.5 4")).toEqual([[1, 2], [3.5, 4]]);
    expect(() => pares("1 2;3", "t.csv", 7)).toThrow(/t\.csv \(fila 7\)/);
    expect(() => pares("a b")).toThrow(ErrorCsv);
  });
});
