import { useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiShieldCheckFill,
  PiEnvelopeSimpleFill,
  PiUserFill,
  PiStorefrontFill,
  PiIdentificationBadgeFill,
  PiLockKeyFill,
  PiKeyFill,
  PiSealCheckFill,
  PiInfoFill,
  PiLightbulbFill,
  PiMapPinFill,
  PiCashRegisterFill,
  PiCrownSimpleFill,
  PiCheckCircleFill,
  PiXCircleFill,
  PiSquaresFourFill,
  PiTicketFill,
  PiIdentificationCardFill,
  PiClockCounterClockwiseFill,
  PiHourglassHighFill,
  PiUsersThreeFill,
  PiPencilSimpleFill,
} from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import { CASCADA, Dato, ENTRADA, TituloTarjeta } from "@/features/admin/ui";
import { FormularioClave } from "@/features/admin/modules/MiCuenta";
import fondoTragamonedas from "@/imports/img-casino/tragamonedas-modal.avif";
import fichardoNavideno from "@/imports/fichardo-navidad-mirage/fichardo-mirage-navideno-web.png";
import { ORO } from "./piezas";

const PUEDE = [
  { label: "Vista General", icon: <PiSquaresFourFill size={15} /> },
  { label: "Canjear códigos", icon: <PiTicketFill size={15} /> },
  { label: "Buscar por cédula", icon: <PiIdentificationCardFill size={15} /> },
  { label: "Ver mis canjes", icon: <PiClockCounterClockwiseFill size={15} /> },
  { label: "Consultar vigencias", icon: <PiHourglassHighFill size={15} /> },
];
const NO_PUEDE = [
  { label: "Ver canjes de otros cajeros", icon: <PiUsersThreeFill size={15} /> },
  { label: "Modificar vigencias", icon: <PiPencilSimpleFill size={15} /> },
  { label: "Gestionar clientes y personal", icon: <PiIdentificationBadgeFill size={15} /> },
];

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

  const esAdmin = user?.role === "admin";
  const rol = esAdmin ? "Administrador" : "Cajero";
  const nombre = user?.name ?? rol;
  const inicial = nombre.trim()[0]?.toUpperCase() ?? "C";
  const sede = user?.sede?.nombre ?? "Todas las sedes";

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
                <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border-4" style={{ background: ORO, color: "#2A1700", borderColor: "#0C0924" }}>
                  {esAdmin ? <PiCrownSimpleFill size={15} /> : <PiCashRegisterFill size={15} />}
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
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em]" style={{ background: ORO, color: "#2A1700" }}>
                    {esAdmin ? <PiCrownSimpleFill size={12} /> : <PiCashRegisterFill size={12} />} {rol}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold" style={{ color: "#34D399", background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.4)" }}>
                    <PiShieldCheckFill size={12} /> Acceso de mostrador
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold" style={{ color: "#F3E3A8", background: "rgba(8,7,24,0.55)", border: "1px solid rgba(212,168,39,0.35)" }}>
                    <PiMapPinFill size={12} /> {sede}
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
            <TituloTarjeta icono={<PiIdentificationBadgeFill size={19} />} titulo="Datos de la cuenta" sub="Tu información en el mostrador de canjes" />
            <div className="admin-subpanel grid gap-x-5 gap-y-4 rounded-2xl p-4 sm:grid-cols-2 md:p-5">
              <Dato icono={<PiUserFill size={15} />} label="Nombre">{nombre}</Dato>
              <Dato icono={<PiEnvelopeSimpleFill size={15} />} label="Correo">
                <span className="break-all">{user?.email}</span>
              </Dato>
              <Dato icono={esAdmin ? <PiCrownSimpleFill size={15} /> : <PiCashRegisterFill size={15} />} label="Rol">{rol}</Dato>
              <Dato icono={<PiStorefrontFill size={15} />} label="Sede asignada">{sede}</Dato>
            </div>
            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.5)" }}>
              <PiInfoFill size={14} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
              Si tu nombre, correo o sede no son correctos, pídele al administrador que los actualice.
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
                    <button
                      onClick={() => { setClaveCambiada(false); setEditandoClave(true); }}
                      className="cajero-boton-oro flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-black"
                    >
                      <PiKeyFill size={15} /> Cambiar contraseña
                    </button>
                  </div>
                  <div className="rounded-2xl p-4" style={{ background: "rgba(212,168,39,0.06)", border: "1px solid rgba(212,168,39,0.2)" }}>
                    <p className="mb-2 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-[0.16em]" style={{ color: "#ECC84C" }}>
                      <PiLightbulbFill size={13} /> Recomendaciones
                    </p>
                    <ul className="space-y-1.5 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.65)" }}>
                      <li>· No compartas tu usuario: cada canje queda registrado a tu nombre.</li>
                      <li>· Usa una contraseña que no uses en otros sitios.</li>
                      <li>· Cierra sesión al terminar tu turno si el equipo es compartido.</li>
                    </ul>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Tarjeta>
        </div>

        {/* ── Permisos ───────────────────────────────────── */}
        <Tarjeta>
          <TituloTarjeta icono={<PiShieldCheckFill size={19} />} titulo="Tus permisos" sub="Lo que puedes hacer desde el mostrador de canjes" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[3fr_2fr]">
            <div>
              <p className="mb-2.5 text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#34D399" }}>Puedes</p>
              <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PUEDE.map((m, i) => (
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
            </div>
            {!esAdmin && (
              <div>
                <p className="mb-2.5 text-[10px] font-black uppercase tracking-[0.18em]" style={{ color: "#F87171" }}>Solo el administrador</p>
                <ul className="space-y-2.5">
                  {NO_PUEDE.map((m) => (
                    <li
                      key={m.label}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-3"
                      style={{ background: "rgba(248,113,113,0.05)", border: "1px solid rgba(248,113,113,0.18)" }}
                    >
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg" style={{ color: "#F87171", background: "rgba(248,113,113,0.1)" }}>{m.icon}</span>
                      <span className="min-w-0 flex-1 truncate text-[13px] font-bold" style={{ color: "rgba(237,232,252,0.7)" }}>{m.label}</span>
                      <PiXCircleFill size={15} className="flex-shrink-0" style={{ color: "#F87171" }} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Tarjeta>
      </motion.div>
    </MotionConfig>
  );
}
