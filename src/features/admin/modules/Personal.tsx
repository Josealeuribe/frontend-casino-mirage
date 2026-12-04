import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiIdentificationBadgeFill,
  PiUserPlusFill,
  PiUsersThreeFill,
  PiWifiHighBold,
  PiCashRegisterFill,
  PiSealCheckFill,
  PiMagnifyingGlassBold,
  PiStorefrontFill,
  PiPencilSimpleFill,
  PiKeyFill,
  PiTrashFill,
  PiXBold,
  PiEnvelopeSimpleFill,
  PiUserFill,
  PiCrownSimpleFill,
  PiCopyBold,
  PiCheckBold,
  PiWarningFill,
  PiShieldCheckFill,
  PiClockFill,
  PiFunnelSimpleBold,
  PiProhibitFill,
} from "react-icons/pi";
import {
  ApiError,
  adminActualizarUsuario,
  adminCrearUsuario,
  adminEliminarUsuario,
  adminFetchUsuarios,
  adminRestablecerPassword,
  cajeroFetchSedes,
  type AdminUsuario,
} from "@/shared/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { useAdminFetch } from "../useAdminFetch";
import { AdminCargando, AdminError } from "../AdminStates";
import { CASCADA, Conteo, ENTRADA, Selector } from "../ui";

const TZ = "America/Bogota";
type Sede = { clave: string; nombre: string };

function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}

/** "hace 5 min", "hace 3 h", "hace 2 días"; o la fecha si es mas vieja. */
function haceCuanto(fecha: string | null) {
  if (!fecha) return "Nunca ha ingresado";
  const min = Math.round((Date.now() - new Date(fecha).getTime()) / 60000);
  if (min < 1) return "Hace un momento";
  if (min < 60) return `Hace ${min} min`;
  if (min < 1440) return `Hace ${Math.floor(min / 60)} h`;
  if (min < 7 * 1440) return `Hace ${Math.floor(min / 1440)} día${min < 2880 ? "" : "s"}`;
  return new Date(fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
}

// ── Piezas ────────────────────────────────────────────────────────────────
function Avatar({ u, grande = false }: { u: AdminUsuario; grande?: boolean }) {
  const admin = u.rol === "admin";
  return (
    <span className="relative flex-shrink-0">
      <span
        className={`flex items-center justify-center rounded-full font-black ${grande ? "h-12 w-12 text-sm" : "h-10 w-10 text-[13px]"}`}
        style={
          admin
            ? { background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }
            : { background: "linear-gradient(135deg, #A78BFA 0%, #7C3AED 100%)", color: "#fff" }
        }
      >
        {iniciales(u.nombre)}
      </span>
      <span
        className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2"
        style={{ borderColor: "#0E0B28", background: u.enLinea ? "#34D399" : "#475569" }}
        title={u.enLinea ? "En línea" : "Fuera de línea"}
      />
    </span>
  );
}

function InsigniaRol({ rol }: { rol: AdminUsuario["rol"] }) {
  const admin = rol === "admin";
  const color = admin ? "#ECC84C" : "#B9A0F5";
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ color, background: `${color}17`, border: `1px solid ${color}45` }}>
      {admin ? <PiCrownSimpleFill size={12} /> : <PiCashRegisterFill size={12} />}
      {admin ? "Administrador" : "Cajero"}
    </span>
  );
}

function Presencia({ u }: { u: AdminUsuario }) {
  return u.enLinea ? (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold" style={{ color: "#34D399" }}>
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34D399]" />
      </span>
      En línea
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
      <PiClockFill size={12} />
      {haceCuanto(u.ultimaActividad)}
    </span>
  );
}

/** Interruptor Activo/Inactivo. */
function Interruptor({ activo, onChange, deshabilitado, titulo }: { activo: boolean; onChange: () => void; deshabilitado?: boolean; titulo?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      disabled={deshabilitado}
      title={titulo}
      className="admin-switch inline-flex items-center gap-2 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span className="admin-switch-pista relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full">
        <motion.span
          className="absolute h-4 w-4 rounded-full bg-white shadow"
          animate={{ left: activo ? 18 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 32 }}
        />
      </span>
      <span className="text-xs font-bold" style={{ color: activo ? "#34D399" : "rgba(237,232,252,0.5)" }}>
        {activo ? "Activo" : "Inactivo"}
      </span>
    </button>
  );
}

