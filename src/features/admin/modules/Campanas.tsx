import { useState, type ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiMegaphoneFill,
  PiTicketFill,
  PiGiftFill,
  PiSealCheckFill,
  PiCoinsFill,
  PiHourglassMediumFill,
  PiChartPieSliceFill,
  PiChartBarHorizontalFill,
  PiCalendarCheckFill,
  PiPercentBold,
  PiHashBold,
  PiSparkleFill,
  PiSnowflakeBold,
} from "react-icons/pi";
import { adminFetchPremios, type AdminPremio } from "@/shared/api/client";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { CASCADA, Conteo, ENTRADA, TituloTarjeta, pesos, pesosCompactos } from "../ui";
import fichardoBono from "@/imports/fichardo-navidad-mirage/fichardo-mirage-bono-web.png";
import fichardoBilletesMano from "@/imports/fichardo-navidad-mirage/fichardo-billetes-mano-web.png";

const TZ = "America/Bogota";
// Un color por premio, en el orden del catalogo: el mismo en la dona, las
// barras y la tarjeta del premio.
const COLORES = ["#ECC84C", "#8B5CE8", "#34D399", "#38BDF8", "#F472B6", "#FB923C"];

// timeZone fija a Colombia -- ver la misma nota en VistaGeneral.tsx.
function formatFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

const vigente = (p: AdminPremio) => p.activo && new Date(p.vigenciaHasta).getTime() > Date.now();

