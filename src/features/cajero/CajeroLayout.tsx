import { useState } from "react";
import { useNavigate } from "react-router";
import { PiHouseBold, PiListBold } from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import { useTituloVista } from "@/shared/hooks/useTituloVista";
import { useModuloUrl } from "@/shared/hooks/useModuloUrl";
import CambiarPasswordObligatorioModal from "@/shared/components/CambiarPasswordObligatorioModal";
import Sidebar, { MODULES } from "./components/Sidebar";
import VistaGeneral from "./VistaGeneral";
import CanjearCodigo from "./CanjearCodigo";
import BuscarCedula from "./BuscarCedula";
import Historial from "./Historial";
import Vigencias from "./Vigencias";
import MiCuenta from "./MiCuenta";

// Fecha en hora de Colombia, la misma con la que el backend cuenta "hoy".
const fechaHoy = () => new Date().toLocaleDateString("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

function SinAcceso({ mensaje }: { mensaje: string }) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#080718" }}>
      <div className="text-center">
        <p className="mb-5 text-sm" style={{ color: "rgba(237,232,252,0.45)" }}>{mensaje}</p>
        <button
          onClick={() => navigate("/")}
          className="px-6 py-3 rounded-xl text-sm font-black"
          style={{ background: "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)", color: "#2A1700" }}
        >
          Ir al inicio
        </button>
      </div>
    </div>
  );
}

export default function CajeroLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeModule, setActiveModule] = useModuloUrl(MODULES.map((m) => m.id), "vista-general");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Código escrito en la Vista General; `clave` fuerza a remontar el módulo
  // de canje para que la búsqueda arranque aunque ya estuviera abierto.
  const [codigoRapido, setCodigoRapido] = useState({ codigo: "", clave: 0 });

  useTituloVista("Mostrador de canjes");

  if (!user) return <SinAcceso mensaje="Debes iniciar sesión para acceder al mostrador de canjes." />;
  // El backend deja pasar tanto a "cajero" como a "admin" (un admin también
  // puede atender el mostrador), así que el guard espeja exactamente eso.
  if (user.role !== "cajero" && user.role !== "admin") {
    return <SinAcceso mensaje="Tu cuenta no tiene acceso al mostrador de canjes." />;
  }

  const seleccionar = (id: string) => {
    if (id === "canjear-codigo") setCodigoRapido((c) => ({ codigo: "", clave: c.clave + 1 }));
    setActiveModule(id);
  };

  const canjearDesdeVista = (codigo: string) => {
    setCodigoRapido((c) => ({ codigo, clave: c.clave + 1 }));
    setActiveModule("canjear-codigo");
  };

  const modulos: Record<string, React.ReactNode> = {
    "vista-general": <VistaGeneral onCanjear={canjearDesdeVista} onIr={seleccionar} />,
    "canjear-codigo": <CanjearCodigo key={codigoRapido.clave} codigoInicial={codigoRapido.codigo} />,
    "buscar-cedula": <BuscarCedula onIr={seleccionar} />,
    "mis-canjes": <Historial onIr={seleccionar} />,
    vigencias: <Vigencias />,
    "mi-cuenta": <MiCuenta />,
  };

  const activeLabel = MODULES.find((m) => m.id === activeModule)?.label ?? "Mostrador";

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#080718" }}>
      {user.debeCambiarPassword && <CambiarPasswordObligatorioModal />}
      <Sidebar
        active={activeModule}
        onSelect={seleccionar}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="panel-topbar flex flex-shrink-0 items-center justify-between gap-3 px-4 py-3 md:px-8 md:py-4">
          <div className="flex min-w-0 items-center gap-3">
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
              <p className="truncate text-xs capitalize" style={{ color: "rgba(237,232,252,0.45)" }}>{fechaHoy()}</p>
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

        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8" style={{ background: "#080718" }}>
          {modulos[activeModule] ?? modulos["vista-general"]}
        </main>
      </div>
    </div>
  );
}
