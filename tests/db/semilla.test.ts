import { beforeAll, describe, expect, it } from "vitest";
import { MapaPublicadoSchema, resumenCompletitud, validarContenido } from "@/modules/datos";
import { anonimo, prepararEntorno, servicio, versionBorrador, versionPublicada, type Entorno } from "./ayudas";
import { sembrar } from "../../scripts/lib/sembrar";

let env: Entorno;
beforeAll(async () => {
  env = await prepararEntorno();
});

describe("semilla desde los CSV originales", () => {
  it("el mapa publicado cumple el esquema Zod y no tiene errores de datos", async () => {
    const { data, error } = await anonimo().rpc("mapa_publicado", { p_campus_slug: "itsm" });
    expect(error).toBeNull();
    const mapa = MapaPublicadoSchema.parse(data);
    expect(mapa.edificios).toHaveLength(20);
    expect(mapa.espacios).toHaveLength(121);
    expect(mapa.personal).toHaveLength(28);
    expect(mapa.carreras).toHaveLength(5);
    expect(mapa.extraescolares).toHaveLength(6);
    expect(mapa.grafo.nodos).toHaveLength(234);
    expect(mapa.grafo.aristas).toHaveLength(290);
    expect(mapa.arboles).toHaveLength(178);
    expect(mapa.puntos_salida.map((p) => p.codigo)).toEqual(["ENTRADA"]);
    expect(mapa.campus.slug).toBe("itsm");
    // La ida y vuelta por la base de datos no pierde ni rompe nada.
    expect(validarContenido(mapa).filter((h) => h.severidad === "error")).toEqual([]);
    const completitud = Object.fromEntries(resumenCompletitud(mapa).map((f) => [f.tabla, f.ejemplo]));
    expect(completitud["edificios"]).toBe(19);
  });

  it("el borrador es una copia exacta de lo publicado y la versión sigue a la anterior", async () => {
    const pub = await versionPublicada(env.campusId);
    const bor = await versionBorrador(env.campusId);
    expect(bor.numero).toBe(pub.numero + 1);
    for (const tabla of ["edificios", "espacios", "grafo_nodos", "grafo_aristas", "arboles", "textos"] as const) {
      const a = await servicio().from(tabla).select("*", { count: "exact", head: true }).eq("version_id", pub.id);
      const b = await servicio().from(tabla).select("*", { count: "exact", head: true }).eq("version_id", bor.id);
      expect(b.count, tabla).toBe(a.count);
    }
  });

  it("sembrar es idempotente: sin cambios si el campus ya tiene versiones", async () => {
    const antes = await versionPublicada(env.campusId);
    const r = await sembrar(servicio(), { campusSlug: "itsm" });
    expect(r.omitido).toBe(true);
    expect((await versionPublicada(env.campusId)).id).toBe(antes.id);
  });

  it("los ids de nodos son deterministas (UUIDv5)", async () => {
    const { data } = await anonimo().rpc("mapa_publicado", { p_campus_slug: "itsm" });
    const mapa = MapaPublicadoSchema.parse(data);
    expect(mapa.grafo.nodos.every((n) => /^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(n.id))).toBe(true);
  });
});
