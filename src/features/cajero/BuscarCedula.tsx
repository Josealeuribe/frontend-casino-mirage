import { useRef, useState } from "react";
import { motion, MotionConfig } from "motion/react";
import {
  PiIdentificationCardFill,
  PiMagnifyingGlassBold,
  PiSpinnerGapBold,
  PiInfoFill,
  PiLightbulbFill,
  PiTicketFill,
  PiArrowRightBold,
  PiEnvelopeSimpleFill,
  PiDeviceMobileFill,
  PiUserFocusFill,
} from "react-icons/pi";
import { ApiError, cajeroBuscarPorDocumento } from "@/shared/api/client";
import { CASCADA, ENTRADA, TituloTarjeta } from "@/features/admin/ui";
import {
  ErrorPill,
  ExitoBanner,
  ResultadoCanjeCard,
  useConfirmarCanje,
  type ExitoCanje,
  type ResultadoVista,
} from "./ResultadoCanje";
import { Protocolo, Reglas, StatsMostrador, TarjetasSedeVigencia, useMostrador } from "./piezas";

const CASOS = [
  { icono: <PiEnvelopeSimpleFill size={15} />, texto: "No encuentra el correo con el código." },
  { icono: <PiDeviceMobileFill size={15} />, texto: "No puede entrar a su cuenta desde el celular." },
  { icono: <PiUserFocusFill size={15} />, texto: "Quieres revisar si ya tiene un bono asignado." },
];

// Mitad "documento" del antiguo BuscarCanje.tsx: sin el toggle de modo, y
// como propia pantalla puede terminar en el mismo confirmar() -- si el
// cliente ya tiene un bono pendiente, el cajero lo confirma desde aquí mismo
// sin tener que saltar a la pantalla de "Canjear Código" a copiar nada.
export default function BuscarCedula({ onIr }: { onIr?: (modulo: string) => void }) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [buscarError, setBuscarError] = useState("");
  const [resultado, setResultado] = useState<ResultadoVista | null>(null);
  const [sinBono, setSinBono] = useState(false);
  const [exito, setExito] = useState<ExitoCanje | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { resumen, vigencia, vigenciaLista, recargar } = useMostrador();

  const { confirming, error: confirmError, setError: setConfirmError, confirmar } = useConfirmarCanje();
  const error = buscarError || confirmError;

  const buscar = async (e: React.FormEvent) => {
    e.preventDefault();
    // Sin puntos, comas ni espacios: así se guarda el documento en el registro.
    const docNumero = query.replace(/[\s.,-]/g, "").trim();
    if (!docNumero) return;

    setBuscarError("");
    setConfirmError("");
    setResultado(null);
    setSinBono(false);
    setExito(null);
    setLoading(true);
    try {
      const encontrado = await cajeroBuscarPorDocumento(docNumero);
      if (encontrado.bono) {
        setResultado({
          codigo: encontrado.bono.codigo,
          estado: encontrado.bono.estado,
          vigenciaHasta: encontrado.bono.vigenciaHasta,
          vencido: encontrado.bono.vencido,
          premio: encontrado.bono.premio,
          cliente: encontrado.cliente,
          sedeAsignada: encontrado.bono.sedeAsignada,
          sedeCanje: encontrado.bono.sede,
          canjeadoPor: encontrado.bono.canjeadoPor,
        });
      } else {
        setSinBono(true);
        setResultado({
          codigo: null,
          estado: null,
          vigenciaHasta: null,
          vencido: false,
          premio: null,
          cliente: encontrado.cliente,
          sedeAsignada: null,
          sedeCanje: null,
          canjeadoPor: null,
        });
      }
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "No se pudo completar la búsqueda. Intenta de nuevo.";
      setBuscarError(message);
    } finally {
      setLoading(false);
    }
  };

  const onConfirmar = () => {
    if (!resultado) return;
    confirmar(resultado, (ex) => {
      setExito(ex);
      setResultado(null);
      setSinBono(false);
      setQuery("");
      recargar();
      inputRef.current?.focus();
    });
  };

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        <motion.div variants={ENTRADA}>
          <h1 className="text-2xl font-black text-white md:text-3xl" style={{ letterSpacing: "-0.02em" }}>Buscar por cédula</h1>
          <p className="mt-1 text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            Encuentra el bono de un cliente con su número de documento, sin necesidad del código.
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
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
              >
                <PiIdentificationCardFill size={28} />
              </motion.span>
              <h2 className="mt-5 text-2xl font-black text-white md:text-3xl">Buscar cliente por documento</h2>
              <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
                Escribe el número de documento del cliente para ver si tiene un bono pendiente por canjear.
              </p>

              <form onSubmit={buscar} className="mx-auto mt-7 flex max-w-lg gap-3">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="numeric"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ej. 1023456789"
                  aria-label="Número de documento"
                  className="cajero-codigo-input min-w-0 flex-1 rounded-2xl px-3 py-4 text-center text-lg font-bold tracking-[0.12em] text-white outline-none sm:px-5 sm:text-xl"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                />
                <button
                  type="submit"
                  disabled={loading || !query.trim()}
                  aria-label="Buscar cliente"
                  className="cajero-boton-oro flex w-14 flex-shrink-0 items-center justify-center rounded-2xl sm:w-16"
                >
                  {loading ? <PiSpinnerGapBold size={22} className="animate-spin" /> : <PiMagnifyingGlassBold size={22} />}
                </button>
              </form>

              <p className="mx-auto mt-4 flex max-w-lg items-start justify-center gap-1.5 text-[11px] leading-snug" style={{ color: "rgba(237,232,252,0.4)" }}>
                <PiInfoFill size={13} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
                Solo el número, sin puntos ni espacios. Siempre compara con la cédula física antes de entregar.
              </p>
            </motion.section>

            {exito && <ExitoBanner exito={exito} />}
            {error && <ErrorPill message={error} />}
            {resultado && (
              <ResultadoCanjeCard resultado={resultado} sinBono={sinBono} confirming={confirming} onConfirmar={onConfirmar} />
            )}
          </div>

          {/* ── Columna lateral ────────────────────────────── */}
          <div className="space-y-5 xl:col-span-4">
            <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6">
              <TituloTarjeta icono={<PiLightbulbFill size={19} />} titulo="¿Cuándo usarla?" sub="Si el cliente no tiene su código a la mano" />
              <ul className="space-y-2.5">
                {CASOS.map((c) => (
                  <li key={c.texto} className="admin-subpanel flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px]" style={{ color: "rgba(237,232,252,0.75)" }}>
                    <span className="flex-shrink-0" style={{ color: "#ECC84C" }}>{c.icono}</span>
                    {c.texto}
                  </li>
                ))}
              </ul>
              {onIr && (
                <button
                  onClick={() => onIr("canjear-codigo")}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold transition-colors hover:text-white"
                  style={{ color: "#ECC84C" }}
                >
                  <PiTicketFill size={15} /> ¿Tiene el código? Canjéalo directamente <PiArrowRightBold size={12} />
                </button>
              )}
            </motion.section>
            <Protocolo vertical />
            <Reglas />
          </div>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
