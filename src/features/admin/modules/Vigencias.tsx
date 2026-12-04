import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiHourglassHighFill,
  PiTicketFill,
  PiCalendarDotsFill,
  PiCalendarCheckFill,
  PiCalendarPlusFill,
  PiSealCheckFill,
  PiGiftFill,
  PiWarningFill,
  PiPencilSimpleFill,
  PiClockCounterClockwiseBold,
  PiCaretDownBold,
  PiXBold,
  PiArrowRightBold,
  PiUserCircleFill,
  PiNotePencilFill,
  PiCheckBold,
  PiHashBold,
  PiTimerFill,
} from "react-icons/pi";
import {
  ApiError,
  adminActualizarVigencia,
  adminFetchPremios,
  adminFetchVigenciaHistorial,
  type AdminPremio,
  type CambioVigencia,
} from "@/shared/api/client";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { CASCADA, Conteo, ENTRADA, pesos } from "../ui";

const TZ = "America/Bogota";
const DIA_MS = 86400000;

// timeZone fija a Colombia -- ver la misma nota en admin/modules/VistaGeneral.tsx.
function formatFecha(fecha: string | Date) {
  return new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}
function formatFechaLarga(fecha: string | Date) {
  return new Date(fecha).toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
}
function formatFechaHora(fecha: string) {
  return new Date(fecha).toLocaleString("es-CO", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: TZ });
}
/** "2026-12-31" (dia en Colombia), el formato que pide el <input type="date"> y la API. */
function isoCol(fecha: Date) {
  return fecha.toLocaleDateString("en-CA", { timeZone: TZ });
}
/** Fin del dia en Colombia, igual que lo guarda el backend. */
function finDelDia(iso: string) {
  return new Date(`${iso}T23:59:59-05:00`);
}
function diasHasta(fecha: Date) {
  return Math.ceil((fecha.getTime() - Date.now()) / DIA_MS);
}

type Estado = "vigente" | "por-vencer" | "vencido" | "inactivo";

function estadoDe(p: AdminPremio): Estado {
  if (!p.activo) return "inactivo";
  const dias = diasHasta(new Date(p.vigenciaHasta));
  if (dias <= 0) return "vencido";
  if (dias <= 7) return "por-vencer";
  return "vigente";
}

const ESTADOS: Record<Estado, { label: string; color: string; acento: string }> = {
  vigente: { label: "Vigente", color: "#34D399", acento: "16 185 129" },
  "por-vencer": { label: "Por vencer", color: "#FBBF24", acento: "245 158 11" },
  vencido: { label: "Vencido", color: "#F87171", acento: "248 113 113" },
  inactivo: { label: "Inactivo", color: "#94A3B8", acento: "148 163 184" },
};

// ── Modal: modificar vigencia ─────────────────────────────────────────────
const MOTIVOS = ["Extensión por baja participación", "Ajuste de la campaña", "Cierre anticipado", "Corrección de fecha"];

