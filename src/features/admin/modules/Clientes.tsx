import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiUsersThreeFill,
  PiSealCheckFill,
  PiClockCountdownFill,
  PiXCircleFill,
  PiProhibitFill,
  PiBellRingingFill,
  PiDownloadSimpleBold,
  PiMagnifyingGlassBold,
  PiCaretDownBold,
  PiMapPinFill,
  PiIdentificationCardFill,
  PiCakeFill,
  PiPhoneFill,
  PiEnvelopeSimpleFill,
  PiCalendarPlusFill,
  PiTicketFill,
  PiStorefrontFill,
  PiFunnelSimpleBold,
  PiXBold,
  PiSortAscendingBold,
} from "react-icons/pi";
import { adminFetchClientes, type AdminCliente } from "@/shared/api/client";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { descargarExcel, type ColumnaExcel } from "../excelExport";
import Paginador, { REGISTROS_POR_PAGINA } from "../Paginador";
import { CASCADA, Conteo, Dato, ENTRADA, Selector, pesos } from "../ui";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

const TZ = "America/Bogota";

// timeZone fija a Colombia -- ver la misma nota en admin/modules/VistaGeneral.tsx.
function formatFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

function formatFechaHora(fecha: string | null) {
  if (!fecha) return "";
  return new Date(fecha).toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
}

function diaCol(fecha: string | Date) {
  return new Date(fecha).toLocaleDateString("en-CA", { timeZone: TZ });
}

function edad(nacimiento: string) {
  const n = new Date(nacimiento);
  const hoy = new Date();
  let anios = hoy.getUTCFullYear() - n.getUTCFullYear();
  const antes = hoy.getUTCMonth() < n.getUTCMonth() || (hoy.getUTCMonth() === n.getUTCMonth() && hoy.getUTCDate() < n.getUTCDate());
  if (antes) anios--;
  return anios;
}

const SIGLA_DOC: Record<string, string> = {
  "Cédula de Ciudadanía": "CC",
  Pasaporte: "PA",
  "Tarjeta de Extranjería": "CE",
};

function iniciales(c: AdminCliente) {
  return `${c.nombres.trim()[0] ?? ""}${c.apellidos.trim()[0] ?? ""}`.toUpperCase();
}

// ── Estado del bono ───────────────────────────────────────────────────────
type Estado = "canjeado" | "pendiente" | "vencido" | "sin-bono";

function estadoDe(c: AdminCliente, ahora: number): Estado {
  if (!c.bono) return "sin-bono";
  if (c.bono.estado === "reclamado") return "canjeado";
  if (c.bono.vigenciaHasta && new Date(c.bono.vigenciaHasta).getTime() <= ahora) return "vencido";
  return "pendiente";
}

const ESTADOS: Record<Estado, { label: string; color: string; icon: ReactNode }> = {
  canjeado: { label: "Canjeado", color: "#34D399", icon: <PiSealCheckFill size={13} /> },
  pendiente: { label: "Por canjear", color: "#FBBF24", icon: <PiClockCountdownFill size={13} /> },
  vencido: { label: "Vencido", color: "#F87171", icon: <PiXCircleFill size={13} /> },
  "sin-bono": { label: "Sin bono", color: "#94A3B8", icon: <PiProhibitFill size={13} /> },
};

function Insignia({ estado }: { estado: Estado }) {
  const e = ESTADOS[estado];
  return (
    <span
      className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold"
      style={{ color: e.color, background: `${e.color}17`, border: `1px solid ${e.color}45` }}
    >
      {e.icon}
      {e.label}
    </span>
  );
}

