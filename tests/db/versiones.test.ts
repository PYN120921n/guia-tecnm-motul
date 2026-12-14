import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonimo, comoUsuario, prepararEntorno, servicio, versionBorrador, versionPublicada, type Entorno } from "./ayudas";

let env: Entorno;

const descripcionDeA = async (version: string) => {
  const r = await servicio().from("edificios").select("descripcion").eq("version_id", version).eq("codigo", "A").single();
  return r.data?.descripcion ?? null;
};

beforeAll(async () => {
  env = await prepararEntorno();
});

afterAll(async () => {
  // Deja el mapa como estaba: el borrador sin cambios.
  const bor = await versionBorrador(env.campusId);
  await servicio().from("edificios").update({ descripcion: ORIGINAL }).eq("version_id", bor.id).eq("codigo", "A");
});

let ORIGINAL = "";

describe("publicar y restaurar versiones", () => {
  it("anónimo y solo lectura no pueden publicar", async () => {
    const a = await anonimo().rpc("publicar_mapa", { p_campus: env.campusId });
    expect(a.error?.code).toBe("42501");
    const l = await (await comoUsuario(env.usuarios.solo_lectura)).rpc("publicar_mapa", { p_campus: env.campusId });
    expect(l.error?.code).toBe("42501");
    const sinMfa = await (await comoUsuario(env.usuarios.editor_mapas, { aal: "aal1" })).rpc("publicar_mapa", { p_campus: env.campusId });
    expect(sinMfa.error?.code).toBe("42501");
  });

  it("un borrador sin cambios no se publica (huella)", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const r = await e.rpc("publicar_mapa", { p_campus: env.campusId });
    expect(r.error?.code).toBe("P0001");
    expect(r.error?.message).toMatch(/no tiene cambios/i);
  });

  it("publicar: la versión nueva se ve al instante, la anterior se archiva y nace un borrador clonado", async () => {
    const antes = await versionPublicada(env.campusId);
    const bor0 = await versionBorrador(env.campusId);
    ORIGINAL = (await descripcionDeA(bor0.id)) ?? "";

    const e = await comoUsuario(env.usuarios.editor_mapas);
    const edit = await e.from("edificios").update({ descripcion: "CAMBIO DE PRUEBA" }).eq("version_id", bor0.id).eq("codigo", "A").select();
    expect(edit.data).toHaveLength(1);
    // El público todavía no lo ve.
    expect(await descripcionDeA(antes.id)).toBe(ORIGINAL);

    const pub = await e.rpc("publicar_mapa", { p_campus: env.campusId, p_notas: "prueba de publicación" });
    expect(pub.error).toBeNull();
    expect(pub.data).toBe(bor0.id);

    const ahora = await versionPublicada(env.campusId);
    expect(ahora.id).toBe(bor0.id);
    expect(ahora.numero).toBe(antes.numero + 1);

    const mapa = await anonimo().rpc("mapa_publicado", { p_campus_slug: "itsm" });
    const a = (mapa.data as { edificios: Array<{ codigo: string; descripcion: string }> }).edificios.find((x) => x.codigo === "A");
    expect(a?.descripcion).toBe("CAMBIO DE PRUEBA");

    const versiones = await servicio().from("mapa_versiones").select("id,numero,estado,notas,origen_version_id").eq("campus_id", env.campusId).order("numero");
    const porId = new Map((versiones.data ?? []).map((v) => [v.id, v]));
    expect(porId.get(antes.id)?.estado).toBe("archivada");
    expect(porId.get(bor0.id)?.estado).toBe("publicada");
    expect(porId.get(bor0.id)?.notas).toBe("prueba de publicación");
    const nuevo = await versionBorrador(env.campusId);
    expect(nuevo.numero).toBe(ahora.numero + 1);
    expect(porId.get(nuevo.id)?.origen_version_id).toBe(bor0.id);
    expect(await descripcionDeA(nuevo.id)).toBe("CAMBIO DE PRUEBA"); // el borrador nuevo parte de lo publicado

    // Una versión publicada es inmutable.
    const intento = await e.from("edificios").update({ descripcion: "no" }).eq("version_id", bor0.id).eq("codigo", "A").select();
    expect(intento.data ?? []).toHaveLength(0);
  });

  it("restaurar exige descartar un borrador con cambios y luego publica una copia de la versión elegida", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const versiones = await servicio().from("mapa_versiones").select("id,numero,estado").eq("campus_id", env.campusId).order("numero");
    const vieja = (versiones.data ?? []).find((v) => v.estado === "archivada")!;
    const bor = await versionBorrador(env.campusId);

    await e.from("edificios").update({ descripcion: "BORRADOR SUCIO" }).eq("version_id", bor.id).eq("codigo", "A");
    const sinConfirmar = await e.rpc("restaurar_version", { p_campus: env.campusId, p_version: vieja.id });
    expect(sinConfirmar.error?.code).toBe("P0001");

    const ok = await e.rpc("restaurar_version", { p_campus: env.campusId, p_version: vieja.id, p_descartar_borrador: true, p_notas: "revertir prueba" });
    expect(ok.error).toBeNull();
    const nueva = await versionPublicada(env.campusId);
    expect(nueva.id).toBe(ok.data);
    expect(nueva.numero).toBe(bor.numero); // reutiliza el número del borrador descartado
    expect(await descripcionDeA(nueva.id)).toBe(ORIGINAL);
    const borNuevo = await versionBorrador(env.campusId);
    expect(borNuevo.numero).toBe(nueva.numero + 1);
    expect(await descripcionDeA(borNuevo.id)).toBe(ORIGINAL);

    const mapa = await anonimo().rpc("mapa_publicado", { p_campus_slug: "itsm" });
    const a = (mapa.data as { edificios: Array<{ codigo: string; descripcion: string }> }).edificios.find((x) => x.codigo === "A");
    expect(a?.descripcion).toBe(ORIGINAL);
  });

  it("los editores ven el borrador por RPC y el público no", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const ok = await e.rpc("mapa_borrador", { p_campus: env.campusId });
    expect(ok.error).toBeNull();
    expect((ok.data as { version: { estado: string } }).version.estado).toBe("borrador");
    const no = await anonimo().rpc("mapa_borrador", { p_campus: env.campusId });
    expect(no.error?.code).toBe("42501");
  });
});
