import type { PerspectiveCamera } from "three";
import type { ComandoCamara } from "@/modules/escena/seleccion";
import { escalaArrastre } from "@/modules/escena/picking";
import type { ControladorCamara, VistaNombre } from "./api";
import {
  MARGEN_PAN, PLANO_LEJANO, actualizar as avanzar, crearCamara, enfocarCaja, mover, planoCercano, posicionOjo, rotar,
  teclas as aplicarTeclas, vistaAerea, vistaGeneral, vistaPerfil, volarPanel, zoom as aplicarZoom, zoomPellizco,
  type DimMapa, type EstadoCamara,
} from "./orbital";

const TECLAS_CAMARA = new Set(["w", "a", "s", "d", "q", "e", "arrowup", "arrowdown", "arrowleft", "arrowright", "+", "=", "-", "_"]);

const esCampoDeTexto = (t: EventTarget | null): boolean => {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
};

/**
 * Controlador de la cámara orbital: dueño del estado (matemática pura de orbital.ts), de los gestos del
 * puntero (un dedo gira; dos dedos mueven y hacen zoom; botón derecho, central o Shift mueven), de la rueda y
 * del teclado. El componente de React solo lo conecta con el Canvas.
 */
export class ControladorOrbital implements ControladorCamara {
  readonly c: EstadoCamara;
  aspecto: number;
  /** El panel de información es una hoja inferior (celular). */
  vertical = false;
  /** Si no es null, el objetivo de la cámara persigue este punto (Poncho guiando). */
  seguirA: { x: number; y: number } | null = null;
  private readonly teclasAbajo = new Set<string>();

  constructor(
    readonly dim: DimMapa,
    aspecto: number,
  ) {
    this.aspecto = aspecto;
    this.c = crearCamara(dim, aspecto);
  }

  ejecutar(cmd: ComandoCamara, conPanel: boolean): void {
    this.c.auto = false;
    if (cmd.tipo === "volarPanel") {
      volarPanel(this.c, cmd.x, cmd.y, cmd.z, cmd.dist, cmd.yaw ?? this.c.metaYaw, cmd.pitch, conPanel, this.vertical);
    } else {
      enfocarCaja(this.c, cmd.x0, cmd.y0, cmd.x1, cmd.y1, cmd.zAlto, this.aspecto, conPanel, this.vertical);
    }
  }

  vista(nombre: VistaNombre): void {
    if (nombre === "general") vistaGeneral(this.c, this.dim, this.aspecto);
    else if (nombre === "aerea") vistaAerea(this.c, this.dim, this.aspecto);
    else vistaPerfil(this.c, this.dim, this.aspecto);
  }

  zoom(cuenta: number): void {
    aplicarZoom(this.c, cuenta);
  }

  auto(activo: boolean): void {
    this.c.auto = activo;
  }

  irA(x: number, y: number): void {
    const lim = (v: number, max: number) => Math.min(max + MARGEN_PAN, Math.max(-MARGEN_PAN, v));
    this.c.metaX = lim(x, this.dim.ancho);
    this.c.metaY = lim(y, this.dim.alto);
    this.c.auto = false;
  }

  norte(): void {
    this.c.metaYaw = Math.round(this.c.yaw / (2 * Math.PI)) * 2 * Math.PI;
    this.c.auto = false;
  }

  estado(): Readonly<EstadoCamara> {
    return this.c;
  }

  /** Un cuadro: teclado, seguimiento, suavizado y volcado a la cámara de Three (sistema (x, z, y)). */
  actualizar(dt: number, cam: PerspectiveCamera): void {
    const d = Math.min(dt, 0.1);
    if (this.teclasAbajo.size > 0) aplicarTeclas(this.c, d, this.teclasAbajo, this.dim);
    if (this.seguirA) {
      const k = 1 - Math.exp(-d * 4);
      this.c.metaX += (this.seguirA.x - this.c.metaX) * k;
      this.c.metaY += (this.seguirA.y - this.c.metaY) * k;
    }
    avanzar(this.c, d);
    const o = posicionOjo(this.c);
    cam.position.set(o.x, o.z, o.y);
    cam.up.set(0, 1, 0);
    cam.lookAt(this.c.objX, this.c.objZ, this.c.objY);
    const cerca = planoCercano(this.c.dist);
    if (Math.abs(cam.near - cerca) > 0.01 || cam.far !== PLANO_LEJANO) {
      cam.near = cerca;
      cam.far = PLANO_LEJANO;
      cam.updateProjectionMatrix();
    }
  }

