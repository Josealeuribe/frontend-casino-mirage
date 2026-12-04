import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiSealCheckFill,
  PiCalendarDotsFill,
  PiCoinsFill,
  PiTrophyFill,
  PiMagnifyingGlassBold,
  PiTicketFill,
  PiStorefrontFill,
  PiClockFill,
  PiUserGearFill,
  PiInfoFill,
  PiListBulletsFill,
  PiArrowRightBold,
  PiWarningCircleFill,
  PiSpinnerGapBold,
} from "react-icons/pi";
import { ApiError, cajeroFetchHistorial, type CajeroHistorialItem } from "@/shared/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { CASCADA, Conteo, ENTRADA, pesos, pesosCompactos } from "@/features/admin/ui";
import Paginador, { REGISTROS_POR_PAGINA } from "@/features/admin/Paginador";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";
import { ORO } from "./piezas";

const ZONA = "America/Bogota";

const SIGLA_DOC: Record<string, string> = {
  "Cédula de Ciudadanía": "CC",
  Pasaporte: "PA",
  "Tarjeta de Extranjería": "CE",
};
const documento = (c: CajeroHistorialItem) =>
  `${c.cliente.docTipo ? (SIGLA_DOC[c.cliente.docTipo] ?? c.cliente.docTipo) : "Doc."} ${c.cliente.docNumero}`;
const DIA = 86400000;

/** YYYY-MM-DD en hora de Colombia: dos fechas son "el mismo día" si coinciden. */
const diaCol = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONA });

function fecha(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric", timeZone: ZONA });
}
function hora(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: ZONA });
}

type Periodo = "hoy" | "7" | "30" | "todo";
const PERIODOS: { id: Periodo; label: string }[] = [
  { id: "hoy", label: "Hoy" },
  { id: "7", label: "7 días" },
  { id: "30", label: "30 días" },
  { id: "todo", label: "Todo" },
];

function enPeriodo(iso: string | null, periodo: Periodo) {
  if (periodo === "todo") return true;
  if (!iso) return false;
  const d = new Date(iso);
  if (periodo === "hoy") return diaCol(d) === diaCol(new Date());
  return Date.now() - d.getTime() <= Number(periodo) * DIA;
}

