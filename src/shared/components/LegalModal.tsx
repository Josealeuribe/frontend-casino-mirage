import { useEffect } from "react";
import { createPortal } from "react-dom";
import { PiXBold, PiScrollFill } from "react-icons/pi";
import { LegalEmbebido } from "@/features/legal/LegalPage";
import TerminosCondiciones from "@/features/legal/pages/TerminosCondiciones";
import TratamientoDatos from "@/features/legal/pages/TratamientoDatos";
import JuegoResponsable from "@/features/legal/pages/JuegoResponsable";
import CondicionesPromocion from "@/features/legal/pages/CondicionesPromocion";

export type DocumentoLegal = "terminos" | "datos" | "edad" | "promo";

const DOCUMENTOS: Record<DocumentoLegal, { titulo: string; Pagina: () => React.ReactNode }> = {
  terminos: { titulo: "Términos y Condiciones", Pagina: TerminosCondiciones },
  datos: { titulo: "Tratamiento de Datos Personales", Pagina: TratamientoDatos },
  edad: { titulo: "Juego Responsable", Pagina: JuegoResponsable },
  promo: { titulo: "Condiciones de la Promoción", Pagina: CondicionesPromocion },
};

/** Un documento legal en una ventana sobre la vista actual -- sin navegar a
 *  /legal/..., asi quien lo abre (la ruleta o el formulario de registro) no
 *  pierde lo que tenia ni su posicion. Pinta la misma pagina legal de
 *  siempre, en modo embebido (ver LegalEmbebido en LegalPage.tsx), asi que el
 *  texto es uno solo. */
export default function LegalModal({ documento, onClose }: { documento: DocumentoLegal; onClose: () => void }) {
  const { titulo, Pagina } = DOCUMENTOS[documento];

  useEffect(() => {
    // En captura y cortando la propagacion: si esta ventana esta encima de
    // otra (el registro), Escape cierra solo esta.
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", alTeclear, true);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear, true);
      document.body.style.overflow = previo;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: "rgba(4,3,16,0.88)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-titulo"
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
        style={{
          background: "linear-gradient(160deg, #15103A 0%, #0E0B28 100%)",
          border: "1px solid rgba(212,168,39,0.3)",
          boxShadow: "0 40px 100px rgba(4,3,16,0.8)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <header
          className="flex items-center justify-between gap-4 px-6 py-5 md:px-8"
          style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full"
              style={{ color: "#ECC84C", border: "1.5px solid rgba(212,168,39,0.6)" }}
            >
              <PiScrollFill size={20} />
            </span>
            <h2 id="legal-modal-titulo" className="text-lg font-black text-white md:text-xl">
              {titulo}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-full p-2 transition-colors hover:bg-white/10"
            style={{ color: "rgba(237,232,252,0.7)" }}
          >
            <PiXBold size={16} />
          </button>
        </header>

        {/* Solo el texto hace scroll; encabezado y boton quedan fijos */}
        <div
          className="flex-1 overflow-y-auto px-6 py-5 text-sm md:px-8"
          style={{ color: "rgba(237,232,252,0.75)", overscrollBehavior: "contain" }}
        >
          <LegalEmbebido.Provider value={true}>
            <Pagina />
          </LegalEmbebido.Provider>
        </div>

        <footer className="px-6 py-4 text-center md:px-8" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <button
            onClick={onClose}
            className="rounded-full px-8 py-2.5 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110"
            style={{
              background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
              color: "#2A1700",
            }}
          >
            Entendido
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
