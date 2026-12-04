import { useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import {
  PiUserCircleFill,
  PiIdentificationCardFill,
  PiEnvelopeSimpleFill,
  PiPhoneFill,
  PiMapPinFill,
  PiStorefrontFill,
  PiCalendarBlankFill,
  PiSealCheckFill,
  PiHourglassMediumFill,
  PiWarningCircleFill,
  PiCheckCircleFill,
  PiSpinnerGapBold,
  PiHandCoinsFill,
  PiXBold,
  PiTicketFill,
} from "react-icons/pi";
import { ApiError, cajeroConfirmarCanje, type CanjePreview } from "@/shared/api/client";

// Pieza compartida entre CanjearCodigo.tsx y BuscarCedula.tsx: ambas terminan
// mostrando la misma tarjeta de resultado y pueden confirmar el mismo canje,
// así que la vista, la normalización y el flujo de confirmación viven aquí
// una sola vez en lugar de duplicarse en los dos componentes.
export interface ResultadoVista {
  codigo: string | null;
  estado: "pendiente" | "reclamado" | null;
  vigenciaHasta: string | null;
  vencido: boolean;
  premio: { nombre: string; detalle: string; monto: number } | null;
  cliente: {
    nombres: string;
    apellidos: string;
    docTipo: string;
    docNumero: string;
    email: string;
    telefono: string;
    departamento: string;
    ciudad: string;
  };
  // Sede a la que este bono quedo asignado desde que se gano (reparto
  // equitativo) -- es la unica sede donde el cajero puede confirmar el
  // canje; el backend rechaza el intento si la sede del cajero no coincide.
  sedeAsignada: { nombre: string; direccion: string } | null;
  sedeCanje: string | null;
  canjeadoPor: string | null;
}

export function previewToVista(p: CanjePreview): ResultadoVista {
  return {
    codigo: p.codigo,
    estado: p.estado,
    vigenciaHasta: p.vigenciaHasta,
    vencido: p.vencido,
    premio: p.premio,
    cliente: p.cliente,
    sedeAsignada: p.sedeAsignada,
    sedeCanje: p.sedeCanje,
    canjeadoPor: p.canjeadoPor,
  };
}

export const cardStyle: React.CSSProperties = {
  background: "linear-gradient(160deg, #15113A 0%, #0D0A26 100%)",
  border: "1px solid rgba(212,168,39,0.18)",
  borderRadius: "1.25rem",
};

export const inputStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.04)",
  border: "1.5px solid rgba(212,168,39,0.28)",
  outline: "none",
  width: "100%",
  borderRadius: "0.75rem",
  padding: "0.85rem 1.1rem",
  color: "#EDE8FC",
  fontSize: "1rem",
  transition: "border-color 0.2s",
};

export function formatMonto(monto: number) {
  return `$${monto.toLocaleString("es-CO")}`;
}

// timeZone fija a Colombia -- ver la misma nota en admin/modules/VistaGeneral.tsx.
export function formatFecha(iso: string | null) {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("es-CO", { timeZone: "America/Bogota" });
  } catch {
    return iso;
  }
}

export interface ExitoCanje {
  premio: string;
  monto: number;
  cliente: string;
}

/** Encapsula la llamada a
 *  cajeroConfirmarCanje (el diálogo de confirmación vive en
 *  ResultadoCanjeCard). Cada pantalla decide qué hacer con el resultado
 *  (limpiar su propio input, etc.) a través del callback onExito. */
export function useConfirmarCanje() {
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  const confirmar = async (resultado: ResultadoVista, onExito: (exito: ExitoCanje) => void) => {
    if (!resultado.codigo) return;
    const nombreCompleto = `${resultado.cliente.nombres} ${resultado.cliente.apellidos}`;

    setConfirming(true);
    setError("");
    try {
      const res = await cajeroConfirmarCanje(resultado.codigo);
      onExito({ premio: res.premio.nombre, monto: res.premio.monto, cliente: nombreCompleto });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "No se pudo confirmar el canje. Intenta de nuevo.";
      setError(message);
    } finally {
      setConfirming(false);
    }
  };

  return { confirming, error, setError, confirmar };
}

function fechaCorta(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });
}

const ORO = "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)";

function DatoCliente({ icono, children }: { icono: ReactNode; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-xs" style={{ color: "rgba(237,232,252,0.6)" }}>
      <span className="flex-shrink-0" style={{ color: "#D4A827" }}>{icono}</span>
      <span className="truncate">{children}</span>
    </span>
  );
}

