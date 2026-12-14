/** Plantillas para crear edificios y zonas con un clic: tipo, alto, plantas y color ya razonables. */
export interface Preset {
  id: string;
  nombre: string;
  tipo: string;
  alto: number;
  pisos: number;
  color: string;
  /** Zona plana (cancha, estacionamiento, plaza, jardín): alto 0, se pinta en el suelo. */
  zona: boolean;
  prefijo: string;
}

export const PRESETS: readonly Preset[] = [
  { id: "aulas", nombre: "Edificio de aulas", tipo: "Académico", alto: 24, pisos: 1, color: "#D6CBA2", zona: false, prefijo: "E" },
  { id: "aulas2", nombre: "Edificio de 2 plantas", tipo: "Académico", alto: 48, pisos: 2, color: "#E8DAB4", zona: false, prefijo: "E" },
  { id: "admin", nombre: "Administrativo", tipo: "Administrativo", alto: 24, pisos: 1, color: "#E2CFA3", zona: false, prefijo: "E" },
  { id: "taller", nombre: "Laboratorio o taller", tipo: "Taller", alto: 28, pisos: 1, color: "#B9BCC4", zona: false, prefijo: "E" },
  { id: "servicios", nombre: "Servicios", tipo: "Servicios", alto: 18, pisos: 1, color: "#CDBFA6", zona: false, prefijo: "E" },
  { id: "auditorio", nombre: "Auditorio", tipo: "Auditorio", alto: 36, pisos: 1, color: "#BBA8DA", zona: false, prefijo: "E" },
  { id: "futbol", nombre: "Cancha deportiva", tipo: "Cancha deportiva", alto: 0, pisos: 0, color: "#4F7FB5", zona: true, prefijo: "Z" },
  { id: "basquet", nombre: "Cancha de básquetbol", tipo: "Cancha de básquetbol", alto: 0, pisos: 0, color: "#C47A4A", zona: true, prefijo: "Z" },
  { id: "estacionamiento", nombre: "Estacionamiento", tipo: "Estacionamiento", alto: 0, pisos: 0, color: "#59606A", zona: true, prefijo: "Z" },
  { id: "plaza", nombre: "Plaza", tipo: "Plaza", alto: 0, pisos: 0, color: "#D8D2C0", zona: true, prefijo: "Z" },
  { id: "jardin", nombre: "Jardín", tipo: "Jardín", alto: 0, pisos: 0, color: "#7EA864", zona: true, prefijo: "Z" },
];

export const presetPorId = (id: string): Preset => PRESETS.find((p) => p.id === id) ?? PRESETS[0]!;

/** Tipos que se ofrecen al editar un edificio (el campo es libre; estos son los habituales). */
export const TIPOS_EDIFICIO: readonly string[] = ["Académico", "Administrativo", "Taller", "Servicios", "Auditorio", "Biblioteca", "Cafetería", "Sin identificar"];

export const COLORES_EDIFICIO: readonly string[] = ["#D6CBA2", "#E8DAB4", "#E2CFA3", "#B9BCC4", "#CDBFA6", "#BBA8DA", "#C9D4E0", "#D9B7A0", "#A9C4A0", "#E3E0D3"];