export default function Historial({ onIr }: { onIr?: (modulo: string) => void }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [soloPropios, setSoloPropios] = useState(true);
  const [canjes, setCanjes] = useState<CajeroHistorialItem[]>([]);

  const [busqueda, setBusqueda] = useState("");
  const [periodo, setPeriodo] = useState<Periodo>("todo");
  const [premio, setPremio] = useState("todos");
  const [pagina, setPagina] = useState(1);
  const arriba = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let vivo = true;
    cajeroFetchHistorial()
      .then((res) => {
        if (!vivo) return;
        setSoloPropios(res.soloPropios);
        setCanjes(res.canjes);
      })
      .catch((err) => vivo && setError(err instanceof ApiError ? err.message : "No se pudo cargar el historial."))
      .finally(() => vivo && setLoading(false));
    return () => { vivo = false; };
  }, []);

  // Indicadores sobre todos los canjes del usuario (no dependen de filtros).
  const kpis = useMemo(() => {
    const hoy = canjes.filter((c) => enPeriodo(c.canjeadoEn, "hoy")).length;
    const semana = canjes.filter((c) => enPeriodo(c.canjeadoEn, "7")).length;
    const valor = canjes.reduce((a, c) => a + c.premio.monto, 0);
    return { hoy, semana, valor, total: canjes.length };
  }, [canjes]);

  const premios = useMemo(() => {
    const m = new Map<string, { nombre: string; monto: number; n: number }>();
    for (const c of canjes) {
      const e = m.get(c.premio.nombre) ?? { nombre: c.premio.nombre, monto: c.premio.monto, n: 0 };
      e.n++;
      m.set(c.premio.nombre, e);
    }
    return [...m.values()].sort((a, b) => b.monto - a.monto);
  }, [canjes]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return canjes.filter((c) => {
      if (!enPeriodo(c.canjeadoEn, periodo)) return false;
      if (premio !== "todos" && c.premio.nombre !== premio) return false;
      if (!q) return true;
      return (
        `${c.cliente.nombres} ${c.cliente.apellidos}`.toLowerCase().includes(q) ||
        c.cliente.docNumero.includes(q) ||
        c.codigo.toLowerCase().includes(q) ||
        (c.canjeadoPor ?? "").toLowerCase().includes(q)
      );
    });
  }, [canjes, busqueda, periodo, premio]);

  useEffect(() => setPagina(1), [busqueda, periodo, premio]);

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / REGISTROS_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const desde = (paginaSegura - 1) * REGISTROS_POR_PAGINA;
  const visibles = filtrados.slice(desde, desde + REGISTROS_POR_PAGINA);
  const valorFiltrado = filtrados.reduce((a, c) => a + c.premio.monto, 0);
  const hayFiltros = busqueda.trim() !== "" || periodo !== "todo" || premio !== "todos";

  const cambiarPagina = (p: number) => {
    setPagina(p);
    arriba.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const limpiar = () => { setBusqueda(""); setPeriodo("todo"); setPremio("todos"); };

  const sedeNombre = user?.sede?.nombre ?? "Todas las sedes";

  const stats: { label: string; nota: string; valor: ReactNode; icon: ReactNode; acento: string }[] = [
    { label: "Canjes hoy", nota: "En hora de Colombia", valor: <Conteo valor={kpis.hoy} />, icon: <PiSealCheckFill size={20} />, acento: "212 168 39" },
    { label: "Últimos 7 días", nota: "Tu semana de canjes", valor: <Conteo valor={kpis.semana} />, icon: <PiCalendarDotsFill size={20} />, acento: "56 189 248" },
    { label: "Valor entregado", nota: "Suma de tus bonos", valor: <Conteo valor={kpis.valor} formato={pesosCompactos} />, icon: <PiCoinsFill size={20} />, acento: "16 185 129" },
    { label: "Total de canjes", nota: "Desde el inicio", valor: <Conteo valor={kpis.total} />, icon: <PiTrophyFill size={20} />, acento: "139 92 232" },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Encabezado ───────────────────────────────────── */}
        <motion.div variants={ENTRADA} className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
              {soloPropios ? "Mis canjes" : "Todos los canjes"}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
              <PiStorefrontFill size={14} className="flex-shrink-0" style={{ color: "#D4A827" }} />
              <span className="truncate">
                {sedeNombre} · {soloPropios ? "solo ves los bonos que tú redimiste" : "vista de administrador: todo el equipo"}
              </span>
            </p>
          </div>
          <span
            className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-black"
            style={{ background: ORO, color: "#2A1700" }}
          >
            <PiUserGearFill size={14} /> {user?.name ?? "Cajero"}
          </span>
        </motion.div>

        {/* ── Indicadores ──────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {stats.map((s) => (
            <motion.div
              key={s.label}
              variants={ENTRADA}
              className="admin-stat flex items-center gap-3 rounded-2xl p-3.5 sm:p-4"
              style={{ ["--acento" as string]: s.acento }}
            >
              <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{s.icon}</span>
              <div className="min-w-0">
                <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.5)" }}>{s.label}</p>
                <p className="text-2xl font-black leading-tight tabular-nums text-white">{loading ? "—" : s.valor}</p>
                <p className="hidden text-[11px] sm:block" style={{ color: "rgba(237,232,252,0.4)" }}>{s.nota}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* ── Columna principal ──────────────────────────── */}
          <div ref={arriba} className="min-w-0 scroll-mt-4 space-y-5 xl:col-span-9">
            {/* Filtros */}
            <motion.section variants={ENTRADA} className="admin-card space-y-4 rounded-3xl p-4 md:p-5">
              <label className="admin-filtro flex items-center gap-3 rounded-2xl px-4">
                <PiMagnifyingGlassBold size={17} style={{ color: "#D4A827" }} className="flex-shrink-0" />
                <input
                  type="search"
                  placeholder={soloPropios ? "Buscar por cliente, documento o código…" : "Buscar por cliente, documento, código o cajero…"}
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]"
                />
              </label>

              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0">
                  {PERIODOS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setPeriodo(p.id)}
                      aria-pressed={periodo === p.id}
                      className="admin-chip flex flex-shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-bold"
                    >
                      {p.id === "hoy" && <PiClockFill size={13} />}
                      {p.label}
                    </button>
                  ))}
                </div>
                {premios.length > 1 && (
                  <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:pb-0">
                    <button onClick={() => setPremio("todos")} aria-pressed={premio === "todos"} className="admin-chip flex-shrink-0 rounded-full px-4 py-2 text-[13px] font-bold">
                      Todos los bonos
                    </button>
                    {premios.map((p) => (
                      <button
                        key={p.nombre}
                        onClick={() => setPremio(p.nombre)}
                        aria-pressed={premio === p.nombre}
                        className="admin-chip flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold"
                      >
                        {pesos(p.monto)}
                        <span className="admin-chip-n rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums">{p.n}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </motion.section>

            {/* Contenido */}
            {error ? (
              <p className="flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm" style={{ background: "rgba(248,113,113,0.08)", color: "#FCA5A5", border: "1px solid rgba(248,113,113,0.3)" }}>
                <PiWarningCircleFill size={18} className="mt-px flex-shrink-0" /> {error}
              </p>
            ) : loading ? (
              <div className="admin-card flex items-center justify-center gap-2 rounded-3xl p-12 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
                <PiSpinnerGapBold size={18} className="animate-spin" style={{ color: "#D4A827" }} /> Cargando tus canjes…
              </div>
            ) : filtrados.length === 0 ? (
              <Vacio sinCanjes={canjes.length === 0} onLimpiar={limpiar} onIr={onIr} />
            ) : (
              <motion.div variants={ENTRADA} className="admin-card overflow-hidden rounded-3xl">
                <Paginador pagina={paginaSegura} totalPaginas={totalPaginas} totalItems={filtrados.length} porPagina={REGISTROS_POR_PAGINA} onCambiar={cambiarPagina} />

                {/* Escritorio: tabla */}
                <table className="admin-tabla-lista hidden w-full text-sm lg:table">
                  <thead>
                    <tr>
                      <th className="w-12">#</th>
                      <th>Cliente</th>
                      <th>Código</th>
                      <th>Bono</th>
                      {!soloPropios && <th>Cajero</th>}
                      <th>Sede</th>
                      <th>Fecha</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibles.map((c, i) => (
                      <tr key={c.codigo} className="admin-fila">
                        <td className="tabular-nums" style={{ color: "rgba(237,232,252,0.45)" }}>{desde + i + 1}</td>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: ORO, color: "#2A1700" }}>
                              <PiTicketFill size={19} />
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-black text-white">{c.cliente.nombres} {c.cliente.apellidos}</p>
                              <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{documento(c)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="font-mono text-xs font-bold tracking-[0.14em]" style={{ color: "#D4A827" }}>{c.codigo}</td>
                        <td>
                          <p className="font-black tabular-nums" style={{ color: "#ECC84C" }}>{pesos(c.premio.monto)}</p>
                          <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{c.premio.nombre}</p>
                        </td>
                        {!soloPropios && (
                          <td><p className="flex items-center gap-1.5 text-white"><PiUserGearFill size={13} style={{ color: "#D4A827" }} /> {c.canjeadoPor ?? "—"}</p></td>
                        )}
                        <td className="text-white">{c.sede ?? "—"}</td>
                        <td className="whitespace-nowrap">
                          <p className="text-white">{fecha(c.canjeadoEn)}</p>
                          <p className="text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{hora(c.canjeadoEn)}</p>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Celular: tarjetas */}
                <ul className="space-y-3 p-3 lg:hidden">
                  {visibles.map((c) => (
                    <li key={c.codigo} className="admin-subpanel rounded-2xl p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: ORO, color: "#2A1700" }}>
                            <PiTicketFill size={19} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-black text-white">{c.cliente.nombres} {c.cliente.apellidos}</p>
                            <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{documento(c)}</p>
                          </div>
                        </div>
                        <p className="flex-shrink-0 text-lg font-black tabular-nums" style={{ color: "#ECC84C" }}>{pesos(c.premio.monto)}</p>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2 border-t pt-3 text-xs" style={{ borderColor: "rgba(212,168,39,0.14)" }}>
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.4)" }}>Código</p>
                          <p className="truncate font-mono font-bold" style={{ color: "#D4A827" }}>{c.codigo}</p>
                        </div>
                        <div className="min-w-0 text-right">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.4)" }}>Fecha</p>
                          <p className="truncate text-white">{fecha(c.canjeadoEn)} · {hora(c.canjeadoEn)}</p>
                        </div>
                        {!soloPropios && (
                          <p className="col-span-2 flex items-center gap-1.5" style={{ color: "rgba(237,232,252,0.7)" }}>
                            <PiUserGearFill size={13} style={{ color: "#D4A827" }} /> {c.canjeadoPor ?? "—"} · {c.sede ?? "—"}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div style={{ borderTop: "1px solid rgba(212,168,39,0.12)" }}>
                  <Paginador pagina={paginaSegura} totalPaginas={totalPaginas} totalItems={filtrados.length} porPagina={REGISTROS_POR_PAGINA} onCambiar={cambiarPagina} />
                </div>
              </motion.div>
            )}
          </div>

          {/* ── Columna lateral ────────────────────────────── */}
          <div className="space-y-5 xl:col-span-3">
            <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5">
              <p className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em]" style={{ color: "#ECC84C" }}>
                <PiListBulletsFill size={16} /> Resumen
              </p>
              <dl className="space-y-3 text-sm">
                <Linea label="Total de canjes" valor={kpis.total.toLocaleString("es-CO")} />
                <Linea label="Valor entregado" valor={pesos(kpis.valor)} />
                {premios.map((p) => (
                  <Linea key={p.nombre} label={`Bonos de ${pesos(p.monto)}`} valor={p.n.toLocaleString("es-CO")} />
                ))}
                <div className="border-t pt-3" style={{ borderColor: "rgba(212,168,39,0.14)" }}>
                  <Linea label={hayFiltros ? "Con los filtros" : "Mostrando"} valor={`${filtrados.length.toLocaleString("es-CO")} · ${pesosCompactos(valorFiltrado)}`} destacado />
                </div>
              </dl>
              {hayFiltros && (
                <button onClick={limpiar} className="mt-4 w-full rounded-xl py-2.5 text-xs font-bold transition-colors hover:bg-white/10" style={{ color: "#ECC84C", border: "1px solid rgba(212,168,39,0.35)" }}>
                  Limpiar filtros
                </button>
              )}
            </motion.section>

            <motion.div
              variants={ENTRADA}
              className="flex items-start gap-2.5 rounded-2xl p-4 text-[13px] leading-relaxed"
              style={{ background: "linear-gradient(160deg, rgba(212,168,39,0.12), rgba(212,168,39,0.03))", border: "1px solid rgba(212,168,39,0.3)", color: "rgba(243,227,168,0.85)" }}
            >
              <PiInfoFill size={17} className="mt-0.5 flex-shrink-0" style={{ color: "#ECC84C" }} />
              <p>
                {soloPropios ? (
                  <>Aquí solo aparecen los bonos que <strong className="text-white">tú</strong> redimiste en <strong className="text-white">{sedeNombre}</strong>. Los canjes de tus compañeros y de la otra sede solo los ve el administrador.</>
                ) : (
                  <>Como administrador ves los canjes de todo el equipo. Para el detalle completo usa <strong className="text-white">Auditoría de canjes</strong> en el panel admin.</>
                )}
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </MotionConfig>
  );
}

function Linea({ label, valor, destacado = false }: { label: string; valor: string; destacado?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt style={{ color: destacado ? "rgba(237,232,252,0.85)" : "rgba(237,232,252,0.55)" }}>{label}</dt>
      <dd className="font-black tabular-nums" style={{ color: "#ECC84C" }}>{valor}</dd>
    </div>
  );
}

function Vacio({ sinCanjes, onLimpiar, onIr }: { sinCanjes: boolean; onLimpiar: () => void; onIr?: (m: string) => void }) {
  return (
    <motion.div variants={ENTRADA} className="admin-card flex flex-col items-center rounded-3xl px-6 py-12 text-center">
      <div className="relative">
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(236,200,76,0.25), transparent 65%)" }} />
        <motion.img
          src={fichardoBilletes}
          alt=""
          aria-hidden="true"
          className="relative w-28"
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <p className="mt-4 text-lg font-black text-white">{sinCanjes ? "Todavía no hay canjes" : "Sin resultados"}</p>
      <p className="mt-1 max-w-sm text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
        {sinCanjes ? "Cuando entregues bonos aparecerán aquí." : "Ningún canje coincide con la búsqueda o los filtros."}
      </p>
      {sinCanjes ? (
        onIr && (
          <button onClick={() => onIr("canjear-codigo")} className="cajero-boton-oro mt-5 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-black">
            <PiTicketFill size={17} /> Canjear un código <PiArrowRightBold size={13} />
          </button>
        )
      ) : (
        <button onClick={onLimpiar} className="mt-5 rounded-2xl px-6 py-3 text-sm font-bold transition-colors hover:bg-white/10" style={{ color: "#ECC84C", border: "1px solid rgba(212,168,39,0.35)" }}>
          Limpiar filtros
        </button>
      )}
    </motion.div>
  );
}
