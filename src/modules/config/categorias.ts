/** Categorías de búsqueda (Config.pde: CAT_*). El orden de `CATEGORIAS` es el de desempate. */
export const CATEGORIAS = [
  "edificio",
  "espacio",
  "profesor",
  "administrativo",
  "carrera",
  "extraescolar",
] as const;

export type Categoria = (typeof CATEGORIAS)[number];

export const CATEGORIA_NOMBRE: Readonly<Record<Categoria, string>> = {
  edificio: "Edificios",
  espacio: "Aulas y labs",
  profesor: "Profesores",
  administrativo: "Administrativos",
  carrera: "Carreras",
  extraescolar: "Extraescolares",
};

export const CATEGORIA_SINGULAR: Readonly<Record<Categoria, string>> = {
  edificio: "Edificio",
  espacio: "Espacio",
  profesor: "Profesor",
  administrativo: "Administrativo",
  carrera: "Carrera",
  extraescolar: "Extraescolar",
};

/** Colores de categoría con contraste AA para texto blanco (chips y marcas del buscador). */
export const CATEGORIA_COLOR: Readonly<Record<Categoria, string>> = {
  edificio: "#8A6A12",
  espacio: "#3566AA",
  profesor: "#6F4BAE",
  administrativo: "#B5502A",
  carrera: "#2F7D4E",
  extraescolar: "#B03F68",
};

/** Categorías que ofrece el buscador (Profesores ya no aparece; es activable por ajuste). */
export const CATEGORIAS_VISIBLES: readonly Categoria[] = [
  "edificio",
  "espacio",
  "administrativo",
  "carrera",
  "extraescolar",
];

/** Posición de desempate entre categorías (equivale al orden de construirEntidades). */
export const ORDEN_CATEGORIA: Readonly<Record<Categoria, number>> = {
  edificio: 0,
  espacio: 1,
  profesor: 2,
  administrativo: 2,
  carrera: 3,
  extraescolar: 4,
};