  /** Conecta los eventos al elemento del lienzo. Devuelve la función que los desconecta. */
  adjuntar(el: HTMLElement, teclado = true): () => void {
    const punteros = new Map<number, { x: number; y: number; boton: number }>();
    let distPellizco = 0;

    const distanciaEntreDos = (): number => {
      const [a, b] = [...punteros.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    const alPresionar = (e: PointerEvent) => {
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Los punteros sintéticos no se pueden capturar: no es grave.
      }
      punteros.set(e.pointerId, { x: e.clientX, y: e.clientY, boton: e.button });
      if (punteros.size === 2) distPellizco = distanciaEntreDos();
      this.c.auto = false;
      el.style.cursor = "grabbing";
    };

    const alMover = (e: PointerEvent) => {
      const p = punteros.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      const escala = escalaArrastre(el.clientHeight);
      if (punteros.size === 1) {
        const desplazar = p.boton === 2 || p.boton === 1 || e.shiftKey;
        if (desplazar) mover(this.c, dx * escala, dy * escala, this.dim);
        else rotar(this.c, dx * escala, dy * escala);
      } else if (punteros.size === 2) {
        // Cada evento mueve un solo dedo: la mitad de su desplazamiento es el del centro de los dos.
        mover(this.c, dx * escala * 0.5, dy * escala * 0.5, this.dim);
        const d = distanciaEntreDos();
        if (distPellizco > 0 && d > 0) zoomPellizco(this.c, d / distPellizco);
        distPellizco = d;
      }
    };

    const alSoltar = (e: PointerEvent) => {
      punteros.delete(e.pointerId);
      distPellizco = 0;
      if (punteros.size === 0) el.style.cursor = "";
      if (punteros.size === 1) {
        // Al levantar un dedo, el otro sigue como arrastre sin salto.
        const [resto] = [...punteros.values()];
        if (resto) distPellizco = 0;
      }
    };

    const alRodar = (e: WheelEvent) => {
      e.preventDefault();
      const unidad = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1;
      const cuenta = Math.max(-2.5, Math.min(2.5, (e.deltaY * unidad) / 100));
      aplicarZoom(this.c, cuenta);
    };

    const alMenuContextual = (e: Event) => e.preventDefault();

    const alTeclaAbajo = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || esCampoDeTexto(e.target)) return;
      const k = e.key.toLowerCase();
      if (!TECLAS_CAMARA.has(k)) return;
      this.teclasAbajo.add(k);
      if (k.startsWith("arrow")) e.preventDefault();
    };
    const alTeclaArriba = (e: KeyboardEvent) => this.teclasAbajo.delete(e.key.toLowerCase());
    const alPerderFoco = () => this.teclasAbajo.clear();

    el.addEventListener("pointerdown", alPresionar);
    el.addEventListener("pointermove", alMover);
    el.addEventListener("pointerup", alSoltar);
    el.addEventListener("pointercancel", alSoltar);
    el.addEventListener("wheel", alRodar, { passive: false });
    el.addEventListener("contextmenu", alMenuContextual);
    if (teclado) {
      window.addEventListener("keydown", alTeclaAbajo);
      window.addEventListener("keyup", alTeclaArriba);
      window.addEventListener("blur", alPerderFoco);
    }
    return () => {
      el.removeEventListener("pointerdown", alPresionar);
      el.removeEventListener("pointermove", alMover);
      el.removeEventListener("pointerup", alSoltar);
      el.removeEventListener("pointercancel", alSoltar);
      el.removeEventListener("wheel", alRodar);
      el.removeEventListener("contextmenu", alMenuContextual);
      window.removeEventListener("keydown", alTeclaAbajo);
      window.removeEventListener("keyup", alTeclaArriba);
      window.removeEventListener("blur", alPerderFoco);
      this.teclasAbajo.clear();
    };
  }
}