// ── Dona: probabilidad de cada premio en la ruleta ───────────────────────
function Dona({ partes }: { partes: { label: string; valor: number; color: string }[] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const total = partes.reduce((a, p) => a + p.valor, 0);
  const R = 70;
  const C = 2 * Math.PI * R;
  let acumulado = 0;
  const sel = activo !== null ? partes[activo] : null;

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative h-48 w-48 flex-shrink-0">
        <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
          <circle cx="90" cy="90" r={R} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="22" />
          {total > 0 &&
            partes.map((p, i) => {
              const largo = (p.valor / total) * C;
              const offset = -acumulado;
              acumulado += largo;
              return (
                <motion.circle
                  key={p.label}
                  cx="90"
                  cy="90"
                  r={R}
                  fill="none"
                  stroke={p.color}
                  strokeWidth={activo === i ? 26 : 22}
                  strokeDasharray={`${Math.max(0, largo - 2)} ${C}`}
                  strokeDashoffset={offset}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: activo === null || activo === i ? 1 : 0.35 }}
                  transition={{ duration: 0.5, delay: 0.2 + i * 0.1 }}
                  onMouseEnter={() => setActivo(i)}
                  onMouseLeave={() => setActivo(null)}
                  className="cursor-pointer"
                />
              );
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          {sel ? (
            <>
              <p className="text-3xl font-black tabular-nums" style={{ color: sel.color }}>{Math.round((sel.valor / total) * 100)}%</p>
              <p className="max-w-[90px] truncate text-[11px] font-bold text-white">{sel.label}</p>
            </>
          ) : (
            <>
              <PiTicketFill size={22} style={{ color: "#D4A827" }} />
              <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(237,232,252,0.5)" }}>Probabilidad</p>
            </>
          )}
        </div>
      </div>

      <ul className="w-full space-y-2">
        {partes.map((p, i) => (
          <li
            key={p.label}
            onMouseEnter={() => setActivo(i)}
            onMouseLeave={() => setActivo(null)}
            className="admin-subpanel flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition-colors"
            style={activo === i ? { borderColor: `${p.color}80` } : undefined}
          >
            <span className="flex min-w-0 items-center gap-2.5 text-sm font-semibold text-white">
              <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: p.color, boxShadow: `0 0 8px ${p.color}` }} />
              <span className="truncate">{p.label}</span>
            </span>
            <span className="flex-shrink-0 text-sm font-black tabular-nums" style={{ color: p.color }}>
              {total > 0 ? Math.round((p.valor / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ── Tarjeta de premio ─────────────────────────────────────────────────────
function TarjetaPremio({ p, color, probabilidad }: { p: AdminPremio; color: string; probabilidad: number | null }) {
  const activo = vigente(p);
  const tasa = p.entregados > 0 ? Math.round((p.canjeados / p.entregados) * 100) : 0;
  const estado = !p.activo ? { label: "Fuera de la ruleta", color: "#94A3B8" } : activo ? { label: "En la ruleta", color: "#34D399" } : { label: "Vencido", color: "#F87171" };

  return (
    <motion.article variants={ENTRADA} whileHover={{ y: -4 }} className="admin-campana relative overflow-hidden rounded-3xl" style={{ ["--color" as string]: color }}>
      <div className="relative flex items-center gap-4 p-5 pb-4">
        <div className="relative flex h-20 w-20 flex-shrink-0 items-center justify-center">
          <div className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${color}40, transparent 70%)` }} />
          <img src={fichardoBilletesMano} alt="" aria-hidden="true" className="relative h-full w-full object-contain" />
        </div>
        <div className="min-w-0 flex-1">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em]"
            style={{ color: estado.color, background: `${estado.color}17`, border: `1px solid ${estado.color}50` }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: estado.color }} />
            {estado.label}
          </span>
          <p className="mt-1.5 text-3xl font-black leading-none" style={{ color }}>{pesos(p.monto)}</p>
          <p className="mt-1 truncate text-sm font-bold text-white">{p.nombre}</p>
        </div>
      </div>

      {p.detalle && (
        <p className="px-5 text-[13px] leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>{p.detalle}</p>
      )}

      <div className="space-y-4 p-5">
        <div className="flex flex-wrap gap-2">
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] font-bold" style={{ color: "rgba(237,232,252,0.7)", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <PiHashBold size={11} /> {p.clave}
          </span>
          {probabilidad !== null && (
            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color, background: `${color}17`, border: `1px solid ${color}50` }}>
              <PiPercentBold size={11} /> {probabilidad}% de probabilidad
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color: "rgba(237,232,252,0.75)", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
            <PiCalendarCheckFill size={12} style={{ color: "#D4A827" }} /> Hasta {formatFecha(p.vigenciaHasta)}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Entregados", valor: p.entregados, color: "#fff" },
            { label: "Canjeados", valor: p.canjeados, color: "#34D399" },
            { label: "Sin cobrar", valor: Math.max(0, p.entregados - p.canjeados), color: "#FBBF24" },
          ].map((c) => (
            <div key={c.label} className="admin-subpanel rounded-xl px-2 py-2.5 text-center">
              <p className="text-xl font-black tabular-nums" style={{ color: c.color }}>
                <Conteo valor={c.valor} />
              </p>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.12em]" style={{ color: "rgba(237,232,252,0.45)" }}>{c.label}</p>
            </div>
          ))}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.5)" }}>Tasa de canje</span>
            <span className="font-black tabular-nums" style={{ color }}>{tasa}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: `linear-gradient(90deg, ${color}88, ${color})` }}
              initial={{ width: 0 }}
              animate={{ width: `${tasa}%` }}
              transition={{ duration: 1, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl px-3.5 py-2.5" style={{ background: "rgba(212,168,39,0.08)", border: "1px solid rgba(212,168,39,0.25)" }}>
          <span className="flex items-center gap-1.5 text-xs font-bold" style={{ color: "rgba(237,232,252,0.7)" }}>
            <PiCoinsFill size={14} style={{ color: "#D4A827" }} /> Entregado en caja
          </span>
          <span className="text-base font-black tabular-nums" style={{ color: "#ECC84C" }}>{pesos(p.canjeados * p.monto)}</span>
        </div>
      </div>
    </motion.article>
  );
}

// ── Modulo ────────────────────────────────────────────────────────────────
export default function Campanas() {
  const { data, loading, error } = useAdminFetch(adminFetchPremios);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const premios = [...data.premios].sort((a, b) => a.monto - b.monto);
  const enRuleta = premios.filter(vigente);
  const pesoTotal = enRuleta.reduce((a, p) => a + p.weight, 0);
  const probabilidad = (p: AdminPremio) => (vigente(p) && pesoTotal > 0 ? Math.round((p.weight / pesoTotal) * 100) : null);
  const colorDe = (p: AdminPremio) => COLORES[premios.indexOf(p) % COLORES.length];

  const entregados = premios.reduce((a, p) => a + p.entregados, 0);
  const canjeados = premios.reduce((a, p) => a + p.canjeados, 0);
  const dineroEntregado = premios.reduce((a, p) => a + p.canjeados * p.monto, 0);
  const dineroPendiente = premios.reduce((a, p) => a + Math.max(0, p.entregados - p.canjeados) * p.monto, 0);
  const finCampana = premios.reduce<string | null>((max, p) => (!max || p.vigenciaHasta > max ? p.vigenciaHasta : max), null);
  const campanaActiva = enRuleta.length > 0;
  const maxEntregados = Math.max(1, ...premios.map((p) => p.entregados));

  const kpis: { label: string; valor: ReactNode; nota: string; icon: ReactNode; acento: string; titulo?: string }[] = [
    { label: "Premios en la ruleta", valor: <Conteo valor={enRuleta.length} />, nota: `De ${premios.length} en el catálogo`, icon: <PiTicketFill size={18} />, acento: "212 168 39" },
    { label: "Bonos entregados", valor: <Conteo valor={entregados} />, nota: "Ganados en la ruleta", icon: <PiGiftFill size={18} />, acento: "139 92 232" },
    { label: "Bonos canjeados", valor: <Conteo valor={canjeados} />, nota: `${entregados ? Math.round((canjeados / entregados) * 100) : 0}% de los entregados`, icon: <PiSealCheckFill size={18} />, acento: "16 185 129" },
    {
      label: "Dinero entregado",
      valor: <Conteo valor={dineroEntregado} formato={pesosCompactos} />,
      nota: `${pesosCompactos(dineroPendiente)} aún sin cobrar`,
      icon: <PiCoinsFill size={18} />,
      acento: "236 200 76",
      titulo: pesos(dineroEntregado),
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Banner de la campaña ───────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-campana-banner relative overflow-hidden rounded-3xl">
          <div className="relative grid items-center gap-4 p-5 md:grid-cols-[1fr_auto] md:p-8">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em]" style={{ background: "linear-gradient(135deg, #F3D774, #D4A827)", color: "#2A1700" }}>
                  <PiMegaphoneFill size={12} /> Campaña
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={campanaActiva ? { color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.4)" } : { color: "#F87171", background: "rgba(248,113,113,0.12)", border: "1px solid rgba(248,113,113,0.4)" }}
                >
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: campanaActiva ? "#34D399" : "#F87171" }} />
                  {campanaActiva ? "Activa" : "Finalizada"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ color: "#F3E3A8", background: "rgba(8,7,24,0.5)", border: "1px solid rgba(212,168,39,0.3)" }}>
                  <PiSnowflakeBold size={12} /> Temporada navideña
                </span>
              </div>
              <h1 className="mt-4 text-3xl font-black text-white md:text-5xl" style={{ letterSpacing: "-0.02em" }}>
                Gira y{" "}
                <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Gana</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed md:text-[15px]" style={{ color: "rgba(237,232,252,0.75)" }}>
                Catálogo de premios de la ruleta de Centro Club Mirage: probabilidad de cada bono, cuántos se han entregado y cuántos ya se cobraron en caja.
              </p>
              {finCampana && (
                <p className="mt-4 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm" style={{ color: "rgba(237,232,252,0.8)", background: "rgba(8,7,24,0.55)", border: "1px solid rgba(212,168,39,0.3)" }}>
                  <PiHourglassMediumFill size={16} style={{ color: "#ECC84C" }} />
                  {campanaActiva ? "Vigente hasta el" : "Terminó el"} <strong className="text-white">{formatFecha(finCampana)}</strong>
                </p>
              )}
            </div>
            <motion.img
              src={fichardoBono}
              alt="Fichardo, mascota de Centro Club Mirage, con un bono"
              className="mx-auto hidden w-44 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] sm:block md:w-56 xl:w-64"
              animate={{ y: [0, -10, 0], rotate: [0, 2, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.section>

        {/* ── Indicadores ────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {kpis.map((k) => (
            <motion.div key={k.label} variants={ENTRADA} whileHover={{ y: -4 }} title={k.titulo} className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5" style={{ ["--acento" as string]: k.acento }}>
              <div className="flex items-start gap-3">
                <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{k.icon}</span>
                <div className="min-w-0">
                  <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px]" style={{ color: "rgba(237,232,252,0.5)" }}>{k.label}</p>
                  <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">{k.valor}</p>
                </div>
              </div>
              <p className="mt-2 truncate text-[11px] sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{k.nota}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Reparto de la ruleta | Rendimiento ─────────── */}
        {premios.length > 0 && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6">
              <TituloTarjeta icono={<PiChartPieSliceFill size={19} />} titulo="Reparto de la ruleta" sub="Probabilidad de que salga cada premio en un giro" />
              {enRuleta.length > 0 ? (
                <Dona partes={enRuleta.map((p) => ({ label: `${pesos(p.monto)} · ${p.nombre}`, valor: p.weight, color: colorDe(p) }))} />
              ) : (
                <p className="py-8 text-center text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>Ningún premio está en la ruleta ahora mismo.</p>
              )}
            </motion.section>

            <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6">
              <TituloTarjeta icono={<PiChartBarHorizontalFill size={19} />} titulo="Rendimiento por premio" sub="Bonos entregados frente a los ya cobrados en caja" />
              <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1.5 text-xs" style={{ color: "rgba(237,232,252,0.65)" }}>
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(237,232,252,0.35)" }} /> Entregados</span>
                <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: "#ECC84C" }} /> Canjeados</span>
              </div>
              <div className="space-y-4">
                {premios.map((p, i) => {
                  const color = colorDe(p);
                  return (
                    <div key={p.id}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-bold text-white">
                          <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: color }} />
                          <span className="truncate">{pesos(p.monto)} · {p.nombre}</span>
                        </span>
                        <span className="flex-shrink-0 text-xs tabular-nums" style={{ color: "rgba(237,232,252,0.55)" }}>
                          <strong style={{ color }}>{p.canjeados}</strong> / {p.entregados}
                        </span>
                      </div>
                      <div className="relative h-3 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.05)" }}>
                        <motion.div
                          className="absolute inset-y-0 left-0 rounded-full"
                          style={{ background: "rgba(237,232,252,0.18)" }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(p.entregados / maxEntregados) * 100}%` }}
                          transition={{ duration: 0.9, delay: 0.25 + i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                        />
                        <motion.div
                          className="absolute inset-y-0 left-0 rounded-full"
                          style={{ background: `linear-gradient(90deg, ${color}99, ${color})`, boxShadow: `0 0 12px ${color}66` }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(p.canjeados / maxEntregados) * 100}%` }}
                          transition={{ duration: 1, delay: 0.45 + i * 0.08, ease: [0.2, 0.8, 0.2, 1] }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.section>
          </div>
        )}

        {/* ── Premios del catalogo ───────────────────────── */}
        <div>
          <div className="mb-4 flex items-center gap-2.5">
            <PiSparkleFill size={16} style={{ color: "#D4A827" }} />
            <h2 className="text-lg font-black text-white">Premios del catálogo</h2>
            <span className="rounded-full px-2.5 py-0.5 text-[11px] font-black" style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}>{premios.length}</span>
          </div>
          {premios.length > 0 ? (
            <motion.div variants={CASCADA} className="grid grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {premios.map((p) => (
                <TarjetaPremio key={p.id} p={p} color={colorDe(p)} probabilidad={probabilidad(p)} />
              ))}
            </motion.div>
          ) : (
            <div className="admin-card flex flex-col items-center gap-2 rounded-3xl px-6 py-12 text-center">
              <PiTicketFill size={30} style={{ color: "rgba(212,168,39,0.6)" }} />
              <p className="text-sm font-semibold text-white">No hay premios configurados.</p>
            </div>
          )}
        </div>
      </motion.div>
    </MotionConfig>
  );
}
