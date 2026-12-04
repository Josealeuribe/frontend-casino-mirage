import { Link } from "react-router";
import Carousel, { type Slide } from "../components/Carousel";
import VideoShowcase from "../components/VideoShowcase";
import EventosProximos from "../components/EventosProximos";
import MapaSedes from "@/shared/components/MapaSedes";
import Marquee from "@/shared/components/Marquee";
import { MENSAJES_CINTA } from "../data/mensajesCinta";
import TituloSeccion from "@/shared/components/TituloSeccion";
import { SEDES } from "@/shared/data/sedes";
// Las "-web" son copias redimensionadas (1920px de ancho) de las fotos
// reales que llegaron a imports/: los originales pesaban 3-16 MB cada uno
// (hasta 5168x4134px, resolucion de camara) para mostrarse en un carrusel
// que nunca los necesita a mas de 1920px de ancho. Con eso decodificando en
// el navegador, el carrusel se hubiera sentido trabado. Los originales
// quedan intactos en imports/ por si hacen falta en otro tamano.
//
// La foto "-2" no llego (el nombre salta de 1 a 3 y 4), asi que foto02 usa
// la 4 -- son tres fotos reales distintas, solo que numeradas 1/3/4 en vez
// de 1/2/3.
import foto01 from "@/imports/img-casino/imagen-casino-arauca-1-web.jpg";
import foto02 from "@/imports/img-casino/imagen-casino-arauca-4-web.jpg";
import foto03 from "@/imports/img-casino/imagen-casino-arauca-3-web.jpg";
// Fotos de las tarjetas de Accesos rapidos. Mismo criterio que las del
// carrusel: las "-web" son copias a 800px de ancho (60-110 KB) de los
// originales (1,4-3,7 MB), que quedan intactos en la misma carpeta.
import imgRuleta from "@/imports/accesos-rapidos-mirage/inicio-ruleta-web.jpg";
import imgPremios from "@/imports/accesos-rapidos-mirage/inicio-premios-web.jpg";
import imgComoFunciona from "@/imports/accesos-rapidos-mirage/inicio-como-funciona-web.jpg";
import imgSedes from "@/imports/accesos-rapidos-mirage/inicio-sedes-web.jpg";
import imgFaq from "@/imports/accesos-rapidos-mirage/inicio-faq-web.jpg";

const SLIDES: Slide[] = [
  { src: foto03, alt: "Interior de Centro Club Mirage, Arauca" },
  { src: foto01, alt: "Sala de máquinas de Centro Club Mirage" },
  { src: foto02, alt: "Máquinas y acumulados de Centro Club Mirage" },
];

interface Acceso {
  to: string;
  titulo: string;
  desc: string;
  imagen: string;
  acento: string;
  destacado?: boolean;
}

// `acento` es un triplete RGB: .acceso-card (index.css) lo usa para armar
// borde, brillo, titulo y sombra de cada tarjeta en su propio tono, todos
// sacados de la paleta del @theme.
const ACCESOS: Acceso[] = [
  {
    to: "/",
    titulo: "Gira y Gana",
    desc: "Gira la ruleta y gana tu bono",
    destacado: true,
    acento: "236,200,76", // gold-light
    imagen: imgRuleta,
  },
  {
    to: "/premios",
    titulo: "Premios",
    desc: "Bonos y recompensas exclusivas",
    acento: "212,168,39", // gold
    imagen: imgPremios,
  },
  {
    to: "/como-funciona",
    titulo: "Cómo Funciona",
    desc: "Reclama tu bono en 3 pasos",
    acento: "0,196,216", // cyan
    imagen: imgComoFunciona,
  },
  {
    to: "/sedes",
    titulo: "Sedes",
    desc: "Encuentra la sede más cercana",
    acento: "139,92,232", // purple-light
    imagen: imgSedes,
  },
  {
    to: "/faq",
    titulo: "Preguntas",
    desc: "Resuelve tus dudas al instante",
    acento: "58,126,240", // blue-light
    imagen: imgFaq,
  },
];

