import LegalModal from "@/shared/components/LegalModal";

/** "Ver terminos" de la ruleta: las condiciones de la promocion en una
 *  ventana sobre la vista (ver LegalModal), sin navegar ni perder la
 *  posicion. */
export default function TerminosModal({ onClose }: { onClose: () => void }) {
  return <LegalModal documento="promo" onClose={onClose} />;
}
