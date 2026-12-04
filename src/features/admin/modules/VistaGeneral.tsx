import type { ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiUsersThreeFill,
  PiClockCountdownFill,
  PiSealCheckFill,
  PiProhibitFill,
  PiCoinsFill,
  PiTicketFill,
  PiCalendarDotsFill,
  PiMapPinFill,
  PiGiftFill,
  PiUserPlusFill,
  PiStorefrontFill,
  PiCrownSimpleFill,
  PiSparkleFill,
  PiChartPieSliceFill,
} from "react-icons/pi";
import { adminFetchVistaGeneral } from "@/shared/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { CASCADA, Conteo, ENTRADA, TituloTarjeta, pesos } from "../ui";
import fondoTragamonedas from "@/imports/img-casino/tragamonedas-modal.avif";
import fichardoNavideno from "@/imports/fichardo-navidad-mirage/fichardo-mirage-navideno-web.png";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

/** Color de acento de cada tarjeta, como triplete RGB para poder usarlo con
 *  distintas opacidades desde CSS (`rgb(var(--acento) / 0.2)`). */
const STATS: {
  key: "clientesRegistrados" | "bonosPendientes" | "bonosCanjeados" | "sinBono";
  label: string;
  nota: string;
  icon: ReactNode;
  acento: string;
}[] = [
  { key: "clientesRegistrados", label: "Clientes registrados", nota: "Cuentas creadas en la campaña", icon: <PiUsersThreeFill size={20} />, acento: "212 168 39" },
  { key: "bonosPendientes", label: "Bonos por canjear", nota: "Vigentes, aún sin pasar por caja", icon: <PiClockCountdownFill size={20} />, acento: "245 158 11" },
  { key: "bonosCanjeados", label: "Bonos canjeados", nota: "Redimidos en caja", icon: <PiSealCheckFill size={20} />, acento: "16 185 129" },
  { key: "sinBono", label: "Sin bono ganado", nota: "Registrados que aún no giran", icon: <PiProhibitFill size={20} />, acento: "139 92 232" },
];

const TIER_COLORES = ["#ECC84C", "#8B5CE8", "#10B981", "#3A7EF0", "#00C4D8"];

// timeZone fija: sin esto, la fecha se formatea con la zona horaria del
// navegador de quien mire la pantalla, no la de Colombia -- una vigencia que
// vence a las 23:59:59 hora Colombia puede leerse como el dia siguiente para
// alguien en una zona horaria mas adelantada.
function formatFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric", timeZone: "America/Bogota" });
}