function Aviso({ tono, icono, children }: { tono: "rojo" | "ambar" | "gris"; icono: ReactNode; children: ReactNode }) {
  const c = { rojo: ["248,113,113", "#FCA5A5"], ambar: ["251,191,36", "#FDE68A"], gris: ["148,163,184", "#CBD5E1"] }[tono];
  return (
    <div
      className="flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm"
      style={{ background: `rgba(${c[0]},0.08)`, border: `1px solid rgba(${c[0]},0.28)`, color: c[1] }}
    >
      <span className="mt-0.5 flex-shrink-0">{icono}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

interface ResultadoCanjeCardProps {
  resultado: ResultadoVista;
  sinBono: boolean;
  confirming: boolean;
  onConfirmar: () => void;
}

export function ResultadoCanjeCard({ resultado, sinBono, confirming, onConfirmar }: ResultadoCanjeCardProps) {
  const [preguntando, setPreguntando] = useState(false);
  const puedeConfirmar = !!resultado.codigo && resultado.estado === "pendiente" && !resultado.vencido;
  const nombre = `${resultado.cliente.nombres} ${resultado.cliente.apellidos}`;

  const estado =
    resultado.estado === "reclamado"
      ? { texto: "Ya canjeado", icono: <PiSealCheckFill size={13} />, rgb: "148,163,184", color: "#CBD5E1" }
      : resultado.vencido
        ? { texto: "Vencido", icono: <PiWarningCircleFill size={13} />, rgb: "248,113,113", color: "#F87171" }
        : { texto: "Listo para canjear", icono: <PiHourglassMediumFill size={13} />, rgb: "52,211,153", color: "#34D399" };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
      className="overflow-hidden"
      style={cardStyle}
    >
      {/* Identidad del cliente -- lo más importante: el cajero la compara
          contra la cédula física que tiene enfrente. */}
      <div className="p-5 md:p-6" style={{ borderBottom: "1px dashed rgba(212,168,39,0.25)" }}>
        <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.4)" }}>
          <PiUserCircleFill size={13} /> Cliente · verifica contra la cédula
        </p>
        <p className="mt-1.5 break-words text-2xl font-black leading-tight text-white md:text-3xl">{nombre}</p>
        <p className="mt-1 flex items-center gap-2 text-lg font-black md:text-xl" style={{ color: "#ECC84C" }}>
          <PiIdentificationCardFill size={20} /> {resultado.cliente.docTipo} {resultado.cliente.docNumero}
        </p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <DatoCliente icono={<PiEnvelopeSimpleFill size={14} />}>{resultado.cliente.email}</DatoCliente>
          <DatoCliente icono={<PiPhoneFill size={14} />}>{resultado.cliente.telefono}</DatoCliente>
          <DatoCliente icono={<PiMapPinFill size={14} />}>{resultado.cliente.ciudad}, {resultado.cliente.departamento}</DatoCliente>
        </div>
      </div>

      <div className="space-y-4 p-5 md:p-6">
        {sinBono ? (
          <Aviso tono="gris" icono={<PiWarningCircleFill size={17} />}>Este cliente todavía no tiene un bono asignado.</Aviso>
        ) : (
          resultado.premio && (
            <>
              {/* Ticket del bono */}
              <div className="admin-bono-ticket flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl" style={{ background: ORO, color: "#2A1700" }}>
                    <PiTicketFill size={24} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">{resultado.premio.nombre}</p>
                    <p className="text-2xl font-black leading-tight" style={{ color: "#ECC84C" }}>{formatMonto(resultado.premio.monto)}</p>
                    {resultado.premio.detalle && (
                      <p className="text-[11px]" style={{ color: "rgba(237,232,252,0.5)" }}>{resultado.premio.detalle}</p>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black"
                    style={{ color: estado.color, background: `rgba(${estado.rgb},0.12)`, border: `1px solid rgba(${estado.rgb},0.35)` }}
                  >
                    {estado.icono} {estado.texto}
                  </span>
                  <span className="font-mono text-xs font-bold tracking-wider" style={{ color: "rgba(237,232,252,0.55)" }}>{resultado.codigo}</span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="admin-subpanel flex items-center gap-3 rounded-xl p-3">
                  <span className="admin-icono-dorado flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"><PiStorefrontFill size={17} /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.4)" }}>Sede asignada</p>
                    <p className="truncate text-sm font-bold text-white">{resultado.sedeAsignada?.nombre ?? "—"}</p>
                  </div>
                </div>
                <div className="admin-subpanel flex items-center gap-3 rounded-xl p-3">
                  <span className="admin-icono-dorado flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"><PiCalendarBlankFill size={17} /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.4)" }}>Vigente hasta</p>
                    <p className="truncate text-sm font-bold text-white">{fechaCorta(resultado.vigenciaHasta)}</p>
                  </div>
                </div>
              </div>

              {resultado.sedeAsignada && resultado.estado === "pendiente" && !resultado.vencido && (
                <Aviso tono="ambar" icono={<PiStorefrontFill size={17} />}>
                  Solo se puede canjear en <strong>{resultado.sedeAsignada.nombre}</strong>
                  {resultado.sedeAsignada.direccion ? ` (${resultado.sedeAsignada.direccion})` : ""}.
                </Aviso>
              )}
              {resultado.vencido && resultado.estado !== "reclamado" && (
                <Aviso tono="rojo" icono={<PiWarningCircleFill size={17} />}>
                  Este bono venció el {fechaCorta(resultado.vigenciaHasta)} y ya no se puede canjear.
                </Aviso>
              )}
              {resultado.estado === "reclamado" && (
                <Aviso tono="gris" icono={<PiSealCheckFill size={17} />}>
                  Ya fue canjeado{resultado.sedeCanje ? ` en ${resultado.sedeCanje}` : ""}
                  {resultado.canjeadoPor ? ` por ${resultado.canjeadoPor}` : ""}. No lo entregues de nuevo.
                </Aviso>
              )}

              <button
                onClick={() => setPreguntando(true)}
                disabled={!puedeConfirmar || confirming}
                className="cajero-boton-oro flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-black"
              >
                {confirming ? <PiSpinnerGapBold size={18} className="animate-spin" /> : <PiHandCoinsFill size={18} />}
                {confirming ? "Confirmando…" : puedeConfirmar ? "Confirmar canje" : "No disponible para canje"}
              </button>
            </>
          )
        )}
      </div>

      {preguntando && resultado.premio && (
        <ModalConfirmarCanje
          nombre={nombre}
          documento={`${resultado.cliente.docTipo} ${resultado.cliente.docNumero}`}
          premio={resultado.premio.nombre}
          monto={resultado.premio.monto}
          onCancelar={() => setPreguntando(false)}
          onConfirmar={() => { setPreguntando(false); onConfirmar(); }}
        />
      )}
    </motion.div>
  );
}

