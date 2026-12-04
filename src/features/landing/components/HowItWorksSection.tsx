import { motion, MotionConfig } from "motion/react";
import { TbRoulette } from "react-icons/tb";
import { GiPresent } from "react-icons/gi";
import {
  PiUserPlusFill,
  PiCaretRightBold,
  PiShieldCheckFill,
  PiIdentificationCardFill,
  PiTicketFill,
} from "react-icons/pi";
// Copia "-web" recortada al dibujo y reducida a 387x400 px; el original
// (fichardo-mirage-navideño.png, 1254x1254) queda intacto en la misma carpeta.
import fichardoNavideno from "@/imports/fichardo-navidad-mirage/fichardo-mirage-navideno-web.png";

/** Pasos de la promocion. Los datos salen de lo que ya publica el sitio
 *  (Preguntas frecuentes y Condiciones): giro gratis sin registro previo,
 *  tres bonos posibles, tres intentos por persona, registro y redencion en
 *  caja. */
const PASOS = [
  {
    num: "01",
    titulo: "Gira la Ruleta",
    desc: "Presiona Gira y Gana y pon a rodar la ruleta de nuestra promoción de bienvenida. Es gratis y no requiere registro previo.",
    etiqueta: "Gratis · sin registro previo",
    icono: <TbRoulette size={26} />,
  },
  {
    num: "02",
    titulo: "Descubre tu Bono",
    desc: "La ruleta se detiene y te revela tu bono: $10.000, $20.000 o $50.000. Tienes 3 intentos.",
    etiqueta: "Resultado al instante",
    icono: <GiPresent size={26} />,
  },
  {
    num: "03",
    titulo: "Regístrate y Redímelo",
    desc: "Completa tu registro y te asignamos la sede donde reclamarlo. Tu bono queda reservado mientras lo haces.",
    etiqueta: "Listo en minutos",
    icono: <PiUserPlusFill size={24} />,
  },
];

const DATOS = [
  { icono: <PiShieldCheckFill size={17} />, texto: "Solo mayores de 18 años" },
  { icono: <PiIdentificationCardFill size={17} />, texto: "Redime en caja con tu documento" },
  { icono: <PiTicketFill size={17} />, texto: "Un bono por persona" },
];

// Animaciones leves con Motion: entrada suave al hacer scroll (una sola
// vez) y Fichardo flotando. MotionConfig reducedMotion="user" las apaga si
// el usuario tiene activado "reducir movimiento" en su sistema.
const entrada = {
  oculto: { opacity: 0, y: 24 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: 0.12 * i, ease: [0.2, 0.8, 0.2, 1] as const },
  }),
};

