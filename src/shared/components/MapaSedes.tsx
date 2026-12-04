import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clock } from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { SEDES, comoLlegarUrl, type Sede } from "@/shared/data/sedes";
// Fichardo con el pin de ubicacion, recortado por el cliente (fondo ya
// transparente). La copia "-web" solo esta reducida a 190x240 px y ajustada
// al contenido; el original queda intacto en la misma carpeta.
import pinFichardo from "@/imports/fichardo-navidad-mirage/fichardo-mirage-ubicacion-web.png";

/** Marcador con la imagen de Fichardo, tal cual: sin fondo, sin brillo, sin
 *  sombra y sin animacion.
 *
 *  divIcon y no el marcador por defecto de Leaflet: ese apunta a unos PNG que
 *  Leaflet resuelve por ruta relativa y con el bundler (y el subpath /arauca)
 *  acaban en 404. Aqui la imagen la importa Vite, asi que la ruta siempre es
 *  la correcta.
 *
 *  El ancla es la punta del pin rojo, medida sobre la imagen (190x240 px):
 *  esta en el pixel (78, 239), no en el centro inferior, porque la punta no
 *  esta centrada en la imagen. Asi la punta cae exactamente sobre la
 *  coordenada de la sede. */
const IMG_W = 190;
const IMG_H = 240;
const PUNTA_X = 78;
const PUNTA_Y = 239;
const PIN_W = 64;
const PIN_H = Math.round((PIN_W * IMG_H) / IMG_W);
const pin = L.divIcon({
  className: "mapa-pin",
  html: `<img src="${pinFichardo}" alt="" draggable="false" />`,
  iconSize: [PIN_W, PIN_H],
  iconAnchor: [Math.round((PUNTA_X / IMG_W) * PIN_W), Math.round((PUNTA_Y / IMG_H) * PIN_H)],
  popupAnchor: [0, -PIN_H + 8],
});

