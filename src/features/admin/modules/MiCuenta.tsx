import { useState, type FormEvent, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiCrownSimpleFill,
  PiShieldCheckFill,
  PiEnvelopeSimpleFill,
  PiUserFill,
  PiStorefrontFill,
  PiIdentificationBadgeFill,
  PiLockKeyFill,
  PiKeyFill,
  PiEyeBold,
  PiEyeSlashBold,
  PiCheckCircleFill,
  PiCircleBold,
  PiSealCheckFill,
  PiCheckBold,
  PiInfoFill,
  PiSquaresFourFill,
  PiChartBarFill,
  PiUsersThreeFill,
  PiClipboardTextFill,
  PiHourglassHighFill,
  PiMegaphoneFill,
  PiLightbulbFill,
  PiMapPinFill,
} from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import { ApiError, cambiarPassword } from "@/shared/api/client";
import { AdminError } from "../AdminStates";
import { CASCADA, Dato, ENTRADA, TituloTarjeta } from "../ui";
import fondoTragamonedas from "@/imports/img-casino/tragamonedas-modal.avif";
import fichardoNavideno from "@/imports/fichardo-navidad-mirage/fichardo-mirage-navideno-web.png";

const BOTON_DORADO = {
  background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
  color: "#2A1700",
  boxShadow: "0 10px 26px -10px rgba(212,168,39,0.75)",
};

// Politica de contraseña: la misma que exige el backend; aqui solo se
// muestra en vivo para no esperar al error de la API.
const REGLAS = [
  { id: "largo", label: "Mínimo 8 caracteres", ok: (p: string) => p.length >= 8 },
  { id: "mayus", label: "Al menos una mayúscula", ok: (p: string) => /[A-Z]/.test(p) },
  { id: "numero", label: "Al menos un número", ok: (p: string) => /[0-9]/.test(p) },
];

const MODULOS = [
  { label: "Vista General", icon: <PiSquaresFourFill size={15} /> },
  { label: "Dashboard", icon: <PiChartBarFill size={15} /> },
  { label: "Clientes", icon: <PiUsersThreeFill size={15} /> },
  { label: "Auditoría de Canjes", icon: <PiClipboardTextFill size={15} /> },
  { label: "Vigencias", icon: <PiHourglassHighFill size={15} /> },
  { label: "Campañas", icon: <PiMegaphoneFill size={15} /> },
  { label: "Personal", icon: <PiIdentificationBadgeFill size={15} /> },
];

