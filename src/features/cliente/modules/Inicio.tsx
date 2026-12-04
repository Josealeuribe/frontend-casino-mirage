import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { motion, MotionConfig } from "motion/react";
import {
  PiGiftFill,
  PiCalendarCheckFill,
  PiStorefrontFill,
  PiMapPinFill,
  PiCopyBold,
  PiCheckBold,
  PiCaretRightBold,
  PiSparkleFill,
  PiTrophyFill,
  PiClockCounterClockwiseFill,
  PiUserCircleFill,
  PiIdentificationCardFill,
  PiHandCoinsFill,
  PiSealCheckFill,
  PiWarningCircleFill,
  PiHourglassMediumFill,
  PiPokerChipFill,
  PiListChecksFill,
} from "react-icons/pi";
import { fetchVigenciaPromocion, type SafeBono, type SafeCliente } from "@/shared/api/client";
import { SEDES } from "@/shared/data/sedes";
import { CASCADA, ENTRADA, TituloTarjeta, pesos } from "@/features/admin/ui";
import fichardoBono from "@/imports/fichardo-navidad-mirage/fichardo-mirage-bono-web.png";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

interface InicioProps {
  cliente: SafeCliente | null;
  bono: SafeBono | null;
  onNavigate: (mod: string) => void;
}

const ZONA = "America/Bogota";

function saludo() {
  const h = Number(new Date().toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: ZONA })) % 24;
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}
function fechaCorta(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: ZONA });
}
function diasHasta(iso: string) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

type EstadoBono = "pendiente" | "canjeado" | "vencido";
function estadoDe(b: SafeBono): EstadoBono {
  if (b.estado === "reclamado") return "canjeado";
  return diasHasta(b.vigenciaHasta) <= 0 ? "vencido" : "pendiente";
}
const ESTADOS: Record<EstadoBono, { label: string; color: string; rgb: string; icono: ReactNode }> = {
  pendiente: { label: "Listo para reclamar", color: "#34D399", rgb: "52,211,153", icono: <PiHourglassMediumFill size={13} /> },
  canjeado: { label: "Ya reclamado", color: "#CBD5E1", rgb: "148,163,184", icono: <PiSealCheckFill size={13} /> },
  vencido: { label: "Vencido", color: "#F87171", rgb: "248,113,113", icono: <PiWarningCircleFill size={13} /> },
};

const ACCESOS = [
  { id: "mi-bono", titulo: "Mi Bono", sub: "Tu código, sede y vigencia", icono: <PiGiftFill size={18} /> },
  { id: "premios", titulo: "Premios", sub: "Lo que puedes ganar en la ruleta", icono: <PiTrophyFill size={18} /> },
  { id: "sedes", titulo: "Sedes", sub: "Dónde estamos y cómo llegar", icono: <PiMapPinFill size={18} /> },
  { id: "historial", titulo: "Historial", sub: "Lo que has ganado y redimido", icono: <PiClockCounterClockwiseFill size={18} /> },
  { id: "mi-perfil", titulo: "Mi Perfil", sub: "Tus datos de contacto", icono: <PiUserCircleFill size={18} /> },
];

const PASOS = [
  { icono: <PiPokerChipFill size={16} />, titulo: "Gira la ruleta", texto: "Una vez registrado, gira y gana tu bono de bienvenida." },
  { icono: <PiStorefrontFill size={16} />, titulo: "Ve a tu sede", texto: "Preséntate en la sede que te asignamos, antes de que venza." },
  { icono: <PiIdentificationCardFill size={16} />, titulo: "Muestra tu cédula", texto: "Junto con tu código de bono, en la caja del casino." },
  { icono: <PiHandCoinsFill size={16} />, titulo: "Disfruta tu premio", texto: "El cajero confirma el canje y te carga los créditos." },
];

/** Panel "Inicio" del cliente: saludo, resumen en 4 datos, su bono,
 *  accesos rápidos y los pasos para redimir. */
