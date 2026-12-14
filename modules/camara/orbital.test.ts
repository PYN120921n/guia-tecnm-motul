import { describe, expect, it } from "vitest";
import {
  PITCH_MAX, PITCH_MIN, actualizar, crearCamara, enfocarCaja, factorAspecto, mover, posicionOjo, rotar, teclas,
  vistaAerea, vistaGeneral, volarPanel, zoom, zoomPellizco,
} from "./orbital";

const dim = { ancho: 1600, alto: 838 };
const grados = (r: number) => (r * 180) / Math.PI;

describe("cámara orbital", () => {
  it("la vista inicial mira al centro del mapa desde el sur (yaw −8°, pitch 50°)", () => {
    const c = crearCamara(dim, 16 / 9);
    expect(c.objX).toBe(800);
    expect(c.objY).toBe(419);
    expect(c.dist).toBe(1750);
    expect(grados(c.yaw)).toBeCloseTo(-8, 6);
    expect(grados(c.pitch)).toBeCloseTo(50, 6);
    const ojo = posicionOjo(c);
    expect(ojo.y).toBeGreaterThan(c.objY); // el ojo está al sur
    expect(ojo.z).toBeCloseTo(1750 * Math.sin(c.pitch), 6);
  });

  it("factorAspecto aleja la cámara en pantallas estrechas", () => {
    expect(factorAspecto(16 / 9)).toBe(1);
    expect(factorAspecto(1)).toBeCloseTo(1.7, 6);
    expect(crearCamara(dim, 1).dist).toBeCloseTo(1750 * 1.7, 4);
  });

  it("el suavizado converge a la meta sin pasarse", () => {
    const c = crearCamara(dim, 16 / 9);
    vistaAerea(c, dim, 16 / 9);
    let previo = Math.abs(c.metaPitch - c.pitch);
    for (let i = 0; i < 300; i++) {
      actualizar(c, 1 / 60);
      const d = Math.abs(c.metaPitch - c.pitch);
      expect(d).toBeLessThanOrEqual(previo + 1e-12);
      previo = d;
    }
    expect(grados(c.pitch)).toBeCloseTo(87, 2);
    expect(c.dist).toBeCloseTo(1500, 1);
  });

  it("el yaw toma el camino corto (sin dar la vuelta completa)", () => {
    const c = crearCamara(dim, 16 / 9);
    c.yaw = (170 * Math.PI) / 180;
    c.metaYaw = (-170 * Math.PI) / 180;
    actualizar(c, 1 / 60);
    expect(c.yaw).toBeGreaterThan((170 * Math.PI) / 180); // sigue subiendo hacia 190°
  });

  it("rotar limita el pitch a 9°–88°", () => {
    const c = crearCamara(dim, 16 / 9);
    rotar(c, 0, 10000);
    expect(c.metaPitch).toBe(PITCH_MAX);
    rotar(c, 0, -100000);
    expect(c.metaPitch).toBe(PITCH_MIN);
    expect(grados(PITCH_MIN)).toBeCloseTo(9, 6);
    expect(grados(PITCH_MAX)).toBeCloseTo(88, 6);
  });

  it("zoom respeta distancia 90–5200 y el pellizco acerca con factor > 1", () => {
    const c = crearCamara(dim, 16 / 9);
    for (let i = 0; i < 200; i++) zoom(c, -1);
    expect(c.metaDist).toBe(90);
    for (let i = 0; i < 200; i++) zoom(c, 1);
    expect(c.metaDist).toBe(5200);
    c.metaDist = 1000;
    zoomPellizco(c, 2);
    expect(c.metaDist).toBe(500);
  });

  it("mover desplaza por el suelo según el yaw y no sale más de 120 u del mapa", () => {
    const c = crearCamara(dim, 16 / 9);
    c.yaw = 0; c.metaYaw = 0;
    const x0 = c.metaX;
    mover(c, 100, 0, dim); // arrastrar a la derecha mueve el objetivo hacia el oeste
    expect(c.metaX).toBeLessThan(x0);
    mover(c, -1e9, 0, dim);
    expect(c.metaX).toBe(dim.ancho + 120);
  });

  it("el teclado mueve hacia delante (norte con yaw 0) y gira con Q/E", () => {
    const c = crearCamara(dim, 16 / 9);
    c.yaw = 0; c.metaYaw = 0;
    const y0 = c.metaY;
    expect(teclas(c, 0.1, new Set(["w"]), dim)).toBe(true);
    expect(c.metaY).toBeLessThan(y0); // norte = y menor
    const yaw0 = c.metaYaw;
    teclas(c, 0.1, new Set(["q"]), dim);
    expect(c.metaYaw).toBeGreaterThan(yaw0);
    expect(teclas(c, 0.1, new Set(), dim)).toBe(false);
  });

  it("volarPanel corre el objetivo para dejar libre el panel y enfocarCaja encuadra con pitch 52°", () => {
    const a = crearCamara(dim, 16 / 9);
    volarPanel(a, 500, 300, 0, 1000, 0, 1, false);
    expect(a.metaX).toBe(500);
    volarPanel(a, 500, 300, 0, 1000, 0, 1, true);
    expect(a.metaX).toBeCloseTo(500 + 170, 6);
    enfocarCaja(a, 100, 100, 200, 160, 24, 16 / 9, false);
    expect(a.metaX).toBe(150);
    expect(a.metaDist).toBeCloseTo(100 * 1.55 + 160, 6);
    expect(grados(a.metaPitch)).toBeCloseTo(52, 6);
    expect(a.metaZ).toBeCloseTo(24 * 0.35, 6);
  });

  it("con panel inferior (celular) el objetivo se corre hacia la cámara, no hacia un lado", () => {
    const a = crearCamara(dim, 9 / 16);
    volarPanel(a, 500, 300, 0, 1000, 0, 1, true, true);
    expect(a.metaX).toBeCloseTo(500, 6);
    expect(a.metaY).toBeCloseTo(300 + 140, 6); // yaw 0: la cámara está al sur (y mayor)
  });

  it("vistaGeneral cancela el giro automático", () => {
    const c = crearCamara(dim, 16 / 9);
    c.auto = true;
    vistaGeneral(c, dim, 16 / 9);
    expect(c.auto).toBe(false);
  });
});
