import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiClipboardTextFill,
  PiSealCheckFill,
  PiCoinsFill,
  PiPercentBold,
  PiSunFill,
  PiCalendarDotsFill,
  PiWarningFill,
  PiDownloadSimpleBold,
  PiMagnifyingGlassBold,
  PiCaretDownBold,
  PiMapPinFill,
  PiTicketFill,
  PiStorefrontFill,
  PiUserGearFill,
  PiHashBold,
  PiCalendarPlusFill,
  PiCalendarCheckFill,
  PiTimerFill,
  PiIdentificationCardFill,
  PiPhoneFill,
  PiEnvelopeSimpleFill,
  PiFunnelSimpleBold,
  PiXBold,
  PiSortAscendingBold,
  PiClockFill,
} from "react-icons/pi";
import { adminFetchCanjes, type AdminCanje } from "@/shared/api/client";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { descargarExcel, type ColumnaExcel } from "../excelExport";
import Paginador, { REGISTROS_POR_PAGINA } from "../Paginador";
import { CASCADA, Conteo, Dato, ENTRADA, Selector, pesos, pesosCompactos } from "../ui";

const TZ = "America/Bogota";

function fechaCorta(fecha: string) {
  return new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}
function horaCorta(fecha: string) {
  return new Date(fecha).toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit", timeZone: TZ });
}
function fechaHora(fecha: string) {
  return `${fechaCorta(fecha)} · ${horaCorta(fecha)}`;
}
function diaCol(fecha: string | Date) {
  return new Date(fecha).toLocaleDateString("en-CA", { timeZone: TZ });
}

/** Tiempo entre ganar el bono y cobrarlo: "35 min", "4 h 10 min", "2 días". */
function duracion(desde: string, hasta: string) {
  const min = Math.max(0, Math.round((new Date(hasta).getTime() - new Date(desde).getTime()) / 60000));
  if (min < 60) return `${min} min`;
  if (min < 1440) return `${Math.floor(min / 60)} h ${min % 60} min`;
  const dias = Math.round(min / 1440);
  return `${dias} día${dias === 1 ? "" : "s"}`;
}

const SIGLA_DOC: Record<string, string> = {
  "Cédula de Ciudadanía": "CC",
  Pasaporte: "PA",
  "Tarjeta de Extranjería": "CE",
};

/** Canje hecho en una sede distinta a la que el sistema le asigno al bono:
 *  es lo primero que una auditoria quiere ver. */
const fueraDeSede = (c: AdminCanje) => c.sede !== null && c.sede !== c.sedeAsignada;

// ── Excel ─────────────────────────────────────────────────────────────────
const COLUMNAS_CANJES: ColumnaExcel[] = [
  { header: "Código", key: "codigo", width: 20 },
  { header: "Cliente", key: "cliente", width: 24 },
  { header: "Tipo de documento", key: "docTipo", width: 20 },
  { header: "Documento", key: "documento", width: 16 },
  { header: "Teléfono", key: "telefono", width: 14 },
  { header: "Email", key: "email", width: 26 },
  { header: "Premio", key: "premio", width: 16 },
  { header: "Valor", key: "valor", width: 14, currency: true },
  { header: "Cajero", key: "cajero", width: 18 },
  { header: "Correo del cajero", key: "cajeroEmail", width: 24 },
  { header: "Sede asignada", key: "sedeAsignada", width: 22 },
  { header: "Sede de canje", key: "sede", width: 22 },
  { header: "Fuera de sede", key: "fuera", width: 14 },
  { header: "Ganado", key: "ganado", width: 22 },
  { header: "Fecha de canje", key: "fecha", width: 14 },
  { header: "Hora de canje", key: "hora", width: 12 },
];

