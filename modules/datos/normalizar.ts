/**
 * Minúsculas y sin acentos. Equivale a Datos.normalizar() (NFD + quitar marcas).
 * En la base de datos lo hace public.f_normalizar().
 */
export function normalizar(texto: string | null | undefined): string {
  if (!texto) return "";
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]+/g, "");
}
