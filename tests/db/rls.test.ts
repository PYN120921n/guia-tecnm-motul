import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonimo, comoUsuario, prepararEntorno, servicio, versionBorrador, versionPublicada, type Entorno } from "./ayudas";

let env: Entorno;
let borradorId: string;
let publicadaId: string;
let origDescA = "";
let origSubB = "";

const edificioNuevo = (codigo: string, version: string, campus: string) => ({
  campus_id: campus,
  version_id: version,
  codigo,
  nombre: `Prueba ${codigo}`,
  poligono: [[0, 0], [10, 0], [10, 10]],
  puerta_x: 0,
  puerta_y: 0,
});

beforeAll(async () => {
  env = await prepararEntorno();
  borradorId = (await versionBorrador(env.campusId)).id;
  publicadaId = (await versionPublicada(env.campusId)).id;
  const a = await servicio().from("edificios").select("descripcion").eq("version_id", borradorId).eq("codigo", "A").single();
  const b = await servicio().from("edificios").select("subtitulo").eq("version_id", borradorId).eq("codigo", "B").single();
  origDescA = a.data?.descripcion ?? "";
  origSubB = b.data?.subtitulo ?? "";
});

afterAll(async () => {
  await servicio().from("edificios").delete().in("codigo", ["TST1", "TST2", "TST3", "TST4"]);
  await servicio().from("campus").update({ modo_emergencia: false, emergencia_mensaje: "" }).eq("id", env.campusId);
});

describe("lectura pública: solo lo publicado", () => {
  it("anónimo lee el mapa publicado", async () => {
    const r = await anonimo().from("edificios").select("codigo").eq("version_id", publicadaId);
    expect(r.error).toBeNull();
    expect(r.data).toHaveLength(20);
  });

  it("anónimo NO ve el borrador", async () => {
    const r = await anonimo().from("edificios").select("codigo").eq("version_id", borradorId);
    expect(r.error).toBeNull();
    expect(r.data).toEqual([]);
  });

  it("anónimo no puede escribir en ninguna tabla de contenido", async () => {
    const a = anonimo();
    const ins = await a.from("edificios").insert(edificioNuevo("TST1", borradorId, env.campusId));
    expect(ins.error?.code).toBe("42501");
    const upd = await a.from("edificios").update({ descripcion: "hack" }).eq("codigo", "A").select();
    expect(upd.error?.code === "42501" || (upd.data ?? []).length === 0).toBe(true);
    const del = await a.from("edificios").delete().eq("codigo", "A").select();
    expect(del.error?.code === "42501" || (del.data ?? []).length === 0).toBe(true);
    const aun = await servicio().from("edificios").select("descripcion").eq("version_id", publicadaId).eq("codigo", "A").single();
    expect(aun.data?.descripcion).not.toBe("hack");
  });

  it.each([
    "mapa_versiones", "roles", "auditoria", "kioscos_credenciales", "rutas_compartidas", "limites_tasa",
    "eventos_analitica", "comentarios", "kioscos_estado", "perfiles",
  ] as const)("anónimo no puede leer %s", async (tabla) => {
    const r = await anonimo().from(tabla).select("*").limit(1);
    expect(r.error?.code).toBe("42501");
  });

  it("un usuario autenticado sin rol no ve borrador, historial ni auditoría", async () => {
    const u = await comoUsuario(env.usuarios.sin_rol);
    expect((await u.from("edificios").select("codigo").eq("version_id", borradorId)).data).toEqual([]);
    expect((await u.from("mapa_versiones").select("id")).data).toEqual([]);
    expect((await u.from("auditoria").select("id")).data).toEqual([]);
    expect((await u.from("eventos_analitica").select("id")).data).toEqual([]);
    expect((await u.from("rutas_compartidas").select("id").limit(1)).error?.code).toBe("42501");
  });
});

describe("escritura por rol sobre el borrador", () => {
  it("editor de mapas inserta en el borrador", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const r = await e.from("edificios").insert(edificioNuevo("TST1", borradorId, env.campusId)).select();
    expect(r.error).toBeNull();
    expect(r.data).toHaveLength(1);
  });

  it("editor de mapas NO puede escribir en una versión publicada", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const r = await e.from("edificios").insert(edificioNuevo("TST2", publicadaId, env.campusId));
    expect(r.error?.code).toBe("42501");
    const u = await e.from("edificios").update({ nombre: "Cambio indebido" }).eq("version_id", publicadaId).eq("codigo", "A").select();
    expect((u.data ?? []).length).toBe(0);
  });

  it("sin MFA (aal1) no se puede escribir", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas, { aal: "aal1" });
    const r = await e.from("edificios").insert(edificioNuevo("TST3", borradorId, env.campusId));
    expect(r.error?.code).toBe("42501");
  });

  it("solo lectura ve el borrador pero no escribe", async () => {
    const l = await comoUsuario(env.usuarios.solo_lectura);
    expect(((await l.from("edificios").select("codigo").eq("version_id", borradorId)).data ?? []).length).toBeGreaterThanOrEqual(20);
    const r = await l.from("edificios").insert(edificioNuevo("TST3", borradorId, env.campusId));
    expect(r.error?.code).toBe("42501");
  });

  it("editor de contenido edita textos pero no la geometría", async () => {
    const c = await comoUsuario(env.usuarios.editor_contenido);
    const ok = await c.from("edificios").update({ descripcion: "Texto de prueba" }).eq("version_id", borradorId).eq("codigo", "A").select();
    expect(ok.error).toBeNull();
    expect(ok.data).toHaveLength(1);

    const geo = await c.from("edificios").update({ alto: 99 }).eq("version_id", borradorId).eq("codigo", "A").select();
    expect(geo.error?.code).toBe("42501");

    const ins = await c.from("edificios").insert(edificioNuevo("TST4", borradorId, env.campusId));
    expect(ins.error?.code).toBe("42501");

    const nodo = await c.from("grafo_nodos").insert({ campus_id: env.campusId, version_id: borradorId, x: 1, y: 1 });
    expect(nodo.error?.code).toBe("42501");

    await servicio().from("edificios").update({ descripcion: origDescA }).eq("version_id", borradorId).eq("codigo", "A");
  });
});

