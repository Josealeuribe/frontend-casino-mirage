import { Link } from "react-router";
import { GiTwoCoins, GiPresent, GiLaurelCrown, GiTicket } from "react-icons/gi";
import { PiMapPinFill } from "react-icons/pi";
import { PRIZES, type Prize } from "../data/prizes";
import { SEDES } from "@/shared/data/sedes";
// Copia "-web" recortada al dibujo y reducida a 390x380 px; el original
// (1254x1254) queda intacto en la misma carpeta.
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-billetes-mano-web.png";

const formatoPesos = (n: number) => `$${n.toLocaleString("es-CO")}`;

/** Icono del bono, de Game Icons, segun `prize.icon` (coin/gift/trophy). */
function IconoPremio({ tipo, size }: { tipo: string; size: number }) {
  if (tipo === "gift") return <GiPresent size={size} />;
  if (tipo === "trophy") return <GiLaurelCrown size={size} />;
  return <GiTwoCoins size={size} />;
}

/** Codigo de barras decorativo. El patron sale del monto, asi cada boleto
 *  tiene el suyo y no cambia entre renders. */
function CodigoBarras({ semilla, compacto = false }: { semilla: number; compacto?: boolean }) {
  const barras: { x: number; w: number }[] = [];
  let x = 0;
  let s = semilla;
  while (x < 118) {
    s = (s * 9301 + 49297) % 233280;
    const w = 1 + (s % 3);
    barras.push({ x, w });
    x += w + 1 + ((s >> 3) % 3);
  }
  return (
    <svg viewBox="0 0 120 34" className={compacto ? "h-5 w-[88px]" : "h-8 w-28"} aria-hidden="true">
      {barras.map((b) => (
        <rect key={b.x} x={b.x} y="0" width={b.w} height="34" fill="#2A1700" />
      ))}
    </svg>
  );
}

/** `compacto`: version reducida para la vista de la ruleta (/jugar), tres
 *  en fila, sin descripcion ni boton de girar (ya estas en la ruleta). */