/** Confirmación de la entrega: es irreversible, así que se repiten los datos
 *  que el cajero debe haber verificado. */
function ModalConfirmarCanje({
  nombre, documento, premio, monto, onCancelar, onConfirmar,
}: { nombre: string; documento: string; premio: string; monto: number; onCancelar: () => void; onConfirmar: () => void }) {
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: "rgba(4,3,16,0.85)", backdropFilter: "blur(8px)" }}
      onClick={onCancelar}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmar-canje-titulo"
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        className="admin-modal relative w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onCancelar} aria-label="Cerrar" className="absolute right-4 top-4 rounded-lg p-1.5 hover:bg-white/10" style={{ color: "rgba(237,232,252,0.6)" }}>
          <PiXBold size={16} />
        </button>
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: ORO, color: "#2A1700" }}>
          <PiHandCoinsFill size={28} />
        </span>
        <h3 id="confirmar-canje-titulo" className="mt-4 text-center text-xl font-black text-white">¿Confirmar la entrega?</h3>
        <p className="mt-1 text-center text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
          Esta acción no se puede deshacer. El canje queda a tu nombre.
        </p>

        <div className="admin-subpanel mt-5 space-y-2.5 rounded-2xl p-4 text-sm">
          <p className="flex items-center justify-between gap-3">
            <span style={{ color: "rgba(237,232,252,0.5)" }}>Cliente</span>
            <strong className="truncate text-right text-white">{nombre}</strong>
          </p>
          <p className="flex items-center justify-between gap-3">
            <span style={{ color: "rgba(237,232,252,0.5)" }}>Documento</span>
            <strong className="text-white">{documento}</strong>
          </p>
          <p className="flex items-center justify-between gap-3">
            <span style={{ color: "rgba(237,232,252,0.5)" }}>{premio}</span>
            <strong className="text-lg" style={{ color: "#ECC84C" }}>{formatMonto(monto)}</strong>
          </p>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={onCancelar}
            className="rounded-2xl py-3.5 text-sm font-bold transition-colors hover:bg-white/10"
            style={{ color: "rgba(237,232,252,0.8)", border: "1px solid rgba(255,255,255,0.14)" }}
          >
            Cancelar
          </button>
          <button onClick={onConfirmar} className="cajero-boton-oro flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black" autoFocus>
            <PiCheckCircleFill size={18} /> Sí, entregar
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}

export function ErrorPill({ message }: { message: string }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-2.5 rounded-2xl px-4 py-3 text-sm"
      style={{ background: "rgba(248,113,113,0.08)", color: "#FCA5A5", border: "1px solid rgba(248,113,113,0.3)" }}
      role="alert"
    >
      <PiWarningCircleFill size={18} className="mt-px flex-shrink-0" /> {message}
    </motion.p>
  );
}

/** Banner de canje confirmado, compartido por Canjear Código y Buscar por Cédula. */
export function ExitoBanner({ exito }: { exito: ExitoCanje }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-start gap-3 rounded-2xl px-5 py-4"
      style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.04))", border: "1px solid rgba(52,211,153,0.4)" }}
      role="status"
    >
      <PiCheckCircleFill size={26} className="flex-shrink-0" style={{ color: "#34D399" }} />
      <div>
        <p className="text-sm font-black" style={{ color: "#6EE7B7" }}>Canje confirmado</p>
        <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.75)" }}>
          Entrega <strong className="text-white">{exito.premio}</strong> (<strong style={{ color: "#ECC84C" }}>{formatMonto(exito.monto)}</strong>) a{" "}
          <strong className="text-white">{exito.cliente}</strong>.
        </p>
      </div>
    </motion.div>
  );
}
