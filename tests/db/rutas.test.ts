import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { anonimo, prepararEntorno, servicio, type Entorno } from "./ayudas";

let env: Entorno;
const creadas: string[] = [];

const crear = (clave: string, horas?: number) =>
  servicio().rpc("crear_ruta_compartida", {
    p_campus_slug: "itsm",
    p_desde: { punto: "ENTRADA" },
    p_destinos: [{ tipo: "edificio", codigo: "D" }],
    p_opciones: { modo: "corta" },
    p_snapshot: { metros: 120, minutos: 2, pasos: ["Sigue recto"] },
    p_clave_limite: clave,
    ...(horas ? { p_horas: horas } : {}),
  });

beforeAll(async () => {
  env = await prepararEntorno();
});

afterAll(async () => {
  if (creadas.length > 0) await servicio().from("rutas_compartidas").delete().in("codigo", creadas);
  await servicio().from("ajustes").update({ valor: 20 }).eq("campus_id", env.campusId).eq("clave", "rutas.max_por_hora");
});

describe("rutas compartidas (QR «Llevar en mi celular»)", () => {
  it("solo el servidor puede crear rutas; el anónimo no", async () => {
    const r = await anonimo().rpc("crear_ruta_compartida", {
      p_campus_slug: "itsm", p_desde: {}, p_destinos: [{}], p_opciones: {}, p_snapshot: {}, p_clave_limite: "x",
    });
    expect(r.error?.code).toBe("42501");
    const directo = await anonimo().from("rutas_compartidas").insert({
      campus_id: env.campusId, version_numero: 1, desde: {}, destinos: [{}], snapshot: {},
    });
    expect(directo.error?.code).toBe("42501");
  });

  it("crea un código corto y cualquiera con el código obtiene el snapshot", async () => {
    const r = await crear(randomUUID());
    expect(r.error).toBeNull();
    const { codigo, expira_en } = r.data as { codigo: string; expira_en: string };
    creadas.push(codigo);
    expect(codigo).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
    expect(new Date(expira_en).getTime()).toBeGreaterThan(Date.now() + 23 * 3600_000);

    const leida = await anonimo().rpc("obtener_ruta_compartida", { p_codigo: codigo.toLowerCase() });
    expect(leida.error).toBeNull();
    const ruta = leida.data as { snapshot: { metros: number }; mapa_cambio: boolean; destinos: unknown[]; version_numero: number };
    expect(ruta.snapshot.metros).toBe(120);
    expect(ruta.destinos).toHaveLength(1);
    expect(ruta.mapa_cambio).toBe(false);
  });

  it("avisa si el mapa cambió desde que se creó la ruta", async () => {
    const r = await crear(randomUUID());
    const { codigo } = r.data as { codigo: string };
    creadas.push(codigo);
    await servicio().from("rutas_compartidas").update({ version_numero: 999 }).eq("codigo", codigo);
    const leida = await anonimo().rpc("obtener_ruta_compartida", { p_codigo: codigo });
    expect((leida.data as { mapa_cambio: boolean }).mapa_cambio).toBe(true);
  });

  it("las rutas caducadas y los códigos inexistentes no se devuelven", async () => {
    const r = await crear(randomUUID(), 1);
    const { codigo } = r.data as { codigo: string };
    creadas.push(codigo);
    const hace2h = new Date(Date.now() - 2 * 3600_000).toISOString();
    const hace1h = new Date(Date.now() - 3600_000).toISOString();
    await servicio().from("rutas_compartidas").update({ creada_en: hace2h, expira_en: hace1h }).eq("codigo", codigo);
    expect((await anonimo().rpc("obtener_ruta_compartida", { p_codigo: codigo })).data).toBeNull();
    expect((await anonimo().rpc("obtener_ruta_compartida", { p_codigo: "ZZZZZZZZ" })).data).toBeNull();
  });

  it("aplica el límite de tasa por clave (hash de IP)", async () => {
    await servicio().from("ajustes").update({ valor: 2 }).eq("campus_id", env.campusId).eq("clave", "rutas.max_por_hora");
    const clave = randomUUID();
    for (let i = 0; i < 2; i++) {
      const ok = await crear(clave);
      expect(ok.error).toBeNull();
      creadas.push((ok.data as { codigo: string }).codigo);
    }
    const bloqueada = await crear(clave);
    expect(bloqueada.error?.code).toBe("P0001");
    expect(bloqueada.error?.hint).toBe("limite_tasa");
    // Otra clave no se ve afectada.
    const otra = await crear(randomUUID());
    expect(otra.error).toBeNull();
    creadas.push((otra.data as { codigo: string }).codigo);
  });

  it("la tabla de rutas no es legible por el público", async () => {
    expect((await anonimo().from("rutas_compartidas").select("codigo").limit(1)).error?.code).toBe("42501");
  });
});
