import { beforeAll, describe, expect, it } from "vitest";
import { importarOriginal } from "../../../scripts/lib/leer-fuentes";
import { construirIndices, type Indices } from "@/modules/datos";
import { SELECCION_VACIA, alternarInterior, seleccionarCarrera, seleccionarEdificio, seleccionarEspacio, seleccionarExtra, seleccionarPersona } from "@/modules/escena/seleccion";
import { construirPanel, type Bloque } from "./vista";

let idx: Indices;
beforeAll(() => {
  idx = construirIndices(importarOriginal("itsm").contenido);
});

const tipos = (b: Bloque[]) => b.map((x) => (x.tipo === "boton" ? `boton:${x.id}` : x.tipo));

describe("panel de información", () => {
  it("sin selección no hay panel", () => {
    expect(construirPanel(SELECCION_VACIA, idx, false)).toBeNull();
  });

  it("edificio: descripción, plantas, horario, «Cómo llegar» deshabilitado, «Ver interior» y espacios por planta", () => {
    const vm = construirPanel(seleccionarEdificio(SELECCION_VACIA, idx, "A", true).estado, idx, false)!;
    expect(vm.titulo).toBe(idx.edificioPorCodigo.get("A")!.nombre);
    expect(vm.pose).toBe("senalando");
    const llegar = vm.bloques.find((b) => b.tipo === "boton" && b.id === "llegar");
    expect(llegar).toMatchObject({ habilitado: false });
    expect(tipos(vm.bloques)).toContain("boton:interior");
    expect(vm.bloques.some((b) => b.tipo === "filas" && b.filas.length > 5)).toBe(true);
  });

  it("con el interior abierto el botón cambia y, en edificios de 2 plantas, aparece el selector de piso", () => {
    const dosPisos = idx.edificios.find((b) => b.tieneInterior && b.pisos > 1)!;
    const abierto = alternarInterior(seleccionarEdificio(SELECCION_VACIA, idx, dosPisos.codigo, false).estado, idx, dosPisos.codigo).estado;
    const vm = construirPanel(abierto, idx, false)!;
    expect(tipos(vm.bloques)).toContain("boton:cerrarInterior");
    expect(vm.bloques.find((b) => b.tipo === "pisos")).toMatchObject({ pisos: dosPisos.pisos, actual: 0 });
  });

  it("una zona plana no ofrece interior", () => {
    const vm = construirPanel(seleccionarEdificio(SELECCION_VACIA, idx, "ESTA", true).estado, idx, false)!;
    expect(tipos(vm.bloques).some((t) => t.includes("interior") || t.includes("Interior"))).toBe(false);
  });

  it("espacio: tipo, ubicación navegable al edificio y personas que ahí laboran", () => {
    const vm = construirPanel(seleccionarEspacio(SELECCION_VACIA, idx, "A1-02", false).estado, idx, false)!;
    expect(vm.titulo).toBe("Dirección General");
    expect(vm.subtitulo).toContain("planta baja");
    const filas = vm.bloques.filter((b): b is Extract<Bloque, { tipo: "filas" }> => b.tipo === "filas").flatMap((b) => b.filas);
    expect(filas.some((f) => f.accion.tipo === "edificio" && f.accion.codigo === "A")).toBe(true);
    expect(filas.some((f) => f.accion.tipo === "persona")).toBe(true);
  });

  it("persona: puesto, ubicación (espacio) y botón «Cómo llegar»", () => {
    const p = idx.personal.find((x) => x.espacio)!;
    const vm = construirPanel(seleccionarPersona(SELECCION_VACIA, idx, p.codigo).estado, idx, false)!;
    expect(vm.titulo).toBe(p.nombre);
    expect(vm.pose).toBe("saludando");
    expect(vm.bloques.some((b) => b.tipo === "filas")).toBe(true);
  });

  it("carrera con escaparate: perfil, logros, lugares y botón de recorrido (o detener)", () => {
    const e = seleccionarCarrera(SELECCION_VACIA, idx, "ISC").estado;
    const vm = construirPanel(e, idx, false)!;
    expect(vm.pose).toBe("presentando");
    expect(tipos(vm.bloques)).toContain("boton:recorrido");
    expect(tipos(construirPanel(e, idx, true)!.bloques)).toContain("boton:detenerRecorrido");
    const sin = idx.carreras.find((k) => !k.escaparate);
    if (sin) expect(tipos(construirPanel(seleccionarCarrera(SELECCION_VACIA, idx, sin.codigo).estado, idx, false)!.bloques).some((t) => t.startsWith("boton:recorrido"))).toBe(false);
  });

  it("extraescolar: instructor, horario y lugar navegable", () => {
    const x = idx.extras[0]!;
    const vm = construirPanel(seleccionarExtra(SELECCION_VACIA, idx, x.codigo).estado, idx, false)!;
    expect(vm.titulo).toBe(x.nombre);
    expect(vm.ejemplo).toBe(x.ejemplo);
    expect(vm.bloques.some((b) => b.tipo === "filas")).toBe(true);
  });

  it("marca EJEMPLO según el dato de origen", () => {
    expect(construirPanel(seleccionarEdificio(SELECCION_VACIA, idx, "A", true).estado, idx, false)!.ejemplo).toBe(false);
    expect(construirPanel(seleccionarEdificio(SELECCION_VACIA, idx, "B", true).estado, idx, false)!.ejemplo).toBe(true);
  });
});