function CampoClave({ id, label, value, onChange, autoComplete }: { id: string; label: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [ver, setVer] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.55)" }}>
        {label}
      </label>
      <div className="admin-filtro flex items-center gap-3 rounded-xl px-3">
        <PiLockKeyFill size={16} className="flex-shrink-0" style={{ color: "#D4A827" }} />
        <input
          id={id}
          type={ver ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          className="w-full min-w-0 bg-transparent py-3 text-sm text-white outline-none"
        />
        <button type="button" onClick={() => setVer((v) => !v)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"} className="flex-shrink-0 rounded-md p-1 transition-colors hover:text-white" style={{ color: "rgba(237,232,252,0.55)" }}>
          {ver ? <PiEyeSlashBold size={16} /> : <PiEyeBold size={16} />}
        </button>
      </div>
    </div>
  );
}

export function FormularioClave({ onCerrar }: { onCerrar: (exito: boolean) => void }) {
  const [actual, setActual] = useState("");
  const [nueva, setNueva] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cumplidas = REGLAS.filter((r) => r.ok(nueva)).length;
  const coinciden = confirmar.length > 0 && nueva === confirmar;
  const fuerza = nueva ? (cumplidas + (nueva.length >= 12 ? 1 : 0)) / (REGLAS.length + 1) : 0;
  const colorFuerza = fuerza >= 0.99 ? "#34D399" : fuerza >= 0.7 ? "#ECC84C" : fuerza > 0 ? "#F87171" : "transparent";
  const textoFuerza = fuerza >= 0.99 ? "Fuerte" : fuerza >= 0.7 ? "Aceptable" : fuerza > 0 ? "Débil" : "";

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const falla = REGLAS.find((r) => !r.ok(nueva));
    if (falla) return setError(`La nueva contraseña no cumple: ${falla.label.toLowerCase()}.`);
    if (!coinciden) return setError("La nueva contraseña y la confirmación no coinciden.");
    setEnviando(true);
    try {
      await cambiarPassword({ actual, nueva, confirmar });
      onCerrar(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cambiar la contraseña.");
      setEnviando(false);
    }
  };

  return (
    <form onSubmit={enviar} className="space-y-4">
      <CampoClave id="clave-actual" label="Contraseña actual" value={actual} onChange={setActual} autoComplete="current-password" />
      <CampoClave id="clave-nueva" label="Nueva contraseña" value={nueva} onChange={setNueva} autoComplete="new-password" />

      {/* Fuerza + reglas en vivo */}
      <div className="admin-subpanel space-y-3 rounded-xl p-3.5">
        <div>
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.5)" }}>Seguridad</span>
            <span className="font-black" style={{ color: colorFuerza }}>{textoFuerza}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.07)" }}>
            <motion.div className="h-full rounded-full" style={{ background: colorFuerza }} animate={{ width: `${fuerza * 100}%` }} transition={{ duration: 0.3 }} />
          </div>
        </div>
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {REGLAS.map((r) => {
            const ok = r.ok(nueva);
            return (
              <li key={r.id} className="flex items-center gap-1.5 text-xs" style={{ color: ok ? "#34D399" : "rgba(237,232,252,0.5)" }}>
                {ok ? <PiCheckCircleFill size={14} /> : <PiCircleBold size={14} />}
                {r.label}
              </li>
            );
          })}
          <li className="flex items-center gap-1.5 text-xs" style={{ color: coinciden ? "#34D399" : "rgba(237,232,252,0.5)" }}>
            {coinciden ? <PiCheckCircleFill size={14} /> : <PiCircleBold size={14} />}
            Las contraseñas coinciden
          </li>
        </ul>
      </div>

      <CampoClave id="clave-confirmar" label="Confirmar nueva contraseña" value={confirmar} onChange={setConfirmar} autoComplete="new-password" />

      {error && <AdminError message={error} />}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={() => onCerrar(false)} disabled={enviando} className="rounded-xl px-5 py-3 text-sm font-bold transition-colors hover:text-white" style={{ color: "rgba(237,232,252,0.6)", border: "1px solid rgba(255,255,255,0.12)" }}>
          Cancelar
        </button>
        <button type="submit" disabled={enviando} className="flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-black uppercase tracking-wider transition-all hover:brightness-110 disabled:opacity-50" style={BOTON_DORADO}>
          <PiCheckBold size={15} />
          {enviando ? "Guardando..." : "Guardar contraseña"}
        </button>
      </div>
    </form>
  );
}

function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.section variants={ENTRADA} className={`admin-card rounded-3xl p-5 md:p-6 ${className}`}>
      {children}
    </motion.section>
  );
}