// ── Excel ─────────────────────────────────────────────────────────────────
const COLUMNAS_CLIENTES: ColumnaExcel[] = [
  { header: "ID", key: "id", width: 8 },
  { header: "Nombres", key: "nombres", width: 18 },
  { header: "Apellidos", key: "apellidos", width: 18 },
  { header: "Tipo de documento", key: "docTipo", width: 20 },
  { header: "Número de documento", key: "docNumero", width: 18 },
  { header: "Fecha de nacimiento", key: "nacimiento", width: 16 },
  { header: "Teléfono", key: "telefono", width: 14 },
  { header: "Departamento", key: "departamento", width: 20 },
  { header: "Ciudad", key: "ciudad", width: 16 },
  { header: "Email", key: "email", width: 26 },
  { header: "Acepta novedades", key: "novedades", width: 16 },
  { header: "Fecha de registro", key: "registro", width: 20 },
  { header: "Código de bono", key: "codigoBono", width: 18 },
  { header: "Premio", key: "premio", width: 16 },
  { header: "Valor del premio", key: "valor", width: 16, currency: true },
  { header: "Estado del bono", key: "estadoBono", width: 16 },
  { header: "Vence", key: "vence", width: 20 },
  { header: "Sede asignada", key: "sedeAsignada", width: 22 },
  { header: "Sede de redención", key: "sede", width: 22 },
  { header: "Fecha de canje", key: "fechaCanje", width: 20 },
];

// Exporta lo que se esta viendo: si hay filtros, solo esos clientes.
async function exportarClientes(clientes: AdminCliente[]) {
  const ahora = Date.now();
  const filas = clientes.map((c) => ({
    id: c.id,
    nombres: c.nombres,
    apellidos: c.apellidos,
    docTipo: c.docTipo,
    docNumero: c.docNumero,
    nacimiento: new Date(c.nacimiento).toLocaleDateString("es-CO", { timeZone: "UTC" }),
    telefono: c.telefono,
    departamento: c.departamento,
    ciudad: c.ciudad,
    email: c.email,
    novedades: c.aceptaNovedades === undefined ? "" : c.aceptaNovedades ? "Sí" : "No",
    registro: formatFechaHora(c.createdAt),
    codigoBono: c.bono?.codigo ?? "",
    premio: c.bono?.premio.nombre ?? "",
    valor: c.bono ? c.bono.premio.monto : "",
    estadoBono: ESTADOS[estadoDe(c, ahora)].label,
    vence: formatFechaHora(c.bono?.vigenciaHasta ?? null),
    sedeAsignada: c.bono?.sedeAsignada ?? "",
    sede: c.bono?.sede ?? "",
    fechaCanje: formatFechaHora(c.bono?.canjeadoEn ?? null),
  }));
  await descargarExcel(`clientes-centro-club-mirage-${new Date().toISOString().slice(0, 10)}.xlsx`, "Clientes", COLUMNAS_CLIENTES, filas);
}

