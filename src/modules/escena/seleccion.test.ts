import { beforeAll, describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { construirIndices, buscar, type Indices } from "@/modules/datos";
import {
  SELECCION_VACIA, alternarInterior, cerrarInterior, clicEdificio, clicEspacio, clicVacio, fijarPiso, limpiar,
  seleccionarCarrera, seleccionarEdificio, seleccionarEntidad, seleccionarEspacio, seleccionarExtra, seleccionarPersona,
} from "./seleccion";
import { SEGUNDOS_POR_PARADA, avanzarTour, crearTour, iniciarTour } from "./tour";

let idx: Indices;
beforeAll(() => {
  idx = construirIndices(importarOriginal("itsm").contenido);
});

describe("índices", () => {
  it("edificios rectangulares con espacios tienen interior y todos los espacios tienen rectángulo", () => {
    const conInt = idx.edificios.filter((b) => b.tieneInterior);
    expect(conInt.length).toBeGreaterThan(5);
    for (const b of conInt) for (const e of b.espacios) expect(e.rect, e.codigo).not.toBeNull();
    expect(idx.edificioPorCodigo.get("CAF")?.tieneInterior).toBe(true);
    expect(idx.entrada).not.toBeNull();
    expect(idx.espacios).toHaveLength(121);
  });
});

describe("selección de edificios", () => {
  it("clic selecciona y enfoca; sin interior abierto no cambia el piso", () => {
    const t = seleccionarEdificio(SELECCION_VACIA, idx, "A", true);
    expect(t.estado).toMatchObject({ tipo: "edificio", edificio: "A", resaltados: ["A"], abierto: null });
    expect(t.camara?.tipo).toBe("enfocarCaja");
  });

  it("doble clic abre el interior (sin enfocar con caja) y otro doble clic lo cierra", () => {
    const a = clicEdificio(SELECCION_VACIA, idx, "A", true);
    expect(a.estado.abierto).toBe("A");
    expect(a.camara).toMatchObject({ tipo: "volarPanel" });
    const b = clicEdificio(a.estado, idx, "A", true);
    expect(b.estado.abierto).toBeNull();
  });

  it("seleccionar otro edificio cierra el interior abierto", () => {
    const a = clicEdificio(SELECCION_VACIA, idx, "A", true).estado;
    const b = seleccionarEdificio(a, idx, "B", true).estado;
    expect(b.abierto).toBeNull();
    expect(b.pisoVista).toBe(0);
  });

  it("un edificio sin interior (zona plana) ignora el doble clic de apertura y solo enfoca", () => {
    const t = clicEdificio(SELECCION_VACIA, idx, "ESTA", true);
    expect(t.estado.abierto).toBeNull();
    expect(t.estado.edificio).toBe("ESTA");
  });
});

describe("espacios, personas y extraescolares", () => {
  it("clic en un espacio abre el interior del edificio; solo el doble clic vuela", () => {
    const a = clicEspacio(SELECCION_VACIA, idx, "A1-02", false);
    expect(a.estado).toMatchObject({ tipo: "espacio", edificio: "A", espacio: "A1-02", abierto: "A" });
    expect(a.camara).toBeNull();
    expect(clicEspacio(SELECCION_VACIA, idx, "A1-02", true).camara).toMatchObject({ tipo: "volarPanel", yaw: null });
  });

  it("un espacio de la planta alta vuela a su planta separada (z = (piso−1)·52 + 8)", () => {
    const alto = idx.espacios.find((e) => e.edificio.pisos > 1 && e.piso === 2)!;
    const t = seleccionarEspacio(SELECCION_VACIA, idx, alto.codigo, true);
    expect(t.camara).toMatchObject({ tipo: "volarPanel", z: 52 + 8 });
    const sola = seleccionarEspacio({ ...SELECCION_VACIA, abierto: alto.edificio.codigo, pisoVista: 2 }, idx, alto.codigo, true);
    expect(sola.camara).toMatchObject({ z: 8 });
  });

  it("la dirección general lleva a su oficina; una persona sin espacio lleva a su edificio", () => {
    const dir = idx.personal.find((p) => p.espacio)!;
    const t = seleccionarPersona(SELECCION_VACIA, idx, dir.codigo);
    expect(t.estado.espacio).toBe(dir.espacio!.codigo);
    expect(t.estado.abierto).toBe(dir.espacio!.edificio.codigo);
    const sinEsp = idx.personal.find((p) => !p.espacio && p.edificio);
    if (sinEsp) expect(seleccionarPersona(SELECCION_VACIA, idx, sinEsp.codigo).estado.edificio).toBe(sinEsp.edificio!.codigo);
  });

  it("las extraescolares con lugar en un edificio (sin espacio) enfocan el edificio", () => {
    const x = idx.extras.find((e) => !e.espacio && e.edificio)!;
    const t = seleccionarExtra(SELECCION_VACIA, idx, x.codigo);
    expect(t.estado).toMatchObject({ tipo: "extra", edificio: x.edificio!.codigo, abierto: null });
    expect(t.camara?.tipo).toBe("enfocarCaja");
  });
});

describe("carreras y recorrido", () => {
  it("la carrera resalta todos sus edificios y encuadra la unión", () => {
    const isc = idx.carreraPorCodigo.get("ISC")!;
    const t = seleccionarCarrera(SELECCION_VACIA, idx, "ISC");
    const eds = new Set(isc.lugares.map((l) => (l.tipo === "espacio" ? l.espacio.edificio.codigo : l.edificio.codigo)));
    expect(new Set(t.estado.resaltados)).toEqual(eds);
    expect(t.camara?.tipo).toBe("enfocarCaja");
  });

  it("el recorrido pasa por cada lugar durante 4.6 s y termina", () => {
    const isc = idx.carreraPorCodigo.get("ISC")!;
    expect(isc.escaparate).toBe(true);
    const tour = crearTour(isc)!;
    const inicio = iniciarTour(tour);
    let t = inicio.tour;
    expect(inicio.paradaNueva).toEqual(tour.paradas[0]);
    const vistas = [inicio.paradaNueva];
    for (let i = 0; i < 100000 && t; i++) {
      const r = avanzarTour(t, 0.5);
      t = r.tour;
      if (r.paradaNueva) vistas.push(r.paradaNueva);
    }
    expect(t).toBeNull();
    expect(vistas).toEqual(tour.paradas);
    expect(SEGUNDOS_POR_PARADA).toBe(4.6);
  });
});

describe("otros", () => {
  it("clic en el vacío limpia salvo con recorrido; alternar/cerrar interior; fijar piso", () => {
    const sel = seleccionarEdificio(SELECCION_VACIA, idx, "A", true).estado;
    expect(clicVacio(sel, false).estado).toEqual(SELECCION_VACIA);
    expect(clicVacio(sel, true).estado).toEqual(sel);
    expect(limpiar().detenerTour).toBe(true);
    const abierto = alternarInterior(sel, idx, "A").estado;
    expect(fijarPiso(abierto, 2).pisoVista).toBe(2);
    expect(fijarPiso(sel, 2).pisoVista).toBe(0); // sin interior abierto no aplica
    const esp = seleccionarEspacio(SELECCION_VACIA, idx, "A1-02", false).estado;
    expect(cerrarInterior(esp, idx)).toMatchObject({ tipo: "edificio", edificio: "A", espacio: null, abierto: null });
  });

  it("buscar «director» y seleccionar el resultado abre la planta de Dirección General", () => {
    const r = buscar(idx.entidades, "director", { sinonimos: idx.sinonimos })[0]!;
    const t = seleccionarEntidad(SELECCION_VACIA, idx, r.entidad);
    expect(t.estado.espacio).toBe("A1-02");
    expect(t.estado.abierto).toBe("A");
    expect(t.camara).not.toBeNull();
  });
});