function BotonIcono({ icono, label, onClick, peligro, deshabilitado }: { icono: ReactNode; label: string; onClick: () => void; peligro?: boolean; deshabilitado?: boolean }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      disabled={deshabilitado}
      title={label}
      aria-label={label}
      className={`admin-accion flex h-9 w-9 items-center justify-center rounded-lg disabled:cursor-not-allowed disabled:opacity-35 ${peligro ? "admin-accion-peligro" : ""}`}
    >
      {icono}
    </button>
  );
}

// ── Ventana modal base ────────────────────────────────────────────────────
function Ventana({ titulo, sub, icono, onClose, bloqueada, children, peligro }: { titulo: string; sub?: string; icono: ReactNode; onClose: () => void; bloqueada?: boolean; children: ReactNode; peligro?: boolean }) {
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !bloqueada) onClose();
    };
    window.addEventListener("keydown", alTeclear);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = previo;
    };
  }, [onClose, bloqueada]);

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
      style={{ background: "rgba(4,3,16,0.85)", backdropFilter: "blur(8px)" }}
      onClick={() => !bloqueada && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        className="admin-modal relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4 p-5 pb-4 sm:p-6 sm:pb-4" style={{ borderBottom: "1px solid rgba(212,168,39,0.15)" }}>
          <span
            className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl"
            style={
              peligro
                ? { background: "rgba(248,113,113,0.15)", color: "#F87171", border: "1px solid rgba(248,113,113,0.4)" }
                : { background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }
            }
          >
            {icono}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-black text-white">{titulo}</h2>
            {sub && <p className="text-xs" style={{ color: "rgba(237,232,252,0.55)" }}>{sub}</p>}
          </div>
          <button onClick={onClose} disabled={bloqueada} aria-label="Cerrar" className="rounded-full p-2 transition-colors hover:bg-white/10" style={{ color: "rgba(237,232,252,0.7)" }}>
            <PiXBold size={15} />
          </button>
        </div>
        <div className="p-5 sm:p-6">{children}</div>
      </motion.div>
    </div>,
    document.body,
  );
}

const BOTON_DORADO = {
  background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
  color: "#2A1700",
  boxShadow: "0 10px 26px -10px rgba(212,168,39,0.75)",
};

function Campo({ label, icono, children }: { label: string; icono: ReactNode; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>{label}</span>
      <span className="admin-filtro flex items-center gap-3 rounded-xl px-3">
        <span className="flex-shrink-0" style={{ color: "#D4A827" }}>{icono}</span>
        {children}
      </span>
    </label>
  );
}

