import { useEffect, useState, type ReactNode } from "react";
import { animate, useReducedMotion } from "motion/react";
import { PiCaretDownBold } from "react-icons/pi";

/** Piezas visuales compartidas por los modulos del panel admin. */

export const ENTRADA = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.8, 0.2, 1] as const } },
};
export const CASCADA = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };

export const pesos = (n: number) => `$${n.toLocaleString("es-CO")}`;

/** $220k, $1,2 M: para cifras grandes en tarjetas estrechas. */
export function pesosCompactos(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000).toLocaleString("es-CO")}k`;
  return `$${n}`;
}

/** Cuenta de 0 al valor al montar. Con "reducir movimiento" muestra el
 *  valor final de una vez. */
export function Conteo({ valor, formato = (n: number) => n.toLocaleString("es-CO") }: { valor: number; formato?: (n: number) => string }) {
  const reducir = useReducedMotion();
  const [actual, setActual] = useState(reducir ? valor : 0);
  useEffect(() => {
    if (reducir) {
      setActual(valor);
      return;
    }
    const control = animate(0, valor, {
      duration: 1.1,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => setActual(Math.round(v)),
    });
    return () => control.stop();
  }, [valor, reducir]);
  return <>{formato(actual)}</>;
}

export function TituloTarjeta({ icono, titulo, sub, extra }: { icono: ReactNode; titulo: string; sub: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="admin-icono-dorado flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{icono}</span>
        <div className="min-w-0">
          <h3 className="text-base font-black text-white">{titulo}</h3>
          <p className="text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{sub}</p>
        </div>
      </div>
      {extra}
    </div>
  );
}

/** Pastilla "Ver tabla" / "Ver gráfica" de las tarjetas con grafica. */
export function BotonVista({ tabla, onToggle, icono }: { tabla: boolean; onToggle: () => void; icono: ReactNode }) {
  return (
    <button
      onClick={onToggle}
      className="admin-pastilla inline-flex flex-shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold"
      aria-pressed={tabla}
    >
      {icono}
      {tabla ? "Ver gráfica" : "Ver tabla"}
    </button>
  );
}

/** Dato con icono dorado: etiqueta pequeña arriba, valor debajo. */
export function Dato({ icono, label, children }: { icono: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-start gap-3">
      <span className="admin-icono-dorado mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg">{icono}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(237,232,252,0.4)" }}>{label}</p>
        <div className="break-words text-sm font-semibold text-white">{children}</div>
      </div>
    </div>
  );
}

/** Lista desplegable de filtro con icono a la izquierda. */
export function Selector({ icono, value, onChange, children, label }: { icono: ReactNode; value: string; onChange: (v: string) => void; children: ReactNode; label: string }) {
  return (
    <label className="admin-filtro relative flex min-w-0 items-center gap-2 rounded-xl pl-3 pr-8">
      <span style={{ color: "#D4A827" }}>{icono}</span>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full min-w-0 appearance-none truncate bg-transparent py-2.5 text-[13px] font-semibold text-white outline-none">
        {children}
      </select>
      <PiCaretDownBold size={12} className="pointer-events-none absolute right-3" style={{ color: "rgba(237,232,252,0.5)" }} />
    </label>
  );
}

