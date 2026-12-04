import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  PiConfettiFill,
  PiUserCircleFill,
  PiArrowsClockwiseBold,
  PiGiftFill,
  PiIdentificationCardFill,
  PiUsersThreeFill,
  PiCalendarCheckFill,
  PiMapPinFill,
  PiHandCoinsFill,
  PiMagnifyingGlassBold,
  PiLifebuoyFill,
  PiCaretDownBold,
  PiChatCircleDotsFill,
} from "react-icons/pi";
import { SEDES } from "@/shared/data/sedes";
import { PRIZES } from "../data/prizes";

const NOMBRES_SEDES = SEDES.map((sede) => sede.nombre).join(" o ");
const MONTOS_ORDENADOS = [...PRIZES].sort((a, b) => a.amount - b.amount).map((p) => p.amount);
const MONTOS_TEXTO = MONTOS_ORDENADOS.map((m) => `$${m.toLocaleString("es-CO")}`).join(", ");

// Cada respuesta esta anclada a un hecho REAL ya definido en otra parte del
// sitio (condiciones de la promocion, terminos, juego responsable, el
// esquema de registro del backend) -- no son placeholders inventados. Si un
// dato cambia alla (fecha limite, sedes, montos), cambia aqui tambien porque
// se lee de la misma fuente (PRIZES, SEDES), salvo los que son texto legal
// fijo y que ya se repiten igual en las paginas legales.
const FAQS: { q: string; a: ReactNode; icono: ReactNode }[] = [
  {
    q: "¿Qué es la promoción \"Gira y Gana\"?",
    icono: <PiConfettiFill size={20} />,
    a: "Es la promoción de bienvenida de Centro Club Mirage, casino físico vigilado por Coljuegos con dos sedes en Arauca. Gira la ruleta virtual, descubre el bono que te tocó y resérvalo a tu nombre completando el registro.",
  },
  {
    q: "¿Necesito registrarme para girar la ruleta?",
    icono: <PiUserCircleFill size={20} />,
    a: "No. Girar es gratis y no pide registro previo. Solo te pedimos tus datos cuando ya ganaste un bono y quieres reservarlo a tu nombre para poder reclamarlo después.",
  },
  {
    q: "¿Cuántos intentos tengo para girar la ruleta?",
    icono: <PiArrowsClockwiseBold size={19} />,
    a: "Tres (3) intentos por persona. Una vez los uses, la ruleta no vuelve a girar para esa cuenta hasta una próxima promoción.",
  },
  {
    q: "¿Qué bonos puedo ganar y cómo se decide cuál me toca?",
    icono: <PiGiftFill size={20} />,
    a: `La promoción reparte tres bonos: ${MONTOS_TEXTO}. El resultado es aleatorio y definitivo al momento de girar; los bonos de menor valor tienen mayor probabilidad de salir que el bono mayor.`,
  },
  {
    q: "¿Qué requisitos debo cumplir para participar?",
    icono: <PiIdentificationCardFill size={20} />,
    a: "Ser mayor de 18 años y registrarte con datos veraces usando un documento vigente: Cédula de Ciudadanía, Pasaporte o Tarjeta de Extranjería. Ese mismo documento es el que debes presentar después, en caja, para reclamar el bono.",
  },
  {
    q: "¿Puedo crear más de una cuenta para tener más intentos?",
    icono: <PiUsersThreeFill size={20} />,
    a: "No. El cupo es de tres intentos y un bono por persona; no se permiten cuentas duplicadas y cualquier giro o bono obtenido así puede anularse.",
  },
  {
    q: "¿Hasta cuándo puedo canjear mi bono?",
    icono: <PiCalendarCheckFill size={20} />,
    a: "Tienes hasta el 30 de septiembre de 2026 para canjear tu bono. Pasada esa fecha, los bonos no reclamados pierden toda validez.",
  },
  {
    q: "¿Dónde puedo reclamar mi bono?",
    icono: <PiMapPinFill size={20} />,
    a: `El bono se redime presencialmente en ${NOMBRES_SEDES}, sobre la Cra. 22 en Arauca. Presenta tu documento de identidad y tu código de bono en caja.`,
  },
  {
    q: "¿El bono se puede cambiar por dinero en efectivo o transferir a otra persona?",
    icono: <PiHandCoinsFill size={20} />,
    a: "No. El bono es personal e intransferible: solo lo reclama el titular de la cuenta, no es convertible en efectivo y no se entrega por transferencia, consignación ni ningún otro medio digital.",
  },
  {
    q: "¿Cómo consulto si ya gané un bono o si ya lo canjeé?",
    icono: <PiMagnifyingGlassBold size={19} />,
    a: "Inicia sesión con el correo o documento y la contraseña que usaste al registrarte. En tu cuenta encuentras el código del bono, su vigencia y si ya fue canjeado.",
  },
  {
    q: "¿Qué hago si el juego deja de ser entretenimiento y se vuelve un problema?",
    icono: <PiLifebuoyFill size={20} />,
    a: (
      <>
        Comunícate a la línea nacional gratuita y confidencial <strong>01-8000-111-444</strong>, o
        pregunta en cualquiera de nuestras sedes por el Registro Único de Autoexclusión de
        Coljuegos. Más detalle en{" "}
        <Link to="/legal/juego-responsable" className="font-semibold underline underline-offset-2" style={{ color: "#ECC84C" }}>
          Juego Responsable
        </Link>
        .
      </>
    ),
  },
];

