/** Referencia al campo de búsqueda para enfocarlo con «/» o «B» desde cualquier parte. */
export const refBusqueda: { actual: HTMLInputElement | null } = { actual: null };

export function enfocarBusqueda(): void {
  refBusqueda.actual?.focus();
  refBusqueda.actual?.select();
}
