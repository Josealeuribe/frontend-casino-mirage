import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PiXBold } from "react-icons/pi";
import { RegistroFormulario } from "./RegistrationPage";
import type { ContextoRegistro } from "@/features/auth/AuthContext";

/** El formulario de registro en una ventana sobre la vista actual (la
 *  ruleta, Inicio, etc.), sin navegar a /registro: al cerrarla se sigue
 *  exactamente donde se estaba. Se abre con `openRegistro` de useAuth y la
 *  monta LandingLayout.
 *
 *  A proposito no se cierra al tocar fuera ni con Escape: es un formulario
 *  largo y un toque accidental haria perder la vista de lo escrito. Solo la
 *  X lo cierra (el borrador igual queda guardado en sessionStorage). */
export default function RegistroModal({ contexto, onClose }: { contexto: ContextoRegistro; onClose: () => void }) {
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4"
      style={{ backgroundColor: "rgba(4,3,16,0.88)", backdropFilter: "blur(10px)" }}
    >
      <div role="dialog" aria-modal="true" aria-label="Crear cuenta" className="relative w-full max-w-5xl">
        <button
          onClick={onClose}
          aria-label="Cerrar registro"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-white/15"
          style={{ color: "#EDE8FC", background: "rgba(0,0,0,0.35)" }}
        >
          <PiXBold size={16} />
        </button>
        <RegistroFormulario contextoRuta={contexto} enModal onClose={onClose} />
      </div>
    </div>,
    document.body,
  );
}