async function exportarExcel(canjes: AdminCanje[]) {
  const filas = canjes.map((c) => {
    const fecha = c.canjeadoEn ? new Date(c.canjeadoEn) : null;
    return {
      codigo: c.codigo,
      cliente: `${c.cliente.nombres} ${c.cliente.apellidos}`,
      docTipo: c.cliente.docTipo,
      documento: c.cliente.docNumero,
      telefono: c.cliente.telefono,
      email: c.cliente.email,
      premio: c.premio.nombre,
      valor: c.premio.monto,
      cajero: c.canjeadoPor ?? "",
      cajeroEmail: c.canjeadoPorEmail ?? "",
      sedeAsignada: c.sedeAsignada,
      sede: c.sede ?? "",
      fuera: fueraDeSede(c) ? "Sí" : "No",
      ganado: new Date(c.creadoEn).toLocaleString("es-CO", { timeZone: TZ }),
      fecha: fecha ? fecha.toLocaleDateString("es-CO", { timeZone: TZ }) : "",
      hora: fecha ? fecha.toLocaleTimeString("es-CO", { timeZone: TZ }) : "",
    };
  });
  await descargarExcel(`auditoria-canjes-${new Date().toISOString().slice(0, 10)}.xlsx`, "Auditoría de Canjes", COLUMNAS_CANJES, filas);
}

/** Lo que se ve al desplegar un canje, igual en la tabla y en las tarjetas. */
function DetalleCanje({ c }: { c: AdminCanje }) {
  const fuera = fueraDeSede(c);
  return (
            <div className="grid gap-3 lg:grid-cols-[1.5fr_1fr]">
              <div className="admin-subpanel rounded-2xl p-4">
                <p className="mb-3.5 text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "#D4A827" }}>Datos del canje</p>
                <div className="grid gap-x-5 gap-y-3.5 sm:grid-cols-2">
                  <Dato icono={<PiHashBold size={15} />} label="Código">
                    <span className="font-mono tracking-wider">{c.codigo}</span>
                  </Dato>
                  <Dato icono={<PiTicketFill size={15} />} label="Premio">
                    {c.premio.nombre} · <span style={{ color: "#ECC84C" }}>{pesos(c.premio.monto)}</span>
                  </Dato>
                  <Dato icono={<PiUserGearFill size={15} />} label="Cajero">
                    {c.canjeadoPor ?? "—"}
                    {c.canjeadoPorEmail && (
                      <span className="block break-all text-xs font-normal" style={{ color: "rgba(237,232,252,0.5)" }}>{c.canjeadoPorEmail}</span>
                    )}
                  </Dato>
                  <Dato icono={<PiMapPinFill size={15} />} label="Sede asignada">
                    {c.sedeAsignada}
                  </Dato>
                  <Dato icono={<PiStorefrontFill size={15} />} label="Sede de canje">
                    <span style={fuera ? { color: "#F87171" } : undefined}>{c.sede ?? "—"}</span>
                    {fuera && (
                      <span className="block text-xs font-normal" style={{ color: "#FCA5A5" }}>No coincide con la sede asignada</span>
                    )}
                  </Dato>
                  <Dato icono={<PiCalendarPlusFill size={15} />} label="Ganado">
                    {fechaHora(c.creadoEn)}
                  </Dato>
                  {c.canjeadoEn && (
                    <>
                      <Dato icono={<PiCalendarCheckFill size={15} />} label="Canjeado">
                        {fechaHora(c.canjeadoEn)}
                      </Dato>
                      <Dato icono={<PiTimerFill size={15} />} label="Tiempo hasta el cobro">
                        {duracion(c.creadoEn, c.canjeadoEn)}
                      </Dato>
                    </>
                  )}
                </div>
              </div>

              <div className="admin-subpanel self-start rounded-2xl p-4">
                <p className="mb-3.5 text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "#D4A827" }}>Cliente</p>
                <div className="space-y-3.5">
                  <Dato icono={<PiIdentificationCardFill size={15} />} label="Documento">
                    {c.cliente.docTipo} · {c.cliente.docNumero}
                  </Dato>
                  <Dato icono={<PiPhoneFill size={15} />} label="Celular">
                    <a href={`tel:${c.cliente.telefono}`} className="hover:underline">{c.cliente.telefono}</a>
                  </Dato>
                  <Dato icono={<PiEnvelopeSimpleFill size={15} />} label="Correo">
                    <a href={`mailto:${c.cliente.email}`} className="break-all hover:underline">{c.cliente.email}</a>
                  </Dato>
                </div>
              </div>
            </div>
  );
}