export default function Inicio({ cliente, bono, onNavigate }: InicioProps) {
  const [promo, setPromo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    fetchVigenciaPromocion().then((r) => setPromo(r.vigenciaHasta)).catch(() => {});
  }, []);

  const nombre = cliente?.nombres?.split(" ")[0] ?? "";
  const estado = bono ? estadoDe(bono) : null;
  const e = estado ? ESTADOS[estado] : null;
  const vigencia = bono?.vigenciaHasta ?? promo;
  const diasPromo = promo ? diasHasta(promo) : null;

  const copiar = () => {
    if (!bono) return;
    navigator.clipboard?.writeText(bono.codigo).then(() => {
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    }).catch(() => {});
  };

  const datos: { icono: ReactNode; label: string; valor: string; sub: string; ir: string }[] = [
    {
      icono: <PiGiftFill size={14} />,
      label: "Bono de bienvenida",
      valor: bono ? pesos(bono.premio.monto) : "—",
      sub: bono && e ? e.label : "Sin bono activo",
      ir: "mi-bono",
    },
    {
      icono: <PiCalendarCheckFill size={14} />,
      label: bono ? "Reclámalo hasta" : "Promoción vigente hasta",
      valor: vigencia ? fechaCorta(vigencia) : "—",
      sub: "En caja, con tu cédula",
      ir: "mi-bono",
    },
    {
      icono: <PiStorefrontFill size={14} />,
      label: "Tu sede",
      valor: bono ? bono.sedeAsignada.nombre.replace("Centro Club ", "") : "Por asignar",
      sub: bono ? bono.sedeAsignada.direccion : "Se asigna al ganar tu bono",
      ir: "sedes",
    },
    {
      icono: <PiMapPinFill size={14} />,
      label: "Sedes",
      valor: `${SEDES.length} casinos`,
      sub: SEDES.map((s) => s.nombre.replace("Centro Club ", "")).join(" y "),
      ir: "sedes",
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div className="mx-auto max-w-[1400px] space-y-6" variants={CASCADA} initial="hidden" animate="show">
        {/* ── Saludo ───────────────────────────────────────── */}
        <motion.section
          variants={ENTRADA}
          className="relative overflow-hidden rounded-3xl"
          style={{
            background: "radial-gradient(90% 120% at 100% 0%, rgba(212,168,39,0.22), transparent 55%), linear-gradient(135deg, #1C1540 0%, #100C2A 60%, #0B0920 100%)",
            border: "1px solid rgba(212,168,39,0.32)",
          }}
        >
          <div className="relative grid items-center gap-4 p-6 md:grid-cols-[1fr_auto] md:p-8">
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.3em]" style={{ color: "#D4A827" }}>{saludo()}</p>
              <h1 className="mt-2 break-words text-3xl font-black md:text-5xl" style={{ letterSpacing: "-0.02em" }}>
                <span className="text-white">Hola, </span>
                <span style={{ background: "linear-gradient(90deg, #D4A827 0%, #ECC84C 50%, #F3D774 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {nombre}
                </span>
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed md:text-[15px]" style={{ color: "rgba(237,232,252,0.75)" }}>
                Aquí tienes todo sobre tu cuenta en <strong className="text-white">Centro Club Mirage</strong>: tu bono de bienvenida,
                dónde reclamarlo y hasta cuándo puedes hacerlo.
              </p>
            </div>
            <motion.img
              src={fichardoBono}
              alt="Fichardo, mascota de Centro Club Mirage"
              className="mx-auto hidden w-36 drop-shadow-[0_20px_40px_rgba(0,0,0,0.6)] sm:block md:w-44 lg:w-48"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            />
          </div>
        </motion.section>

        {/* ── Resumen ──────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {datos.map((d) => (
            <motion.button
              key={d.label}
              variants={ENTRADA}
              whileHover={{ y: -3 }}
              onClick={() => onNavigate(d.ir)}
              className="admin-card min-w-0 rounded-2xl p-4 text-left sm:p-5"
            >
              <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] sm:text-[10px]" style={{ color: "rgba(237,232,252,0.5)" }}>
                <span style={{ color: "#D4A827" }}>{d.icono}</span> <span className="truncate">{d.label}</span>
              </p>
              <p className="mt-2 truncate text-xl font-black sm:text-2xl" style={{ color: "#ECC84C" }}>{d.valor}</p>
              <p className="mt-1 truncate text-[11px]" style={{ color: "rgba(237,232,252,0.45)" }}>{d.sub}</p>
            </motion.button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* ── Tu bono ──────────────────────────────────────── */}
          <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6 xl:col-span-8">
            <TituloTarjeta
              icono={<PiGiftFill size={19} />}
              titulo="Tu bono de bienvenida"
              sub={bono ? "Preséntalo en caja con tu cédula" : "Gánalo girando la ruleta"}
              extra={
                bono && (
                  <button onClick={() => onNavigate("mi-bono")} className="inline-flex items-center gap-1 text-xs font-bold transition-colors hover:text-white" style={{ color: "#ECC84C" }}>
                    Ver mi bono <PiCaretRightBold size={12} />
                  </button>
                )
              }
            />

            {bono && e ? (
              <div className="admin-bono-ticket grid items-center gap-5 rounded-2xl p-5 sm:grid-cols-[auto_1fr]">
                <div className="relative mx-auto">
                  <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(236,200,76,0.3), transparent 65%)" }} />
                  <img src={fichardoBilletes} alt="" aria-hidden="true" className="relative w-28 md:w-32" />
                </div>
                <div className="min-w-0 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black"
                      style={{ color: e.color, background: `rgba(${e.rgb},0.12)`, border: `1px solid rgba(${e.rgb},0.35)` }}
                    >
                      {e.icono} {e.label}
                    </span>
                    <span className="text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>{bono.premio.nombre}</span>
                  </div>
                  <p className="text-4xl font-black leading-none" style={{ color: "#ECC84C" }}>{pesos(bono.premio.monto)}</p>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-xl px-3 py-2 font-mono text-sm font-bold tracking-[0.16em] text-white" style={{ background: "rgba(8,7,24,0.6)", border: "1px dashed rgba(212,168,39,0.45)" }}>
                      {bono.codigo}
                    </span>
                    <button
                      onClick={copiar}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors hover:bg-white/10"
                      style={{ color: copiado ? "#34D399" : "#ECC84C", border: `1px solid ${copiado ? "rgba(52,211,153,0.4)" : "rgba(212,168,39,0.35)"}` }}
                    >
                      {copiado ? <PiCheckBold size={13} /> : <PiCopyBold size={13} />} {copiado ? "Copiado" : "Copiar"}
                    </button>
                  </div>

                  <p className="flex items-start gap-1.5 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>
                    <PiStorefrontFill size={14} className="mt-px flex-shrink-0" style={{ color: "#D4A827" }} />
                    {estado === "canjeado"
                      ? `Lo reclamaste${bono.sede ? ` en ${bono.sede}` : ""}. ¡Gracias por visitarnos!`
                      : estado === "vencido"
                        ? `Venció el ${fechaCorta(bono.vigenciaHasta)} y ya no puede reclamarse.`
                        : `Reclámalo en ${bono.sedeAsignada.nombre} (${bono.sedeAsignada.direccion}) hasta el ${fechaCorta(bono.vigenciaHasta)}.`}
                  </p>
                </div>
              </div>
            ) : (
              <div className="admin-subpanel flex flex-col items-center gap-5 rounded-2xl p-6 text-center sm:flex-row sm:text-left">
                <img src={fichardoBilletes} alt="" aria-hidden="true" className="w-28 flex-shrink-0 opacity-90" />
                <div className="min-w-0">
                  <p className="text-lg font-black text-white">Aún no tienes un bono de bienvenida</p>
                  <p className="mt-1 text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
                    Gira la ruleta Gira y Gana y llévate un bono para jugar en nuestras sedes.
                  </p>
                  {diasPromo !== null && diasPromo > 0 && (
                    <Link to="/jugar" className="cajero-boton-oro mt-4 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-black">
                      <PiPokerChipFill size={18} /> Girar la ruleta
                    </Link>
                  )}
                </div>
              </div>
            )}
          </motion.section>

          {/* ── Accesos rápidos ──────────────────────────────── */}
          <motion.section variants={ENTRADA} className="admin-card rounded-3xl p-5 md:p-6 xl:col-span-4">
            <TituloTarjeta icono={<PiSparkleFill size={19} />} titulo="Accesos rápidos" sub="Todo lo de tu cuenta a un clic" />
            <ul className="space-y-2.5">
              {ACCESOS.map((a) => (
                <li key={a.id}>
                  <button onClick={() => onNavigate(a.id)} className="cliente-acceso flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left">
                    <span className="admin-icono-dorado flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{a.icono}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-black text-white">{a.titulo}</span>
                      <span className="block truncate text-[11px]" style={{ color: "#D4A827" }}>{a.sub}</span>
                    </span>
                    <PiCaretRightBold size={14} className="flex-shrink-0" style={{ color: "rgba(237,232,252,0.4)" }} />
                  </button>
                </li>
              ))}
            </ul>
          </motion.section>
        </div>

        {/* ── Cómo redimir ─────────────────────────────────── */}
        <motion.section variants={ENTRADA} className="admin-card space-y-5 rounded-3xl p-5 md:p-6">
          <TituloTarjeta icono={<PiListChecksFill size={19} />} titulo="Cómo reclamar tu bono" sub="Cuatro pasos y listo" />
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="admin-subpanel flex items-start gap-3 rounded-2xl p-4">
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl" style={{ color: "#ECC84C", background: "rgba(212,168,39,0.1)", border: "1px solid rgba(212,168,39,0.3)" }}>
                  {p.icono}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-black text-white">
                    <span style={{ color: "#D4A827" }}>{i + 1}.</span> {p.titulo}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.55)" }}>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
          {promo && (
            <div
              className="flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[13px]"
              style={{ background: "linear-gradient(90deg, rgba(212,168,39,0.14), rgba(212,168,39,0.04))", border: "1px solid rgba(212,168,39,0.35)", color: "rgba(237,232,252,0.75)" }}
            >
              <PiSparkleFill size={17} className="mt-px flex-shrink-0" style={{ color: "#ECC84C" }} />
              <p>
                <strong style={{ color: "#ECC84C" }}>Promoción Gira y Gana</strong>{" "}
                {diasPromo !== null && diasPromo > 0
                  ? <>vigente hasta el <strong className="text-white">{fechaCorta(promo)}</strong>. Un bono por persona, solo en la sede asignada.</>
                  : <>finalizó el <strong className="text-white">{fechaCorta(promo)}</strong>. ¡Gracias por participar!</>}
              </p>
            </div>
          )}
        </motion.section>
      </motion.div>
    </MotionConfig>
  );
}

