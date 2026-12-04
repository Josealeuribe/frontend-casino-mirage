import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Prize } from "@/features/landing/data/prizes";
import {
  ApiError,
  cerrarSesion,
  fetchMe,
  getToken,
  loginUsuario,
  setToken as persistToken,
  type MeResult,
  type RegistroResult,
  type SafeBono,
} from "@/shared/api/client";

export type Role = "admin" | "cajero" | "cliente";

export interface SessionUser {
  kind: "staff" | "cliente";
  id: number;
  name: string;
  email: string;
  role: Role;
  sede: { clave: string; nombre: string; direccion: string } | null;
  debeCambiarPassword: boolean;
  bono?: SafeBono | null;
}

function toSessionUser(result: MeResult): SessionUser {
  if (result.tipo === "staff") {
    return {
      kind: "staff",
      id: result.staff.id,
      name: result.staff.nombre,
      email: result.staff.email,
      role: result.staff.rol,
      sede: result.staff.sede,
      debeCambiarPassword: result.staff.debeCambiarPassword,
    };
  }
  return {
    kind: "cliente",
    id: result.cliente.id,
    name: `${result.cliente.nombres} ${result.cliente.apellidos}`,
    email: result.cliente.email,
    role: "cliente",
    sede: null,
    debeCambiarPassword: false,
    bono: result.bono,
  };
}

interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  login: (identifier: string, password: string, remember?: boolean) => Promise<{ ok: boolean; error?: string; role?: Role }>;
  logout: () => void;
  isLoginOpen: boolean;
  openLogin: () => void;
  closeLogin: () => void;
  /** Ventana de registro sobre la vista actual (RegistroModal, montado en
   *  LandingLayout). `contexto` lleva el ticket y el premio de la ruleta, o
   *  `sinBono` para registrarse sin reclamar el bono pendiente. `null` =
   *  cerrada. */
  registro: ContextoRegistro | null;
  openRegistro: (contexto?: ContextoRegistro) => void;
  closeRegistro: () => void;
  /** El registro (POST /auth/register) ya devuelve un token de sesión igual
   *  que el login -- esto evita pedirle la contraseña otra vez justo después
   *  de que la escribió en el formulario. */
  setSessionFromRegistro: (result: RegistroResult) => void;
  /** Se llama justo despues de que POST /auth/cambiar-password responde ok
   *  -- así el modal obligatorio de cambio de clave (ver
   *  CambiarPasswordObligatorioModal.tsx) desaparece sin tener que volver a
   *  pedir /auth/me. */
  marcarPasswordCambiada: () => void;
}

export interface ContextoRegistro {
  ticket?: string | null;
  prize?: Prize | null;
  sinBono?: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Al cargar la app, si hay un token guardado se intenta recuperar la
  // sesion contra /auth/me. Si el token vencio o es invalido, se descarta en
  // silencio: es exactamente el mismo caso que "nunca inicio sesion".
  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    fetchMe()
      .then((me) => setUser(toSessionUser(me)))
      .catch(() => persistToken(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (identifier: string, password: string, remember = true) => {
    try {
      const result = await loginUsuario(identifier, password);
      persistToken(result.token, remember);
      const me: MeResult =
        result.tipo === "staff"
          ? { tipo: "staff", staff: result.staff }
          : { tipo: "cliente", cliente: result.cliente, bono: result.bono, yaParticipo: result.yaParticipo, bonoCanjeado: result.bonoCanjeado };
      const sessionUser = toSessionUser(me);
      setUser(sessionUser);
      setIsLoginOpen(false);
      return { ok: true, role: sessionUser.role };
    } catch (error) {
      const message = error instanceof ApiError ? error.message : "No se pudo iniciar sesión. Intenta de nuevo.";
      return { ok: false, error: message };
    }
  };

  const logout = () => {
    cerrarSesion().catch(() => {});
    persistToken(null);
    setUser(null);
  };

  // Con una sesión ya iniciada no se vuelve a abrir el login: los botones
  // públicos llevan al panel (ver useAccesoCuenta); esto es el respaldo por
  // si algún botón llama openLogin directamente.
  const openLogin = () => {
    if (user) return;
    setIsLoginOpen(true);
  };
  const closeLogin = () => setIsLoginOpen(false);

  const [registro, setRegistro] = useState<ContextoRegistro | null>(null);
  const openRegistro = (contexto: ContextoRegistro = {}) => {
    setIsLoginOpen(false);
    setRegistro(contexto);
  };
  const closeRegistro = () => setRegistro(null);

  const marcarPasswordCambiada = () => {
    setUser((u) => (u ? { ...u, debeCambiarPassword: false } : u));
  };

  const setSessionFromRegistro = (result: RegistroResult) => {
    persistToken(result.token);
    setUser(
      toSessionUser({
        tipo: "cliente",
        cliente: result.cliente,
        bono: result.bono,
        yaParticipo: result.yaParticipo,
        bonoCanjeado: result.bonoCanjeado,
      }),
    );
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        isLoginOpen,
        openLogin,
        closeLogin,
        registro,
        openRegistro,
        closeRegistro,
        setSessionFromRegistro,
        marcarPasswordCambiada,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
