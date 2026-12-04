import { useNavigate } from "react-router";
import { useAuth } from "@/features/auth/AuthContext";

/** Ruta del panel de cada rol. */
export function rutaPanel(rol: string | undefined) {
  return rol === "admin" ? "/admin" : rol === "cajero" ? "/cajero" : "/cuenta";
}

/** Botones "Iniciar sesión" de la parte pública (footer, Gira y Gana):
 *  sin sesión abren el modal de login; con una sesión ya iniciada no lo
 *  abren otra vez, sino que llevan al panel de esa cuenta y cambian su
 *  texto para que se note. */
export function useAccesoCuenta() {
  const { user, openLogin } = useAuth();
  const navigate = useNavigate();

  if (!user) return { conSesion: false, texto: "Iniciar Sesión", ir: openLogin };

  const texto = user.role === "admin" ? "Ir al panel admin" : user.role === "cajero" ? "Ir al panel cajero" : "Ir a mi cuenta";
  return { conSesion: true, texto, ir: () => navigate(rutaPanel(user.role)) };
}
