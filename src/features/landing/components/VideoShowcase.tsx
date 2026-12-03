import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Play, X } from "lucide-react";
import video01 from "@/imports/videos/video-01-arauca.mp4";
import video02 from "@/imports/videos/video-02-arauca.mp4";
import video03 from "@/imports/videos/video-03-arauca.mp4";
import poster01 from "@/imports/videos/poster-01.jpg";
import poster02 from "@/imports/videos/poster-02.jpg";
import poster03 from "@/imports/videos/poster-03.jpg";

interface Video {
  src: string;
  poster: string;
  archivo: string;
  titulo: string;
  desc: string;
  /** Que parte de la caratula vertical se ve en la tarjeta horizontal. */
  encuadre: string;
}

// video-03 va primero por pedido del cliente, asi que el orden de la lista no
// coincide con el numero de archivo. Las caratulas son el primer frame de cada
// pieza, extraido con ffmpeg; regenera la que toque si cambias un video.
const VIDEOS: Video[] = [
  {
    src: video03,
    poster: poster03,
    archivo: "video-03-arauca",
    titulo: "Recorrido 1",
    desc: "Conoce nuestras salas y el equipo que te atiende.",
    encuadre: "center 45%",
  },
  {
    src: video01,
    poster: poster01,
    archivo: "video-01-arauca",
    titulo: "Recorrido 2",
    desc: "Las máquinas y promociones de esta semana.",
    encuadre: "center 35%",
  },
  {
    src: video02,
    poster: poster02,
    archivo: "video-02-arauca",
    titulo: "Recorrido 3",
    desc: "Descubre nuestros acumulados.",
    encuadre: "center 40%",
  },
];

/** Solo la rejilla de videos: el encabezado lo pone la vista que lo usa, con
 *  TituloSeccion, para que pese igual que el de los demás apartados.
 *
 *  Las piezas son verticales (720x1280). Mostrarlas asi en la rejilla hacia
 *  tarjetas altisimas, asi que la tarjeta es horizontal (solo la caratula,
 *  recortada) y el video se reproduce en una ventana encima, a su proporcion
 *  real. */
export default function VideoShowcase() {
  const [abierto, setAbierto] = useState<Video | null>(null);

  return (
    <div className="w-full">
      {/* Movil: fila deslizable de lado (cada tarjeta ocupa ~85% del ancho y
          asoma la siguiente). Desde sm: rejilla de 2 y luego 3 columnas, a
          todo el ancho del contenedor (max-w-7xl en InicioPage). */}
      <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-7 [&::-webkit-scrollbar]:hidden [scrollbar-width:none]">
        {VIDEOS.map((v) => (
          <button
            key={v.archivo}
            type="button"
            onClick={() => setAbierto(v)}
            aria-label={`Ver ${v.titulo}: ${v.desc}`}
            className="video-card group w-[85%] flex-shrink-0 snap-center overflow-hidden rounded-2xl text-left sm:w-auto"
          >
            {/* preload: solo baja la caratula (~80 KB). El video no se toca
                hasta que se abre. */}
            <span className="relative block aspect-[16/10] overflow-hidden">
              <img
                src={v.poster}
                alt=""
                loading="lazy"
                decoding="async"
                className="video-card-foto h-full w-full object-cover"
                style={{ objectPosition: v.encuadre }}
              />
              <span
                aria-hidden
                className="absolute inset-0"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(8,7,24,0.15) 0%, rgba(8,7,24,0.05) 45%, rgba(8,7,24,0.55) 100%)",
                }}
              />
              <span
                aria-hidden
                className="video-card-play absolute left-1/2 top-1/2 flex h-16 w-16 md:h-[72px] md:w-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full"
              >
                <Play size={24} strokeWidth={0} fill="#1A1205" className="ml-0.5" />
              </span>
            </span>

            <span className="block px-5 py-5 md:px-6">
              <span className="block text-lg font-bold tracking-tight text-white md:text-xl">
                {v.titulo}
              </span>
              <span
                className="mt-1 block text-sm leading-snug md:text-[15px]"
                style={{ color: "rgba(237,232,252,0.6)" }}
              >
                {v.desc}
              </span>
            </span>
          </button>
        ))}
      </div>

      {abierto && <VisorVideo video={abierto} onCerrar={() => setAbierto(null)} />}
    </div>
  );
}

/** Ventana que reproduce el video vertical a su proporcion real, centrada.
 *  Va en un portal sobre <body> para quedar encima del navbar (z-40) sin
 *  depender de los contextos de apilamiento de la seccion. */
function VisorVideo({ video, onCerrar }: { video: Video; onCerrar: () => void }) {
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
    };
    window.addEventListener("keydown", alTeclear);
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = overflowPrevio;
    };
  }, [onCerrar]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={video.titulo}
      onClick={onCerrar}
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      style={{ background: "rgba(5,4,16,0.88)", backdropFilter: "blur(6px)" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative"
        // Alto limitado por la pantalla y ancho por el 9/16 del video: asi
        // entra completo tanto en celular como en escritorio.
        style={{ height: "min(85vh, 760px)", aspectRatio: "9 / 16", maxWidth: "100%" }}
      >
        <video
          src={video.src}
          poster={video.poster}
          controls
          autoPlay
          playsInline
          className="h-full w-full rounded-2xl bg-black object-contain"
          style={{
            border: "1px solid rgba(212,168,39,0.35)",
            boxShadow: "0 30px 80px -20px rgba(0,0,0,0.9)",
          }}
        />
        <button
          type="button"
          onClick={onCerrar}
          aria-label="Cerrar video"
          className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-full transition-transform hover:scale-105"
          style={{
            background: "linear-gradient(135deg, #F3D774, #D4A827)",
            color: "#1A1205",
            boxShadow: "0 6px 16px -4px rgba(0,0,0,0.6)",
          }}
        >
          <X size={18} strokeWidth={2.5} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