// ── Crear / editar ────────────────────────────────────────────────────────
function FormularioMiembro({
  sedes,
  usuario,
  esUnoMismo,
  onClose,
  onGuardado,
}: {
  sedes: Sede[];
  usuario: AdminUsuario | null;
  esUnoMismo: boolean;
  onClose: () => void;
  onGuardado: (msg: string, temporal?: { nombre: string; temporal: string }) => void;
}) {
  const editando = usuario !== null;
  const [nombre, setNombre] = useState(usuario?.nombre ?? "");
  const [email, setEmail] = useState(usuario?.email ?? "");
  const [rol, setRol] = useState<"admin" | "cajero">(usuario?.rol ?? "cajero");
  const [sedeClave, setSedeClave] = useState(usuario?.sedeClave ?? "");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !email.trim()) return setError("Nombre y correo son obligatorios.");
    if (rol === "cajero" && !sedeClave) return setError("Un cajero debe tener una sede asignada.");
    setEnviando(true);
    setError(null);
    try {
      if (editando) {
        await adminActualizarUsuario(usuario.id, { nombre: nombre.trim(), email: email.trim(), rol, sedeClave: sedeClave || null });
        onGuardado(`Se guardaron los cambios de ${nombre.trim()}.`);
      } else {
        const res = await adminCrearUsuario({ nombre: nombre.trim(), email: email.trim(), rol, sedeClave: sedeClave || undefined });
        onGuardado(`${res.usuario.nombre} fue agregado al personal.`, { nombre: res.usuario.nombre, temporal: res.temporal });
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo guardar.");
      setEnviando(false);
    }
  };

  return (
    <Ventana
      titulo={editando ? "Editar miembro" : "Agregar miembro"}
      sub={editando ? usuario.email : "Se generará una contraseña temporal para su primer ingreso."}
      icono={editando ? <PiPencilSimpleFill size={22} /> : <PiUserPlusFill size={22} />}
      onClose={onClose}
      bloqueada={enviando}
    >
      <form onSubmit={enviar} className="space-y-4">
        <Campo label="Nombre completo" icono={<PiUserFill size={16} />}>
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Laura Gómez" className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]" />
        </Campo>
        <Campo label="Correo" icono={<PiEnvelopeSimpleFill size={16} />}>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nombre@centroclubmirage.co" className="w-full bg-transparent py-3 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]" />
        </Campo>

        <div>
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>Rol</span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: "cajero", label: "Cajero", desc: "Valida y entrega bonos", icon: <PiCashRegisterFill size={18} /> },
                { id: "admin", label: "Administrador", desc: "Acceso a todo el panel", icon: <PiCrownSimpleFill size={18} /> },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRol(r.id)}
                aria-pressed={rol === r.id}
                disabled={esUnoMismo && r.id === "cajero"}
                className="admin-opcion-rol rounded-xl p-3 text-left disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="flex items-center gap-2 text-sm font-black">
                  {r.icon} {r.label}
                </span>
                <span className="mt-0.5 block text-[11px]" style={{ color: "rgba(237,232,252,0.55)" }}>{r.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>
            Sede {rol === "admin" && <span className="normal-case tracking-normal">(opcional)</span>}
          </span>
          <Selector label="Sede" icono={<PiStorefrontFill size={16} />} value={sedeClave} onChange={setSedeClave}>
            <option value="">{rol === "admin" ? "Sin sede (ambas sedes)" : "Elige la sede del cajero"}</option>
            {sedes.map((s) => (
              <option key={s.clave} value={s.clave}>{s.nombre}</option>
            ))}
          </Selector>
        </div>

        {error && <AdminError message={error} />}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={enviando} className="rounded-xl px-5 py-3 text-sm font-bold transition-colors hover:text-white" style={{ color: "rgba(237,232,252,0.6)", border: "1px solid rgba(255,255,255,0.12)" }}>
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className="flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110 disabled:opacity-50" style={BOTON_DORADO}>
            <PiCheckBold size={15} />
            {enviando ? "Guardando..." : editando ? "Guardar cambios" : "Crear miembro"}
          </button>
        </div>
      </form>
    </Ventana>
  );
}

// ── Contraseña temporal ───────────────────────────────────────────────────
function VentanaTemporal({ nombre, temporal, onClose }: { nombre: string; temporal: string; onClose: () => void }) {
  const [copiada, setCopiada] = useState(false);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(temporal);
      setCopiada(true);
    } catch {
      setCopiada(false);
    }
  };
  return (
    <Ventana titulo="Contraseña temporal" sub={`Para ${nombre}`} icono={<PiKeyFill size={22} />} onClose={onClose}>
      <p className="text-sm" style={{ color: "rgba(237,232,252,0.7)" }}>
        Cópiala y entrégasela ahora: <strong className="text-white">no se volverá a mostrar</strong>. En su primer ingreso deberá cambiarla.
      </p>
      <div className="mt-4 flex items-center gap-2 rounded-2xl p-2 pl-4" style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.35)" }}>
        <span className="min-w-0 flex-1 select-all truncate font-mono text-lg font-black tracking-wider" style={{ color: "#34D399" }}>{temporal}</span>
        <button onClick={copiar} className="flex flex-shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black" style={{ background: "rgba(16,185,129,0.18)", color: "#34D399" }}>
          {copiada ? <PiCheckBold size={14} /> : <PiCopyBold size={14} />}
          {copiada ? "Copiada" : "Copiar"}
        </button>
      </div>
      <button onClick={onClose} className="mt-5 w-full rounded-xl py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110" style={BOTON_DORADO}>
        Ya la entregué
      </button>
    </Ventana>
  );
}

