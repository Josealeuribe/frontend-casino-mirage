import {
  PiSquaresFourDuotone,
  PiChartBarDuotone,
  PiUsersThreeDuotone,
  PiClipboardTextDuotone,
  PiHourglassHighDuotone,
  PiMegaphoneDuotone,
  PiIdentificationBadgeDuotone,
  PiUserCircleDuotone,
} from "react-icons/pi";
import PanelSidebar, { type ModuloDef } from "@/shared/components/PanelSidebar";

export type ModuleDef = ModuloDef;

export const MODULES: ModuleDef[] = [
  {
    id: "vista-general",
    label: "Vista General",
    icon: <PiSquaresFourDuotone size={20} />,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <PiChartBarDuotone size={20} />,
  },
  {
    id: "clientes",
    label: "Clientes",
    icon: <PiUsersThreeDuotone size={20} />,
  },
  {
    id: "auditoria",
    label: "Auditoría de Canjes",
    icon: <PiClipboardTextDuotone size={20} />,
  },
  {
    id: "vigencias",
    label: "Vigencias",
    icon: <PiHourglassHighDuotone size={20} />,
  },
  {
    id: "campanas",
    label: "Campañas",
    icon: <PiMegaphoneDuotone size={20} />,
  },
  {
    id: "personal",
    label: "Personal",
    icon: <PiIdentificationBadgeDuotone size={20} />,
  },
  {
    id: "mi-cuenta",
    label: "Mi Cuenta",
    icon: <PiUserCircleDuotone size={20} />,
  },
];

interface SidebarProps {
  active: string;
  onSelect: (mod: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function Sidebar({ active, onSelect, mobileOpen, onCloseMobile }: SidebarProps) {
  return (
    <PanelSidebar
      modules={MODULES}
      active={active}
      onSelect={onSelect}
      roleLabel="Administrador"
      mobileOpen={mobileOpen}
      onCloseMobile={onCloseMobile}
    />
  );
}
