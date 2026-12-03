import { useEffect, useState } from "react";
import { decodeTicketExpiraEnMs } from "@/shared/api/client";
import type { Prize } from "@/features/landing/data/prizes";

/** Bono ganado en la ruleta y aun sin reclamar (sin registro).
 *
 *  El servidor entrega un ticket firmado que vence a los 30 minutos
 *  (TICKET_TTL_MINUTES en backend/src/utils/jwt.ts) y lo valida al
 *  registrarse: esa es la autoridad real. Antes el ticket se guardaba en
 *  sessionStorage, que se borra al cerrar la pestana o el navegador, asi que
 *  el bono se perdia aunque el servidor lo siguiera aceptando. Ahora vive en
 *  localStorage con su vencimiento: sobrevive a cerrar el navegador y se
 *  descarta solo cuando pasan los 30 minutos o cuando se reclama. */
export interface BonoPendiente {
  ticket: string;
  prize: Prize;
  expiraEnMs: number;
}

const CLAVE = "ccm_bono_pendiente";
const EVENTO = "ccm-bono-pendiente";

export function guardarBonoPendiente(ticket: string, prize: Prize) {
  // Sin `exp` legible no se puede saber cuando vence: se asumen los 30
  // minutos desde ahora, que es lo que emite el servidor.
  const expiraEnMs = decodeTicketExpiraEnMs(ticket) ?? Date.now() + 30 * 60 * 1000;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ticket, prize, expiraEnMs } satisfies BonoPendiente));
  } catch {
    // Almacenamiento bloqueado (modo privado estricto): el bono sigue
    // valiendo en esta visita, solo no sobrevive a cerrar el navegador.
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Devuelve el bono pendiente si sigue vigente; si ya vencio lo borra. */
export function leerBonoPendiente(): BonoPendiente | null {
  try {
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const bono = JSON.parse(crudo) as BonoPendiente;
    if (!bono.ticket || !bono.prize || typeof bono.expiraEnMs !== "number" || bono.expiraEnMs <= Date.now()) {
      localStorage.removeItem(CLAVE);
      return null;
    }
    return bono;
  } catch {
    return null;
  }
}

export function borrarBonoPendiente() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* nada que hacer */
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** El bono pendiente, al dia: se actualiza al guardarlo o borrarlo (en esta
 *  pestana o en otra) y desaparece solo al vencer. */
export function useBonoPendiente(): BonoPendiente | null {
  const [bono, setBono] = useState<BonoPendiente | null>(() => leerBonoPendiente());

  useEffect(() => {
    const refrescar = () => setBono(leerBonoPendiente());
    window.addEventListener(EVENTO, refrescar);
    window.addEventListener("storage", refrescar);
    return () => {
      window.removeEventListener(EVENTO, refrescar);
      window.removeEventListener("storage", refrescar);
    };
  }, []);

  // Al llegar el vencimiento, se descarta sin esperar otra accion.
  useEffect(() => {
    if (!bono) return;
    const id = setTimeout(() => setBono(leerBonoPendiente()), Math.max(0, bono.expiraEnMs - Date.now()) + 50);
    return () => clearTimeout(id);
  }, [bono]);

  return bono;
}