// ── Confirmaciones ────────────────────────────────────────────────────────
function VentanaConfirmar({
  titulo,
  icono,
  peligro,
  children,
  textoBoton,
  onConfirmar,
  onClose,
  extra,
}: {
  titulo: string;
  icono: ReactNode;
  peligro?: boolean;
  children: ReactNode;
  textoBoton?: string;
  onConfirmar?: () => Promise<void>;
  onClose: () => void;
  extra?: ReactNode;
}) {
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmar = async () => {
    if (!onConfirmar) return;
    setEnviando(true);
    setError(null);
    try {
      await onConfirmar();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo completar la acción.");
      setEnviando(false);
    }
  };
  return (
    <Ventana titulo={titulo} icono={icono} onClose={onClose} bloqueada={enviando} peligro={peligro}>
      <div className="text-sm leading-relaxed" style={{ color: "rgba(237,232,252,0.75)" }}>{children}</div>
      {error && <div className="mt-4"><AdminError message={error} /></div>}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button onClick={onClose} disabled={enviando} className="rounded-xl px-5 py-3 text-sm font-bold transition-colors hover:text-white" style={{ color: "rgba(237,232,252,0.6)", border: "1px solid rgba(255,255,255,0.12)" }}>
          {onConfirmar ? "Cancelar" : "Entendido"}
        </button>
        {extra}
        {onConfirmar && textoBoton && (
          <button
            onClick={confirmar}
            disabled={enviando}
            className="rounded-xl px-6 py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110 disabled:opacity-50"
            style={peligro ? { background: "linear-gradient(135deg, #F87171, #DC2626)", color: "#fff", boxShadow: "0 10px 26px -10px rgba(220,38,38,0.7)" } : BOTON_DORADO}
          >
            {enviando ? "Procesando..." : textoBoton}
          </button>
        )}
      </div>
    </Ventana>
  );
}

// ── Modulo ────────────────────────────────────────────────────────────────
type Filtro = "todos" | "admin" | "cajero" | "inactivos";
type Accion =
  | { tipo: "crear" }
  | { tipo: "editar"; u: AdminUsuario }
  | { tipo: "eliminar"; u: AdminUsuario }
  | { tipo: "clave"; u: AdminUsuario }
  | { tipo: "estado"; u: AdminUsuario };