/** `arriba`: la seccion abre su propia ruta, pegada al navbar; sin el, va embebida a mitad de una vista y conserva su aire arriba y abajo. */
export default function HowItWorksSection({ arriba = false }: { arriba?: boolean }) {
  return (
    <MotionConfig reducedMotion="user">
      <section id="como-funciona" className={`relative overflow-hidden px-4 md:px-8 ${arriba ? "pt-4 pb-20 md:pt-6 md:pb-28" : "py-28"}`}>
        {/* Sin fondo propio a proposito: el fondo lo pone LandingLayout, para
            que se lea plano y continuo de arriba abajo. */}
        <div className="relative z-10 mx-auto max-w-7xl">
          <motion.div
            className={`text-center ${arriba ? "mb-10 md:mb-12" : "mb-14 md:mb-16"}`}
            initial="oculto"
            whileInView="visible"
            viewport={{ once: true, amount: 0.6 }}
            variants={entrada}
            custom={0}
          >
            <p
              className="mb-4 text-xs font-semibold uppercase tracking-[0.28em]"
              style={{ color: "#D4A827" }}
            >
              Proceso simple
            </p>
            <h2 className="text-5xl font-black text-white md:text-6xl" style={{ letterSpacing: "-0.02em" }}>
              Cómo Funciona
            </h2>
            <div className="mt-5 flex justify-center">
              <div
                className="h-px w-24"
                style={{ background: "linear-gradient(90deg, transparent, #D4A827, transparent)" }}
              />
            </div>
          </motion.div>

          <div className="grid items-center gap-8 lg:grid-cols-[1fr_200px] xl:grid-cols-[1fr_240px]">
            {/* Tarjetas de los pasos */}
            <div className="grid gap-5 md:grid-cols-3 md:gap-7">
              {PASOS.map((paso, i) => (
                <motion.article
                  key={paso.num}
                  className="paso-card group relative flex flex-col rounded-2xl p-6 md:p-7"
                  initial="oculto"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.3 }}
                  variants={entrada}
                  custom={i + 1}
                  whileHover={{ y: -6 }}
                >
                  {/* Marco interior punteado */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-2.5 rounded-xl"
                    style={{ border: "1px dashed rgba(212,168,39,0.2)" }}
                  />
                  {/* Numero grande de fondo */}
                  <span
                    aria-hidden
                    className="pointer-events-none absolute right-5 top-2 select-none text-7xl font-black leading-none md:text-8xl"
                    style={{ color: "rgba(212,168,39,0.07)" }}
                  >
                    {paso.num}
                  </span>

                  <div className="relative flex items-center gap-4">
                    <motion.span
                      className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full"
                      style={{
                        color: "#ECC84C",
                        border: "2px solid rgba(212,168,39,0.75)",
                        background: "radial-gradient(circle, rgba(212,168,39,0.14), rgba(14,11,40,0.6))",
                        boxShadow: "0 0 18px rgba(212,168,39,0.25)",
                      }}
                      whileHover={{ rotate: 12, scale: 1.08 }}
                      transition={{ type: "spring", stiffness: 300, damping: 15 }}
                    >
                      {paso.icono}
                    </motion.span>
                    <div>
                      <p
                        className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.24em]"
                        style={{ color: "#ECC84C" }}
                      >
                        <span style={{ color: "#E0457B" }}>●</span> Paso {paso.num}
                      </p>
                      <h3 className="mt-1 text-xl font-black leading-tight text-white md:text-[22px]">
                        {paso.titulo}
                      </h3>
                    </div>
                  </div>

                  <p
                    className="relative mt-5 flex-1 text-sm leading-relaxed md:text-[15px]"
                    style={{ color: "rgba(237,232,252,0.7)" }}
                  >
                    {paso.desc}
                  </p>

                  <span
                    className="relative mt-5 inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-bold"
                    style={{
                      color: "#ECC84C",
                      background: "rgba(212,168,39,0.08)",
                      border: "1px solid rgba(212,168,39,0.35)",
                    }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#ECC84C" }} />
                    {paso.etiqueta}
                  </span>

                  {/* Flecha hacia el siguiente paso (solo en fila, escritorio) */}
                  {i < PASOS.length - 1 && (
                    <motion.span
                      aria-hidden
                      className="absolute -right-[32px] top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full md:flex"
                      style={{
                        color: "#ECC84C",
                        background: "#14102F",
                        border: "1.5px solid rgba(212,168,39,0.6)",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
                      }}
                      animate={{ x: [0, 3, 0] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
                    >
                      <PiCaretRightBold size={14} />
                    </motion.span>
                  )}
                </motion.article>
              ))}
            </div>

            {/* Fichardo senalando los pasos: entra desde la derecha y luego
                flota suave en bucle. */}
            <motion.div
              className="mx-auto w-40 sm:w-48 lg:w-full"
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, delay: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <motion.img
                src={fichardoNavideno}
                alt="Fichardo señalando los pasos"
                loading="lazy"
                decoding="async"
                className="h-auto w-full"
                style={{ filter: "drop-shadow(0 18px 26px rgba(0,0,0,0.5))" }}
                animate={{ y: [0, -12, 0], rotate: [0, -2, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              />
            </motion.div>
          </div>

          {/* Barra de datos clave */}
          <motion.div
            className="mt-12 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 rounded-2xl px-6 py-4"
            style={{
              background: "rgba(14,11,40,0.55)",
              border: "1px solid rgba(212,168,39,0.22)",
            }}
            initial="oculto"
            whileInView="visible"
            viewport={{ once: true, amount: 0.6 }}
            variants={entrada}
            custom={2}
          >
            {DATOS.map((d) => (
              <span
                key={d.texto}
                className="inline-flex items-center gap-2 text-sm"
                style={{ color: "rgba(237,232,252,0.8)" }}
              >
                <span style={{ color: "#ECC84C" }}>{d.icono}</span>
                {d.texto}
              </span>
            ))}
          </motion.div>
        </div>
      </section>
    </MotionConfig>
  );
}
