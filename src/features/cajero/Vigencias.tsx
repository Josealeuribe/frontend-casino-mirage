import { useEffect, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiTicketFill,
  PiCalendarCheckFill,
  PiCalendarXFill,
  PiHourglassHighFill,
  PiLockSimpleFill,
  PiWarningCircleFill,
  PiSpinnerGapBold,
  PiClockFill,
  PiInfoFill,
} from "react-icons/pi";
import { ApiError, cajeroFetchVigencias, fetchVigenciaPromocion, type VigenciaPremio } from "@/shared/api/client";
import { CASCADA, Conteo, ENTRADA, pesos } from "@/features/admin/ui";
import fichardoProximamente from "@/imports/fichardo-navidad-mirage/fichardo-mirage-proximamente-web.png";
import { ORO } from "./piezas";

const ZONA = "America/Bogota";

function fechaLarga(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: ZONA });
}
function diasHasta(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

type Estado = "vigente" | "por-vencer" | "vencido";
const ESTADOS: Record<Estado, { label: string; color: string; acento: string; nota: string }> = {
  vigente: { label: "Vigente", color: "#34D399", acento: "16 185 129", nota: "Puedes canjearlo con normalidad." },
  "por-vencer": { label: "Por vencer", color: "#FBBF24", acento: "245 158 11", nota: "Vence en menos de una semana: avísale al cliente." },
  vencido: { label: "Vencido", color: "#F87171", acento: "248 113 113", nota: "Ya no se puede canjear." },
};
function estadoDe(dias: number): Estado {
  if (dias <= 0) return "vencido";
  if (dias <= 7) return "por-vencer";
  return "vigente";
}

// Vista de solo lectura: a diferencia de Vigencias del panel admin (que
// permite editar fechas), /cajero/vigencias solo deja consultar.
export default function Vigencias() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [premios, setPremios] = useState<VigenciaPremio[]>([]);
  const [promo, setPromo] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    cajeroFetchVigencias()
      .then((r) => vivo && setPremios([...r.premios].sort((a, b) => +new Date(a.vigenciaHasta) - +new Date(b.vigenciaHasta))))
      .catch((err) => vivo && setError(err instanceof ApiError ? err.message : "No se pudieron cargar las vigencias."))
      .finally(() => vivo && setLoading(false));
    fetchVigenciaPromocion().then((r) => vivo && setPromo(r.vigenciaHasta)).catch(() => {});
    return () => { vivo = false; };
  }, []);

  const diasPromo = promo ? Math.max(0, diasHasta(promo)) : null;
  const abierta = diasPromo !== null && diasPromo > 0;

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        <motion.div variants={ENTRADA}>
          <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>Vigencias</h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            Hasta cuándo se puede canjear cada bono, del más próximo a vencer al más lejano.
          </p>
        </motion.div>

        {/* ── Vigencia general de la promoción ────────────── */}
        <motion.section variants={ENTRADA} className="cajero-canje relative overflow-hidden rounded-3xl">
          <div className="relative grid items-center gap-6 p-6 md:grid-cols-[1fr_auto] md:p-8">
            <div className="min-w-0">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.2em]"
                style={
                  abierta || diasPromo === null
                    ? { color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(52,211,153,0.4)" }
                    : { color: "#F87171", background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.4)" }
                }
              >
                {abierta || diasPromo === null ? <PiCalendarCheckFill size={12} /> : <PiCalendarXFill size={12} />}
                {diasPromo === null ? "Promoción Gira y Gana" : abierta ? "Canje abierto" : "Canje cerrado"}
              </span>
              <h2 className="mt-3 text-xl font-black text-white md:text-2xl">Vigencia de la promoción</h2>
              <p className="mt-1 text-sm capitalize" style={{ color: "rgba(237,232,252,0.6)" }}>
                {promo ? `Hasta el ${fechaLarga(promo)}, 11:59 p. m.` : "Consultando la fecha…"}
              </p>
              <div className="mt-5 flex flex-wrap items-end gap-4">
                <div>
                  <p className="text-5xl font-black leading-none tabular-nums md:text-6xl" style={{ color: abierta ? "#ECC84C" : "#F87171" }}>
                    {diasPromo === null ? "—" : <Conteo valor={diasPromo} />}
                  </p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(237,232,252,0.5)" }}>
                    {diasPromo === 1 ? "día restante" : "días restantes"}
                  </p>
                </div>
                <p className="flex max-w-sm items-start gap-2 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.55)" }}>
                  <PiInfoFill size={14} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
                  Además de la fecha general, cada bono tiene su propia vigencia. Revísala abajo antes de entregar.
                </p>
              </div>
            </div>
            <motion.img
              src={fichardoProximamente}
              alt=""
              aria-hidden="true"
              className="mx-auto hidden w-36 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] sm:block md:w-44"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.section>

        {/* ── Bonos ───────────────────────────────────────── */}
        {error ? (
          <p className="flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm" style={{ background: "rgba(248,113,113,0.08)", color: "#FCA5A5", border: "1px solid rgba(248,113,113,0.3)" }}>
            <PiWarningCircleFill size={18} className="mt-px flex-shrink-0" /> {error}
          </p>
        ) : loading ? (
          <div className="admin-card flex items-center justify-center gap-2 rounded-3xl p-12 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            <PiSpinnerGapBold size={18} className="animate-spin" style={{ color: "#D4A827" }} /> Cargando vigencias…
          </div>
        ) : premios.length === 0 ? (
          <div className="admin-card rounded-3xl p-12 text-center text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            No hay bonos con vigencia configurada.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {premios.map((p) => {
              const dias = diasHasta(p.vigenciaHasta);
              const estado = estadoDe(dias);
              const e = ESTADOS[estado];
              return (
                <motion.article key={p.clave} variants={ENTRADA} className="admin-premio relative overflow-hidden rounded-3xl" style={{ ["--acento" as string]: e.acento }}>
                  <div className="relative flex items-start gap-4 p-5 sm:p-6">
                    <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl" style={{ background: ORO, color: "#2A1700", boxShadow: "0 10px 24px -12px rgba(212,168,39,0.8)" }}>
                      <PiTicketFill size={28} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.16em]"
                        style={{ color: e.color, background: `${e.color}17`, border: `1px solid ${e.color}50` }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.color, boxShadow: `0 0 6px ${e.color}` }} />
                        {e.label}
                      </span>
                      <h3 className="mt-1.5 truncate text-lg font-black text-white">{p.nombre}</h3>
                      <p className="text-2xl font-black" style={{ color: "#ECC84C" }}>{pesos(p.monto)}</p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-4xl font-black leading-none tabular-nums" style={{ color: estado === "vigente" ? "#fff" : e.color }}>
                        <Conteo valor={Math.max(0, dias)} />
                      </p>
                      <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.45)" }}>
                        {dias === 1 ? "día" : "días"}
                      </p>
                    </div>
                  </div>

                  <div className="admin-premio-corte" aria-hidden="true" />

                  <div className="space-y-3 p-5 pt-4 sm:p-6 sm:pt-5">
                    <div className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: `rgb(${e.acento} / 0.08)`, border: `1px solid rgb(${e.acento} / 0.25)` }}>
                      <PiCalendarCheckFill size={18} style={{ color: e.color }} className="flex-shrink-0" />
                      <p className="min-w-0 text-[13px]" style={{ color: "rgba(237,232,252,0.75)" }}>
                        {estado === "vencido" ? "Venció el " : "Hasta el "}
                        <strong className="capitalize text-white">{fechaLarga(p.vigenciaHasta)}</strong>
                      </p>
                    </div>
                    <p className="flex items-center gap-2 text-xs" style={{ color: "rgba(237,232,252,0.55)" }}>
                      <PiClockFill size={13} style={{ color: e.color }} className="flex-shrink-0" /> {e.nota}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* ── Nota ────────────────────────────────────────── */}
        <motion.div
          variants={ENTRADA}
          className="flex items-start gap-3 rounded-2xl p-4 text-[13px] leading-relaxed"
          style={{ background: "linear-gradient(160deg, rgba(212,168,39,0.12), rgba(212,168,39,0.03))", border: "1px solid rgba(212,168,39,0.3)", color: "rgba(243,227,168,0.85)" }}
        >
          <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl" style={{ color: "#ECC84C", background: "rgba(212,168,39,0.12)" }}>
            <PiLockSimpleFill size={17} />
          </span>
          <p>
            <strong className="text-white">Solo consulta.</strong> Las fechas de vigencia las define el administrador. Si un cliente llega con un bono
            vencido, el sistema no te dejará confirmarlo.
            <PiHourglassHighFill size={13} className="ml-1 inline" style={{ color: "#ECC84C" }} />
          </p>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
}
