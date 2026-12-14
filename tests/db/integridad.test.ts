import pg from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonimo, prepararEntorno, servicio, versionBorrador, type Entorno } from "./ayudas";

let env: Entorno;
let v: string;
let db: pg.Client;

beforeAll(async () => {
  env = await prepararEntorno();
  v = (await versionBorrador(env.campusId)).id;
  db = new pg.Client({ connectionString: process.env.SUPABASE_DB_URL });
  await db.connect();
});

afterAll(async () => {
  const s = servicio();
  await s.from("grafo_aristas").delete().eq("version_id", v).in("id", ["00000000-0000-4000-8000-0000000000e1"]);
  await s.from("grafo_nodos").delete().eq("version_id", v).in("id", ["00000000-0000-4000-8000-0000000000a1", "00000000-0000-4000-8000-0000000000a2"]);
  await s.from("edificios").delete().eq("version_id", v).eq("codigo", "TSTX");
  await db.end();
});

const base = () => ({ campus_id: env.campusId, version_id: v });

describe("integridad del esquema", () => {
  it("las aristas calculan su longitud y la recalculan al mover un nodo", async () => {
    const s = servicio();
    const a = "00000000-0000-4000-8000-0000000000a1";
    const b = "00000000-0000-4000-8000-0000000000a2";
    const e = "00000000-0000-4000-8000-0000000000e1";
    expect((await s.from("grafo_nodos").insert([{ ...base(), id: a, x: 0, y: 0 }, { ...base(), id: b, x: 30, y: 40 }])).error).toBeNull();
    expect((await s.from("grafo_aristas").insert({ ...base(), id: e, a, b, costo: 0 })).error).toBeNull();
    expect((await s.from("grafo_aristas").select("costo").eq("version_id", v).eq("id", e).single()).data?.costo).toBeCloseTo(50, 6);
    await s.from("grafo_nodos").update({ x: 60 }).eq("version_id", v).eq("id", b);
    expect((await s.from("grafo_aristas").select("costo").eq("version_id", v).eq("id", e).single()).data?.costo).toBeCloseTo(Math.hypot(60, 40), 6);
    // No se permiten aristas repetidas (ni invertidas) ni lazos.
    expect((await s.from("grafo_aristas").insert({ ...base(), a: b, b: a, costo: 0 })).error?.code).toBe("23505");
    expect((await s.from("grafo_aristas").insert({ ...base(), a, b: a, costo: 5 })).error?.code).toBe("23514");
  });

  it("rechaza polígonos y colores inválidos", async () => {
    const s = servicio();
    const mal = (extra: object) => s.from("edificios").insert({ ...base(), codigo: "TSTX", nombre: "x", poligono: [[0, 0], [1, 1], [2, 0]], puerta_x: 0, puerta_y: 0, ...extra });
    expect((await mal({ poligono: [[0, 0], [1, 1]] })).error?.code).toBe("23514");
    expect((await mal({ poligono: [[0, 0], [1, 1], ["a", 2]] })).error?.code).toBe("23514");
    expect((await mal({ color: "rojo" })).error?.code).toBe("23514");
    expect((await mal({ codigo: "con espacio" })).error?.code).toBe("23514");
  });

  it("borrar un espacio deja sin ubicación al personal; borrar un edificio borra sus espacios", async () => {
    const s = servicio();
    expect((await s.from("edificios").insert({ ...base(), codigo: "TSTX", nombre: "Edificio de prueba", poligono: [[0, 0], [10, 0], [10, 10], [0, 10]], puerta_x: 0, puerta_y: 5 })).error).toBeNull();
    expect((await s.from("espacios").insert({ ...base(), codigo: "TSTX-1", edificio_codigo: "TSTX", nombre: "Aula X" })).error).toBeNull();
    expect((await s.from("personal").insert({ ...base(), codigo: "TST-P", nombre: "Persona X", espacio_codigo: "TSTX-1" })).error).toBeNull();
    expect((await s.from("espacios").delete().eq("version_id", v).eq("codigo", "TSTX-1")).error).toBeNull();
    const p = await s.from("personal").select("espacio_codigo").eq("version_id", v).eq("codigo", "TST-P").single();
    expect(p.data?.espacio_codigo).toBeNull();
    await s.from("personal").delete().eq("version_id", v).eq("codigo", "TST-P");
    await s.from("espacios").insert({ ...base(), codigo: "TSTX-2", edificio_codigo: "TSTX", nombre: "Aula Y" });
    await s.from("edificios").delete().eq("version_id", v).eq("codigo", "TSTX");
    expect((await s.from("espacios").select("codigo").eq("version_id", v).eq("codigo", "TSTX-2")).data).toEqual([]);
  });

  it("todo contenido versionado está en tablas_versionadas() (se copia al publicar)", async () => {
    const r = await db.query<{ t: string }>(
      `select table_name as t from information_schema.columns
        where table_schema = 'public' and column_name = 'version_id'
          and table_name in (select table_name from information_schema.tables where table_type = 'BASE TABLE')`,
    );
    const lista = (await servicio().rpc("tablas_versionadas")).data as string[];
    const conVersion = r.rows.map((x) => x.t).filter((t) => t !== "rutas_compartidas"); // rutas apunta a la versión, no es contenido
    expect([...lista].sort()).toEqual([...conVersion].sort());
  });

  it("la analítica es anónima: sin IP, usuario ni identificadores persistentes", async () => {
    const r = await db.query<{ c: string }>(
      "select column_name as c from information_schema.columns where table_schema = 'public' and table_name in ('eventos_analitica','rutas_compartidas')",
    );
    const columnas = r.rows.map((x) => x.c);
    for (const prohibida of ["ip", "ip_hash", "usuario_id", "user_id", "email", "cookie", "dispositivo_id", "fingerprint"]) {
      expect(columnas, prohibida).not.toContain(prohibida);
    }
  });

  it("todas las tablas de public tienen RLS activada", async () => {
    const r = await db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
        where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity`,
    );
    expect(r.rows).toEqual([]);
  });

  it("las funciones internas no son ejecutables por el público", async () => {
    for (const fn of ["clonar_version", "mapa_json", "mapa_contenido_json", "consumir_limite", "purgar_datos_caducados"]) {
      const r = await anonimo().rpc(fn as never, {} as never);
      expect(r.error?.code, fn).toMatch(/^(42501|PGRST202)$/);
    }
    expect((await anonimo().rpc("purgar_datos_caducados")).error?.code).toBe("42501");
    const ok = await servicio().rpc("purgar_datos_caducados");
    expect(ok.error).toBeNull();
    expect(ok.data).toMatchObject({ rutas: expect.any(Number), eventos: expect.any(Number) });
  });
});
