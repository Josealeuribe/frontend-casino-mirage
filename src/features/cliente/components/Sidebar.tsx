import { PiHouseDuotone, PiGiftDuotone, PiTrophyDuotone, PiMapPinDuotone, PiClockCounterClockwiseDuotone, PiUserCircleDuotone } from "react-icons/pi";
import PanelSidebar, { type ModuloDef } from "@/shared/components/PanelSidebar";

export type ModuleDef = ModuloDef;

/** Mismos 6 módulos pedidos por el dueño del proyecto, adaptados del sidebar
 *  de referencia (Inicio, Mis Bonos, Mis Bingos, Mis Premios, Historial, Mi
 *  Perfil): este producto no tiene bingos, así que ese lugar lo ocupa
 *  "Sedes" -- que es justo el dato que se pidió que el cliente pudiera
 *  encontrar (dónde redimir su bono). */
export const MODULES: ModuleDef[] = [
  {
    id: "inicio",
    label: "Inicio",
    icon: <PiHouseDuotone size={20} />,
  },
  {
    id: "mi-bono",
    label: "Mi Bono",
    icon: <PiGiftDuotone size={20} />,
  },
  {
    id: "premios",
    label: "Premios",
    icon: <PiTrophyDuotone size={20} />,
  },
  {
    id: "sedes",
    label: "Sedes",
    icon: <PiMapPinDuotone size={20} />,
  },
  {
    id: "historial",
    label: "Historial",
    icon: <PiClockCounterClockwiseDuotone size={20} />,
  },
  {
    id: "mi-perfil",
    label: "Mi Perfil",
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
      roleLabel="Cliente"
      mobileOpen={mobileOpen}
      onCloseMobile={onCloseMobile}
    />
  );
}
