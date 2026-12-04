import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { PiHouseBold, PiListBold } from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import { useTituloVista } from "@/shared/hooks/useTituloVista";
import { useModuloUrl } from "@/shared/hooks/useModuloUrl";
import { ApiError, fetchMe, type SafeBono, type SafeCliente } from "@/shared/api/client";
import Sidebar, { MODULES } from "./components/Sidebar";
import { ClienteCargando, ClienteError } from "./ClienteStates";
import Inicio from "./modules/Inicio";
import MiBono from "./modules/MiBono";
import Premios from "./modules/Premios";
import Sedes from "./modules/Sedes";
import Historial from "./modules/Historial";
import MiPerfil from "./modules/MiPerfil";

// Fecha en hora de Colombia, igual que en los paneles de admin y cajero.
const fechaHoy = () => new Date().toLocaleDateString("es-CO", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "America/Bogota",
});

export default function ClienteLayout() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeModule, setActiveModule] = useModuloUrl(MODULES.map((m) => m.id), "inicio");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Se carga una sola vez aquí y se reparte hacia abajo por props -- así
  // cambiar de pestaña (Inicio -> Mi Bono -> Sedes...) no repite la misma
  // llamada a /auth/me. `user.bono` (AuthContext) podría estar desactualizado
  // si un cajero canjeó el bono en otra sesión, así que se refresca con su
  // propio fetchMe() en vez de confiar en el que trae el login.
  const [cliente, setCliente] = useState<SafeCliente | null>(null);
  const [bono, setBono] = useState<SafeBono | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useTituloVista("Mi Cuenta");

  const cargar = useCallback(() => {
    setLoading(true);
    setError(null);
    fetchMe()
      .then((me) => {
        if (me.tipo !== "cliente") return; // no debería pasar: el guard de abajo ya filtró por rol
        setCliente(me.cliente);
        setBono(me.bono);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "No se pudo cargar tu información. Intenta de nuevo."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (user && user.role === "cliente") cargar();
  }, [user, cargar]);

  // Mismo patrón exacto que AdminLayout: guardas de sesión/rol antes de
  // pintar el panel, con el mismo texto y botón "Ir al inicio".
  if (!user || user.role !== "cliente") {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "#080718" }}>
        <div className="text-center">
          <p className="mb-5 text-sm" style={{ color: "rgba(237,232,252,0.45)" }}>
            {user ? "Esta vista es solo para clientes." : "Debes iniciar sesión para acceder a tu cuenta."}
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

  const activeLabel = MODULES.find((m) => m.id === activeModule)?.label ?? "Mi Cuenta";

  const MODULE_COMPONENTS: Record<string, React.ReactNode> = {
    inicio: <Inicio cliente={cliente} bono={bono} onNavigate={setActiveModule} />,
    "mi-bono": <MiBono bono={bono} onNavigate={setActiveModule} />,
    premios: <Premios />,
    sedes: <Sedes bono={bono} />,
    historial: <Historial bono={bono} />,
    "mi-perfil": <MiPerfil cliente={cliente} />,
  };

  // Antes de tener el primer fetchMe() resuelto, ningún módulo tiene datos
  // reales que mostrar -- se muestra carga/error a pantalla completa. Una
  // vez que "cliente" llegó por primera vez, cambiar de pestaña ya no vuelve
  // a mostrar el loader completo (solo lo haría un refetch explícito).
  const mostrarEstadoGlobal = !cliente && (loading || error);

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: "#080718" }}>
      <Sidebar
        active={activeModule}
        onSelect={setActiveModule}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Topbar: mismo diseño que admin y cajero. "Volver al sitio" se ve
            en todos los tamaños (en celular solo la casita). */}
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
          <Link
            to="/"
            className="flex flex-shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-all hover:-translate-y-0.5 sm:px-4"
            style={{ color: "#ECC84C", border: "1px solid rgba(212,168,39,0.4)", background: "rgba(212,168,39,0.06)" }}
            aria-label="Volver al sitio"
          >
            <PiHouseBold size={14} />
            <span className="hidden sm:inline">Volver al sitio</span>
          </Link>
        </header>

        {/* Module content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 md:p-8" style={{ background: "#080718" }}>
          {mostrarEstadoGlobal ? (
            loading ? <ClienteCargando label="Cargando tu cuenta..." /> : <ClienteError message={error ?? "No se pudo cargar tu información."} onRetry={cargar} />
          ) : (
            MODULE_COMPONENTS[activeModule] ?? <Inicio cliente={cliente} bono={bono} onNavigate={setActiveModule} />
          )}
        </main>
      </div>
    </div>
  );
}