function ModalVigencia({ premio, onClose, onDone }: { premio: AdminPremio; onClose: () => void; onDone: () => void }) {
  const actual = new Date(premio.vigenciaHasta);
  // Las sumas rapidas parten de la vigencia actual, o de hoy si ya vencio.
  const base = actual.getTime() > Date.now() ? actual : new Date();
  const [nueva, setNueva] = useState("");
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [errorForm, setErrorForm] = useState<string | null>(null);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !enviando) onClose();
    };
    window.addEventListener("keydown", alTeclear);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = previo;
    };
  }, [onClose, enviando]);

  const sumar = (dias: number) => setNueva(isoCol(new Date(base.getTime() + dias * DIA_MS)));
  const fechaNueva = nueva ? finDelDia(nueva) : null;
  const diasNueva = fechaNueva ? diasHasta(fechaNueva) : null;
  const acorta = fechaNueva ? fechaNueva.getTime() < actual.getTime() : false;

  const enviar = async () => {
    if (!nueva) return setErrorForm("Elige la nueva fecha de vigencia.");
    if (motivo.trim().length < 3) return setErrorForm("Escribe el motivo del cambio (mínimo 3 caracteres).");
    setEnviando(true);
    setErrorForm(null);
    try {
      await adminActualizarVigencia(premio.id, { nueva, motivo: motivo.trim() });
      onDone();
    } catch (err) {
      setErrorForm(err instanceof ApiError ? err.message : "No se pudo actualizar la vigencia.");
      setEnviando(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
      style={{ background: "rgba(4,3,16,0.85)", backdropFilter: "blur(8px)" }}
      onClick={() => !enviando && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vigencia-titulo"
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        className="admin-modal relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 p-5 pb-4 sm:p-6 sm:pb-4" style={{ borderBottom: "1px solid rgba(212,168,39,0.15)" }}>
          <span
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl"
            style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}
          >
            <PiCalendarPlusFill size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: "#D4A827" }}>Modificar vigencia</p>
            <h2 id="vigencia-titulo" className="text-lg font-black text-white">
              {premio.nombre} · <span style={{ color: "#ECC84C" }}>{pesos(premio.monto)}</span>
            </h2>
          </div>
          <button onClick={onClose} disabled={enviando} aria-label="Cerrar" className="rounded-full p-2 transition-colors hover:bg-white/10" style={{ color: "rgba(237,232,252,0.7)" }}>
            <PiXBold size={15} />
          </button>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          {/* Actual -> nueva */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="admin-subpanel rounded-2xl p-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.45)" }}>Actual</p>
              <p className="mt-0.5 text-sm font-black text-white">{formatFecha(actual)}</p>
              <p className="text-[11px]" style={{ color: "rgba(237,232,252,0.45)" }}>11:59 p. m.</p>
            </div>
            <PiArrowRightBold size={16} style={{ color: "#D4A827" }} />
            <div className="rounded-2xl p-3" style={{ background: "rgba(212,168,39,0.08)", border: `1px solid ${fechaNueva ? "rgba(212,168,39,0.45)" : "rgba(255,255,255,0.08)"}` }}>
              <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "#D4A827" }}>Nueva</p>
              <p className="mt-0.5 text-sm font-black text-white">{fechaNueva ? formatFecha(fechaNueva) : "—"}</p>
              <p className="text-[11px]" style={{ color: "rgba(237,232,252,0.45)" }}>
                {diasNueva === null ? "Elige una fecha" : diasNueva > 0 ? `En ${diasNueva} día${diasNueva === 1 ? "" : "s"}` : "Ya vencida"}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="vigencia-fecha" className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>
              Nueva fecha de vigencia
            </label>
            <div className="admin-filtro flex items-center gap-3 rounded-xl px-3">
              <PiCalendarDotsFill size={17} style={{ color: "#D4A827" }} />
              <input
                id="vigencia-fecha"
                type="date"
                value={nueva}
                onChange={(e) => setNueva(e.target.value)}
                className="w-full bg-transparent py-3 text-sm font-semibold text-white outline-none [color-scheme:dark]"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {[7, 15, 30, 60].map((d) => (
                <button key={d} type="button" onClick={() => sumar(d)} className="admin-chip rounded-full px-3 py-1.5 text-xs font-bold">
                  +{d} días
                </button>
              ))}
            </div>
            {acorta && (
              <p className="mt-2.5 flex items-start gap-1.5 text-xs" style={{ color: "#FBBF24" }}>
                <PiWarningFill size={14} className="mt-px flex-shrink-0" />
                La nueva fecha es anterior a la actual: la vigencia se acortará.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="vigencia-motivo" className="mb-2 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>
              Motivo del cambio
            </label>
            <div className="admin-filtro flex items-start gap-3 rounded-xl px-3">
              <PiNotePencilFill size={17} className="mt-3 flex-shrink-0" style={{ color: "#D4A827" }} />
              <textarea
                id="vigencia-motivo"
                rows={3}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ej: extensión por baja participación"
                className="w-full resize-none bg-transparent py-3 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]"
              />
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {MOTIVOS.map((m) => (
                <button key={m} type="button" onClick={() => setMotivo(m)} aria-pressed={motivo === m} className="admin-chip rounded-full px-3 py-1.5 text-xs font-bold">
                  {m}
                </button>
              ))}
            </div>
          </div>

          {errorForm && <AdminError message={errorForm} />}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              onClick={onClose}
              disabled={enviando}
              className="rounded-xl px-5 py-3 text-sm font-bold transition-colors hover:text-white"
              style={{ color: "rgba(237,232,252,0.6)", border: "1px solid rgba(255,255,255,0.12)" }}
            >
              Cancelar
            </button>
            <button
              onClick={enviar}
              disabled={enviando}
              className="flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 26px -10px rgba(212,168,39,0.75)" }}
            >
              <PiCheckBold size={15} />
              {enviando ? "Guardando..." : "Confirmar cambio"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}