export default function MiCuenta() {
  const { user } = useAuth();
  const [editandoClave, setEditandoClave] = useState(false);
  const [claveCambiada, setClaveCambiada] = useState(false);

  const nombre = user?.name ?? "Administrador";
  const inicial = nombre.trim()[0]?.toUpperCase() ?? "A";
  const sede = user?.sede?.nombre ?? null;

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Perfil ─────────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-hero relative overflow-hidden rounded-3xl" style={{ minHeight: 0 }}>
          <img src={fondoTragamonedas} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
          <div className="admin-hero-velo absolute inset-0" />
          <div className="relative grid items-center gap-6 p-6 md:p-8 lg:grid-cols-[1fr_auto]">
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <div className="relative flex-shrink-0">
                <motion.div
                  className="absolute -inset-1.5 rounded-full"
                  style={{ background: "conic-gradient(from 0deg, #F3D774, #B8891A, #F3D774, #D4A827, #F3D774)" }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                />
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full text-4xl font-black md:h-28 md:w-28" style={{ background: "#120D2E", color: "#ECC84C" }}>
                  {inicial}
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4" style={{ ...BOTON_DORADO, borderColor: "#0C0924" }}>
                  <PiCrownSimpleFill size={15} />
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>Mi cuenta</p>
                <h1 className="mt-1 break-words text-3xl font-black text-white md:text-4xl" style={{ letterSpacing: "-0.02em" }}>{nombre}</h1>
                <p className="mt-1 flex items-center justify-center gap-1.5 text-sm sm:justify-start" style={{ color: "rgba(237,232,252,0.7)" }}>
                  <PiEnvelopeSimpleFill size={14} style={{ color: "#D4A827" }} />
                  <span className="break-all">{user?.email}</span>
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em]" style={BOTON_DORADO}>
                    <PiCrownSimpleFill size={12} /> Administrador
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold" style={{ color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.4)" }}>
                    <PiShieldCheckFill size={12} /> Acceso completo
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ color: "#F3E3A8", background: "rgba(8,7,24,0.55)", border: "1px solid rgba(212,168,39,0.35)" }}>
                    <PiMapPinFill size={12} /> {sede ?? "Ambas sedes"}
                  </span>
                </div>
              </div>
            </div>
            <motion.img
              src={fichardoNavideno}
              alt=""
              aria-hidden="true"
              className="mx-auto hidden w-40 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] lg:block xl:w-48"
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.section>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
          {/* ── Datos ──────────────────────────────────── */}
          <Tarjeta>
            <TituloTarjeta icono={<PiIdentificationBadgeFill size={19} />} titulo="Datos de la cuenta" sub="Tu información en el panel de Centro Club Mirage" />
            <div className="admin-subpanel grid gap-x-5 gap-y-4 rounded-2xl p-4 sm:grid-cols-2 md:p-5">
              <Dato icono={<PiUserFill size={15} />} label="Nombre">{nombre}</Dato>
              <Dato icono={<PiEnvelopeSimpleFill size={15} />} label="Correo">
                <span className="break-all">{user?.email}</span>
              </Dato>
              <Dato icono={<PiCrownSimpleFill size={15} />} label="Rol">Administrador</Dato>
              <Dato icono={<PiStorefrontFill size={15} />} label="Sede">{sede ?? "Ambas sedes"}</Dato>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.5)" }}>
              <PiInfoFill size={14} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
              Para cambiar tu nombre, correo o sede, edita tu cuenta desde el módulo Personal.
            </p>
          </Tarjeta>

          {/* ── Seguridad ──────────────────────────────── */}
          <Tarjeta>
            <TituloTarjeta icono={<PiLockKeyFill size={19} />} titulo="Seguridad" sub="Cambia tu contraseña cuando quieras" />
            <AnimatePresence mode="wait" initial={false}>
              {editandoClave ? (
                <motion.div key="form" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <FormularioClave
                    onCerrar={(exito) => {
                      setEditandoClave(false);
                      setClaveCambiada(exito);
                    }}
                  />
                </motion.div>
              ) : (
                <motion.div key="estado" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }} className="space-y-4">
                  {claveCambiada && (
                    <p className="flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-bold" style={{ background: "rgba(16,185,129,0.1)", color: "#34D399", border: "1px solid rgba(16,185,129,0.35)" }}>
                      <PiSealCheckFill size={17} /> Contraseña actualizada correctamente.
                    </p>
                  )}
                  <div className="admin-subpanel flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center md:p-5">
                    <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl" style={{ color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.35)" }}>
                      <PiShieldCheckFill size={24} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black text-white">Contraseña</p>
                      <p className="font-mono text-lg tracking-[0.3em]" style={{ color: "rgba(237,232,252,0.6)" }}>••••••••</p>
                    </div>
                    <button onClick={() => { setClaveCambiada(false); setEditandoClave(true); }} className="flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black transition-all hover:-translate-y-0.5 hover:brightness-110" style={BOTON_DORADO}>
                      <PiKeyFill size={15} /> Cambiar contraseña
                    </button>
                  </div>
                  <div className="rounded-2xl p-4" style={{ background: "rgba(212,168,39,0.06)", border: "1px solid rgba(212,168,39,0.2)" }}>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: "#ECC84C" }}>
                      <PiLightbulbFill size={13} /> Recomendaciones
                    </p>
                    <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.65)" }}>
                      <li>· Usa una contraseña que no uses en otros sitios.</li>
                      <li>· No la compartas: cada miembro del personal tiene su propia cuenta.</li>
                      <li>· Cierra sesión al terminar si usas un equipo compartido.</li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Tarjeta>
        </div>

        {/* ── Permisos ───────────────────────────────────── */}
        <Tarjeta>
          <TituloTarjeta icono={<PiShieldCheckFill size={19} />} titulo="Tus permisos" sub="Como administrador tienes acceso a todos los módulos del panel" />
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-7">
            {MODULOS.map((m, i) => (
              <motion.li
                key={m.label}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="admin-subpanel flex items-center gap-2.5 rounded-xl px-3 py-3"
              >
                <span className="admin-icono-dorado flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg">{m.icon}</span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-bold text-white">{m.label}</span>
                <PiCheckCircleFill size={15} className="flex-shrink-0" style={{ color: "#34D399" }} />
              </motion.li>
            ))}
          </ul>
        </Tarjeta>
      </motion.div>
    </MotionConfig>
  );
}
