import { createHash } from "node:crypto";

/** Espacio de nombres fijo de este proyecto para ids deterministas (UUIDv5). */
export const NAMESPACE_GUIA3D = "6f1c2a52-8d0e-5c1a-9b7e-3a4d5e6f7a81";

/** UUIDv5 (RFC 4122, SHA-1). Mismo (namespace, nombre) → mismo uuid: seed idempotente. */
export function uuid5(nombre: string, namespace: string = NAMESPACE_GUIA3D): string {
  const ns = Buffer.from(namespace.replace(/-/g, ""), "hex");
  const hash = createHash("sha1").update(ns).update(nombre, "utf8").digest();
  const b = Buffer.from(hash.subarray(0, 16));
  b[6] = (b[6]! & 0x0f) | 0x50; // versión 5
  b[8] = (b[8]! & 0x3f) | 0x80; // variante RFC 4122
  const h = b.toString("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
