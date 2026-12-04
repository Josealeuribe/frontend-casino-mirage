import { PiCaretLeftBold, PiCaretRightBold } from "react-icons/pi";

export const REGISTROS_POR_PAGINA = 20;

interface PaginadorProps {
  pagina: number;
  totalPaginas: number;
  totalItems: number;
  porPagina: number;
  onCambiar: (pagina: number) => void;
}

// Rango de numeros de pagina a mostrar: siempre la primera, la ultima, la
// actual y sus vecinas inmediatas -- el resto se resume con "...". Con pocas
// paginas (el caso normal aqui) simplemente se ven todas.
function rangoPaginas(pagina: number, total: number): (number | "...")[] {
  const paginas = new Set<number>([1, total, pagina, pagina - 1, pagina + 1]);
  const ordenadas = [...paginas].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);

  const resultado: (number | "...")[] = [];
  for (let i = 0; i < ordenadas.length; i++) {
    if (i > 0 && ordenadas[i] - ordenadas[i - 1] > 1) resultado.push("...");
    resultado.push(ordenadas[i]);
  }
  return resultado;
}

/** Paginador compartido por Clientes y Auditoría de Canjes: 20 registros
 *  por página (REGISTROS_POR_PAGINA). Siempre muestra cuántos se ven de
 *  cuántos; los botones de página solo aparecen si hay más de una. */
export default function Paginador({ pagina, totalPaginas, totalItems, porPagina, onCambiar }: PaginadorProps) {
  if (totalItems === 0) return null;

  const desde = (pagina - 1) * porPagina + 1;
  const hasta = Math.min(pagina * porPagina, totalItems);

  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-xs" style={{ color: "rgba(237,232,252,0.55)" }}>
        Mostrando{" "}
        <strong className="text-white">
          {desde}–{hasta}
        </strong>{" "}
        de <strong className="text-white">{totalItems}</strong>
        {totalPaginas > 1 && (
          <span style={{ color: "rgba(237,232,252,0.4)" }}>
            {" "}
            · página {pagina} de {totalPaginas}
          </span>
        )}
      </p>

      {totalPaginas > 1 && (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onCambiar(pagina - 1)}
            disabled={pagina === 1}
            aria-label="Página anterior"
            className="admin-pagina flex h-9 w-9 items-center justify-center rounded-lg"
          >
            <PiCaretLeftBold size={14} />
          </button>

          {rangoPaginas(pagina, totalPaginas).map((p, i) =>
            p === "..." ? (
              <span key={`gap-${i}`} className="w-6 text-center text-xs" style={{ color: "rgba(237,232,252,0.35)" }}>
                …
              </span>
            ) : (
              <button
                key={p}
                onClick={() => onCambiar(p)}
                aria-current={p === pagina ? "page" : undefined}
                className="admin-pagina h-9 min-w-9 rounded-lg px-2 text-xs font-black tabular-nums"
              >
                {p}
              </button>
            ),
          )}

          <button
            onClick={() => onCambiar(pagina + 1)}
            disabled={pagina === totalPaginas}
            aria-label="Página siguiente"
            className="admin-pagina flex h-9 w-9 items-center justify-center rounded-lg"
          >
            <PiCaretRightBold size={14} />
          </button>
        </div>
      )}
    </nav>
  );
}
