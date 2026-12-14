/** Utilidades de entrada: doble clic/toque y arrastre (ITSM_Guia3D.pde: mousePressed/mouseDragged). */

/** Detecta un segundo toque dentro de 340 ms y 7 px (vale igual para mouse y pantalla táctil). */
export class DetectorDobleToque {
  private t = -1e9;
  private x = 0;
  private y = 0;

  constructor(
    private readonly ventanaMs = 340,
    private readonly distPx = 7,
  ) {}

  /** Registra un toque y dice si es el segundo de un doble toque. */
  registrar(ahoraMs: number, x: number, y: number): boolean {
    const doble = ahoraMs - this.t < this.ventanaMs && Math.hypot(x - this.x, y - this.y) < this.distPx;
    // Tras un doble toque se reinicia para que un tercero no cuente como otro doble.
    if (doble) this.t = -1e9;
    else {
      this.t = ahoraMs;
      this.x = x;
      this.y = y;
    }
    return doble;
  }
}

/** ¿El puntero se movió lo suficiente como para considerarlo arrastre y no clic? */
export const esArrastre = (x0: number, y0: number, x1: number, y1: number, umbral = 4): boolean =>
  Math.hypot(x1 - x0, y1 - y0) > umbral;

/** La sensibilidad del arrastre no depende del tamaño de la pantalla. */
export const escalaArrastre = (alturaPx: number): number => 720 / Math.max(alturaPx, 360);
