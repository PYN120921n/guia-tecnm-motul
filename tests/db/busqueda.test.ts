import { beforeAll, describe, expect, it } from "vitest";
import { buscar, construirEntidades, mapaSinonimos, MapaPublicadoSchema, type Entidad } from "@/modules/datos";
import { anonimo, prepararEntorno } from "./ayudas";

let entidades: Entidad[] = [];
let sinonimos = new Map<string, string[]>();

const CONSULTAS = [
  "director", "baño", "bano", "cafe", "cafetria", "biblioteca", "isc", "edificio d", "laboratorio", "direccion general",
  "servicios escolares", "deporte", "xyzzy", "profesores", "estacionar", "lab redes", "dirección", "sanitarios", "ingenieria",
  "bibloteca", "direcion general", "auditorio", "cancha",
];

beforeAll(async () => {
  await prepararEntorno();
  const { data, error } = await anonimo().rpc("mapa_publicado", { p_campus_slug: "itsm" });
  expect(error).toBeNull();
  const mapa = MapaPublicadoSchema.parse(data);
  entidades = construirEntidades(mapa);
  sinonimos = mapaSinonimos(mapa.sinonimos);
});

describe("buscar_entidades (SQL) equivale al buscador TypeScript", () => {
  it.each(CONSULTAS)("«%s»", async (q) => {
    const sql = await anonimo().rpc("buscar_entidades", { p_campus_slug: "itsm", p_q: q, p_max: 8 });
    expect(sql.error).toBeNull();
    const ts = buscar(entidades, q, { sinonimos, max: 8 });
    expect((sql.data ?? []).map((r) => `${r.cat}:${r.codigo}`)).toEqual(ts.map((r) => `${r.entidad.cat}:${r.entidad.codigo}`));
    (sql.data ?? []).forEach((r, i) => {
      expect(r.puntaje).toBeCloseTo(ts[i]!.puntaje, 4);
      expect(r.coincidencia).toBe(ts[i]!.coincidencia);
    });
  });

  it("los docentes no se ofrecen por defecto, pero sí si se piden", async () => {
    const porDefecto = await anonimo().rpc("buscar_entidades", { p_campus_slug: "itsm", p_q: "docente", p_max: 20 });
    expect((porDefecto.data ?? []).some((r) => r.cat === "profesor")).toBe(false);
    const conDocentes = await anonimo().rpc("buscar_entidades", { p_campus_slug: "itsm", p_q: "docente", p_max: 20, p_categorias: ["profesor"] });
    expect((conDocentes.data ?? []).length).toBeGreaterThan(0);
    expect((conDocentes.data ?? []).every((r) => r.cat === "profesor")).toBe(true);
  });

  it("tolera errores de escritura (pg_trgm)", async () => {
    const r = await anonimo().rpc("buscar_entidades", { p_campus_slug: "itsm", p_q: "cafetria", p_max: 3 });
    expect(r.data?.[0]?.titulo).toBe("Cafetería");
    expect(r.data?.[0]?.coincidencia).toBe("aproximada");
  });

  it("consulta vacía o sin campus: sin resultados", async () => {
    expect((await anonimo().rpc("buscar_entidades", { p_campus_slug: "itsm", p_q: "   " })).data).toEqual([]);
    expect((await anonimo().rpc("buscar_entidades", { p_campus_slug: "no-existe", p_q: "cafe" })).data).toEqual([]);
  });
});
