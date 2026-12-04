import { useEffect } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "@/features/auth/AuthContext";
import { PiGiftFill, PiTimerFill, PiXBold } from "react-icons/pi";
import { useCuentaRegresiva } from "@/shared/hooks/useCuentaRegresiva";
import type { BonoPendiente } from "@/shared/bonoPendiente";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

/** Aviso que sale al tocar "Registrarse" (navbar) cuando hay un bono de la
 *  ruleta ganado y aun sin reclamar dentro de sus 30 minutos. Ofrece
 *  registrarse reclamandolo (lo normal) o registrarse sin el. */
export default function AvisoBonoPendiente({ bono, onClose }: { bono: BonoPendiente; onClose: () => void }) {
  const { openRegistro } = useAuth();
  const { etiqueta, expirado } = useCuentaRegresiva(bono.expiraEnMs);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", alTeclear);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = previo;
    };
  }, [onClose]);

  // Si vence con el aviso abierto, ya no hay nada que reclamar.
  useEffect(() => {
    if (expirado) onClose();
  }, [expirado, onClose]);

  const irARegistro = (conBono: boolean) => {
    onClose();
    openRegistro(conBono ? { ticket: bono.ticket, prize: bono.prize } : { sinBono: true });
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(4,3,16,0.88)", backdropFilter: "blur(10px)" }}
      onClick={onClose}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="aviso-bono-titulo"
        className="relative w-full max-w-sm overflow-hidden rounded-3xl text-center"
        style={{
          background: "linear-gradient(170deg, #1E1449 0%, #130E2E 50%, #0B0920 100%)",
          border: "1px solid rgba(212,168,39,0.4)",
          boxShadow: "0 40px 100px rgba(4,3,16,0.85)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Cerrar"
          className="absolute right-3 top-3 z-10 rounded-full p-2 transition-colors hover:bg-white/10"
          style={{ color: "rgba(237,232,252,0.7)" }}
        >
          <PiXBold size={15} />
        </button>

        <div
          className="flex h-[130px] items-end justify-center"
          style={{ background: "radial-gradient(60% 80% at 50% 80%, rgba(236,200,76,0.3), transparent 75%)" }}
        >
          <img src={fichardoBilletes} alt="" className="h-[125px] w-auto" />
        </div>

        <div className="px-6 pb-6 pt-3">
          <p
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.25em]"
            style={{ color: "#ECC84C" }}
          >
            <PiGiftFill size={14} /> Tienes un bono pendiente
          </p>
          <h2 id="aviso-bono-titulo" className="mt-2 text-xl font-black text-white">
            Ganaste un bono de{" "}
            <span style={{ color: "#ECC84C" }}>${bono.prize.amount.toLocaleString("es-CO")}</span>
          </h2>
          <p className="mt-2 text-sm leading-relaxed" style={{ color: "rgba(237,232,252,0.65)" }}>
            Todavía no lo has reclamado. Regístrate ahora y quedará asignado a tu cuenta.
          </p>

          {etiqueta && (
            <p
              className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-bold"
              style={{ color: "#FBE7A1", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}
            >
              <PiTimerFill size={15} />
              Vence en <span className="font-mono tabular-nums">{etiqueta}</span>
            </p>
          )}

          <div className="mt-5 space-y-2">
            <button
              onClick={() => irARegistro(true)}
              className="w-full rounded-xl py-3 text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 hover:brightness-110"
              style={{
                background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
                color: "#2A1700",
                boxShadow: "0 10px 26px -8px rgba(212,168,39,0.7)",
              }}
            >
              Registrarme y reclamar mi bono
            </button>
            <button
              onClick={() => irARegistro(false)}
              className="w-full rounded-xl py-2.5 text-sm transition-colors hover:text-white"
              style={{ color: "rgba(237,232,252,0.45)" }}
            >
              Registrarme sin el bono
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