export default function Personal() {
  const { data, loading, error, setData } = useAdminFetch(adminFetchUsuarios);
  const { data: sedesData } = useAdminFetch(cajeroFetchSedes);
  const { user } = useAuth();
  const [accion, setAccion] = useState<Accion | null>(null);
  const [temporal, setTemporal] = useState<{ nombre: string; temporal: string } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [filtroSede, setFiltroSede] = useState("todas");

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  if (loading) return <AdminCargando />;
  if (error) return <AdminError message={error} />;
  if (!data) return null;

  const usuarios = data.usuarios;
  const sedes: Sede[] = sedesData?.sedes ?? [];
  const esYo = (u: AdminUsuario) => user?.kind === "staff" && user.id === u.id;

  const recargar = async () => setData(await adminFetchUsuarios());
  const cerrar = () => setAccion(null);
  const terminar = async (msg: string) => {
    setAccion(null);
    setAviso(msg);
    await recargar();
  };

  const q = busqueda.trim().toLowerCase();
  const filtrados = usuarios
    .filter((u) => {
      if (filtro === "admin" && u.rol !== "admin") return false;
      if (filtro === "cajero" && u.rol !== "cajero") return false;
      if (filtro === "inactivos" && u.activo) return false;
      if (filtroSede !== "todas" && (u.sedeClave ?? "sin-sede") !== filtroSede) return false;
      return !q || u.nombre.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    })
    .sort((a, b) => Number(b.enLinea) - Number(a.enLinea) || Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, "es"));

  const enLinea = usuarios.filter((u) => u.enLinea).length;
  const cajeros = usuarios.filter((u) => u.rol === "cajero");
  const kpis: { label: string; valor: number; nota: string; icon: ReactNode; acento: string }[] = [
    { label: "Total personal", valor: usuarios.length, nota: `${usuarios.filter((u) => u.activo).length} activos`, icon: <PiUsersThreeFill size={18} />, acento: "212 168 39" },
    { label: "En línea ahora", valor: enLinea, nota: "Con sesión abierta", icon: <PiWifiHighBold size={18} />, acento: "16 185 129" },
    { label: "Cajeros", valor: cajeros.length, nota: `${cajeros.filter((u) => u.activo).length} activos · ${usuarios.length - cajeros.length} admin`, icon: <PiCashRegisterFill size={18} />, acento: "139 92 232" },
    { label: "Canjes procesados", valor: usuarios.reduce((a, u) => a + u.canjes, 0), nota: "Bonos entregados en caja", icon: <PiSealCheckFill size={18} />, acento: "56 189 248" },
  ];
  const chips: { id: Filtro; label: string; n: number }[] = [
    { id: "todos", label: "Todos", n: usuarios.length },
    { id: "admin", label: "Administradores", n: usuarios.length - cajeros.length },
    { id: "cajero", label: "Cajeros", n: cajeros.length },
    { id: "inactivos", label: "Inactivos", n: usuarios.filter((u) => !u.activo).length },
  ];

  const acciones = (u: AdminUsuario) => (
    <div className="flex items-center gap-1.5">
      <BotonIcono icono={<PiPencilSimpleFill size={15} />} label="Editar" onClick={() => setAccion({ tipo: "editar", u })} />
      <BotonIcono icono={<PiKeyFill size={15} />} label="Restablecer contraseña" onClick={() => setAccion({ tipo: "clave", u })} />
      <BotonIcono icono={<PiTrashFill size={15} />} label={esYo(u) ? "No puedes eliminar tu propia cuenta" : "Eliminar"} peligro deshabilitado={esYo(u)} onClick={() => setAccion({ tipo: "eliminar", u })} />
    </div>
  );
  const interruptor = (u: AdminUsuario) => (
    <Interruptor activo={u.activo} deshabilitado={esYo(u)} titulo={esYo(u) ? "No puedes desactivar tu propia cuenta" : undefined} onChange={() => setAccion({ tipo: "estado", u })} />
  );
  const nombreCon = (u: AdminUsuario) => (
    <span className="flex items-center gap-1.5">
      <span className="truncate font-black text-white">{u.nombre}</span>
      {esYo(u) && <span className="flex-shrink-0 rounded-full px-1.5 py-px text-[9.5px] font-black uppercase" style={{ background: "rgba(212,168,39,0.18)", color: "#ECC84C" }}>Tú</span>}
      {u.debeCambiarPassword && <span title="Debe cambiar su contraseña temporal" className="flex-shrink-0" style={{ color: "#FBBF24" }}><PiKeyFill size={12} /></span>}
    </span>
  );

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Encabezado ─────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-encabezado relative overflow-hidden rounded-3xl p-5 md:p-7">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              <span className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl" style={{ ...BOTON_DORADO, boxShadow: "0 10px 30px -10px rgba(212,168,39,0.7)" }}>
                <PiIdentificationBadgeFill size={28} />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Administración</p>
                <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>
                  <span style={{ background: "linear-gradient(90deg, #D4A827, #F3D774)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Personal</span> del casino
                </h1>
                <p className="mt-0.5 text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>Cajeros y administradores: crea, edita, desactiva o elimina cuentas.</p>
              </div>
            </div>
            <button
              onClick={() => setAccion({ tipo: "crear" })}
              className="flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 hover:brightness-110 md:w-auto"
              style={BOTON_DORADO}
            >
              <PiUserPlusFill size={17} /> Agregar miembro
            </button>
          </div>
        </motion.section>

        {/* ── Indicadores ────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {kpis.map((k) => (
            <motion.div key={k.label} variants={ENTRADA} whileHover={{ y: -4 }} className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5" style={{ ["--acento" as string]: k.acento }}>
              <div className="flex items-start gap-3">
                <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{k.icon}</span>
                <div className="min-w-0">
                  <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em] sm:text-[10.5px]" style={{ color: "rgba(237,232,252,0.5)" }}>{k.label}</p>
                  <p className="text-2xl font-black tabular-nums text-white sm:text-3xl"><Conteo valor={k.valor} /></p>
                </div>
              </div>
              <p className="mt-2 truncate text-[11px] sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{k.nota}</p>
            </motion.div>
          ))}
        </div>

        {/* ── Filtros ────────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-card space-y-4 rounded-3xl p-4 md:p-5">
          <div className="grid gap-3 md:grid-cols-[1fr_240px]">
            <label className="admin-filtro flex items-center gap-3 rounded-2xl px-4">
              <PiMagnifyingGlassBold size={17} style={{ color: "#D4A827" }} className="flex-shrink-0" />
              <input type="search" placeholder="Buscar por nombre o correo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="w-full min-w-0 bg-transparent py-3.5 text-sm text-white outline-none placeholder:text-[rgba(237,232,252,0.35)]" />
            </label>
            <Selector label="Sede" icono={<PiStorefrontFill size={15} />} value={filtroSede} onChange={setFiltroSede}>
              <option value="todas">Todas las sedes</option>
              {sedes.map((s) => (
                <option key={s.clave} value={s.clave}>{s.nombre}</option>
              ))}
              <option value="sin-sede">Sin sede</option>
            </Selector>
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible">
            {chips.map((ch) => (
              <button key={ch.id} onClick={() => setFiltro(ch.id)} aria-pressed={filtro === ch.id} className="admin-chip flex flex-shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold">
                {ch.label}
                <span className="admin-chip-n rounded-full px-2 py-0.5 text-[11px] font-black tabular-nums">{ch.n}</span>
              </button>
            ))}
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            <PiFunnelSimpleBold size={13} style={{ color: "#D4A827" }} />
            {filtrados.length === usuarios.length ? `${usuarios.length} miembros` : `${filtrados.length} de ${usuarios.length} miembros`}
          </p>
        </motion.section>

        {filtrados.length === 0 ? (
          <div className="admin-card flex flex-col items-center gap-2 rounded-3xl px-6 py-12 text-center">
            <PiUsersThreeFill size={30} style={{ color: "rgba(212,168,39,0.6)" }} />
            <p className="text-sm font-semibold text-white">{usuarios.length === 0 ? "No hay personal registrado." : "Nadie coincide con los filtros."}</p>
          </div>
        ) : (
          <>
            {/* ── Escritorio: tabla ───────────────────────── */}
            <motion.div variants={ENTRADA} className="admin-card hidden overflow-hidden rounded-3xl lg:block">
              <table className="admin-tabla-lista w-full text-sm">
                <thead>
                  <tr>
                    <th>Miembro</th>
                    <th>Rol</th>
                    <th>Sede</th>
                    <th>Presencia</th>
                    <th className="text-right">Canjes</th>
                    <th>Estado</th>
                    <th className="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((u) => (
                    <tr key={u.id} className="admin-fila" style={!u.activo ? { opacity: 0.6 } : undefined}>
                      <td>
                        <div className="flex items-center gap-3">
                          <Avatar u={u} />
                          <div className="min-w-0">
                            {nombreCon(u)}
                            <p className="truncate text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td><InsigniaRol rol={u.rol} /></td>
                      <td>
                        <span className="flex items-center gap-1.5 text-white">
                          <PiStorefrontFill size={13} style={{ color: "#D4A827" }} />
                          {u.sede ?? <span style={{ color: "rgba(237,232,252,0.45)" }}>Ambas sedes</span>}
                        </span>
                      </td>
                      <td><Presencia u={u} /></td>
                      <td className="text-right text-base font-black tabular-nums" style={{ color: u.canjes ? "#ECC84C" : "rgba(237,232,252,0.4)" }}>{u.canjes}</td>
                      <td>{interruptor(u)}</td>
                      <td><div className="flex justify-end">{acciones(u)}</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </motion.div>

            {/* ── Celular: tarjetas ───────────────────────── */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
              {filtrados.map((u) => (
                <motion.article key={u.id} variants={ENTRADA} className="admin-cliente rounded-2xl p-4" style={!u.activo ? { opacity: 0.7 } : undefined}>
                  <div className="flex items-start gap-3">
                    <Avatar u={u} grande />
                    <div className="min-w-0 flex-1">
                      {nombreCon(u)}
                      <p className="truncate text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{u.email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <InsigniaRol rol={u.rol} />
                        <Presencia u={u} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="admin-subpanel rounded-xl px-3 py-2">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.45)" }}>Sede</p>
                      <p className="truncate text-[13px] font-bold text-white">{u.sede ?? "Ambas sedes"}</p>
                    </div>
                    <div className="admin-subpanel rounded-xl px-3 py-2">
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.45)" }}>Canjes</p>
                      <p className="text-[13px] font-black tabular-nums" style={{ color: "#ECC84C" }}>{u.canjes}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
                    {interruptor(u)}
                    {acciones(u)}
                  </div>
                </motion.article>
              ))}
            </div>
          </>
        )}
      </motion.div>

      {/* ── Ventanas ─────────────────────────────────────── */}
      {accion?.tipo === "crear" && (
        <FormularioMiembro
          sedes={sedes}
          usuario={null}
          esUnoMismo={false}
          onClose={cerrar}
          onGuardado={(msg, t) => {
            if (t) setTemporal(t);
            terminar(msg);
          }}
        />
      )}
      {accion?.tipo === "editar" && (
        <FormularioMiembro sedes={sedes} usuario={accion.u} esUnoMismo={esYo(accion.u)} onClose={cerrar} onGuardado={(msg) => terminar(msg)} />
      )}
      {accion?.tipo === "clave" && (
        <VentanaConfirmar
          titulo="Restablecer contraseña"
          icono={<PiKeyFill size={22} />}
          textoBoton="Generar nueva"
          onClose={cerrar}
          onConfirmar={async () => {
            const res = await adminRestablecerPassword(accion.u.id);
            setTemporal({ nombre: res.usuario.nombre, temporal: res.temporal });
            await terminar(`Se generó una contraseña nueva para ${res.usuario.nombre}.`);
          }}
        >
          Se generará una contraseña temporal para <strong className="text-white">{accion.u.nombre}</strong>. La actual dejará de funcionar y deberá cambiarla en su próximo ingreso.
        </VentanaConfirmar>
      )}
      {accion?.tipo === "estado" && (
        <VentanaConfirmar
          titulo={accion.u.activo ? "Desactivar cuenta" : "Activar cuenta"}
          icono={accion.u.activo ? <PiProhibitFill size={22} /> : <PiShieldCheckFill size={22} />}
          peligro={accion.u.activo}
          textoBoton={accion.u.activo ? "Desactivar" : "Activar"}
          onClose={cerrar}
          onConfirmar={async () => {
            await adminActualizarUsuario(accion.u.id, { activo: !accion.u.activo });
            await terminar(`${accion.u.nombre} quedó ${accion.u.activo ? "inactivo" : "activo"}.`);
          }}
        >
          {accion.u.activo ? (
            <>
              <strong className="text-white">{accion.u.nombre}</strong> no podrá volver a iniciar sesión hasta que reactives su cuenta. Su historial de canjes se conserva.
            </>
          ) : (
            <>
              <strong className="text-white">{accion.u.nombre}</strong> podrá volver a iniciar sesión con su contraseña actual.
            </>
          )}
        </VentanaConfirmar>
      )}
      {accion?.tipo === "eliminar" &&
        (accion.u.canjes > 0 ? (
          <VentanaConfirmar
            titulo="No se puede eliminar"
            icono={<PiWarningFill size={22} />}
            peligro
            onClose={cerrar}
            extra={
              accion.u.activo ? (
                <button
                  onClick={() => setAccion({ tipo: "estado", u: accion.u })}
                  className="rounded-xl px-6 py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110"
                  style={BOTON_DORADO}
                >
                  Desactivar en su lugar
                </button>
              ) : undefined
            }
          >
            <strong className="text-white">{accion.u.nombre}</strong> ya procesó <strong style={{ color: "#ECC84C" }}>{accion.u.canjes} canje{accion.u.canjes === 1 ? "" : "s"}</strong>. Para no perder la auditoría de quién entregó cada bono, su cuenta no se puede eliminar: desactívala para que no pueda ingresar.
          </VentanaConfirmar>
        ) : (
          <VentanaConfirmar
            titulo="Eliminar miembro"
            icono={<PiTrashFill size={22} />}
            peligro
            textoBoton="Eliminar"
            onClose={cerrar}
            onConfirmar={async () => {
              await adminEliminarUsuario(accion.u.id);
              await terminar(`${accion.u.nombre} fue eliminado del personal.`);
            }}
          >
            Vas a eliminar a <strong className="text-white">{accion.u.nombre}</strong> ({accion.u.email}). Esta acción no se puede deshacer.
          </VentanaConfirmar>
        ))}
      {temporal && <VentanaTemporal nombre={temporal.nombre} temporal={temporal.temporal} onClose={() => setTemporal(null)} />}

      <AnimatePresence>
        {aviso && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed bottom-5 left-1/2 z-[120] flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-bold"
            style={{ background: "#0F2A22", color: "#34D399", border: "1px solid rgba(16,185,129,0.45)", boxShadow: "0 16px 40px -12px rgba(0,0,0,0.8)" }}
          >
            <PiSealCheckFill size={17} className="flex-shrink-0" /> <span className="truncate">{aviso}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