/** Preguntas frecuentes en acordeon: una abierta a la vez. Cada tarjeta lleva
 *  numero, icono del tema y se abre con una animacion suave de altura
 *  (Motion). Con "reducir movimiento" activo, se abre sin animar. */
/** `arriba`: la seccion abre su propia ruta, pegada al navbar; sin el, va embebida a mitad de una vista y conserva su aire arriba y abajo. */
export default function FAQSection({ arriba = false }: { arriba?: boolean }) {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <MotionConfig reducedMotion="user">
      <section id="faq" className={`px-4 md:px-8 ${arriba ? "pt-4 pb-20 md:pt-6 md:pb-28" : "py-28"}`}>
        <div className="mx-auto max-w-4xl">
          <div className={`text-center ${arriba ? "mb-10" : "mb-14"}`}>
            <span
              className="mb-4 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.22em]"
              style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}
            >
              <PiChatCircleDotsFill size={15} />
              Resolvemos tus dudas
            </span>
            <h2 className="mb-4 mt-5 text-4xl font-black text-white md:text-5xl" style={{ letterSpacing: "-0.02em" }}>
              Preguntas{" "}
              <span
                style={{
                  background: "linear-gradient(90deg, #D4A827 0%, #ECC84C 50%, #F3D774 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                frecuentes
              </span>
            </h2>
            <p className="mx-auto max-w-lg text-base" style={{ color: "rgba(237,232,252,0.6)" }}>
              Todo lo que necesitas saber sobre la ruleta, tus bonos y cómo reclamarlos.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, i) => {
              const abierta = open === i;
              const idRespuesta = `faq-respuesta-${i}`;
              return (
                <div key={i} className="faq-item" data-abierta={abierta || undefined}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5 md:py-5"
                    onClick={() => setOpen(abierta ? null : i)}
                    aria-expanded={abierta}
                    aria-controls={idRespuesta}
                  >
                    <span className="faq-icono flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl">
                      {faq.icono}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block text-[10px] font-bold uppercase tracking-[0.22em]"
                        style={{ color: "rgba(236,200,76,0.7)" }}
                      >
                        Pregunta {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="faq-pregunta mt-0.5 block text-[15px] font-bold leading-snug md:text-base">
                        {faq.q}
                      </span>
                    </span>
                    <motion.span
                      className="faq-flecha flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full"
                      animate={{ rotate: abierta ? 180 : 0 }}
                      transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
                    >
                      <PiCaretDownBold size={14} />
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {abierta && (
                      <motion.div
                        id={idRespuesta}
                        key="respuesta"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                        className="overflow-hidden"
                      >
                        {/* Sangria alineada con el texto de la pregunta (icono 44px + gap 16px) */}
                        <div className="px-4 pb-5 sm:px-5 md:pl-[80px] md:pr-14">
                          <div className="faq-separador mb-4" />
                          <p className="text-sm leading-7 md:text-[15px]" style={{ color: "rgba(237,232,252,0.75)" }}>
                            {faq.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </MotionConfig>
  );
}