describe("roles, campus y auditoría", () => {
  it("cada usuario ve solo sus roles y solo el superadmin los administra", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const propios = await e.from("roles").select("usuario_id,rol");
    expect(propios.data?.every((r) => r.usuario_id === env.usuarios.editor_mapas)).toBe(true);
    const intento = await e.from("roles").insert({ usuario_id: env.usuarios.editor_mapas, campus_id: env.campusId, rol: "superadmin" });
    expect(intento.error?.code).toBe("42501");
    const s = await comoUsuario(env.usuarios.superadmin);
    expect(((await s.from("roles").select("id")).data ?? []).length).toBeGreaterThanOrEqual(4);
  });

  it("un editor puede activar el modo emergencia pero no cambiar datos del campus", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    const on = await e.from("campus").update({ modo_emergencia: true, emergencia_mensaje: "Simulacro" }).eq("id", env.campusId).select();
    expect(on.error).toBeNull();
    expect(on.data?.[0]?.modo_emergencia).toBe(true);
    const nombre = await e.from("campus").update({ nombre: "Otro nombre" }).eq("id", env.campusId).select();
    expect(nombre.error?.code).toBe("42501");
    const anon = await anonimo().from("campus").update({ modo_emergencia: false }).eq("id", env.campusId).select();
    expect(anon.error?.code === "42501" || (anon.data ?? []).length === 0).toBe(true);
    const lectura = await anonimo().from("campus").select("modo_emergencia").eq("id", env.campusId).single();
    expect(lectura.data?.modo_emergencia).toBe(true);
    await servicio().from("campus").update({ modo_emergencia: false, emergencia_mensaje: "" }).eq("id", env.campusId);
  });

  it("la auditoría registra las acciones de usuarios y solo la lee el superadmin", async () => {
    const e = await comoUsuario(env.usuarios.editor_mapas);
    await e.from("edificios").update({ subtitulo: "auditado" }).eq("version_id", borradorId).eq("codigo", "B");
    await e.from("edificios").update({ subtitulo: origSubB }).eq("version_id", borradorId).eq("codigo", "B");
    const s = await comoUsuario(env.usuarios.superadmin);
    const log = await s.from("auditoria").select("tabla,accion,usuario_id,antes,despues").eq("tabla", "edificios").eq("usuario_id", env.usuarios.editor_mapas);
    expect(log.error).toBeNull();
    expect((log.data ?? []).length).toBeGreaterThanOrEqual(2);
    expect(log.data?.some((f) => f.accion === "update")).toBe(true);
    expect(((await e.from("auditoria").select("id")).data ?? []).length).toBe(0);
  });

  it("el seed y las operaciones del sistema no llenan la auditoría", async () => {
    const r = await servicio().from("auditoria").select("id", { count: "exact", head: true }).is("usuario_id", null);
    expect(r.count).toBe(0);
  });
});

describe("avisos y ajustes", () => {
  it("el público solo ve avisos publicados y vigentes; los ajustes públicos son visibles", async () => {
    const s = servicio();
    const ahora = Date.now();
    const filas = [
      { titulo: "Vigente", publicado: true, vigente_desde: new Date(ahora - 3600_000).toISOString(), vigente_hasta: new Date(ahora + 3600_000).toISOString() },
      { titulo: "Caducado", publicado: true, vigente_hasta: new Date(ahora - 1000).toISOString() },
      { titulo: "Borrador", publicado: false },
    ].map((f) => ({ campus_id: env.campusId, ...f }));
    const ins = await s.from("avisos").insert(filas);
    expect(ins.error).toBeNull();
    const vistos = await anonimo().from("avisos").select("titulo");
    expect(vistos.data?.map((a) => a.titulo)).toEqual(["Vigente"]);
    const ajustes = await anonimo().from("ajustes").select("clave");
    const claves = (ajustes.data ?? []).map((a) => a.clave);
    expect(claves).toContain("kiosco.inactividad_segundos");
    expect(claves).not.toContain("seguridad.exigir_mfa");
    await s.from("avisos").delete().eq("campus_id", env.campusId).in("titulo", ["Vigente", "Caducado", "Borrador"]);
  });
});
