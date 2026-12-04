import { useState, type ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiChartLineUpFill,
  PiUsersThreeFill,
  PiSealCheckFill,
  PiClockCountdownFill,
  PiWalletFill,
  PiArrowsClockwiseBold,
  PiTimerFill,
  PiPulseBold,
  PiFunnelFill,
  PiGiftFill,
  PiStorefrontFill,
  PiClockFill,
  PiMapPinFill,
  PiTableBold,
  PiWarningCircleFill,
  PiHourglassSimpleHighFill,
} from "react-icons/pi";
import { adminFetchDashboard, type DashboardResult } from "@/shared/api/client";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { BotonVista, CASCADA, Conteo, ENTRADA, TituloTarjeta, pesos, pesosCompactos } from "../ui";

type Completo = DashboardResult & Required<Pick<DashboardResult, "totales" | "ultimos30" | "diario" | "horas" | "porSedeTotal">>;

const COLOR = {
  registros: "#38BDF8",
  giros: "#8B5CE8",
  canjes: "#ECC84C",
};

const SERIES = [
  { key: "registros" as const, label: "Registros", color: COLOR.registros },
  { key: "giros" as const, label: "Giros de ruleta", color: COLOR.giros },
  { key: "canjes" as const, label: "Bonos redimidos", color: COLOR.canjes },
];

/** 6 p. m., 10 a. m.: como se lee la hora en Colombia. */
function hora12(h: number) {
  const sufijo = h < 12 ? "a. m." : "p. m.";
  const n = h % 12 === 0 ? 12 : h % 12;
  return `${n} ${sufijo}`;
}

function demora(min: number | null) {
  if (min === null) return { valor: "—", unidad: "" };
  if (min < 60) return { valor: String(min), unidad: "min" };
  if (min < 1440) return { valor: (min / 60).toLocaleString("es-CO", { maximumFractionDigits: 1 }), unidad: "h" };
  return { valor: (min / 1440).toLocaleString("es-CO", { maximumFractionDigits: 1 }), unidad: "días" };
}

/** Tope "redondo" del eje Y y su paso, para 4 divisiones. */
function ejeY(max: number) {
  if (max <= 4) return { tope: 4, paso: 1 };
  const bruto = max / 4;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto) ?? 10 * mag;
  return { tope: Math.ceil(max / paso) * paso, paso };
}

