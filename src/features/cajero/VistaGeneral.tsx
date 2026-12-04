import { useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { PiMagnifyingGlassBold, PiTicketFill, PiArrowRightBold, PiIdentificationCardFill } from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import { CASCADA, ENTRADA } from "@/features/admin/ui";
import { LoQueEntregas, ORO, Protocolo, Reglas, StatsMostrador, TarjetasSedeVigencia, useMostrador } from "./piezas";

interface Props {
  /** Lleva al módulo de canje con el código ya escrito, para que la
   *  búsqueda arranque sola. */
  onCanjear: (codigo: string) => void;
  onIr: (modulo: string) => void;
}

export default function VistaGeneral({ onCanjear, onIr }: Props) {
  const { user } = useAuth();
  const { resumen, premios, vigencia, vigenciaLista } = useMostrador();
  const [codigo, setCodigo] = useState("");

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const c = codigo.trim().toUpperCase();
    if (c) onCanjear(c);
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Saludo ───────────────────────────────────────── */}
        <motion.div variants={ENTRADA}>
          <span className="inline-block rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em]" style={{ background: ORO, color: "#2A1700" }}>
            Mostrador de canjes
          </span>
          <h1 className="mt-3 text-2xl font-black text-white md:text-4xl" style={{ letterSpacing: "-0.02em" }}>
            Hola,{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #D4A827 0%, #ECC84C 50%, #F3D774 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              {user?.name ?? "Cajero"}
            </span>
          </h1>
          <p className="mt-1.5 text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
            Así va tu turno. Los canjes que confirmes quedan registrados a nombre de tu sede.
          </p>
        </motion.div>

        <TarjetasSedeVigencia vigencia={vigencia} lista={vigenciaLista} />
        <StatsMostrador resumen={resumen} />

        {/* ── Canje rápido | Lo que entregas ───────────────── */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <motion.section variants={ENTRADA} className="cajero-canje relative overflow-hidden rounded-3xl p-5 md:p-8 xl:col-span-8">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl" style={{ background: ORO, color: "#2A1700", boxShadow: "0 10px 30px rgba(212,168,39,0.35)" }}>
                <PiTicketFill size={24} />
              </span>
              <div>
                <h2 className="text-xl font-black text-white md:text-2xl">Canjear código de bono</h2>
                <p className="text-xs md:text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
                  Escribe el código que te presenta el cliente para verificarlo.
                </p>
              </div>
            </div>

            <form onSubmit={enviar} className="mt-6 flex gap-3">
              <input
                type="text"
                value={codigo}
                onChange={(e) => setCodigo(e.target.value.toUpperCase())}
                placeholder="CCM-2026-XXXXXX"
                aria-label="Código del bono"
                className="cajero-codigo-input min-w-0 flex-1 rounded-2xl px-4 py-4 text-center font-mono text-base font-bold tracking-[0.18em] text-white outline-none sm:text-xl"
                autoComplete="off"
                spellCheck={false}
              />
              <button
                type="submit"
                disabled={!codigo.trim()}
                aria-label="Buscar código"
                className="cajero-boton-oro flex w-14 flex-shrink-0 items-center justify-center rounded-2xl sm:w-auto sm:gap-2 sm:px-7"
              >
                <PiMagnifyingGlassBold size={20} /> <span className="hidden text-sm font-black sm:inline">Buscar</span>
              </button>
            </form>

            <button
              onClick={() => onIr("buscar-cedula")}
              className="mt-4 inline-flex items-center gap-2 text-left text-xs font-bold transition-colors hover:text-white"
              style={{ color: "#ECC84C" }}
            >
              <PiIdentificationCardFill size={15} className="flex-shrink-0" /> ¿El cliente no tiene el código? Búscalo por cédula
              <PiArrowRightBold size={12} className="flex-shrink-0" />
            </button>
          </motion.section>

          <LoQueEntregas premios={premios} className="xl:col-span-4 xl:self-start" />
        </div>

        {/* ── Protocolo | Reglas ───────────────────────────── */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Protocolo className="xl:col-span-8" />
          <Reglas className="xl:col-span-4" />
        </div>
      </motion.div>
    </MotionConfig>
  );
}
