import {
  PiSquaresFourDuotone,
  PiTicketDuotone,
  PiIdentificationCardDuotone,
  PiClockCounterClockwiseDuotone,
  PiHourglassHighDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";
import { useAuth } from "@/features/auth/AuthContext";
import PanelSidebar, { type ModuloDef } from "@/shared/components/PanelSidebar";

export type ModuleDef = ModuloDef;

export const MODULES: ModuleDef[] = [
  { id: "vista-general", label: "Vista General", icon: <PiSquaresFourDuotone size={20} /> },
  { id: "canjear-codigo", label: "Canjear Código", icon: <PiTicketDuotone size={20} /> },
  { id: "buscar-cedula", label: "Buscar por Cédula", icon: <PiIdentificationCardDuotone size={20} /> },
  { id: "mis-canjes", label: "Mis Canjes", icon: <PiClockCounterClockwiseDuotone size={20} /> },
  { id: "vigencias", label: "Vigencias", icon: <PiHourglassHighDuotone size={20} /> },
  { id: "mi-cuenta", label: "Mi Cuenta", icon: <PiUserCircleDuotone size={20} /> },
];

interface SidebarProps {
  active: string;
  onSelect: (mod: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({ active, onSelect, mobileOpen, onCloseMobile }: SidebarProps) {
  const { user } = useAuth();
  // Un admin también puede atender el mostrador: la etiqueta sigue el rol real.
  const roleLabel = user?.role === "admin" ? "Administrador" : "Cajero";

  return (
    <PanelSidebar
      modules={MODULES}
      active={active}
      onSelect={onSelect}
      roleLabel={roleLabel}
      mobileOpen={mobileOpen}
      onCloseMobile={onCloseMobile}
    />
  );
}
