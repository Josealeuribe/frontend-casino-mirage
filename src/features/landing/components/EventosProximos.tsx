import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
// Copia "-web" recortada al dibujo y reducida a 441x520 px; el original
// (1122x1402) queda intacto en la misma carpeta.
import fichardoProximamente from "@/imports/fichardo-navidad-mirage/fichardo-mirage-proximamente-web.png";

/** Agenda de eventos.
 *
 *  Hoy no hay ninguno programado, así que solo se pinta el estado vacío, con
 *  Fichardo sosteniendo el letrero de "próximamente". Cuando haya eventos
 *  reales, este es el sitio: añade la lista y sustituye el panel por la
 *  rejilla. No dejé el renderizado de tarjetas escrito de antemano porque no
 *  sabemos aún qué campos llevará cada evento -- fecha, sede, aforo, precio --
 *  y adivinarlo ahora es escribir código que habrá que rehacer. */
export default function EventosProximos() {
  return (
    <div
      className="relative grid items-center gap-6 overflow-hidden rounded-3xl px-6 pt-10 pb-8 md:grid-cols-[0.9fr_1.1fr] md:gap-10 md:px-12 md:py-12"
      style={{
        background:
          "radial-gradient(70% 90% at 22% 50%, rgba(107,50,214,0.28) 0%, transparent 70%), linear-gradient(160deg, #15103A 0%, #0E0B28 55%, #0A0820 100%)",
        border: "1px solid rgba(255,255,255,0.08)",
        boxShadow: "0 30px 60px -30px rgba(0,0,0,0.85)",
      }}
    >
      {/* Halo dorado detras de Fichardo, solo decorativo */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-[8%] top-1/2 hidden h-80 w-80 -translate-y-1/2 rounded-full md:block"
        style={{ background: "radial-gradient(circle, rgba(212,168,39,0.18), transparent 65%)" }}
      />

      <img
        src={fichardoProximamente}
        alt="Fichardo con un letrero que dice próximamente"
        loading="lazy"
        decoding="async"
        className="relative mx-auto h-auto w-[230px] drop-shadow-[0_20px_30px_rgba(0,0,0,0.55)] sm:w-[260px] md:w-[300px] lg:w-[340px]"
      />

      <div className="relative text-center md:text-left">
        <p
          className="text-xs font-bold uppercase tracking-[0.25em]"
          style={{ color: "#D4A827" }}
        >
          Agenda Mirage
        </p>

        <h3 className="mt-3 text-2xl font-black text-white md:text-4xl">
          Nuevos eventos en camino
        </h3>

        <p
          className="mx-auto mt-4 max-w-lg text-base leading-relaxed md:mx-0 md:text-lg"
          style={{ color: "rgba(237,232,252,0.65)" }}
        >
          Estamos preparando nuevos eventos y noches especiales en nuestras sedes. Muy pronto
          encontrarás aquí toda la agenda con fechas y detalles.
        </p>

        <Link
          to="/"
          className="mt-7 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-black uppercase tracking-wider transition-all duration-300 hover:-translate-y-0.5 hover:brightness-110"
          style={{
            background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
            color: "#1A1205",
            boxShadow: "0 8px 20px -8px rgba(212,168,39,0.7), inset 0 1px 0 rgba(255,255,255,0.45)",
          }}
        >
          Mientras tanto, gira y gana
          <ArrowRight size={16} strokeWidth={2.5} />
        </Link>
      </div>
    </div>
  );
}