function Boleto({ prize, mayor, compacto = false }: { prize: Prize; mayor: boolean; compacto?: boolean }) {
  const c = compacto;
  return (
    // La sombra va en un envoltorio con filter: la mascara que recorta las
    // muescas del boleto tambien recortaria un box-shadow puesto en el mismo
    // elemento.
    <div
      className={
        c
          ? "boleto-sombra w-full max-w-[440px] lg:w-[calc(33.333%_-_1rem)] lg:max-w-none"
          : "boleto-sombra w-full max-w-[620px] lg:w-[calc(50%_-_1rem)] lg:max-w-none"
      }
      style={{ "--brillo": mayor ? "rgba(236,200,76,0.35)" : "rgba(0,0,0,0.55)" } as React.CSSProperties}
    >
      <article
        className={`boleto flex flex-col overflow-hidden md:flex-row ${c ? "rounded-[16px]" : "rounded-[20px]"}`}
        // Ancho/alto del talon: la mascara de las muescas (index.css) los
        // lee de aqui para cortar justo en la perforacion.
        style={
          {
            "--talon": c ? "120px" : "180px",
            "--talon-movil": c ? "130px" : "170px",
            "--muesca": c ? "10px" : "13px",
          } as React.CSSProperties
        }
      >
        {/* --- Cuerpo del boleto (oscuro, morado del logo) --- */}
        <div className={`boleto-cuerpo relative min-w-0 flex-1 ${c ? "p-4" : "p-5 md:p-7"}`}>
          {/* Marco interior punteado */}
          <span
            aria-hidden
            className={`pointer-events-none absolute ${c ? "inset-2 rounded-[11px]" : "inset-2.5 rounded-[14px]"}`}
            style={{ border: "1px dashed rgba(212,168,39,0.28)" }}
          />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p
                className={`flex items-center gap-1.5 font-bold uppercase ${c ? "text-[8px] tracking-[0.16em]" : "text-[10px] tracking-[0.22em]"}`}
                style={{ color: "#ECC84C" }}
              >
                <span style={{ color: "#E0457B" }}>◆</span>
                Premio de la ruleta
                <span style={{ color: "#E0457B" }}>◆</span>
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-md font-black uppercase ${c ? "px-1.5 py-0.5 text-[8px] tracking-[0.1em]" : "px-2.5 py-1 text-[10px] tracking-[0.16em]"}`}
                style={{
                  background: "linear-gradient(135deg, #F3D774, #D4A827)",
                  color: "#2A1700",
                }}
              >
                <GiTicket size={c ? 10 : 13} />
                {prize.badge}
              </span>
            </div>

            <p
              className="mt-2.5 font-black leading-none"
              style={{
                fontSize: c ? "2.1rem" : "clamp(2.75rem, 4.5vw, 3.75rem)",
                letterSpacing: "-0.02em",
                background: "linear-gradient(180deg, #FBE7A1 0%, #ECC84C 45%, #B8891A 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 4px 14px rgba(212,168,39,0.35))",
              }}
            >
              {formatoPesos(prize.amount)}
            </p>
            <p className={`mt-1 font-bold text-white ${c ? "text-xs" : "text-base md:text-lg"}`}>
              Bono de bienvenida
            </p>

            {!c && (
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "rgba(237,232,252,0.6)" }}
              >
                {prize.desc}
              </p>
            )}

            {/* Dos datos en recuadros, como en la referencia */}
            <div className={`grid grid-cols-2 ${c ? "mt-3 gap-1.5" : "mt-4 gap-3"}`}>
              {[
                {
                  icono: <IconoPremio tipo={prize.icon} size={c ? 14 : 19} />,
                  etiqueta: "Bono de juego",
                  valor: formatoPesos(prize.amount),
                },
                {
                  icono: <PiMapPinFill size={c ? 13 : 17} />,
                  etiqueta: "Redime en",
                  valor: `${SEDES.length} sedes`,
                },
              ].map((d) => (
                <div
                  key={d.etiqueta}
                  className={`flex items-center ${c ? "gap-1.5 rounded-lg px-2 py-1.5" : "gap-2.5 rounded-xl px-3 py-2.5"}`}
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(212,168,39,0.22)",
                  }}
                >
                  <span style={{ color: "#ECC84C" }}>{d.icono}</span>
                  <span className="min-w-0">
                    <span
                      className={`block font-semibold uppercase ${c ? "text-[7px] tracking-[0.08em]" : "text-[9px] tracking-[0.14em]"}`}
                      style={{ color: "rgba(237,232,252,0.45)" }}
                    >
                      {d.etiqueta}
                    </span>
                    <span className={`block truncate font-bold text-white ${c ? "text-[11px]" : "text-sm"}`}>{d.valor}</span>
                  </span>
                </div>
              ))}
            </div>

            {!c && (
            <Link
              to="/jugar"
              className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-black uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
              style={{
                background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
                color: "#2A1700",
                boxShadow: "0 8px 20px -8px rgba(212,168,39,0.7), inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              Girar y reclamar
            </Link>
            )}
          </div>
        </div>

        {/* --- Talon dorado ---
            En movil va debajo, en fila (Fichardo a un lado, datos al otro),
            con alto fijo: la mascara de las muescas necesita saber a que
            altura esta la perforacion (170px movil / 180px de ancho en
            escritorio, ver .boleto en index.css). */}
        <div
          className={`boleto-talon relative flex items-center justify-center md:h-auto md:flex-none md:flex-col ${
            c
              ? "h-[130px] gap-4 px-4 md:w-[120px] md:gap-1 md:px-2 md:py-3"
              : "h-[170px] gap-5 px-5 md:w-[180px] md:gap-1.5 md:px-3 md:py-6"
          }`}
        >
          <img
            src={fichardoBilletes}
            alt=""
            loading="lazy"
            decoding="async"
            className={c ? "h-[100px] w-auto md:h-[80px]" : "h-[130px] w-auto md:h-[130px]"}
            style={{ filter: "drop-shadow(0 10px 14px rgba(42,23,0,0.35))" }}
          />
          <div className="flex flex-col items-center text-center" style={{ color: "#2A1700" }}>
            <span className={`font-black uppercase tracking-[0.3em] ${c ? "text-[7px]" : "text-[9px]"}`}>Admite</span>
            <span className={`font-black leading-none ${c ? "text-lg" : "text-2xl"}`}>1</span>
            <span className={`mt-0.5 font-bold uppercase leading-tight tracking-[0.1em] ${c ? "text-[7px]" : "text-[9px]"}`}>
              Un bono por persona
            </span>
            <span className="mt-1.5">
              <CodigoBarras semilla={prize.amount / 1000} compacto={c} />
            </span>
            {!c && (
              <span className="mt-0.5 text-[8px] font-black uppercase tracking-[0.2em]">
                Centro Club Mirage · Arauca
              </span>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

/** Los tres boletos. Normal: 2 arriba y 1 abajo centrado. Compacto: los
 *  tres en una fila. En pantallas menores a lg, uno por fila, centrado. */
export function ListaBoletos({ compacto = false }: { compacto?: boolean }) {
  return (
    <div className={`flex flex-wrap justify-center ${compacto ? "gap-6" : "gap-8"}`}>
      {PRIZES.map((prize, i) => (
        <Boleto key={prize.id} prize={prize} mayor={i === PRIZES.length - 1} compacto={compacto} />
      ))}
    </div>
  );
}

/** `arriba`: la seccion abre su propia ruta, pegada al navbar; sin el, va embebida a mitad de una vista y conserva su aire arriba y abajo. */
export default function PrizesSection({ arriba = false }: { arriba?: boolean }) {
  return (
    <section id="premios" className={`px-4 md:px-8 ${arriba ? "pt-4 pb-20 md:pt-6 md:pb-28" : "py-28"}`}>
      <div className="mx-auto max-w-7xl">
        <div className={`text-center ${arriba ? "mb-10" : "mb-14"}`}>
          <span
            className="mb-4 inline-block rounded-full px-4 py-1.5 text-xs font-medium uppercase tracking-[0.22em]"
            style={{ color: "#D4A827", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.22)" }}
          >
            Premios
          </span>
          <h2
            className="mb-4 mt-5 text-4xl font-black text-white md:text-5xl"
            style={{ letterSpacing: "-0.01em" }}
          >
            ¿Qué puedes ganar?
          </h2>
          <p className="mx-auto max-w-md text-base" style={{ color: "rgba(237,232,252,0.5)" }}>
            La ruleta puede detenerse en cualquiera de estos tres bonos. ¡Cada giro es una oportunidad!
          </p>
        </div>

        <ListaBoletos />

        <div
          className="mt-10 rounded-2xl p-6 text-center"
          style={{ background: "rgba(14,11,40,0.6)", border: "1px solid rgba(107,50,214,0.15)" }}
        >
          <p className="text-sm" style={{ color: "rgba(237,232,252,0.5)" }}>
            Los bonos se redimen únicamente en nuestros casinos físicos, presentando tu documento en caja.
          </p>
          <p className="mt-2 text-xs" style={{ color: "rgba(237,232,252,0.28)" }}>
            Centro Club Mirage 3 · Centro Club Mirage No. 2 — Arauca
          </p>
        </div>
      </div>
    </section>
  );
}