// ── Historial de cambios (linea de tiempo) ────────────────────────────────
function Historial({ premioId }: { premioId: number }) {
  const [historial, setHistorial] = useState<CambioVigencia[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminFetchVigenciaHistorial(premioId)
      .then((res) => setHistorial(res.historial))
      .catch((err) => setError(err instanceof ApiError ? err.message : "No se pudo cargar el historial."));
  }, [premioId]);

  if (error) return <AdminError message={error} />;
  if (!historial) return <p className="py-3 text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>Cargando historial…</p>;
  if (historial.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1.5 py-6 text-center">
        <PiClockCounterClockwiseBold size={24} style={{ color: "rgba(212,168,39,0.5)" }} />
        <p className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>Esta vigencia no se ha modificado nunca.</p>
      </div>
    );
  }

  return (
    <ol className="relative space-y-4 pl-6">
      <span className="absolute bottom-2 left-[7px] top-2 w-px" style={{ background: "linear-gradient(180deg, rgba(212,168,39,0.6), rgba(212,168,39,0.05))" }} />
      {historial.map((h, i) => (
        <motion.li key={h.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="relative">
          <span
            className="absolute -left-6 top-1 h-[15px] w-[15px] rounded-full border-2"
            style={{ borderColor: "#D4A827", background: i === 0 ? "#ECC84C" : "#0C0924" }}
          />
          <p className="flex flex-wrap items-center gap-1.5 text-sm">
            <span style={{ color: "rgba(237,232,252,0.55)" }} className="line-through decoration-1">{formatFecha(h.anterior)}</span>
            <PiArrowRightBold size={12} style={{ color: "#D4A827" }} />
            <strong style={{ color: "#ECC84C" }}>{formatFecha(h.nueva)}</strong>
          </p>
          <p className="mt-0.5 text-[13px] text-white">{h.motivo}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]" style={{ color: "rgba(237,232,252,0.45)" }}>
            <span className="inline-flex items-center gap-1"><PiUserCircleFill size={12} /> {h.registradoPor}</span>
            <span>{formatFechaHora(h.creadoEn)}</span>
            <span>{h.bonosAfectados} bono{h.bonosAfectados === 1 ? "" : "s"} afectado{h.bonosAfectados === 1 ? "" : "s"}</span>
          </p>
        </motion.li>
      ))}
    </ol>
  );
}

// ── Tarjeta de premio ─────────────────────────────────────────────────────
function Cifra({ icono, label, valor, color }: { icono: ReactNode; label: string; valor: ReactNode; color?: string }) {
  return (
    <div className="admin-subpanel min-w-0 rounded-xl p-3">
      <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.45)" }}>
        <span style={{ color: "#D4A827" }}>{icono}</span>
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-black tabular-nums" style={{ color: color ?? "#fff" }}>{valor}</p>
    </div>
  );
}

