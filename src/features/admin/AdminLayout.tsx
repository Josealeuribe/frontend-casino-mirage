import { useState } from "react";
import { PiHouseBold, PiListBold } from "react-icons/pi";
import { useNavigate } from "react-router";
import { useAuth } from "@/features/auth/AuthContext";
import { useTituloVista } from "@/shared/hooks/useTituloVista";
import { useModuloUrl } from "@/shared/hooks/useModuloUrl";
import CambiarPasswordObligatorioModal from "@/shared/components/CambiarPasswordObligatorioModal";
import Sidebar, { MODULES } from "./components/Sidebar";
import VistaGeneral from "./modules/VistaGeneral";
import Dashboard from "./modules/Dashboard";
import Clientes from "./modules/Clientes";
import AuditoriaCanjes from "./modules/AuditoriaCanjes";
import Vigencias from "./modules/Vigencias";
import Campanas from "./modules/Campanas";
import Personal from "./modules/Personal";
import MiCuenta from "./modules/MiCuenta";

const MODULE_COMPONENTS: Record<string, React.ReactNode> = {
  "vista-general": <VistaGeneral />,
  dashboard: <Dashboard />,
  clientes: <Clientes />,
  auditoria: <AuditoriaCanjes />,
  vigencias: <Vigencias />,
  campanas: <Campanas />,
  personal: <Personal />,
  "mi-cuenta": <MiCuenta />,
};

// Fecha en hora de Colombia, la misma con la que el backend cuenta "hoy".
const fechaHoy = () => new Date().toLocaleDateString("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeModule, setActiveModule] = useModuloUrl(MODULES.map((m) => m.id), "vista-general");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useTituloVista("Panel admin");

  if (!user || user.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#080718" }}>
        <div className="text-center">
          <p className="mb-5 text-sm" style={{ color: "rgba(237,232,252,0.45)" }}>
            {user ? "Tu cuenta no tiene acceso al panel de administración." : "Debes iniciar sesión para acceder al panel."}
          </p>
          <button
            onClick={() => navigate("/")}
            className="px-6 py-3 rounded-xl text-sm font-semibold text-white"
            style={{ background: "linear-gradient(135deg, #6B32D6, #1A5ED8)" }}
          >
            Ir al inicio
          </button>
        </div>
      </div>
    );
  }

  const activeLabel = MODULES.find((m) => m.id === activeModule)?.label ?? "Panel";

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#080718" }}>
      {user.debeCambiarPassword && <CambiarPasswordObligatorioModal />}
      <Sidebar
        active={activeModule}
        onSelect={setActiveModule}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Topbar: nombre del modulo + fecha de hoy, y salida al sitio publico. */}
        <header className="panel-topbar flex flex-shrink-0 items-center justify-between gap-3 px-4 py-3 md:px-8 md:py-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* Hamburguesa: solo por debajo de md, donde el sidebar vive
                oculto como panel deslizante (ver PanelSidebar.tsx). */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg md:hidden"
              style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.25)" }}
              aria-label="Abrir menú"
            >
              <PiListBold size={18} />
            </button>
            <div className="min-w-0">
              <h2 className="truncate text-lg font-black text-white md:text-xl">{activeLabel}</h2>
              <p className="truncate text-xs capitalize" style={{ color: "rgba(237,232,252,0.45)" }}>
                {fechaHoy()}
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate("/")}
            className="flex flex-shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-all hover:-translate-y-0.5 sm:px-4"
            style={{ color: "#ECC84C", border: "1px solid rgba(212,168,39,0.4)", background: "rgba(212,168,39,0.06)" }}
          >
            <PiHouseBold size={14} />
            <span className="hidden sm:inline">Volver al sitio</span>
          </button>
        </header>

        {/* Module content */}
        <main
          className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8"
          style={{ background: "#080718" }}
        >
          {MODULE_COMPONENTS[activeModule] ?? <VistaGeneral />}
        </main>
      </div>
    </div>
  );
}
