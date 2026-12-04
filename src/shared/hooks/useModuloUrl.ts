import { useCallback } from "react";
import { useSearchParams } from "react-router";

/** Módulo activo de un panel (admin, cajero, cliente) guardado en la URL
 *  como `?modulo=<id>`: al recargar la página se vuelve al mismo módulo,
 *  el enlace se puede compartir y el botón "atrás" del navegador regresa al
 *  módulo anterior. Un id desconocido o ausente cae en `porDefecto`. */
export function useModuloUrl(validos: readonly string[], porDefecto: string) {
  const [params, setParams] = useSearchParams();
  const pedido = params.get("modulo");
  const actual = pedido && validos.includes(pedido) ? pedido : porDefecto;

  const cambiar = useCallback(
    (id: string) => {
      if (id === actual) return;
      setParams(
        (prev) => {
          const sig = new URLSearchParams(prev);
          if (id === porDefecto) sig.delete("modulo");
          else sig.set("modulo", id);
          return sig;
        },
      );
    },
    [actual, porDefecto, setParams],
  );

  return [actual, cambiar] as const;
}
