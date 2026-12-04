import FAQSection from "../components/FAQSection";
import VolverInicio from "@/shared/components/VolverInicio";

/** Envoltorio delgado para la ruta "/faq". FAQSection no se reutiliza en
 *  ningun otro lado hoy, pero se mantiene el mismo patron que PremiosPage y
 *  ComoFuncionaPage por si en algun momento tambien se embebe en otra vista. */
export default function FaqPage() {
  return (
    <>
      <div className="px-4 pt-4 md:px-8 md:pt-6">
        <div className="mx-auto max-w-4xl">
          <VolverInicio />
        </div>
      </div>

      <FAQSection arriba />

      <div className="px-4 pb-20 text-center md:pb-28">
        <VolverInicio variante="boton" />
      </div>
    </>
  );
}