/** Escritorio (lg+): tabla con filas desplegables. En celular se usan las tarjetas. */
function TablaCanjes({ filas, desde, abierto, onToggle }: { filas: AdminCanje[]; desde: number; abierto: string | null; onToggle: (codigo: string) => void }) {
  return (
    <div className="admin-card hidden overflow-hidden rounded-3xl lg:block">
      <table className="admin-tabla-lista w-full text-sm">
        <thead>
          <tr>
            <th className="w-12">#</th>
            <th>Cliente</th>
            <th>Código</th>
            <th>Bono</th>
            <th>Cajero</th>
            <th>Sede de canje</th>
            <th>Fecha</th>
            <th className="w-12"><span className="sr-only">Ver detalle</span></th>
          </tr>
        </thead>
        <tbody>
          {filas.map((c, i) => (
            <FilaCanje key={c.codigo} c={c} numero={desde + i} abierta={abierto === c.codigo} onToggle={() => onToggle(c.codigo)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FilaCanje({ c, numero, abierta, onToggle }: { c: AdminCanje; numero: number; abierta: boolean; onToggle: () => void }) {
  const fuera = fueraDeSede(c);
  const sigla = SIGLA_DOC[c.cliente.docTipo] ?? c.cliente.docTipo;
  return (
    <>
      <tr className="admin-fila cursor-pointer" data-abierta={abierta || undefined} onClick={onToggle}>
        <td className="tabular-nums" style={{ color: "rgba(237,232,252,0.45)" }}>{numero}</td>
        <td>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}>
              <PiTicketFill size={19} />
            </span>
            <div className="min-w-0">
              <p className="truncate font-black text-white">{c.cliente.nombres} {c.cliente.apellidos}</p>
              <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{sigla} {c.cliente.docNumero}</p>
            </div>
          </div>
        </td>
        <td className="font-mono text-xs font-bold tracking-[0.14em]" style={{ color: "#D4A827" }}>{c.codigo}</td>
        <td>
          <p className="font-black tabular-nums" style={{ color: "#ECC84C" }}>{pesos(c.premio.monto)}</p>
          <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{c.premio.nombre}</p>
        </td>
        <td>
          <p className="flex items-center gap-1.5 text-white"><PiUserGearFill size={13} style={{ color: "#D4A827" }} /> {c.canjeadoPor ?? "—"}</p>
        </td>
        <td>
          <p className="text-white" style={fuera ? { color: "#F87171" } : undefined}>{c.sede ?? "—"}</p>
          {fuera ? (
            <p className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: "#F87171" }}><PiWarningFill size={11} /> Fuera de sede</p>
          ) : (
            <p className="text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>Su sede asignada</p>
          )}
        </td>
        <td className="whitespace-nowrap">
          {c.canjeadoEn ? (
            <>
              <p className="text-white">{fechaCorta(c.canjeadoEn)}</p>
              <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{horaCorta(c.canjeadoEn)}</p>
            </>
          ) : (
            "—"
          )}
        </td>
        <td>
          <motion.span
            className="flex h-8 w-8 items-center justify-center rounded-full"
            style={{ color: "#ECC84C", background: "rgba(212,168,39,0.08)", border: "1px solid rgba(212,168,39,0.25)" }}
            animate={{ rotate: abierta ? 180 : 0 }}
            transition={{ duration: 0.25 }}
            aria-hidden="true"
          >
            <PiCaretDownBold size={13} />
          </motion.span>
        </td>
      </tr>
      <tr className="admin-fila-detalle">
        <td colSpan={8} className="p-0">
          <AnimatePresence initial={false}>
            {abierta && (
              <motion.div
                key="detalle"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                className="overflow-hidden"
              >
                <div className="px-5 pb-5 pt-1">
                  <DetalleCanje c={c} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </td>
      </tr>
    </>
  );
}

// ── Tarjeta de canje ──────────────────────────────────────────────────────
function TarjetaCanje({ c, numero, abierta, onToggle }: { c: AdminCanje; numero: number; abierta: boolean; onToggle: () => void }) {
  const fuera = fueraDeSede(c);
  const sigla = SIGLA_DOC[c.cliente.docTipo] ?? c.cliente.docTipo;
  return (
    <motion.li layout="position" className="admin-cliente rounded-2xl" data-abierta={abierta || undefined}>
      <button onClick={onToggle} aria-expanded={abierta} className="flex w-full items-start gap-3 p-4 text-left sm:items-center sm:gap-4 sm:p-5">
        <span className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl sm:h-12 sm:w-12" style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}>
          <PiTicketFill size={22} />
          <span
            className="absolute -bottom-1.5 -right-1.5 rounded-full px-1.5 text-[9.5px] font-black tabular-nums"
            style={{ background: "#0C0924", color: "#ECC84C", border: "1px solid rgba(212,168,39,0.5)" }}
          >
            {numero}
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-black text-white sm:text-base">
            {c.cliente.nombres} {c.cliente.apellidos}
          </span>
          <span className="block text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            {sigla} {c.cliente.docNumero}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
              style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}
            >
              <PiCoinsFill size={12} /> {pesos(c.premio.monto)}
            </span>
            <span className="rounded-full px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider" style={{ color: "rgba(237,232,252,0.75)", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)" }}>
              {c.codigo}
            </span>
            {fuera && (
              <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color: "#F87171", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.35)" }}>
                <PiWarningFill size={12} /> Fuera de sede
              </span>
            )}
          </span>
          <span className="mt-2 flex items-center gap-1.5 text-[11.5px]" style={{ color: "rgba(237,232,252,0.45)" }}>
            <PiMapPinFill size={12} className="flex-shrink-0" style={{ color: "#D4A827" }} />
            <span className="truncate">
              {c.sede ?? "—"}
              {c.canjeadoEn ? ` · ${fechaHora(c.canjeadoEn)}` : ""}
            </span>
          </span>
        </span>

        <motion.span
          className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full"
          style={{ color: "#ECC84C", background: "rgba(212,168,39,0.08)", border: "1px solid rgba(212,168,39,0.25)" }}
          animate={{ rotate: abierta ? 180 : 0 }}
          transition={{ duration: 0.25 }}
        >
          <PiCaretDownBold size={13} />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {abierta && (
          <motion.div
            key="detalle"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 sm:px-5 sm:pb-5">
              <DetalleCanje c={c} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

// ── Modulo ────────────────────────────────────────────────────────────────
type Periodo = "todo" | "hoy" | "7" | "30";
type Orden = "recientes" | "antiguos" | "valor";

export default function AuditoriaCanjes() {
  const { data, loading, error } = useAdminFetch(adminFetchCanjes);
  const [busqueda, setBusqueda] = useState("");
  const [filtroSede, setFiltroSede] = useState("todas");
  const [filtroCajero, setFiltroCajero] = useState("todos");
  const [filtroValor, setFiltroValor] = useState("todos");
  const [periodo, setPeriodo] = useState<Periodo>("todo");
  const [soloFuera, setSoloFuera] = useState(false);
  const [orden, setOrden] = useState<Orden>("recientes");
  const [exportando, setExportando] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPagina(1);
  }, [busqueda, filtroSede, filtroCajero, filtroValor, periodo, soloFuera, orden]);

  const canjes = useMemo(() => data?.canjes ?? [], [data]);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const { kpis } = data;
  const hoy = diaCol(new Date());
  const desde7 = diaCol(new Date(Date.now() - 6 * 86400000));
  const desde30 = diaCol(new Date(Date.now() - 29 * 86400000));
  const diaDe = (c: AdminCanje) => (c.canjeadoEn ? diaCol(c.canjeadoEn) : "");
  const canjesHoy = canjes.filter((c) => diaDe(c) === hoy);
  const canjes7 = canjes.filter((c) => diaDe(c) >= desde7);
  const fuera = canjes.filter(fueraDeSede).length;

  const sedes = [...new Set(canjes.map((c) => c.sede).filter((s): s is string => !!s))].sort();
  const cajeros = [...new Set(canjes.map((c) => c.canjeadoPor).filter((s): s is string => !!s))].sort();
  const montos = [...new Set(canjes.map((c) => c.premio.monto))].sort((a, b) => a - b);

  const q = busqueda.trim().toLowerCase();
  const filtrados = canjes
    .filter((c) => {
      if (filtroSede !== "todas" && c.sede !== filtroSede) return false;
      if (filtroCajero !== "todos" && c.canjeadoPor !== filtroCajero) return false;
      if (filtroValor !== "todos" && String(c.premio.monto) !== filtroValor) return false;
      if (soloFuera && !fueraDeSede(c)) return false;
      const dia = diaDe(c);
      if (periodo === "hoy" && dia !== hoy) return false;
      if (periodo === "7" && dia < desde7) return false;
      if (periodo === "30" && dia < desde30) return false;
      if (!q) return true;
      return [`${c.cliente.nombres} ${c.cliente.apellidos}`, c.cliente.docNumero, c.codigo, c.canjeadoPor ?? ""].some((v) => v.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (orden === "valor") return b.premio.monto - a.premio.monto;
      const fa = a.canjeadoEn ?? "";
      const fb = b.canjeadoEn ?? "";
      return orden === "antiguos" ? fa.localeCompare(fb) : fb.localeCompare(fa);
    });

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / REGISTROS_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const paginados = filtrados.slice((paginaSegura - 1) * REGISTROS_POR_PAGINA, paginaSegura * REGISTROS_POR_PAGINA);
  const valorFiltrado = filtrados.reduce((a, c) => a + c.premio.monto, 0);
  const hayFiltros = busqueda !== "" || filtroSede !== "todas" || filtroCajero !== "todos" || filtroValor !== "todos" || periodo !== "todo" || soloFuera;

  const limpiar = () => {
    setBusqueda("");
    setFiltroSede("todas");
    setFiltroCajero("todos");
    setFiltroValor("todos");
    setPeriodo("todo");
    setSoloFuera(false);
  };

  const cambiarPagina = (p: number) => {
    setPagina(p);
    setAbierto(null);
    listaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleExportar = async () => {
    setExportando(true);
    try {
      await exportarExcel(filtrados);
    } finally {
      setExportando(false);
    }
  };

  const tarjetas: { label: string; valor: ReactNode; nota: string; icon: ReactNode; acento: string; titulo?: string; onClick?: () => void; activa?: boolean }[] = [
    { label: "Total canjeados", valor: <Conteo valor={kpis.totalCanjeados} />, nota: "Bonos cobrados en caja", icon: <PiSealCheckFill size={18} />, acento: "16 185 129" },
    {
      label: "Valor entregado",
      valor: <Conteo valor={kpis.valorTotal} formato={pesosCompactos} />,
      nota: "Suma de bonos redimidos",
      icon: <PiCoinsFill size={18} />,
      acento: "212 168 39",
      titulo: pesos(kpis.valorTotal),
    },
    { label: "Tasa de canje", valor: <><Conteo valor={kpis.tasaCanje} />%</>, nota: "De los bonos entregados", icon: <PiPercentBold size={18} />, acento: "139 92 232" },
    {
      label: "Canjes hoy",
      valor: <Conteo valor={canjesHoy.length} />,
      nota: `${pesos(canjesHoy.reduce((a, c) => a + c.premio.monto, 0))} entregados hoy`,
      icon: <PiSunFill size={18} />,
      acento: "245 158 11",
      onClick: () => setPeriodo(periodo === "hoy" ? "todo" : "hoy"),
      activa: periodo === "hoy",
    },
    {
      label: "Últimos 7 días",
      valor: <Conteo valor={canjes7.length} />,
      nota: `${pesos(canjes7.reduce((a, c) => a + c.premio.monto, 0))} en la semana`,
      icon: <PiCalendarDotsFill size={18} />,
      acento: "56 189 248",
      onClick: () => setPeriodo(periodo === "7" ? "todo" : "7"),
      activa: periodo === "7",
    },
    {
      label: "Fuera de sede",
      valor: <Conteo valor={fuera} />,
      nota: fuera ? "Cobrados en otra sede" : "Todo cobrado en su sede",
      icon: <PiWarningFill size={18} />,
      acento: "248 113 113",
      onClick: () => setSoloFuera(!soloFuera),
      activa: soloFuera,
    },
  ];

  const chipsSede = [{ id: "todas", label: "Todas las sedes", n: canjes.length }, ...sedes.map((s) => ({ id: s, label: s, n: canjes.filter((c) => c.sede === s).length }))];

  const paginador = (
    <div className="admin-card rounded-2xl">
      <Paginador pagina={paginaSegura} totalPaginas={totalPaginas} totalItems={filtrados.length} porPagina={REGISTROS_POR_PAGINA} onCambiar={cambiarPagina} />
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Encabezado ─────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-encabezado relative overflow-hidden rounded-3xl p-5 md:p-7">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <span
                className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl"
                style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 30px -10px rgba(212,168,39,0.7)" }}
              >
                <PiClipboardTextFill size={28} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Administración</p>
                <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
                  <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Auditoría</span> de canjes
                </h1>
                <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>Cada bono cobrado en caja: quién, dónde, cuándo y por cuánto.</p>
              </div>
            </div>
            <button
              onClick={handleExportar}
              disabled={filtrados.length === 0 || exportando}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 md:w-auto"
              style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 12px 30px -12px rgba(212,168,39,0.75)" }}
            >
              <PiDownloadSimpleBold size={17} />
              {exportando ? "Generando..." : hayFiltros ? `Exportar ${filtrados.length} a Excel` : "Exportar Excel"}
            </button>
          </div>
        </motion.section>

        {/* ── Indicadores ────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
          {tarjetas.map((t) => {
            const contenido = (
              <>
                <div className="flex items-start gap-3">
                  <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{t.icon}</span>
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px]" style={{ color: "rgba(237,232,252,0.5)" }}>{t.label}</p>
                    <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">{t.valor}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-snug sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{t.nota}</p>
              </>
            );
            const clase = `admin-stat relative overflow-hidden rounded-2xl p-4 text-left sm:p-5 ${t.activa ? "admin-stat-activa" : ""}`;
            return t.onClick ? (
              <motion.button key={t.label} variants={ENTRADA} whileHover={{ y: -4 }} onClick={t.onClick} aria-pressed={t.activa} className={clase} title={t.titulo} style={{ ["--acento" as string]: t.acento }}>
                {contenido}
              </motion.button>
            ) : (
              <motion.div key={t.label} variants={ENTRADA} whileHover={{ y: -4 }} className={clase} title={t.titulo} style={{ ["--acento" as string]: t.acento }}>
                {contenido}
              </motion.div>
            );
          })}
        </div>

        {/* ── Filtros ────────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-card space-y-4 rounded-3xl p-4 md:p-5">
          <label className="admin-filtro flex items-center gap-3 rounded-2xl px-4">
            <PiMagnifyingGlassBold size={17} style={{ color: "#D4A827" }} className="flex-shrink-0" />
            <input
              type="search"
              placeholder="Buscar por cliente, documento, código o cajero…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]"
            />
          </label>

          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {chipsSede.map((ch) => {
              const activo = filtroSede === ch.id;
              return (
                <button key={ch.id} onClick={() => setFiltroSede(ch.id)} aria-pressed={activo} className="admin-chip flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold">
                  {ch.id !== "todas" && <PiMapPinFill size={13} />}
                  {ch.label}
                  <span className="admin-chip-n rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums">{ch.n}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Selector label="Periodo" icono={<PiClockFill size={15} />} value={periodo} onChange={(v) => setPeriodo(v as Periodo)}>
              <option value="todo">Todo el tiempo</option>
              <option value="hoy">Hoy</option>
              <option value="7">Últimos 7 días</option>
              <option value="30">Últimos 30 días</option>
            </Selector>
            <Selector label="Cajero" icono={<PiUserGearFill size={15} />} value={filtroCajero} onChange={setFiltroCajero}>
              <option value="todos">Todos los cajeros</option>
              {cajeros.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Selector>
            <Selector label="Valor del bono" icono={<PiTicketFill size={15} />} value={filtroValor} onChange={setFiltroValor}>
              <option value="todos">Todos los valores</option>
              {montos.map((m) => (
                <option key={m} value={String(m)}>{pesos(m)}</option>
              ))}
            </Selector>
            <Selector label="Ordenar" icono={<PiSortAscendingBold size={15} />} value={orden} onChange={(v) => setOrden(v as Orden)}>
              <option value="recientes">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
              <option value="valor">Mayor valor</option>
            </Selector>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            <span className="inline-flex items-center gap-1.5">
              <PiFunnelSimpleBold size={13} style={{ color: "#D4A827" }} />
              {filtrados.length === canjes.length ? `${canjes.length} canjes` : `${filtrados.length} de ${canjes.length} canjes`} ·{" "}
              <strong style={{ color: "#ECC84C" }}>{pesos(valorFiltrado)}</strong>
            </span>
            {hayFiltros && (
              <button onClick={limpiar} className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-bold transition-colors hover:text-white" style={{ color: "#ECC84C", border: "1px solid rgba(212,168,39,0.3)" }}>
                <PiXBold size={11} /> Limpiar filtros
              </button>
            )}
          </div>
        </motion.section>

        {/* ── Listado (20 por pagina) ──────────────────────── */}
        <div ref={listaRef} className="scroll-mt-4" />
        {filtrados.length > 0 && paginador}
        {paginados.length > 0 ? (
          <>
          <TablaCanjes
            filas={paginados}
            desde={(paginaSegura - 1) * REGISTROS_POR_PAGINA + 1}
            abierto={abierto}
            onToggle={(codigo) => setAbierto(abierto === codigo ? null : codigo)}
          />
          <ul className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:hidden">
            {paginados.map((c, i) => (
              <TarjetaCanje
                key={c.codigo}
                c={c}
                numero={(paginaSegura - 1) * REGISTROS_POR_PAGINA + i + 1}
                abierta={abierto === c.codigo}
                onToggle={() => setAbierto(abierto === c.codigo ? null : c.codigo)}
              />
            ))}
          </ul>
          </>
        ) : (
          <div className="admin-card flex flex-col items-center gap-2 rounded-3xl px-6 py-12 text-center">
            <PiClipboardTextFill size={30} style={{ color: "rgba(212,168,39,0.6)" }} />
            <p className="text-sm font-semibold text-white">{canjes.length === 0 ? "Todavía no hay canjes registrados." : "Ningún canje coincide con los filtros."}</p>
            {hayFiltros && (
              <button onClick={limpiar} className="mt-1 text-xs font-bold underline" style={{ color: "#ECC84C" }}>
                Limpiar filtros
              </button>
            )}
          </div>
        )}
        {totalPaginas > 1 && paginador}
      </motion.div>
    </MotionConfig>
  );
}
