import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, MotionConfig } from "motion/react";
import { GiTicket } from "react-icons/gi";
import { PiTimerFill, PiWarningCircleFill, PiArrowsClockwiseBold, PiMapPinFill } from "react-icons/pi";
import type { Prize } from "../data/prizes";
import { useCuentaRegresiva } from "@/shared/hooks/useCuentaRegresiva";
import { SEDES } from "@/shared/data/sedes";
// Copia "-web" recortada al dibujo y reducida a 357x340 px; el original
// (fichardo-mirage-billetes.png, 1122x1402) queda intacto.
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

interface Props {
  prize: Prize;
  spinsLeft: number;
  /** Instante (epoch ms) en que vence el ticket de este premio -- viene del
   *  `exp` real del JWT que emitio el servidor (30 minutos, ver
   *  TICKET_TTL_MINUTES en el backend). `null` si por algun motivo no se
   *  pudo leer: en ese caso no se muestra cuenta regresiva, solo el aviso. */
  expiraEnMs: number | null;
  onRegister: () => void;
  onIgnore: () => void;
}

const VENTANA_MS = 30 * 60 * 1000;
const formatoPesos = (n: number) => `$${n.toLocaleString("es-CO")}`;

export default function PrizeRevealModal({ prize, spinsLeft, expiraEnMs, onRegister, onIgnore }: Props) {
  const { etiqueta, expirado, restanteMs } = useCuentaRegresiva(expiraEnMs);
  const progreso = restanteMs == null ? 1 : Math.max(0, Math.min(1, restanteMs / VENTANA_MS));

  // Mientras esta abierta, la pagina de atras no hace scroll.
  useEffect(() => {
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previo;
    };
  }, []);

  return createPortal(
    <MotionConfig reducedMotion="user">
      <motion.div
        className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto p-4"
        style={{ backgroundColor: "rgba(4,3,16,0.9)", backdropFilter: "blur(12px)" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="premio-titulo"
          className="relative my-auto w-full max-w-md overflow-hidden rounded-[28px]"
          style={{
            background: "linear-gradient(170deg, #1E1449 0%, #130E2E 45%, #0B0920 100%)",
            border: "1px solid rgba(212,168,39,0.4)",
            boxShadow: "0 40px 100px rgba(4,3,16,0.85), 0 0 60px rgba(212,168,39,0.15)",
          }}
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        >
          {/* --- Escena: Fichardo sobre los billetes, con halo dorado --- */}
          <div className="relative flex h-[200px] items-end justify-center overflow-hidden sm:h-[220px]">
            <div
              aria-hidden
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(60% 75% at 50% 70%, rgba(236,200,76,0.35) 0%, rgba(107,50,214,0.25) 45%, transparent 75%)",
              }}
            />
            {/* Rayos de luz girando lentamente detras */}
            <motion.div
              aria-hidden
              className="absolute left-1/2 top-[60%] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40"
              style={{
                background:
                  "repeating-conic-gradient(from 0deg, rgba(236,200,76,0.35) 0deg 8deg, transparent 8deg 24deg)",
                maskImage: "radial-gradient(circle, #000 15%, transparent 65%)",
                WebkitMaskImage: "radial-gradient(circle, #000 15%, transparent 65%)",
              }}
              animate={{ rotate: 360 }}
              transition={{ duration: 40, repeat: Infinity, ease: "linear" }}
            />
            <motion.img
              src={fichardoBilletes}
              alt="Fichardo celebrando sobre billetes"
              className="relative z-10 h-[190px] w-auto sm:h-[210px]"
              style={{ filter: "drop-shadow(0 14px 22px rgba(0,0,0,0.5))" }}
              initial={{ opacity: 0, y: 30, scale: 0.85 }}
              animate={{ opacity: 1, y: [0, -6, 0], scale: 1 }}
              transition={{
                opacity: { duration: 0.4, delay: 0.15 },
                scale: { type: "spring", stiffness: 220, damping: 14, delay: 0.15 },
                y: { duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 0.6 },
              }}
            />
          </div>

          <div className="px-6 pb-6 pt-4 text-center sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.3 }}
            >
              <p className="text-xs font-bold uppercase tracking-[0.3em]" style={{ color: "#ECC84C" }}>
                ¡Felicidades, ganaste!
              </p>

              <h2
                id="premio-titulo"
                className="mt-2 font-black leading-none"
                style={{
                  fontSize: "clamp(3rem, 12vw, 4rem)",
                  letterSpacing: "-0.02em",
                  background: "linear-gradient(180deg, #FBE7A1 0%, #ECC84C 45%, #B8891A 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: "drop-shadow(0 4px 16px rgba(212,168,39,0.4))",
                }}
              >
                {formatoPesos(prize.amount)}
              </h2>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <span className="text-base font-bold text-white">Bono de bienvenida</span>
                <span
                  className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em]"
                  style={{ background: "linear-gradient(135deg, #F3D774, #D4A827)", color: "#2A1700" }}
                >
                  <GiTicket size={12} />
                  {prize.badge}
                </span>
              </div>

              <p
                className="mt-2 flex items-center justify-center gap-1.5 text-xs"
                style={{ color: "rgba(237,232,252,0.55)" }}
              >
                <PiMapPinFill size={13} style={{ color: "#ECC84C" }} />
                Redímelo en caja en cualquiera de nuestras {SEDES.length} sedes de Arauca
              </p>
            </motion.div>

            {/* --- Cuenta regresiva de los 30 minutos --- */}
            <motion.div
              className="mt-5 rounded-2xl px-4 py-4 text-left"
              style={{
                background: expirado ? "rgba(239,68,68,0.08)" : "rgba(212,168,39,0.07)",
                border: `1px solid ${expirado ? "rgba(239,68,68,0.3)" : "rgba(212,168,39,0.3)"}`,
              }}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.42 }}
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider"
                  style={{ color: expirado ? "#FCA5A5" : "#ECC84C" }}
                >
                  {expirado ? <PiWarningCircleFill size={16} /> : <PiTimerFill size={16} />}
                  {expirado ? "Tiempo agotado" : "Tu bono está guardado"}
                </span>
                {!expirado && etiqueta && (
                  <span
                    className="rounded-lg px-2.5 py-1 font-mono text-lg font-black tabular-nums"
                    style={{ color: "#FBE7A1", background: "rgba(0,0,0,0.3)" }}
                    aria-label={`Quedan ${etiqueta} minutos`}
                  >
                    {etiqueta}
                  </span>
                )}
              </div>

              {!expirado && restanteMs != null && (
                <div className="mt-3 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                  <div
                    className="h-full rounded-full transition-[width] duration-1000 ease-linear"
                    style={{
                      width: `${progreso * 100}%`,
                      background: "linear-gradient(90deg, #B8891A, #ECC84C)",
                    }}
                  />
                </div>
              )}

              <p className="mt-3 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>
                {expirado
                  ? "El tiempo para reclamar este bono se venció. Puedes registrarte igual, pero el bono ya no se asignará."
                  : "Lo guardamos 30 minutos en este dispositivo, aunque cierres la página o el navegador. Regístrate antes de que termine el tiempo para reclamarlo. Si vuelves a girar, este bono se reemplaza por el nuevo."}
              </p>
            </motion.div>

            {spinsLeft > 0 && (
              <p
                className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs"
                style={{
                  background: "rgba(107,50,214,0.12)",
                  border: "1px solid rgba(107,50,214,0.25)",
                  color: "rgba(237,232,252,0.6)",
                }}
              >
                <PiArrowsClockwiseBold size={12} />
                Te {spinsLeft === 1 ? "queda" : "quedan"}{" "}
                <strong style={{ color: "#C4B5FD" }}>
                  {spinsLeft} {spinsLeft === 1 ? "intento" : "intentos"}
                </strong>{" "}
                más
              </p>
            )}

            {/* --- Acciones --- */}
            <motion.div
              className="mt-5 space-y-2"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.54 }}
            >
              <motion.button
                onClick={onRegister}
                className="w-full rounded-xl py-3.5 text-sm font-black uppercase tracking-wider"
                style={{
                  background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
                  color: "#2A1700",
                  boxShadow: "0 10px 26px -8px rgba(212,168,39,0.7), inset 0 1px 0 rgba(255,255,255,0.45)",
                }}
                whileHover={{ y: -2, filter: "brightness(1.08)" }}
                whileTap={{ scale: 0.98 }}
              >
                Registrarme y reclamar mi bono
              </motion.button>
              <button
                onClick={onIgnore}
                className="w-full rounded-xl py-2.5 text-sm transition-colors hover:text-white"
                style={{ color: "rgba(237,232,252,0.45)" }}
              >
                Lo reclamo más tarde
              </button>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </MotionConfig>,
    document.body,
  );
}