export default function VistaGeneral() {
  const { data, loading, error } = useAdminFetch(adminFetchVistaGeneral);
  const { user } = useAuth();

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const { stats, valorTotalEntregado, repartoPorCasino, bonosPorPremio, ultimosRegistros, vigenciaProxima } = data;
  const totalReparto = repartoPorCasino.reduce((a, c) => a + c.count, 0);
  const totalBonos = bonosPorPremio.reduce((a, b) => a + b.count, 0);
  const maxTier = Math.max(1, ...bonosPorPremio.map((b) => b.count));
  const daysLeft = vigenciaProxima
    ? Math.max(0, Math.ceil((new Date(vigenciaProxima).getTime() - Date.now()) / 86400000))
    : null;
  const hoy = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });

  const resumenHero = [
    { label: "Valor entregado", valor: <Conteo valor={valorTotalEntregado} formato={pesos} />, icon: <PiCoinsFill size={14} /> },
    { label: "Bonos emitidos", valor: <Conteo valor={totalBonos} />, icon: <PiTicketFill size={14} /> },
    { label: "Premios por sede", valor: <Conteo valor={totalReparto} />, icon: <PiStorefrontFill size={14} /> },
    { label: "Días de vigencia", valor: daysLeft === null ? "—" : <Conteo valor={daysLeft} />, icon: <PiCalendarDotsFill size={14} /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Hero ─────────────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-hero relative overflow-hidden rounded-3xl">
          <img src={fondoTragamonedas} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
          <div className="admin-hero-velo absolute inset-0" />

          <div className="relative grid items-center gap-6 p-6 md:p-10 lg:grid-cols-[1fr_auto]">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.25em]"
                  style={{ background: "linear-gradient(135deg, #F3D774, #D4A827)", color: "#2A1700" }}
                >
                  Administración
                </span>
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
                  style={{ color: "#F3E3A8", background: "rgba(8,7,24,0.55)", border: "1px solid rgba(212,168,39,0.35)" }}
                >
                  <PiMapPinFill size={12} /> Ambas sedes
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-black text-white md:text-5xl" style={{ letterSpacing: "-0.02em" }}>
                Hola,{" "}
                <span
                  style={{
                    background: "linear-gradient(90deg, #D4A827 0%, #ECC84C 50%, #F3D774 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                  }}
                >
                  {user?.name ?? "Administrador"}
                </span>
              </h1>
              <p className="mt-1.5 text-sm capitalize" style={{ color: "rgba(237,232,252,0.6)" }}>{hoy}</p>
              <p className="mt-3 max-w-xl text-sm leading-relaxed md:text-[15px]" style={{ color: "rgba(237,232,252,0.85)" }}>
                Así va la campaña <strong className="text-white">Gira y Gana</strong> de Centro Club Mirage: registros, bonos
                entregados y canjes de cada sede.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
                {resumenHero.map((r) => (
                  <div key={r.label} className="admin-hero-dato rounded-2xl px-4 py-3">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(243,227,168,0.75)" }}>
                      {r.icon} {r.label}
                    </p>
                    <p className="mt-1.5 text-xl font-black tabular-nums text-white md:text-2xl">{r.valor}</p>
                  </div>
                ))}
              </div>
            </div>

            <motion.img
              src={fichardoNavideno}
              alt="Fichardo, mascota de Centro Club Mirage"
              className="mx-auto hidden w-48 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] sm:block lg:w-60 xl:w-72"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.section>

        {/* ── Indicadores ──────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {STATS.map((s) => (
            <motion.div
              key={s.key}
              variants={ENTRADA}
              whileHover={{ y: -4 }}
              className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5"
              style={{ ["--acento" as string]: s.acento }}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.16em] sm:text-[10.5px] sm:tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.5)" }}>
                  {s.label}
                </p>
                <span className="admin-stat-icono flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11">{s.icon}</span>
              </div>
              <p className="mt-2 text-3xl font-black tabular-nums text-white sm:text-4xl">
                <Conteo valor={stats[s.key]} />
              </p>
              <p className="mt-1.5 text-[11px] leading-snug sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{s.nota}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Bonos por premio | Vigencia + sedes ──────────── */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6 xl:col-span-7">
            <TituloTarjeta
              icono={<PiGiftFill size={19} />}
              titulo="Bonos por premio"
              sub="Cuántos bonos ha entregado la ruleta de cada valor"
              extra={
                <span
                  className="flex-shrink-0 rounded-full px-3 py-1 text-[11px] font-bold"
                  style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}
                >
                  {totalBonos.toLocaleString("es-CO")} en total
                </span>
              }
            />

            <div className="admin-subpanel grid items-center gap-6 rounded-2xl p-5 md:grid-cols-[auto_1fr] md:p-6">
              <div className="relative mx-auto flex flex-col items-center">
                <div
                  className="absolute inset-0 -z-0 rounded-full"
                  style={{ background: "radial-gradient(circle, rgba(236,200,76,0.28), transparent 65%)" }}
                />
                <img src={fichardoBilletes} alt="" aria-hidden="true" className="relative w-40 md:w-48" />
                <span
                  className="relative mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em]"
                  style={{ color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)" }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" /> Activo en la ruleta
                </span>
              </div>

              <div className="space-y-4">
                {bonosPorPremio.map((tier, i) => {
                  const color = TIER_COLORES[i % TIER_COLORES.length];
                  return (
                    <div key={tier.premio}>
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg"
                            style={{ color, background: `${color}1F`, border: `1px solid ${color}55` }}
                          >
                            <PiTicketFill size={15} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-white">{tier.premio}</span>
                            <span className="block text-[11px]" style={{ color: "rgba(237,232,252,0.4)" }}>{pesos(tier.monto)}</span>
                          </span>
                        </span>
                        <span className="text-lg font-black tabular-nums" style={{ color }}>
                          <Conteo valor={tier.count} />
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: `linear-gradient(90deg, ${color}99, ${color})` }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(tier.count / maxTier) * 100}%` }}
                          transition={{ duration: 1, delay: 0.3 + i * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                        />
                      </div>
                    </div>
                  );
                })}
                {bonosPorPremio.length === 0 && (
                  <p className="py-6 text-center text-sm" style={{ color: "rgba(237,232,252,0.4)" }}>
                    La ruleta aún no ha entregado bonos.
                  </p>
                )}
              </div>
            </div>
          </motion.section>

          <div className="space-y-6 xl:col-span-5">
            {/* Vigencia */}
            <motion.section variants={ENTRADA} className="admin-card relative overflow-hidden rounded-3xl p-5 md:p-6">
              <div
                className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full"
                style={{ background: "radial-gradient(circle, rgba(16,185,129,0.22), transparent 70%)" }}
              />
              <div className="relative flex items-center gap-4">
                <span
                  className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl"
                  style={{ color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)" }}
                >
                  <PiCalendarDotsFill size={26} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.5)" }}>
                    Vigencia de la promoción
                  </p>
                  {vigenciaProxima ? (
                    <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.75)" }}>
                      Hasta el <strong style={{ color: "#34D399" }}>{formatFecha(vigenciaProxima)}</strong>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>Sin vigencia activa configurada</p>
                  )}
                </div>
                {daysLeft !== null && (
                  <div className="text-right">
                    <p className="text-3xl font-black leading-none tabular-nums text-white">
                      <Conteo valor={daysLeft} />
                    </p>
                    <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: "rgba(237,232,252,0.45)" }}>
                      {daysLeft === 1 ? "día" : "días"}
                    </p>
                  </div>
                )}
              </div>
            </motion.section>

            {/* Reparto por sede */}
            <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6">
              <TituloTarjeta
                icono={<PiChartPieSliceFill size={19} />}
                titulo="Rendimiento por sede"
                sub="Premios generales entregados en cada casino"
              />
              <div className="space-y-3">
                {repartoPorCasino.map((c, i) => (
                  <div key={c.sede} className="admin-subpanel rounded-2xl p-4">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="admin-icono-dorado flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg">
                          <PiMapPinFill size={16} />
                        </span>
                        <span className="truncate text-sm font-black uppercase tracking-wide text-white">{c.sede}</span>
                      </span>
                      <span className="flex-shrink-0 text-right">
                        <span className="block text-xl font-black leading-none tabular-nums text-white">
                          <Conteo valor={c.count} />
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: "rgba(237,232,252,0.4)" }}>
                          premios
                        </span>
                      </span>
                    </div>
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: "linear-gradient(90deg, #B8891A, #ECC84C)" }}
                        initial={{ width: 0 }}
                        animate={{ width: `${c.pct}%` }}
                        transition={{ duration: 1, delay: 0.4 + i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    </div>
                    <p className="mt-1.5 text-right text-[11px]" style={{ color: "rgba(237,232,252,0.45)" }}>
                      {c.pct}% de los premios
                    </p>
                  </div>
                ))}
                {repartoPorCasino.length === 0 && (
                  <p className="py-4 text-center text-sm" style={{ color: "rgba(237,232,252,0.4)" }}>Sin premios entregados todavía.</p>
                )}
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-relaxed" style={{ color: "rgba(237,232,252,0.4)" }}>
                <PiSparkleFill size={12} className="mt-0.5 flex-shrink-0" style={{ color: "#D4A827" }} />
                El sistema favorece a la sede más atrasada en cada giro para tender al 50% cada una.
              </p>
            </motion.section>
          </div>
        </div>

        {/* ── Últimos registros ────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6">
          <TituloTarjeta
            icono={<PiUserPlusFill size={19} />}
            titulo="Últimos registros"
            sub="Las cuentas más recientes y el bono que ganaron"
          />
          {ultimosRegistros.length > 0 ? (
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {ultimosRegistros.map((r, i) => (
                <motion.li
                  key={`${r.nombre}-${r.fecha}-${i}`}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.5 + i * 0.05 }}
                  className="admin-subpanel flex items-center gap-3 rounded-2xl px-4 py-3"
                >
                  <span
                    className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-sm font-black"
                    style={{ color: "#F3E3A8", background: "rgba(139,92,232,0.2)", border: "1px solid rgba(139,92,232,0.35)" }}
                  >
                    {r.nombre.trim()[0]?.toUpperCase() ?? "?"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-white">{r.nombre}</span>
                    <span className="block text-xs" style={{ color: "rgba(237,232,252,0.4)" }}>{formatFecha(r.fecha)}</span>
                  </span>
                  {r.bono ? (
                    <span
                      className="inline-flex flex-shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-black"
                      style={{ background: "rgba(212,168,39,0.12)", color: "#ECC84C", border: "1px solid rgba(212,168,39,0.35)" }}
                    >
                      <PiCrownSimpleFill size={12} /> {pesos(r.bono.monto)}
                    </span>
                  ) : (
                    <span
                      className="flex-shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                      style={{ background: "rgba(100,116,139,0.12)", color: "#94A3B8", border: "1px solid rgba(100,116,139,0.25)" }}
                    >
                      Sin bono
                    </span>
                  )}
                </motion.li>
              ))}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm" style={{ color: "rgba(237,232,252,0.4)" }}>Sin registros todavía.</p>
          )}
        </motion.section>
      </motion.div>
    </MotionConfig>
  );
}
