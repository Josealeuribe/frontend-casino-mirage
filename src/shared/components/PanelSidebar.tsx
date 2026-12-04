import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { PiSignOutBold, PiXBold } from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import logoMirage from "@/imports/fichardo-navidad-mirage/logo-mirage-navidad-web.png";

export interface ModuloDef {
  id: string;
  label: string;
  icon: ReactNode;
}

interface PanelSidebarProps {
  modules: ModuloDef[];
  active: string;
  onSelect: (mod: string) => void;
  roleLabel: string;
  /** Abierto como panel deslizante en móvil (por debajo de `md`). En
   *  escritorio el sidebar siempre está visible y estas dos props no
   *  importan. */
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/** Sidebar compartido por los tres paneles internos (admin, cajero,
 *  cliente): solo cambian la lista de módulos y la etiqueta de rol.
 *
 *  En escritorio (`md:` en adelante) es una columna fija de 256px. Por
 *  debajo de `md` es un panel que entra desde la izquierda, oculto por
 *  defecto: cada Layout lo abre con la hamburguesa de su topbar y lo pasa
 *  por `mobileOpen`.
 *
 *  El fondo dorado del módulo activo es un solo elemento con `layoutId`:
 *  Motion lo desliza de una opción a otra en vez de apagar una y encender
 *  la siguiente. */
export default function PanelSidebar({ modules, active, onSelect, roleLabel, mobileOpen, onCloseMobile }: PanelSidebarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const seleccionar = (id: string) => {
    onSelect(id);
    onCloseMobile();
  };

  const nombre = user?.name ?? roleLabel;

  return (
    <>
      {/* Velo detrás del panel: solo en móvil y mientras está abierto.
          Tocarlo cierra el panel. */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden"
          style={{ background: "rgba(4,3,14,0.7)", backdropFilter: "blur(3px)" }}
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`panel-sidebar fixed left-0 top-0 z-50 flex h-screen w-64 flex-shrink-0 flex-col transition-transform duration-300 ease-out md:sticky md:z-auto md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Logo + rol */}
        <div className="relative flex flex-col items-center gap-2 px-5 pb-5 pt-6" style={{ borderBottom: "1px solid rgba(212,168,39,0.12)" }}>
          <button
            onClick={onCloseMobile}
            aria-label="Cerrar menú"
            className="absolute right-3 top-3 rounded-lg p-1.5 transition-colors hover:bg-white/10 md:hidden"
            style={{ color: "rgba(237,232,252,0.6)" }}
          >
            <PiXBold size={15} />
          </button>
          <img src={logoMirage} alt="Centro Club Mirage" className="h-14 w-auto object-contain" />
          <span className="text-[10px] font-black uppercase tracking-[0.32em]" style={{ color: "#D4A827" }}>
            {roleLabel === "Administrador" ? "Administración" : roleLabel}
          </span>
        </div>

        {/* Menú */}
        <nav className="flex-1 overflow-y-auto px-3 py-5">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.28em]" style={{ color: "rgba(237,232,252,0.3)" }}>
            Menú principal
          </p>
          <ul className="space-y-1">
            {modules.map((mod) => {
              const activo = active === mod.id;
              return (
                <li key={mod.id}>
                  <button
                    onClick={() => seleccionar(mod.id)}
                    className="panel-nav-item relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left"
                    data-activo={activo || undefined}
                    aria-current={activo ? "page" : undefined}
                  >
                    {activo && (
                      <motion.span
                        layoutId="panel-nav-activo"
                        className="panel-nav-fondo absolute inset-0 rounded-xl"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <span className="panel-nav-icono relative flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg">
                      {mod.icon}
                    </span>
                    <span className="relative truncate text-[13.5px] font-semibold">{mod.label}</span>
                    {activo && (
                      <span
                        className="relative ml-auto h-1.5 w-1.5 flex-shrink-0 rounded-full"
                        style={{ background: "#ECC84C", boxShadow: "0 0 8px rgba(236,200,76,0.9)" }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Usuario + salir */}
        <div className="space-y-1.5 p-3" style={{ borderTop: "1px solid rgba(212,168,39,0.12)" }}>
          <div
            className="flex items-center gap-3 rounded-xl px-3 py-2.5"
            style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(212,168,39,0.14)" }}
          >
            <div
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-black"
              style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}
            >
              {nombre[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.35)" }}>
                Conectado como
              </p>
              <p className="truncate text-[13px] font-bold text-white">{nombre}</p>
            </div>
          </div>
          <button
            onClick={() => { logout(); navigate("/"); }}
            className="panel-salir flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold"
          >
            <span className="flex h-9 w-9 items-center justify-center">
              <PiSignOutBold size={17} />
            </span>
            Cerrar sesión
          </button>
        </div>
      </aside>
    </>
  );
}