function TarjetaPremio({ premio, onEditar }: { premio: AdminPremio; onEditar: () => void }) {
  const [historialAbierto, setHistorialAbierto] = useState(false);
  const estado = estadoDe(premio);
  const e = ESTADOS[estado];
  const vence = new Date(premio.vigenciaHasta);
  const dias = Math.max(0, diasHasta(vence));
  const tasa = premio.entregados > 0 ? Math.round((premio.canjeados / premio.entregados) * 100) : 0;
  const sinCanjear = Math.max(0, premio.entregados - premio.canjeados);

  return (
    <motion.article variants={ENTRADA} layout="position" className="admin-premio relative overflow-hidden rounded-3xl" style={{ ["--acento" as string]: e.acento }}>
      {/* Cabecera tipo boleto */}
      <div className="relative flex items-start gap-4 p-5 sm:p-6">
        <span
          className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl"
          style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 24px -12px rgba(212,168,39,0.8)" }}
        >
          <PiTicketFill size={28} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.16em]"
              style={{ color: e.color, background: `${e.color}17`, border: `1px solid ${e.color}50` }}
            >
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: e.color, boxShadow: `0 0 6px ${e.color}` }} />
              {e.label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold" style={{ color: "rgba(237,232,252,0.6)", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" }}>
              <PiHashBold size={10} />
              {premio.clave}
            </span>
          </div>
          <h2 className="mt-1.5 truncate text-lg font-black text-white sm:text-xl">{premio.nombre}</h2>
          <p className="text-2xl font-black" style={{ color: "#ECC84C" }}>{pesos(premio.monto)}</p>
        </div>

        <div className="flex-shrink-0 text-right">
          <p className="text-4xl font-black leading-none tabular-nums sm:text-5xl" style={{ color: estado === "vigente" ? "#fff" : e.color }}>
            <Conteo valor={dias} />
          </p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.45)" }}>
            {dias === 1 ? "día restante" : "días restantes"}
          </p>
        </div>
      </div>

      {/* Linea perforada del boleto */}
      <div className="admin-premio-corte" aria-hidden="true" />

      <div className="space-y-4 p-5 pt-4 sm:p-6 sm:pt-5">
        <div className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5" style={{ background: `rgb(${e.acento} / 0.08)`, border: `1px solid rgb(${e.acento} / 0.25)` }}>
          <PiCalendarCheckFill size={18} style={{ color: e.color }} className="flex-shrink-0" />
          <p className="min-w-0 text-[13px]" style={{ color: "rgba(237,232,252,0.75)" }}>
            {estado === "vencido" ? "Venció el " : "Vigente hasta el "}
            <strong className="capitalize text-white">{formatFechaLarga(vence)}</strong>, 11:59 p. m.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <Cifra icono={<PiGiftFill size={12} />} label="Entregados" valor={<Conteo valor={premio.entregados} />} />
          <Cifra icono={<PiSealCheckFill size={12} />} label="Canjeados" valor={<Conteo valor={premio.canjeados} />} color="#34D399" />
          <Cifra icono={<PiTimerFill size={12} />} label="Sin canjear" valor={<Conteo valor={sinCanjear} />} color="#FBBF24" />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.5)" }}>Tasa de canje</span>
            <span className="font-black tabular-nums" style={{ color: "#ECC84C" }}>{tasa}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: "linear-gradient(90deg, #B8891A, #ECC84C)" }}
              initial={{ width: 0 }}
              animate={{ width: `${tasa}%` }}
              transition={{ duration: 1, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            onClick={onEditar}
            className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition-all hover:-translate-y-0.5 hover:brightness-110"
            style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 24px -12px rgba(212,168,39,0.75)" }}
          >
            <PiPencilSimpleFill size={15} />
            Modificar vigencia
          </button>
          <button
            onClick={() => setHistorialAbierto((v) => !v)}
            aria-expanded={historialAbierto}
            className="admin-pastilla flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"
          >
            <PiClockCounterClockwiseBold size={15} />
            Historial de cambios
            <motion.span animate={{ rotate: historialAbierto ? 180 : 0 }} className="flex">
              <PiCaretDownBold size={12} />
            </motion.span>
          </button>
        </div>

        <AnimatePresence initial={false}>
          {historialAbierto && (
            <motion.div
              key="historial"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
              className="overflow-hidden"
            >
              <div className="admin-subpanel rounded-2xl p-4">
                <p className="mb-4 text-[10px] font-black uppercase tracking-[0.24em]" style={{ color: "#D4A827" }}>Historial de cambios</p>
                <Historial premioId={premio.id} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.article>
  );
}

// ── Modulo ────────────────────────────────────────────────────────────────
export default function Vigencias() {
  const { data, loading, error, setData } = useAdminFetch(adminFetchPremios);
  const [editando, setEditando] = useState<AdminPremio | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const premios = data.premios;
  const recargar = async () => {
    const nombre = editando?.nombre;
    setData(await adminFetchPremios());
    setEditando(null);
    setAviso(`Vigencia de ${nombre ?? "el premio"} actualizada.`);
  };

  const activos = premios.filter((p) => estadoDe(p) === "vigente" || estadoDe(p) === "por-vencer");
  const proximo = [...activos].sort((a, b) => a.vigenciaHasta.localeCompare(b.vigenciaHasta))[0];
  const entregados = premios.reduce((a, p) => a + p.entregados, 0);
  const canjeados = premios.reduce((a, p) => a + p.canjeados, 0);
  const vencidos = premios.filter((p) => estadoDe(p) === "vencido").length;

  const resumen: { label: string; valor: ReactNode; nota: string; icon: ReactNode; acento: string }[] = [
    { label: "Premios vigentes", valor: <Conteo valor={activos.length} />, nota: vencidos ? `${vencidos} vencido${vencidos === 1 ? "" : "s"}` : `De ${premios.length} en el catálogo`, icon: <PiSealCheckFill size={18} />, acento: "16 185 129" },
    {
      label: "Próximo a vencer",
      valor: proximo ? <><Conteo valor={Math.max(0, diasHasta(new Date(proximo.vigenciaHasta)))} /> <span className="text-lg">días</span></> : "—",
      nota: proximo ? `${proximo.nombre} · ${formatFecha(proximo.vigenciaHasta)}` : "Ningún premio vigente",
      icon: <PiHourglassHighFill size={18} />,
      acento: "245 158 11",
    },
    { label: "Bonos entregados", valor: <Conteo valor={entregados} />, nota: "Por la ruleta, en total", icon: <PiGiftFill size={18} />, acento: "212 168 39" },
    { label: "Bonos canjeados", valor: <Conteo valor={canjeados} />, nota: `${entregados ? Math.round((canjeados / entregados) * 100) : 0}% de los entregados`, icon: <PiCalendarCheckFill size={18} />, acento: "139 92 232" },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Encabezado ─────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-encabezado relative overflow-hidden rounded-3xl p-5 md:p-7">
          <div className="flex items-center gap-4">
            <span
              className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl"
              style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700", boxShadow: "0 10px 30px -10px rgba(212,168,39,0.7)" }}
            >
              <PiHourglassHighFill size={28} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Administración</p>
              <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
                <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Vigencias</span> de los bonos
              </h1>
              <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>Hasta cuándo se puede cobrar cada premio, y el historial de cada cambio.</p>
            </div>
          </div>
        </motion.section>

        {/* ── Resumen ────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {resumen.map((r) => (
            <motion.div key={r.label} variants={ENTRADA} whileHover={{ y: -4 }} className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5" style={{ ["--acento" as string]: r.acento }}>
              <div className="flex items-start gap-3">
                <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{r.icon}</span>
                <div className="min-w-0">
                  <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px]" style={{ color: "rgba(237,232,252,0.5)" }}>{r.label}</p>
                  <p className="text-2xl font-black tabular-nums text-white sm:text-3xl">{r.valor}</p>
                </div>
              </div>
              <p className="mt-2 truncate text-[11px] sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{r.nota}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Premios ────────────────────────────────────── */}
        {premios.length > 0 ? (
          <motion.div variants={CASCADA} className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2 2xl:grid-cols-3">
            {premios.map((p) => (
              <TarjetaPremio key={p.id} premio={p} onEditar={() => setEditando(p)} />
            ))}
          </motion.div>
        ) : (
          <div className="admin-card flex flex-col items-center gap-2 rounded-3xl px-6 py-12 text-center">
            <PiTicketFill size={30} style={{ color: "rgba(212,168,39,0.6)" }} />
            <p className="text-sm font-semibold text-white">No hay premios configurados.</p>
          </div>
        )}
      </motion.div>

      {editando && <ModalVigencia premio={editando} onClose={() => setEditando(null)} onDone={recargar} />}

      <AnimatePresence>
        {aviso && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed bottom-5 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
            style={{ background: "#0F2A22", color: "#34D399", border: "1px solid rgba(16,185,129,0.45)", boxShadow: "0 16px 40px -12px rgba(0,0,0,0.8)" }}
          >
            <PiSealCheckFill size={17} /> {aviso}
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