// ── Piezas ────────────────────────────────────────────────────────────────
/** Lo que se ve al desplegar un cliente, igual en la tabla y en las tarjetas. */
function DetalleCliente({ c, estado }: { c: AdminCliente; estado: Estado }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
      <div className="admin-subpanel rounded-2xl p-4 md:p-5">
        <p className="mb-4 text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "#D4A827" }}>Datos del cliente</p>
        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <Dato icono={<PiIdentificationCardFill size={15} />} label="Documento">
            {c.docTipo} · {c.docNumero}
          </Dato>
          <Dato icono={<PiCakeFill size={15} />} label="Edad">
            {edad(c.nacimiento)} años · {new Date(c.nacimiento).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}
          </Dato>
          <Dato icono={<PiPhoneFill size={15} />} label="Celular">
            <a href={`tel:${c.telefono}`} className="hover:underline">{c.telefono}</a>
          </Dato>
          <Dato icono={<PiEnvelopeSimpleFill size={15} />} label="Correo">
            <a href={`mailto:${c.email}`} className="break-all hover:underline">{c.email}</a>
          </Dato>
          <Dato icono={<PiMapPinFill size={15} />} label="Ubicación">
            {c.ciudad}, {c.departamento}
          </Dato>
          {c.aceptaNovedades !== undefined && (
            <Dato icono={<PiBellRingingFill size={15} />} label="Novedades">
              {c.aceptaNovedades ? "Acepta recibir novedades" : "No acepta novedades"}
            </Dato>
          )}
          <Dato icono={<PiCalendarPlusFill size={15} />} label="Registro">
            {formatFechaHora(c.createdAt)}
          </Dato>
        </div>
      </div>

      <div className="admin-subpanel rounded-2xl p-4 md:p-5">
        <p className="mb-4 text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "#D4A827" }}>
          Bono de Gira y Gana {c.bono ? "(1)" : "(0)"}
        </p>
        {c.bono ? (
          <div className="admin-bono-ticket rounded-2xl p-4">
            <div className="flex items-start gap-4">
              <img src={fichardoBilletes} alt="" aria-hidden="true" className="w-20 flex-shrink-0 sm:w-24" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-2xl font-black leading-tight" style={{ color: "#ECC84C" }}>{pesos(c.bono.premio.monto)}</p>
                    <p className="font-mono text-xs font-bold tracking-[0.18em]" style={{ color: "#D4A827" }}>{c.bono.codigo}</p>
                  </div>
                  <Insignia estado={estado} />
                </div>
                <dl className="mt-3 space-y-1.5 text-xs">
                  {[
                    ["Premio", c.bono.premio.nombre],
                    ["Giro", formatFechaHora(c.bono.creadoEn)],
                    ...(c.bono.vigenciaHasta ? [[estado === "vencido" ? "Venció" : "Vigente hasta", formatFechaHora(c.bono.vigenciaHasta)]] : []),
                    ...(c.bono.canjeadoEn ? [["Canjeado", formatFechaHora(c.bono.canjeadoEn)]] : []),
                    ["Sede asignada", c.bono.sedeAsignada],
                    ...(c.bono.sede ? [["Sede de canje", c.bono.sede]] : []),
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-baseline justify-between gap-3">
                      <dt style={{ color: "rgba(237,232,252,0.5)" }}>{k}</dt>
                      <dd className="text-right font-semibold text-white">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <PiProhibitFill size={28} style={{ color: "rgba(148,163,184,0.6)" }} />
            <p className="text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>Este cliente aún no tiene bono.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** Escritorio (lg+): tabla con filas desplegables. En celular se usan las tarjetas. */
function TablaClientes({ filas, abierto, onToggle }: { filas: { c: AdminCliente; estado: Estado }[]; abierto: number | null; onToggle: (id: number) => void }) {
  return (
    <div className="admin-card hidden overflow-hidden rounded-3xl lg:block">
      <table className="admin-tabla-lista w-full text-sm">
        <thead>
          <tr>
            <th>Cliente</th>
            <th>Contacto</th>
            <th>Ubicación</th>
            <th>Bono</th>
            <th>Valor</th>
            <th>Novedades</th>
            <th>Registro</th>
            <th className="w-12"><span className="sr-only">Ver detalle</span></th>
          </tr>
        </thead>
        <tbody>
          {filas.map(({ c, estado }) => {
            const open = abierto === c.id;
            return (
              <FilaCliente key={c.id} c={c} estado={estado} abierta={open} onToggle={() => onToggle(c.id)} />
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function FilaCliente({ c, estado, abierta, onToggle }: { c: AdminCliente; estado: Estado; abierta: boolean; onToggle: () => void }) {
  const sigla = SIGLA_DOC[c.docTipo] ?? c.docTipo;
  return (
    <>
      <tr className="admin-fila cursor-pointer" data-abierta={abierta || undefined} onClick={onToggle}>
        <td>
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full text-[13px] font-black"
              style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}
            >
              {iniciales(c)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-black text-white">{c.nombres} {c.apellidos}</p>
              <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
                {sigla} {c.docNumero} · {edad(c.nacimiento)} años
              </p>
            </div>
          </div>
        </td>
        <td>
          <p className="flex items-center gap-1.5 text-white"><PiPhoneFill size={13} style={{ color: "#D4A827" }} /> {c.telefono}</p>
          <p className="mt-0.5 flex max-w-[220px] items-center gap-1.5 text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            <PiEnvelopeSimpleFill size={12} className="flex-shrink-0" /> <span className="truncate">{c.email}</span>
          </p>
        </td>
        <td>
          <p className="text-white">{c.ciudad}</p>
          <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{c.departamento}</p>
        </td>
        <td>
          <Insignia estado={estado} />
          {c.bono && <p className="mt-1 font-mono text-[11px] font-bold tracking-[0.14em]" style={{ color: "#D4A827" }}>{c.bono.codigo}</p>}
        </td>
        <td className="font-black tabular-nums" style={{ color: c.bono ? "#ECC84C" : "rgba(237,232,252,0.35)" }}>
          {c.bono ? pesos(c.bono.premio.monto) : "—"}
        </td>
        <td>
          {c.aceptaNovedades === undefined ? (
            <span style={{ color: "rgba(237,232,252,0.35)" }}>—</span>
          ) : c.aceptaNovedades ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold" style={{ color: "#38BDF8" }}><PiBellRingingFill size={13} /> Sí</span>
          ) : (
            <span className="text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>No</span>
          )}
        </td>
        <td className="whitespace-nowrap text-white">{formatFecha(c.createdAt)}</td>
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
                  <DetalleCliente c={c} estado={estado} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </td>
      </tr>
    </>
  );
}

function TarjetaCliente({ c, estado, abierta, onToggle }: { c: AdminCliente; estado: Estado; abierta: boolean; onToggle: () => void }) {
  const sigla = SIGLA_DOC[c.docTipo] ?? c.docTipo;
  return (
    <motion.li layout="position" className="admin-cliente rounded-2xl" data-abierta={abierta || undefined}>
      <button onClick={onToggle} aria-expanded={abierta} className="flex w-full items-start gap-3 p-4 text-left sm:items-center sm:gap-4 sm:p-5">
        <span
          className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-sm font-black sm:h-12 sm:w-12"
          style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}
        >
          {iniciales(c)}
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-[15px] font-black text-white sm:text-base">
              {c.nombres} {c.apellidos}
            </span>
          </span>
          <span className="block text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            {sigla} {c.docNumero}
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-2">
            <Insignia estado={estado} />
            {c.bono && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
                style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}
              >
                <PiTicketFill size={12} /> {pesos(c.bono.premio.monto)}
              </span>
            )}
          </span>
          <span className="mt-2 flex items-center gap-1.5 text-[11.5px]" style={{ color: "rgba(237,232,252,0.45)" }}>
            <PiMapPinFill size={12} style={{ color: "#D4A827" }} className="flex-shrink-0" />
            <span className="truncate">
              {c.ciudad} · {formatFecha(c.createdAt)}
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
              <DetalleCliente c={c} estado={estado} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

// ── Modulo ────────────────────────────────────────────────────────────────
type FiltroEstado = "todos" | Estado;
type Orden = "recientes" | "antiguos" | "nombre" | "valor";

export default function Clientes() {
  const { data, loading, error } = useAdminFetch(adminFetchClientes);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState<FiltroEstado>("todos");
  const [filtroSede, setFiltroSede] = useState("todas");
  const [filtroValor, setFiltroValor] = useState("todos");
  const [filtroNovedades, setFiltroNovedades] = useState("todos");
  const [orden, setOrden] = useState<Orden>("recientes");
  const [exportando, setExportando] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<number | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  // Cambiar un filtro cambia el conjunto: se vuelve a la pagina 1 para no
  // quedar en una pagina que ya no existe para ese filtro.
  useEffect(() => {
    setPagina(1);
  }, [busqueda, filtroEstado, filtroSede, filtroValor, filtroNovedades, orden]);

  const ahora = useMemo(() => Date.now(), [data]);
  const clientes = data?.clientes ?? [];

  const conEstado = useMemo(() => clientes.map((c) => ({ c, estado: estadoDe(c, ahora) })), [clientes, ahora]);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const conteo = (e: Estado) => conEstado.filter((x) => x.estado === e).length;
  const hoy = diaCol(new Date());
  const hace7 = diaCol(new Date(Date.now() - 6 * 86400000));
  const registrosHoy = clientes.filter((c) => diaCol(c.createdAt) === hoy).length;
  const registros7 = clientes.filter((c) => diaCol(c.createdAt) >= hace7).length;
  const conNovedades = clientes.filter((c) => c.aceptaNovedades).length;
  const tieneNovedades = clientes.some((c) => c.aceptaNovedades !== undefined);
  const sedes = [...new Set(clientes.map((c) => c.bono?.sedeAsignada).filter(Boolean) as string[])].sort();
  const montos = [...new Set(clientes.map((c) => c.bono?.premio.monto).filter((m): m is number => m !== undefined))].sort((a, b) => a - b);

  const q = busqueda.trim().toLowerCase();
  const filtrados = conEstado
    .filter(({ c, estado }) => {
      if (filtroEstado !== "todos" && estado !== filtroEstado) return false;
      if (filtroSede !== "todas" && c.bono?.sedeAsignada !== filtroSede) return false;
      if (filtroValor !== "todos" && String(c.bono?.premio.monto) !== filtroValor) return false;
      if (filtroNovedades === "si" && !c.aceptaNovedades) return false;
      if (filtroNovedades === "no" && c.aceptaNovedades) return false;
      if (!q) return true;
      return [`${c.nombres} ${c.apellidos}`, c.docNumero, c.email, c.telefono, c.ciudad, c.bono?.codigo ?? ""].some((v) => v.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (orden === "antiguos") return a.c.createdAt.localeCompare(b.c.createdAt);
      if (orden === "nombre") return `${a.c.nombres} ${a.c.apellidos}`.localeCompare(`${b.c.nombres} ${b.c.apellidos}`, "es");
      if (orden === "valor") return (b.c.bono?.premio.monto ?? 0) - (a.c.bono?.premio.monto ?? 0);
      return b.c.createdAt.localeCompare(a.c.createdAt);
    });

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / REGISTROS_POR_PAGINA));
  const paginaSegura = Math.min(pagina, totalPaginas);
  const paginados = filtrados.slice((paginaSegura - 1) * REGISTROS_POR_PAGINA, paginaSegura * REGISTROS_POR_PAGINA);
  const hayFiltros = busqueda !== "" || filtroEstado !== "todos" || filtroSede !== "todas" || filtroValor !== "todos" || filtroNovedades !== "todos";

  const cambiarPagina = (p: number) => {
    setPagina(p);
    setAbierto(null);
    listaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const paginador = (
    <div className="admin-card rounded-2xl">
      <Paginador pagina={paginaSegura} totalPaginas={totalPaginas} totalItems={filtrados.length} porPagina={REGISTROS_POR_PAGINA} onCambiar={cambiarPagina} />
    </div>
  );

  const limpiar = () => {
    setBusqueda("");
    setFiltroEstado("todos");
    setFiltroSede("todas");
    setFiltroValor("todos");
    setFiltroNovedades("todos");
  };

  const handleExportar = async () => {
    setExportando(true);
    try {
      await exportarClientes(filtrados.map((x) => x.c));
    } finally {
      setExportando(false);
    }
  };

  const tarjetas: { label: string; valor: number; nota: string; icon: ReactNode; acento: string; filtro?: FiltroEstado }[] = [
    { label: "Clientes", valor: clientes.length, nota: `+${registrosHoy} hoy · +${registros7} en 7 días`, icon: <PiUsersThreeFill size={18} />, acento: "212 168 39", filtro: "todos" },
    { label: "Bono canjeado", valor: conteo("canjeado"), nota: "Ya cobraron en caja", icon: <PiSealCheckFill size={18} />, acento: "16 185 129", filtro: "canjeado" },
    { label: "Por canjear", valor: conteo("pendiente"), nota: "Bono vigente sin cobrar", icon: <PiClockCountdownFill size={18} />, acento: "245 158 11", filtro: "pendiente" },
    { label: "Bono vencido", valor: conteo("vencido"), nota: "No lo cobraron a tiempo", icon: <PiXCircleFill size={18} />, acento: "248 113 113", filtro: "vencido" },
    { label: "Sin bono", valor: conteo("sin-bono"), nota: "Registrados sin premio", icon: <PiProhibitFill size={18} />, acento: "148 163 184", filtro: "sin-bono" },
    {
      label: "Aceptan novedades",
      valor: conNovedades,
      nota: tieneNovedades ? `${clientes.length ? Math.round((conNovedades / clientes.length) * 100) : 0}% de los clientes` : "Actualiza la API para verlo",
      icon: <PiBellRingingFill size={18} />,
      acento: "56 189 248",
    },
  ];

  const chips: { id: FiltroEstado; label: string; n: number }[] = [
    { id: "todos", label: "Todos", n: clientes.length },
    { id: "canjeado", label: "Canjeado", n: conteo("canjeado") },
    { id: "pendiente", label: "Por canjear", n: conteo("pendiente") },
    { id: "vencido", label: "Vencido", n: conteo("vencido") },
    { id: "sin-bono", label: "Sin bono", n: conteo("sin-bono") },
  ];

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
                <PiUsersThreeFill size={28} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Administración</p>
                <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
                  <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Clientes</span>{" "}
                  registrados
                </h1>
                <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>Busca, filtra y revisa el bono de cada cliente.</p>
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

        {/* ── Indicadores (tocar uno filtra por ese estado) ── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-6">
          {tarjetas.map((t) => {
            const activa = t.filtro !== undefined && t.filtro !== "todos" && filtroEstado === t.filtro;
            const contenido = (
              <>
                <div className="flex items-start gap-3">
                  <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{t.icon}</span>
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px]" style={{ color: "rgba(237,232,252,0.5)" }}>{t.label}</p>
                    <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">
                      <Conteo valor={t.valor} />
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] leading-snug sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{t.nota}</p>
              </>
            );
            const clase = `admin-stat relative overflow-hidden rounded-2xl p-4 text-left sm:p-5 ${activa ? "admin-stat-activa" : ""}`;
            return t.filtro !== undefined ? (
              <motion.button
                key={t.label}
                variants={ENTRADA}
                whileHover={{ y: -4 }}
                onClick={() => setFiltroEstado(activa ? "todos" : t.filtro!)}
                aria-pressed={activa}
                className={clase}
                style={{ ["--acento" as string]: t.acento }}
              >
                {contenido}
              </motion.button>
            ) : (
              <motion.div key={t.label} variants={ENTRADA} whileHover={{ y: -4 }} className={clase} style={{ ["--acento" as string]: t.acento }}>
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
              placeholder="Buscar por nombre, documento, correo, celular, ciudad o código…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]"
            />
          </label>

          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {chips.map((ch) => {
              const activo = filtroEstado === ch.id;
              return (
                <button key={ch.id} onClick={() => setFiltroEstado(ch.id)} aria-pressed={activo} className="admin-chip flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold">
                  {ch.label}
                  <span className="admin-chip-n rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums">{ch.n}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Selector label="Sede asignada" icono={<PiStorefrontFill size={15} />} value={filtroSede} onChange={setFiltroSede}>
              <option value="todas">Todas las sedes</option>
              {sedes.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Selector>
            <Selector label="Valor del bono" icono={<PiTicketFill size={15} />} value={filtroValor} onChange={setFiltroValor}>
              <option value="todos">Todos los valores</option>
              {montos.map((m) => (
                <option key={m} value={String(m)}>{pesos(m)}</option>
              ))}
            </Selector>
            <Selector label="Novedades" icono={<PiBellRingingFill size={15} />} value={filtroNovedades} onChange={setFiltroNovedades}>
              <option value="todos">Novedades: todos</option>
              <option value="si">Aceptan novedades</option>
              <option value="no">No aceptan</option>
            </Selector>
            <Selector label="Ordenar" icono={<PiSortAscendingBold size={15} />} value={orden} onChange={(v) => setOrden(v as Orden)}>
              <option value="recientes">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
              <option value="nombre">Nombre (A–Z)</option>
              <option value="valor">Mayor bono</option>
            </Selector>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            <span className="inline-flex items-center gap-1.5">
              <PiFunnelSimpleBold size={13} style={{ color: "#D4A827" }} />
              {filtrados.length === clientes.length ? `${clientes.length} clientes` : `${filtrados.length} de ${clientes.length} clientes`}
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
            <TablaClientes filas={paginados} abierto={abierto} onToggle={(id) => setAbierto(abierto === id ? null : id)} />
            <ul className="grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:hidden">
              {paginados.map(({ c, estado }) => (
                <TarjetaCliente key={c.id} c={c} estado={estado} abierta={abierto === c.id} onToggle={() => setAbierto(abierto === c.id ? null : c.id)} />
              ))}
            </ul>
          </>
        ) : (
          <div className="admin-card flex flex-col items-center gap-2 rounded-3xl px-6 py-12 text-center">
            <PiMagnifyingGlassBold size={30} style={{ color: "rgba(212,168,39,0.6)" }} />
            <p className="text-sm font-semibold text-white">Ningún cliente coincide con los filtros.</p>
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
