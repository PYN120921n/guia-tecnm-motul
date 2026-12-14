import { beforeAll, describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { alternativas, buscar, construirEntidades, mapaSinonimos, similitud, type Entidad } from "./buscar";
import { normalizar } from "./normalizar";

let entidades: Entidad[];
let sinonimos: Map<string, string[]>;

beforeAll(() => {
  const { contenido } = importarOriginal("itsm");
  entidades = construirEntidades(contenido);
  sinonimos = mapaSinonimos(contenido.sinonimos);
});

const top = (q: string, max = 5) =>
  buscar(entidades, q, { sinonimos, max }).map((r) => `${r.entidad.cat}:${r.entidad.codigo}@${r.puntaje}${r.coincidencia === "aproximada" ? "~" : ""}`);

describe("normalizar", () => {
  it("quita acentos y pasa a minúsculas", () => {
    expect(normalizar("Cafetería · AÑO")).toBe("cafeteria · ano");
    expect(normalizar(null)).toBe("");
  });
});

describe("alternativas", () => {
  it("incluye sinónimos y plurales, con el término original primero", () => {
    expect(alternativas("deporte", sinonimos)).toEqual(["deporte", "cancha", "extraescolar"]);
    expect(alternativas("deportes", sinonimos)).toEqual(["deportes", "cancha", "extraescolar", "deport", "deporte"]);
    expect(alternativas("profesores", sinonimos)).toEqual(["profesores", "docente", "profesor", "profesore"]);
    expect(alternativas("aula", sinonimos)).toEqual(["aula"]);
  });
});

describe("similitud de trigramas (pg_trgm)", () => {
  it("valores de referencia", () => {
    expect(similitud("cafeteria", "cafeteria")).toBe(1);
    expect(similitud("cafetria", "cafeteria")).toBeCloseTo(7 / 12, 6);
    expect(similitud("abc", "xyz")).toBe(0);
  });
});

describe("construirEntidades", () => {
  it("separa categorías y deja a los docentes fuera de las visibles", () => {
    const por = (c: string) => entidades.filter((e) => e.cat === c).length;
    expect([por("edificio"), por("espacio"), por("administrativo"), por("profesor"), por("carrera"), por("extraescolar")]).toEqual([20, 121, 20, 8, 5, 6]);
    expect(buscar(entidades, "docente", { sinonimos, max: 20 }).some((r) => r.entidad.cat === "profesor")).toBe(false);
    expect(buscar(entidades, "docente", { sinonimos, categorias: ["profesor"], max: 20 }).length).toBeGreaterThan(0);
  });
});

describe("buscar: resultados de referencia del original", () => {
  it("«director» encuentra Dirección General por sinónimo (6 × 0.85)", () => {
    expect(top("director", 3)).toEqual(["espacio:A1-02@5.1", "administrativo:ADM-01@5.1", "espacio:A1-15@4.25"]);
  });

  it("«baño» encuentra los sanitarios", () => {
    expect(top("baño", 2)).toEqual(["espacio:A1-13@6", "espacio:A1-14@6"]);
  });

  it("los edificios suman 1.2 y las carreras 1.0", () => {
    expect(top("cafe")).toEqual(["edificio:CAF@7.2", "espacio:CAF1-01@6"]);
    expect(top("isc")).toEqual(["carrera:ISC@2.5"]);
  });

  it("título exacto suma 8", () => {
    expect(top("direccion general", 2)).toEqual(["espacio:A1-02@19", "administrativo:ADM-01@19"]);
  });

  it("«edificio d» pone el edificio D primero", () => {
    expect(top("edificio d", 1)).toEqual(["edificio:D@18.2"]);
  });

  it("todos los términos deben coincidir y lo absurdo no devuelve nada", () => {
    expect(top("xyzzy")).toEqual([]);
    expect(top("   ")).toEqual([]);
    expect(top("cafeteria laboratorio")).toEqual([]);
  });

  it("tolera errores de escritura con coincidencia aproximada", () => {
    expect(top("cafetria", 2)).toEqual(["edificio:CAF@2.041667~", "espacio:CAF1-01@2.041667~"]);
  });
});