// ── Tabla con el estilo del panel ─────────────────────────────────────────
// En escritorio es una tabla. En celular (< sm) cada fila se vuelve un
// recuadro: la primera columna es el titulo y el resto pares etiqueta/valor,
// asi nada obliga a desplazarse de lado.
function Tabla({
  columnas,
  filas,
  alto,
  movilColumnas = 1,
}: {
  columnas: { titulo: string; alinear?: "right" }[];
  filas: ReactNode[][];
  alto?: number;
  movilColumnas?: 1 | 2;
}) {
  return (
    <>
      <div className="admin-tabla-caja hidden overflow-y-auto rounded-2xl sm:block" style={alto ? { maxHeight: alto } : undefined}>
        <table className="admin-tabla w-full text-sm">
          <thead>
            <tr>
              {columnas.map((c) => (
                <th key={c.titulo} className={c.alinear === "right" ? "text-right" : "text-left"}>
                  {c.titulo}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((fila, i) => (
              <tr key={i}>
                {fila.map((celda, j) => (
                  <td key={j} className={columnas[j]?.alinear === "right" ? "text-right tabular-nums" : ""}>
                    {celda}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul
        className={`grid gap-2.5 overflow-y-auto sm:hidden ${movilColumnas === 2 ? "grid-cols-2" : "grid-cols-1"}`}
        style={alto ? { maxHeight: alto + 120 } : undefined}
      >
        {filas.map((fila, i) => (
          <li key={i} className="admin-subpanel rounded-xl p-3">
            <div className="mb-2 truncate text-[13px]">{fila[0]}</div>
            <dl className="space-y-1">
              {fila.slice(1).map((celda, j) => (
                <div key={j} className="flex items-center justify-between gap-2 text-xs">
                  <dt className="truncate text-[10px] font-bold uppercase tracking-wider" style={{ color: "rgba(237,232,252,0.45)" }}>
                    {columnas[j + 1]?.titulo}
                  </dt>
                  <dd className="tabular-nums">{celda}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Leyenda({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1.5">
      {items.map((s) => (
        <span key={s.label} className="inline-flex items-center gap-2 text-xs font-medium" style={{ color: "rgba(237,232,252,0.65)" }}>
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color, boxShadow: `0 0 8px ${s.color}` }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

// ── Grafica de lineas: actividad de los ultimos 30 dias ──────────────────
function GraficaActividad({ diario }: { diario: Completo["diario"] }) {
  const [activo, setActivo] = useState<number | null>(null);
  const n = diario.length;
  const max = Math.max(1, ...diario.flatMap((d) => [d.registros, d.giros, d.canjes]));
  const { tope, paso } = ejeY(max);
  const W = 1000;
  const H = 300;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => H - (v / tope) * H;
  const marcas = Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => tope - i * paso);

  return (
    <div>
      <div className="flex gap-3">
        {/* Eje Y */}
        <div className="relative w-8 flex-shrink-0 text-right text-[10px] tabular-nums" style={{ color: "rgba(237,232,252,0.4)", height: 260 }}>
          {marcas.map((m) => (
            <span key={m} className="absolute right-0 -translate-y-1/2" style={{ top: `${(1 - m / tope) * 100}%` }}>
              {m.toLocaleString("es-CO")}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1" style={{ height: 260 }} onMouseLeave={() => setActivo(null)}>
          {/* Guias horizontales */}
          {marcas.map((m) => (
            <div
              key={m}
              className="absolute left-0 right-0 border-t border-dashed"
              style={{ top: `${(1 - m / tope) * 100}%`, borderColor: "rgba(255,255,255,0.07)" }}
            />
          ))}

          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <defs>
              {SERIES.map((s) => (
                <linearGradient key={s.key} id={`dash-area-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={s.color} stopOpacity="0" />
                </linearGradient>
              ))}
            </defs>
            {SERIES.map((s, si) => {
              const puntos = diario.map((d, i) => `${x(i)},${y(d[s.key])}`).join(" ");
              return (
                <g key={s.key}>
                  <motion.polygon
                    points={`0,${H} ${puntos} ${W},${H}`}
                    fill={`url(#dash-area-${s.key})`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.8, delay: 0.4 + si * 0.15 }}
                  />
                  <motion.polyline
                    points={puntos}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={2.25}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 1.3, delay: 0.2 + si * 0.15, ease: [0.2, 0.8, 0.2, 1] }}
                  />
                </g>
              );
            })}
          </svg>

          {/* Puntos del dia senalado (en HTML para que no se deformen) */}
          {activo !== null &&
            SERIES.map((s) => (
              <span
                key={s.key}
                className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                style={{
                  left: `${(x(activo) / W) * 100}%`,
                  top: `${(y(diario[activo][s.key]) / H) * 100}%`,
                  background: "#0C0924",
                  borderColor: s.color,
                }}
              />
            ))}

          {/* Zonas de cursor: una por dia */}
          <div className="absolute inset-0 flex">
            {diario.map((d, i) => (
              <div key={d.fecha} className="relative h-full flex-1" onMouseEnter={() => setActivo(i)} onClick={() => setActivo(i)}>
                {activo === i && <div className="absolute inset-y-0 left-1/2 w-px" style={{ background: "rgba(236,200,76,0.45)" }} />}
              </div>
            ))}
          </div>

          {/* Tooltip */}
          {activo !== null && (
            <div
              className="admin-tooltip pointer-events-none absolute top-2 z-10 w-44 rounded-xl px-3 py-2.5"
              style={
                activo > n / 2
                  ? { right: `${100 - (x(activo) / W) * 100}%`, marginRight: 12 }
                  : { left: `${(x(activo) / W) * 100}%`, marginLeft: 12 }
              }
            >
              <p className="mb-1.5 text-xs font-black text-white">{diario[activo].etiqueta}</p>
              {SERIES.map((s) => (
                <p key={s.key} className="flex items-center justify-between gap-2 text-[11px]" style={{ color: "rgba(237,232,252,0.7)" }}>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    {s.label}
                  </span>
                  <span className="font-black tabular-nums text-white">{diario[activo][s.key]}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Eje X: una etiqueta cada 4 dias para que no se encimen */}
      <div className="ml-11 mt-2 flex text-[10px]" style={{ color: "rgba(237,232,252,0.4)" }}>
        {diario.map((d, i) => (
          <span key={d.fecha} className="flex-1 whitespace-nowrap text-center">
            {i % 4 === 0 || i === n - 1 ? <span className="hidden sm:inline">{d.etiqueta}</span> : null}
            {i % 7 === 0 || i === n - 1 ? <span className="sm:hidden">{d.etiqueta.split(" ")[0]}</span> : null}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Barras por hora del dia ───────────────────────────────────────────────
function GraficaHoras({ horas }: { horas: Completo["horas"] }) {
  const max = Math.max(1, ...horas.map((h) => h.canjes));
  const pico = horas.reduce((a, b) => (b.canjes > a.canjes ? b : a), horas[0]);
  return (
    <div>
      <div className="flex items-end gap-[3px] sm:gap-1.5" style={{ height: 200 }}>
        {horas.map((h, i) => {
          const esPico = h.canjes > 0 && h.hora === pico.hora;
          return (
            <div key={h.hora} className="group relative flex h-full flex-1 flex-col justify-end">
              <span
                className="admin-tooltip pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg px-2 py-1 text-[10px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                {hora12(h.hora)} · {h.canjes} canje{h.canjes === 1 ? "" : "s"}
              </span>
              <motion.div
                className="w-full rounded-t-md"
                style={{
                  background: esPico ? "linear-gradient(180deg, #F3D774, #D4A827)" : "linear-gradient(180deg, rgba(139,92,232,0.95), rgba(139,92,232,0.35))",
                  boxShadow: esPico ? "0 0 18px rgba(236,200,76,0.45)" : undefined,
                  minHeight: 3,
                }}
                initial={{ height: 0 }}
                animate={{ height: `${(h.canjes / max) * 100}%` }}
                transition={{ duration: 0.8, delay: 0.3 + i * 0.02, ease: [0.2, 0.8, 0.2, 1] }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex text-[10px]" style={{ color: "rgba(237,232,252,0.4)" }}>
        {horas.map((h) => (
          <span key={h.hora} className="flex-1 whitespace-nowrap text-center">
            {h.hora % 6 === 0 ? hora12(h.hora) : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error } = useAdminFetch(adminFetchDashboard);
  const [tablaActividad, setTablaActividad] = useState(false);
  const [tablaHoras, setTablaHoras] = useState(false);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  if (!data.totales || !data.diario || !data.horas || !data.porSedeTotal || !data.ultimos30) {
    return (
      <div className="admin-card flex items-start gap-3 rounded-2xl p-5 text-sm" style={{ color: "rgba(237,232,252,0.75)" }}>
        <PiWarningCircleFill size={20} className="flex-shrink-0" style={{ color: "#ECC84C" }} />
        El servidor aún no envía los datos ampliados del dashboard. Actualiza la API para ver esta vista.
      </div>
    );
  }

  const d = data as Completo;
  const { totales, ultimos30, diario, horas, porSedeTotal, kpisHoy } = d;
  const sinBono = Math.max(0, totales.clientes - totales.conBono);
  const tasaReclamo = totales.conBono > 0 ? Math.round((totales.reclamados / totales.conBono) * 100) : 0;
  const pico = horas.reduce((a, b) => (b.canjes > a.canjes ? b : a), horas[0]);
  const t = demora(totales.demoraMedianaMin);
  const maxSede = Math.max(1, ...porSedeTotal.map((s) => s.canjes));
  const totalCanjesSede = porSedeTotal.reduce((a, s) => a + s.canjes, 0);

  const kpis: { label: string; valor: ReactNode; nota: string; icon: ReactNode; acento: string; titulo?: string }[] = [
    { label: "Clientes", valor: <Conteo valor={totales.clientes} />, nota: `${sinBono} sin bono ganado`, icon: <PiUsersThreeFill size={18} />, acento: "212 168 39" },
    { label: "Bonos reclamados", valor: <Conteo valor={totales.reclamados} />, nota: "Un bono por persona", icon: <PiSealCheckFill size={18} />, acento: "16 185 129" },
    { label: "Por reclamar", valor: <Conteo valor={totales.porReclamar} />, nota: "Bonos vigentes sin cobrar", icon: <PiClockCountdownFill size={18} />, acento: "245 158 11" },
    {
      label: "Dinero entregado",
      valor: <Conteo valor={totales.dineroEntregado} formato={pesosCompactos} />,
      nota: "Suma de bonos redimidos",
      icon: <PiWalletFill size={18} />,
      acento: "236 200 76",
      titulo: pesos(totales.dineroEntregado),
    },
    { label: "Giros hoy", valor: <Conteo valor={kpisHoy.girosHoy} />, nota: `${kpisHoy.canjesHoy} canje${kpisHoy.canjesHoy === 1 ? "" : "s"} en caja hoy`, icon: <PiArrowsClockwiseBold size={18} />, acento: "139 92 232" },
    {
      label: "Demora típica",
      valor: (
        <>
          {t.valor} <span className="text-xl">{t.unidad}</span>
        </>
      ),
      nota: "Del giro al cobro (mediana)",
      icon: <PiTimerFill size={18} />,
      acento: "56 189 248",
    },
  ];

  const embudo = [
    { label: "Clientes registrados", valor: totales.clientes, icon: <PiUsersThreeFill size={14} /> },
    { label: "Ganaron un bono en la ruleta", valor: totales.conBono, icon: <PiGiftFill size={14} /> },
    { label: "Reclamaron su bono en caja", valor: totales.reclamados, icon: <PiSealCheckFill size={14} /> },
    { label: "Bonos vencidos sin cobrar", valor: totales.vencidos, icon: <PiHourglassSimpleHighFill size={14} /> },
  ];

  const resumen30 = [
    { label: "Registros · 30 días", valor: ultimos30.registros, color: COLOR.registros },
    { label: "Giros · 30 días", valor: ultimos30.giros, color: COLOR.giros },
    { label: "Canjes · 30 días", valor: ultimos30.canjes, color: COLOR.canjes },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Encabezado ─────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-encabezado relative overflow-hidden rounded-3xl p-5 md:p-7">
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <span
                className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl"
                style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 30px -10px rgba(212,168,39,0.7)" }}
              >
                <PiChartLineUpFill size={28} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Administración</p>
                <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
                  <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                    Dashboard
                  </span>{" "}
                  de la campaña
                </h1>
                <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>
                  Ritmo de registros, giros y canjes de Gira y Gana en nuestras sedes.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2.5 lg:w-auto">
              {resumen30.map((r) => (
                <div key={r.label} className="admin-subpanel min-w-0 rounded-xl px-3 py-2.5 lg:min-w-[130px]">
                  <p className="flex items-center gap-1.5 truncate text-[9.5px] font-bold uppercase tracking-[0.12em]" style={{ color: "rgba(237,232,252,0.5)" }}>
                    <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: r.color }} />
                    {r.label}
                  </p>
                  <p className="mt-1 text-xl font-black tabular-nums text-white sm:text-2xl">
                    <Conteo valor={r.valor} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* ── KPIs ───────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
          {kpis.map((k) => (
            <motion.div
              key={k.label}
              variants={ENTRADA}
              whileHover={{ y: -4 }}
              title={k.titulo}
              className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5"
              style={{ ["--acento" as string]: k.acento }}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px] sm:tracking-[0.18em]" style={{ color: "rgba(237,232,252,0.5)" }}>{k.label}</p>
                <span className="admin-stat-icono flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl sm:h-10 sm:w-10">{k.icon}</span>
              </div>
              <p className="mt-2 text-2xl font-black tabular-nums text-white sm:text-3xl">{k.valor}</p>
              <p className="mt-1 text-[11px] leading-snug sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{k.nota}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Actividad diaria | Embudo ──────────────────── */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <motion.section variants={ENTRADA} className="admin-card min-w-0 rounded-3xl p-5 md:p-6 xl:col-span-8">
            <TituloTarjeta
              icono={<PiPulseBold size={19} />}
              titulo="Actividad diaria"
              sub="Registros, giros y canjes de los últimos 30 días · pasa el cursor para ver cada día"
              extra={<BotonVista tabla={tablaActividad} onToggle={() => setTablaActividad((v) => !v)} icono={<PiTableBold size={13} />} />}
            />
            {tablaActividad ? (
              <Tabla
                alto={330}
                movilColumnas={2}
                columnas={[{ titulo: "Día" }, { titulo: "Registros", alinear: "right" }, { titulo: "Giros", alinear: "right" }, { titulo: "Canjes", alinear: "right" }]}
                filas={[...diario].reverse().map((dia) => [
                  <span className="font-semibold text-white">{dia.etiqueta}</span>,
                  <span style={{ color: COLOR.registros }}>{dia.registros}</span>,
                  <span style={{ color: "#B9A0F5" }}>{dia.giros}</span>,
                  <span className="font-bold" style={{ color: COLOR.canjes }}>{dia.canjes}</span>,
                ])}
              />
            ) : (
              <>
                <Leyenda items={SERIES} />
                <GraficaActividad diario={diario} />
              </>
            )}
          </motion.section>

          <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6 xl:col-span-4">
            <TituloTarjeta icono={<PiFunnelFill size={19} />} titulo="Embudo de la campaña" sub="Cuántos clientes avanzan en cada paso" />
            <div className="space-y-4">
              {embudo.map((e, i) => {
                const pct = totales.clientes > 0 ? Math.round((e.valor / totales.clientes) * 100) : 0;
                const ultimo = i === embudo.length - 1;
                return (
                  <div key={e.label}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-white">
                        <span style={{ color: ultimo ? "#F87171" : "#ECC84C" }}>{e.icon}</span>
                        {e.label}
                      </span>
                      <span className="flex-shrink-0 tabular-nums" style={{ color: "rgba(237,232,252,0.55)" }}>
                        <strong className="text-white">{e.valor}</strong> · {pct}%
                      </span>
                    </div>
                    <div className="h-7 w-full overflow-hidden rounded-lg" style={{ background: "rgba(255,255,255,0.05)" }}>
                      <motion.div
                        className="h-full rounded-lg"
                        style={{
                          background: ultimo
                            ? "linear-gradient(90deg, rgba(248,113,113,0.35), rgba(248,113,113,0.7))"
                            : "linear-gradient(90deg, #8A6A12, #D4A827 70%, #ECC84C)",
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 1, delay: 0.35 + i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="admin-subpanel relative mt-6 overflow-hidden rounded-2xl p-4">
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full" style={{ background: "radial-gradient(circle, rgba(236,200,76,0.22), transparent 70%)" }} />
              <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.5)" }}>Tasa de reclamo</p>
              <p className="mt-1 text-4xl font-black tabular-nums" style={{ color: "#ECC84C" }}>
                <Conteo valor={tasaReclamo} />%
              </p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>
                {totales.reclamados} de {totales.conBono} bonos entregados ya pasaron por caja.
              </p>
            </div>
          </motion.section>
        </div>

        {/* ── Horas pico | Canjes por sede ───────────────── */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <motion.section variants={ENTRADA} className="admin-card min-w-0 rounded-3xl p-5 md:p-6 xl:col-span-7">
            <TituloTarjeta
              icono={<PiClockFill size={19} />}
              titulo="Horas pico en caja"
              sub={
                pico && pico.canjes > 0 ? (
                  <>La hora con más canjes es <strong style={{ color: "#ECC84C" }}>{hora12(pico.hora)}</strong> · hora de Colombia</>
                ) : (
                  "Aún no hay canjes para calcular la hora pico"
                )
              }
              extra={<BotonVista tabla={tablaHoras} onToggle={() => setTablaHoras((v) => !v)} icono={<PiTableBold size={13} />} />}
            />
            {tablaHoras ? (
              <Tabla
                alto={280}
                movilColumnas={2}
                columnas={[{ titulo: "Hora" }, { titulo: "Canjes", alinear: "right" }, { titulo: "% del total", alinear: "right" }]}
                filas={horas
                  .filter((h) => h.canjes > 0)
                  .sort((a, b) => b.canjes - a.canjes)
                  .map((h) => [
                    <span className="font-semibold text-white">{hora12(h.hora)} – {hora12((h.hora + 1) % 24)}</span>,
                    <span className="font-bold" style={{ color: "#ECC84C" }}>{h.canjes}</span>,
                    <span>{totales.reclamados > 0 ? Math.round((h.canjes / totales.reclamados) * 100) : 0}%</span>,
                  ])}
              />
            ) : (
              <>
                <Leyenda items={[{ label: "Canjes por hora", color: "#8B5CE8" }, { label: "Hora pico", color: "#ECC84C" }]} />
                <GraficaHoras horas={horas} />
              </>
            )}
          </motion.section>

          <motion.section variants={ENTRADA} className="admin-card min-w-0 rounded-3xl p-5 md:p-6 xl:col-span-5">
            <TituloTarjeta icono={<PiStorefrontFill size={19} />} titulo="Canjes por sede" sub="Bonos redimidos y pendientes en cada caja" />
            <div className="space-y-3">
              {porSedeTotal.map((s, i) => (
                <div key={s.sede} className="admin-subpanel rounded-2xl p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="admin-icono-dorado flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg">
                        <PiMapPinFill size={15} />
                      </span>
                      <span className="truncate text-sm font-black uppercase tracking-wide text-white">{s.sede}</span>
                    </span>
                    <span className="flex-shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}>
                      {totalCanjesSede > 0 ? Math.round((s.canjes / totalCanjesSede) * 100) : 0}% de los canjes
                    </span>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: "linear-gradient(90deg, #B8891A, #ECC84C)" }}
                      initial={{ width: 0 }}
                      animate={{ width: `${(s.canjes / maxSede) * 100}%` }}
                      transition={{ duration: 1, delay: 0.4 + i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4">
              <Tabla
                movilColumnas={2}
                columnas={[{ titulo: "Sede" }, { titulo: "Canjes", alinear: "right" }, { titulo: "Pendientes", alinear: "right" }, { titulo: "Valor", alinear: "right" }]}
                filas={[
                  ...porSedeTotal.map((s) => [
                    <span className="font-semibold text-white">{s.sede}</span>,
                    <span className="font-bold text-white">{s.canjes}</span>,
                    <span style={{ color: "#FBBF24" }}>{s.pendientes}</span>,
                    <span className="font-bold" style={{ color: "#ECC84C" }}>{pesos(s.valor)}</span>,
                  ]),
                  [
                    <span className="text-[11px] font-black uppercase tracking-wider" style={{ color: "rgba(237,232,252,0.5)" }}>Total</span>,
                    <span className="font-black text-white">{totalCanjesSede}</span>,
                    <span className="font-bold" style={{ color: "#FBBF24" }}>{porSedeTotal.reduce((a, s) => a + s.pendientes, 0)}</span>,
                    <span className="font-black" style={{ color: "#ECC84C" }}>{pesos(porSedeTotal.reduce((a, s) => a + s.valor, 0))}</span>,
                  ],
                ]}
              />
            </div>
          </motion.section>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
