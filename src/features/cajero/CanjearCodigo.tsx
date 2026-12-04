import { useEffect, useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import { PiGiftFill, PiMagnifyingGlassBold, PiSpinnerGapBold, PiInfoFill } from "react-icons/pi";
import { ApiError, cajeroBuscarPorCodigo } from "@/shared/api/client";
import { CASCADA, ENTRADA } from "@/features/admin/ui";
import {
  ErrorPill,
  ExitoBanner,
  previewToVista,
  ResultadoCanjeCard,
  useConfirmarCanje,
  type ExitoCanje,
  type ResultadoVista,
} from "./ResultadoCanje";
import { LoQueEntregas, Protocolo, Reglas, StatsMostrador, TarjetasSedeVigencia, useMostrador } from "./piezas";

export default function CanjearCodigo({ codigoInicial = "" }: { codigoInicial?: string }) {
  const [query, setQuery] = useState(codigoInicial);
  const [loading, setLoading] = useState(false);
  const [buscarError, setBuscarError] = useState("");
  const [resultado, setResultado] = useState<ResultadoVista | null>(null);
  const [exito, setExito] = useState<ExitoCanje | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { resumen, premios, vigencia, vigenciaLista, recargar } = useMostrador();
  const { confirming, error: confirmError, setError: setConfirmError, confirmar } = useConfirmarCanje();
  const error = buscarError || confirmError;

  const buscar = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const codigo = query.trim();
    if (!codigo) return;

    setBuscarError("");
    setConfirmError("");
    setResultado(null);
    setExito(null);
    setLoading(true);
    try {
      const preview = await cajeroBuscarPorCodigo(codigo);
      setResultado(previewToVista(preview));
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "No se pudo completar la búsqueda. Intenta de nuevo.";
      setBuscarError(message);
    } finally {
      setLoading(false);
    }
  };

  // Llegando desde la Vista General con un código ya escrito, la búsqueda
  // arranca sola (una vez).
  const autoBuscado = useRef(false);
  useEffect(() => {
    if (codigoInicial && !autoBuscado.current) {
      autoBuscado.current = true;
      void buscar();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigoInicial]);

  const onConfirmar = () => {
    if (!resultado) return;
    confirmar(resultado, (ex) => {
      setExito(ex);
      setResultado(null);
      setQuery("");
      recargar();
      inputRef.current?.focus();
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        <motion.div variants={ENTRADA}>
          <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>Canjear código</h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            Verifica el bono del cliente y confírmalo antes de entregar el premio.
          </p>
        </motion.div>

        <TarjetasSedeVigencia vigencia={vigencia} lista={vigenciaLista} />
        <StatsMostrador resumen={resumen} compacto />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* ── Columna principal: buscador + resultado ────── */}
          <div className="space-y-5 xl:col-span-8">
            <motion.section variants={ENTRADA} className="cajero-canje relative overflow-hidden rounded-3xl px-5 py-8 text-center md:px-10 md:py-12">
              <motion.span
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
                style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.4)" }}
                animate={{ rotate: [0, -8, 8, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, repeatDelay: 3 }}
              >
                <PiGiftFill size={26} />
              </motion.span>
              <h2 className="mt-5 text-2xl font-black text-white md:text-3xl">Canjear código de bono</h2>
              <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
                Escribe el código que te muestra el cliente. Verificaremos su estado antes de entregarlo.
              </p>

              <form onSubmit={buscar} className="mx-auto mt-7 flex max-w-lg gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value.toUpperCase())}
                  placeholder="CCM-2026-XXXXXX"
                  aria-label="Código del bono"
                  className="cajero-codigo-input min-w-0 flex-1 rounded-2xl px-3 py-4 text-center font-mono text-base font-bold tracking-[0.16em] text-white outline-none sm:px-5 sm:text-xl sm:tracking-[0.2em]"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  aria-label="Buscar código"
                  className="cajero-boton-oro flex w-14 flex-shrink-0 items-center justify-center rounded-2xl sm:w-16"
                >
                  {loading ? <PiSpinnerGapBold size={22} className="animate-spin" /> : <PiMagnifyingGlassBold size={22} />}
                </button>
              </form>

              <p className="mx-auto mt-4 flex max-w-lg items-start justify-center gap-1.5 text-[11px] leading-snug" style={{ color: "rgba(237,232,252,0.4)" }}>
                <PiInfoFill size={13} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
                El código tiene el formato CCM-AÑO-XXXXXX (números y letras A–F). ¿El cliente no lo tiene? Usa “Buscar por cédula”.
              </p>
            </motion.section>

            {exito && <ExitoBanner exito={exito} />}
            {error && <ErrorPill message={error} />}
            {resultado && (
              <ResultadoCanjeCard resultado={resultado} sinBono={false} confirming={confirming} onConfirmar={onConfirmar} />
            )}
          </div>

          {/* ── Columna lateral: referencia rápida ─────────── */}
          <div className="space-y-5 xl:col-span-4">
            <LoQueEntregas premios={premios} />
            <Protocolo vertical />
            <Reglas />
          </div>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