export default function MapaSedes() {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<L.Map | null>(null);
  const marcadores = useRef<Record<string, L.Marker>>({});
  const [activa, setActiva] = useState(SEDES[0]?.clave);

  useEffect(() => {
    if (!contenedor.current || mapa.current) return;

    const m = L.map(contenedor.current, { scrollWheelZoom: false });
    mapa.current = m;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);

    for (const sede of SEDES) {
      const marcador = L.marker(sede.coords, {
        icon: pin,
        title: sede.nombre,
        riseOnHover: true,
      })
        .addTo(m)
        .bindPopup(`<strong>${sede.nombre}</strong><br>${sede.direccion} · ${sede.ciudad}`, {
          className: "mapa-popup",
        });
      marcador.on("click", () => setActiva(sede.clave));
      marcadores.current[sede.clave] = marcador;
    }

    // Encuadre que abarca todas las sedes. maxZoom evita que con dos locales
    // tan cercanos el mapa se acerque tanto que no se reconozca la ciudad.
    m.fitBounds(L.latLngBounds(SEDES.map((s) => s.coords)).pad(0.5), { maxZoom: 17 });

    return () => {
      m.remove();
      mapa.current = null;
      marcadores.current = {};
    };
  }, []);

  // El pin de la sede activa queda por encima del otro si llegan a tocarse.
  useEffect(() => {
    for (const [clave, marcador] of Object.entries(marcadores.current)) {
      marcador.setZIndexOffset(clave === activa ? 1000 : 0);
    }
  }, [activa]);

  const enfocar = (sede: Sede) => {
    setActiva(sede.clave);
    mapa.current?.flyTo(sede.coords, 17, { duration: 0.6 });
    marcadores.current[sede.clave]?.openPopup();
  };

  return (
    // Un solo panel: mapa a la izquierda, informacion a la derecha. En
    // movil se apilan (mapa arriba).
    <div
      className="grid overflow-hidden rounded-3xl lg:grid-cols-[1.15fr_1fr]"
      style={{
        background: "linear-gradient(160deg, #15103A 0%, #0E0B28 55%, #0A0820 100%)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 30px 60px -30px rgba(0,0,0,0.85), 0 0 0 1px rgba(212,168,39,0.06)",
      }}
    >
      {/* Leaflet necesita que el contenedor tenga alto propio: con height auto
          el mapa se monta en 0px y no se ve nada.

          `isolate` (isolation: isolate) es lo que impide que el mapa se monte
          sobre el navbar al hacer scroll: Leaflet declara z-index hasta 1000
          en sus paneles y controles, y el navbar es z-40. Sin un contexto de
          apilamiento propio ambos compiten en el mismo, y gana el mapa.
          Aislando el contenedor, esos z-index solo valen puertas adentro. */}
      <div
        ref={contenedor}
        className="mapa-sedes isolate h-[360px] w-full lg:h-auto lg:min-h-[480px]"
        // Mismo tono que el fondo de los mosaicos de OpenStreetMap: entre
        // mosaico y mosaico el navegador puede dejar una rendija de 1px, y
        // con un fondo oscuro se veia como lineas negras cruzando el mapa.
        style={{ background: "#F2EFE9" }}
      />

      <div className="relative flex flex-col justify-center px-6 py-8 md:px-10 md:py-10">
        {/* Halo dorado de fondo, solo decorativo */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full"
          style={{ background: "radial-gradient(circle, rgba(212,168,39,0.14), transparent 70%)" }}
        />

        {SEDES.map((sede, i) => {
          const esActiva = sede.clave === activa;
          return (
            <Fragment key={sede.clave}>
              {i > 0 && (
                <hr
                  className="my-7 border-0"
                  style={{
                    height: 1,
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.03))",
                  }}
                />
              )}
              <div
                role="button"
                tabIndex={0}
                onClick={() => enfocar(sede)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    enfocar(sede);
                  }
                }}
                className="group relative cursor-pointer pl-5 outline-none"
              >
                {/* Barra lateral que marca la sede activa */}
                <span
                  aria-hidden
                  className="absolute left-0 top-1 bottom-1 w-[3px] rounded-full transition-all duration-300"
                  style={{
                    background: esActiva
                      ? "linear-gradient(180deg, #ECC84C, #D4A827)"
                      : "rgba(255,255,255,0.08)",
                    boxShadow: esActiva ? "0 0 12px rgba(212,168,39,0.6)" : "none",
                  }}
                />

                <p
                  className="text-[11px] font-bold uppercase tracking-[0.22em]"
                  style={{ color: "#D4A827" }}
                >
                  Sede {String(i + 1).padStart(2, "0")} · {sede.ciudad}
                </p>

                <h3
                  className="mt-2 text-xl font-black uppercase tracking-tight transition-colors duration-300 md:text-2xl"
                  style={{ color: esActiva ? "#FFFFFF" : "rgba(255,255,255,0.82)" }}
                >
                  {sede.nombre}
                </h3>

                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: "rgba(237,232,252,0.6)" }}
                >
                  {sede.direccion}, {sede.ciudad}
                </p>

                {sede.horarios?.map((linea) => (
                  <p
                    key={linea}
                    className="mt-2 flex items-center gap-2 text-xs"
                    style={{ color: "rgba(237,232,252,0.45)" }}
                  >
                    <Clock size={12} strokeWidth={1.6} className="flex-shrink-0" />
                    {linea}
                  </p>
                ))}

                <a
                  href={comoLlegarUrl(sede)}
                  target="_blank"
                  rel="noopener noreferrer"
                  // El clic en el enlace no debe ademas reencuadrar el mapa.
                  onClick={(e) => e.stopPropagation()}
                  className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
                  style={{
                    background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
                    color: "#1A1205",
                    boxShadow:
                      "0 8px 20px -8px rgba(212,168,39,0.7), inset 0 1px 0 rgba(255,255,255,0.45)",
                  }}
                >
                  Cómo llegar
                  <ArrowUpRight size={15} strokeWidth={2.5} />
                </a>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}
