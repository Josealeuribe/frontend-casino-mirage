export interface Sede {
  /** Clave estable para enlazar la sede con los bonos y canjes del backend
   *  cuando exista. No cambiarla aunque cambie el nombre comercial. */
  clave: string;
  nombre: string;
  /** Dirección tal como se muestra al cliente. */
  direccion: string;
  ciudad: string;
  /** [latitud, longitud] para el pin del mapa, en grados decimales.
   *  Verificadas: las paso el cliente en grados/minutos/segundos (el valor
   *  original queda en el comentario de cada sede). */
  coords: [number, number];
  /** Horario de atención, una línea por bloque. Opcional: hoy no está
   *  definido para ninguna sede, así que la tarjeta no lo pinta. */
  horarios?: string[];
}

export const SEDES: Sede[] = [
  {
    clave: "mirage-3",
    nombre: "Centro Club Mirage 3",
    direccion: "Cra. 22 #21-07",
    ciudad: "Arauca",
    coords: [7.085111, -70.758806], // 7°05'06.4"N 70°45'31.7"W
  },
  {
    clave: "mirage-2",
    nombre: "Centro Club Mirage No. 2",
    direccion: "Cra. 22 #20-49",
    ciudad: "Arauca",
    coords: [7.084389, -70.759389], // 7°05'03.8"N 70°45'33.8"W
  },
];

/** Enlace a Google Maps para "Cómo llegar".
 *
 *  Usa las coordenadas y no la dirección en texto: el buscador de Maps falla a
 *  menudo con direcciones colombianas, y un par de coordenadas nunca falla. */
export function comoLlegarUrl(sede: Sede): string {
  const [lat, lng] = sede.coords;
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}