export default function InicioPage() {
  return (
    <>
      {/* Bienvenida. Va antes del carrusel a propósito: pegado al navbar, el
          carrusel entraba en la vista sin ninguna presentación.

          Poco padding a propósito: con py-20/24 este bloque por si solo ya
          ocupaba casi toda la altura de pantalla, y el carrusel y las cintas
          (lo que de verdad vende la vista) quedaban fuera del viewport
          inicial -- habia que bajar para verlos. Achicando el aire de arriba
          y de abajo, y los margenes entre lineas, ambos entran de una vez. */}
      <section className="px-6 pt-4 pb-6 text-center md:pt-6 md:pb-8">
        <div className="mx-auto max-w-2xl">
          <p
            className="text-xs font-semibold uppercase tracking-[0.3em]"
            style={{ color: "#D4A827" }}
          >
            Bienvenido a
          </p>

          <h1
            className="mt-3 text-3xl font-black uppercase text-white md:text-5xl"
            style={{ letterSpacing: "-0.01em" }}
          >
            Club{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #D4A827 0%, #ECC84C 45%, #00C4D8 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Mirage
            </span>
          </h1>

          <p
            className="mx-auto mt-4 max-w-xl text-sm leading-relaxed md:text-base"
            style={{ color: "rgba(237,232,252,0.6)" }}
          >
            Vive una experiencia de entretenimiento diferente en nuestras salas de juego en
            Arauca. Disfruta momentos inolvidables, beneficios exclusivos y toda la emoción de
            Centro Club Mirage en un ambiente seguro y responsable.
          </p>

          <p
            className="mx-auto mt-3 max-w-lg text-sm font-bold leading-relaxed md:text-base"
            style={{ color: "#D4A827" }}
          >
            Atrévete a visitarnos y descubre todo lo que tenemos preparado para ti.
          </p>
        </div>
      </section>

      <Marquee mensajes={MENSAJES_CINTA} />

      {/* Carrusel a todo el ancho: LandingLayout no mete padding lateral, así
          que llega de borde a borde sin sacarlo del flujo con trucos de ancho
          negativo. */}
      <Carousel slides={SLIDES} variante="completo" />

      {/* La segunda cinta cierra el carrusel. Va en sentido contrario para que
          no parezca un calco de la de arriba. */}
      <Marquee mensajes={MENSAJES_CINTA} direccion="der" />

      {/* Accesos rápidos.
          Los tres apartados de abajo comparten el mismo py: antes cada uno
          traía el suyo y quedaban pegados de forma desigual. */}
      <section className="px-4 md:px-8 py-28 md:py-40">
        <div className="mx-auto max-w-7xl">
          <TituloSeccion antetitulo="Explora" titulo="Accesos rápidos" />

          {/* Tarjetas con foto arriba y texto centrado abajo. Las cinco van en
              una sola fila en escritorio; en pantallas menores se envuelven
              con flex (no grid) para que la fila incompleta quede centrada
              en vez de pegada a la izquierda. */}
          <div className="flex flex-wrap justify-center gap-4">
            {ACCESOS.map((a) => (
              <Link
                key={a.to}
                to={a.to}
                data-destacado={a.destacado ? "true" : undefined}
                className="acceso-card flex w-[calc(50%_-_0.5rem)] flex-col rounded-2xl sm:w-[calc(33.333%_-_0.667rem)] lg:w-[calc(20%_-_0.8rem)]"
                style={{ "--acc": a.acento } as React.CSSProperties}
              >
                <span className="acceso-foto relative block aspect-[4/3] overflow-hidden">
                  <img
                    src={a.imagen}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  {a.destacado && (
                    <span
                      className="absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider shadow-lg"
                      style={{
                        background: "linear-gradient(90deg, #D4A827, #ECC84C)",
                        color: "#1A1205",
                      }}
                    >
                      Destacado
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col items-center justify-center px-3 py-4 text-center">
                  <span className="acceso-titulo text-sm font-bold tracking-tight text-white md:text-base">
                    {a.titulo}
                  </span>
                  <span
                    className="mt-1 block text-xs leading-snug md:text-[13px]"
                    style={{ color: "rgba(237,232,252,0.6)" }}
                  >
                    {a.desc}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Sedes con mapa */}
      <section className="px-4 md:px-8 pb-28 md:pb-40">
        <div className="mx-auto max-w-7xl">
          <TituloSeccion
            antetitulo={`${SEDES.length} sedes en Arauca`}
            titulo="Nuestras Sedes"
          />
          <MapaSedes />
        </div>
      </section>

      {/* Los videos del local: información general del casino. */}
      <section className="px-4 md:px-8 pb-28 md:pb-40">
        <div className="mx-auto max-w-7xl">
          <TituloSeccion
            antetitulo="Nuestro casino en video"
            titulo="Conoce Centro Club Mirage"
          />
          <VideoShowcase />
        </div>
      </section>

      {/* Agenda -- cierra la vista. */}
      <section className="px-4 md:px-8 pb-28 md:pb-40">
        <div className="mx-auto max-w-7xl">
          <TituloSeccion antetitulo="Agenda" titulo="Eventos Próximos" />
          <EventosProximos />
        </div>
      </section>
    </>
  );
}
