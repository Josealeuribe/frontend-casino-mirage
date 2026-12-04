import { useCallback, useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import {
  PiStorefrontFill,
  PiMapPinFill,
  PiCalendarCheckFill,
  PiCalendarXFill,
  PiHandCoinsFill,
  PiBuildingsFill,
  PiHourglassMediumFill,
  PiTrophyFill,
  PiGiftFill,
  PiListChecksFill,
  PiShieldCheckFill,
  PiCheckCircleFill,
  PiXCircleFill,
  PiIdentificationCardFill,
  PiMagnifyingGlassFill,
  PiSealCheckFill,
  PiHandHeartFill,
} from "react-icons/pi";
import {
  cajeroFetchResumen,
  cajeroFetchVigencias,
  fetchVigenciaPromocion,
  type CajeroResumen,
  type VigenciaPremio,
} from "@/shared/api/client";
import { useAuth } from "@/features/auth/AuthContext";
import { Conteo, ENTRADA, TituloTarjeta, pesos } from "@/features/admin/ui";
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

/** Piezas del mostrador que comparten la Vista General y Canjear Código. */

export const ORO = "linear-gradient(135deg, #F3D774 0%, #D4A827 60%, #B8891A 100%)";

/** Resumen del turno, premios y vigencia. Cada pieza carga por separado: si
 *  una falla, el resto sigue sirviendo. `recargar` refresca solo los
 *  conteos (tras confirmar un canje). */
export function useMostrador() {
  const [resumen, setResumen] = useState<CajeroResumen | null>(null);
  const [premios, setPremios] = useState<VigenciaPremio[]>([]);
  const [vigencia, setVigencia] = useState<string | null>(null);
  const [vigenciaLista, setVigenciaLista] = useState(false);

  const recargar = useCallback(() => {
    cajeroFetchResumen().then(setResumen).catch(() => {});
  }, []);

  useEffect(() => {
    let vivo = true;
    cajeroFetchResumen().then((r) => vivo && setResumen(r)).catch(() => {});
    cajeroFetchVigencias().then((r) => vivo && setPremios([...r.premios].sort((a, b) => b.monto - a.monto))).catch(() => {});
    fetchVigenciaPromocion()
      .then((r) => vivo && setVigencia(r.vigenciaHasta))
      .catch(() => {})
      .finally(() => vivo && setVigenciaLista(true));
    return () => { vivo = false; };
  }, []);

  return { resumen, premios, vigencia, vigenciaLista, recargar };
}

function fechaLarga(iso: string) {
  return new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Bogota" });
}

/* ── Tu sede + vigencia ─────────────────────────────────────── */

export function TarjetasSedeVigencia({ vigencia, lista }: { vigencia: string | null; lista: boolean }) {
  const { user } = useAuth();
  const dias = vigencia ? Math.max(0, Math.ceil((new Date(vigencia).getTime() - Date.now()) / 86400000)) : null;
  const abierto = dias !== null && dias > 0;
  const color = !lista ? "#94A3B8" : abierto ? "#34D399" : "#F87171";
  const rgb = !lista ? "148,163,184" : abierto ? "52,211,153" : "248,113,113";

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <motion.div variants={ENTRADA} className="admin-card flex items-center gap-4 rounded-2xl p-4 md:p-5">
        <span className="admin-icono-dorado flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl">
          <PiStorefrontFill size={22} />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.4)" }}>Tu sede</p>
          <p className="truncate text-base font-black text-white">{user?.sede?.nombre ?? "Todas las sedes"}</p>
          <p className="flex items-center gap-1 truncate text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
            <PiMapPinFill size={12} className="flex-shrink-0" />
            {user?.sede ? "Los canjes quedan registrados a tu nombre en esta sede" : "Atiendes el mostrador como administrador"}
          </p>
        </div>
      </motion.div>

      <motion.div
        variants={ENTRADA}
        className="flex items-center gap-4 rounded-2xl p-4 md:p-5"
        style={{ background: `linear-gradient(135deg, rgba(${rgb},0.13), rgba(${rgb},0.03))`, border: `1px solid rgba(${rgb},0.35)` }}
      >
        <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl" style={{ color, background: `rgba(${rgb},0.15)` }}>
          {abierto || !lista ? <PiCalendarCheckFill size={22} /> : <PiCalendarXFill size={22} />}
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.4)" }}>Bono Gira y Gana · vigencia</p>
          <p className="flex items-center gap-2 text-base font-black" style={{ color }}>
            <span className="relative flex h-2 w-2">
              {abierto && <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-70" style={{ background: color }} />}
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: color }} />
            </span>
            {!lista ? "Consultando…" : abierto ? "Canje abierto" : "Canje cerrado"}
          </p>
          {vigencia && (
            <p className="truncate text-xs" style={{ color: "rgba(237,232,252,0.5)" }}>
              {abierto ? `Quedan ${dias} ${dias === 1 ? "día" : "días"} · ` : "Venció el "}
              {abierto ? "hasta el " : ""}
              {fechaLarga(vigencia)}
            </p>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/* ── Indicadores básicos ────────────────────────────────────── */

export function StatsMostrador({ resumen, compacto = false }: { resumen: CajeroResumen | null; compacto?: boolean }) {
  const { user } = useAuth();
  const esAdmin = user?.role === "admin";
  const stats: { label: string; nota: string; valor: number | undefined; icon: ReactNode; acento: string }[] = [
    { label: "Mis canjes hoy", nota: "Confirmados por ti hoy", valor: resumen?.misHoy, icon: <PiHandCoinsFill size={20} />, acento: "212 168 39" },
    {
      label: esAdmin ? "Canjes hoy" : "Canjes hoy en la sede",
      nota: esAdmin ? "En todas las sedes" : "Todo el equipo de tu sede",
      valor: resumen?.sedeHoy,
      icon: <PiBuildingsFill size={20} />,
      acento: "56 189 248",
    },
    {
      label: "Bonos por redimir",
      nota: esAdmin ? "Vigentes en las sedes" : `En tu sede · ${(resumen?.porRedimirTotal ?? 0).toLocaleString("es-CO")} en las 2 sedes`,
      valor: resumen?.porRedimirSede,
      icon: <PiHourglassMediumFill size={20} />,
      acento: "245 158 11",
    },
    { label: "Mis canjes totales", nota: "Desde el inicio de la campaña", valor: resumen?.misTotal, icon: <PiTrophyFill size={20} />, acento: "16 185 129" },
  ];

  if (compacto) {
    return (
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map((s) => (
          <motion.div
            key={s.label}
            variants={ENTRADA}
            className="admin-stat flex items-center gap-3 rounded-2xl p-3.5 sm:p-4"
            style={{ ["--acento" as string]: s.acento }}
          >
            <span className="admin-stat-icono flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl">{s.icon}</span>
            <div className="min-w-0">
              <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.5)" }}>{s.label}</p>
              <p className="text-2xl font-black leading-tight tabular-nums text-white">
                {s.valor === undefined ? "—" : <Conteo valor={s.valor} />}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {stats.map((s) => (
        <motion.div
          key={s.label}
          variants={ENTRADA}
          whileHover={{ y: -4 }}
          className="admin-stat relative overflow-hidden rounded-2xl p-4 sm:p-5"
          style={{ ["--acento" as string]: s.acento }}
        >
          <div className="flex items-start justify-between gap-2 sm:gap-3">
            <p className="text-[9.5px] font-bold uppercase leading-snug tracking-[0.16em] sm:text-[10.5px] sm:tracking-[0.2em]" style={{ color: "rgba(237,232,252,0.5)" }}>
              {s.label}
            </p>
            <span className="admin-stat-icono flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11">{s.icon}</span>
          </div>
          <p className="mt-2 text-3xl font-black tabular-nums text-white sm:text-4xl">
            {s.valor === undefined ? "—" : <Conteo valor={s.valor} />}
          </p>
          <p className="mt-1.5 text-[11px] leading-snug sm:text-xs" style={{ color: "rgba(237,232,252,0.45)" }}>{s.nota}</p>
        </motion.div>
      ))}
    </div>
  );
}

/* ── Lo que entregas ────────────────────────────────────────── */

export function LoQueEntregas({ premios, className = "" }: { premios: VigenciaPremio[]; className?: string }) {
  return (
    <motion.section variants={ENTRADA} className={`admin-card relative overflow-hidden rounded-3xl p-5 ${className}`}>
      <div className="flex items-center gap-4">
        <div className="relative flex-shrink-0">
          <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(236,200,76,0.3), transparent 65%)" }} />
          <motion.img
            src={fichardoBilletes}
            alt="Fichardo con billetes"
            className="relative w-24"
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "#D4A827" }}>
            <PiGiftFill size={12} /> Lo que entregas
          </p>
          {premios.length === 0 ? (
            <p className="mt-1 text-lg font-black text-white">Bono Gira y Gana</p>
          ) : (
            <ul className="mt-1.5 space-y-1">
              {premios.map((p) => (
                <li key={p.clave} className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-xs" style={{ color: "rgba(237,232,252,0.7)" }}>{p.nombre}</span>
                  <span className="flex-shrink-0 text-base font-black" style={{ color: "#ECC84C" }}>{pesos(p.monto)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1.5 text-[11px] leading-snug" style={{ color: "rgba(237,232,252,0.45)" }}>
            Créditos para jugar en la sede. No se entrega en efectivo.
          </p>
        </div>
      </div>
    </motion.section>
  );
}

/* ── Protocolo y reglas ─────────────────────────────────────── */

const PASOS: { icono: ReactNode; titulo: string; texto: string }[] = [
  { icono: <PiIdentificationCardFill size={14} />, titulo: "Pide la cédula", texto: "Debe coincidir con el nombre y documento del bono." },
  { icono: <PiMagnifyingGlassFill size={14} />, titulo: "Busca el código", texto: "El cliente lo tiene en su cuenta o en el correo del registro." },
  { icono: <PiSealCheckFill size={14} />, titulo: "Confirma el canje", texto: "Queda registrado a tu nombre y en tu sede." },
  { icono: <PiHandHeartFill size={14} />, titulo: "Entrega el premio", texto: "Carga los créditos del bono al cliente." },
];

const REGLAS: { ok: boolean; texto: string }[] = [
  { ok: true, texto: "Un bono por persona: nunca lo entregues dos veces." },
  { ok: true, texto: "Solo en la sede asignada al bono." },
  { ok: true, texto: "El titular debe presentarse con su documento." },
  { ok: false, texto: "No se redimen bonos vencidos." },
  { ok: false, texto: "El premio no se cambia por dinero en efectivo." },
];

function Paso({ n, paso }: { n: number; paso: (typeof PASOS)[number] }) {
  return (
    <>
      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-sm font-black" style={{ background: ORO, color: "#2A1700" }}>
        {n}
      </span>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-black text-white">
          <span style={{ color: "#ECC84C" }}>{paso.icono}</span> {paso.titulo}
        </p>
        <p className="mt-0.5 text-xs leading-relaxed" style={{ color: "rgba(237,232,252,0.5)" }}>{paso.texto}</p>
      </div>
    </>
  );
}

/** `vertical`: lista de pasos para una columna estrecha; si no, rejilla. */
export function Protocolo({ vertical = false, className = "" }: { vertical?: boolean; className?: string }) {
  return (
    <motion.section variants={ENTRADA} className={`admin-card rounded-3xl p-5 md:p-6 ${className}`}>
      <TituloTarjeta icono={<PiListChecksFill size={19} />} titulo="Protocolo de canje" sub="Sigue estos pasos con cada cliente" />
      {vertical ? (
        <ol className="space-y-4">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="flex items-start gap-3">
              <Paso n={i + 1} paso={p} />
            </li>
          ))}
        </ol>
      ) : (
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {PASOS.map((p, i) => (
            <li key={p.titulo} className="admin-subpanel flex items-start gap-3 rounded-2xl p-4 xl:flex-col">
              <Paso n={i + 1} paso={p} />
            </li>
          ))}
        </ol>
      )}
    </motion.section>
  );
}

export function Reglas({ className = "" }: { className?: string }) {
  return (
    <motion.section
      variants={ENTRADA}
      className={`rounded-3xl p-5 md:p-6 ${className}`}
      style={{ background: "linear-gradient(160deg, rgba(212,168,39,0.12), rgba(212,168,39,0.03))", border: "1px solid rgba(212,168,39,0.3)" }}
    >
      <p className="mb-4 flex items-center gap-2 text-xs font-black uppercase tracking-[0.2em]" style={{ color: "#ECC84C" }}>
        <PiShieldCheckFill size={17} /> Reglas
      </p>
      <ul className="space-y-2.5">
        {REGLAS.map((r) => (
          <li key={r.texto} className="flex items-start gap-2.5 text-[13px] leading-snug" style={{ color: "rgba(243,227,168,0.85)" }}>
            {r.ok ? (
              <PiCheckCircleFill size={17} className="mt-px flex-shrink-0" style={{ color: "#34D399" }} />
            ) : (
              <PiXCircleFill size={17} className="mt-px flex-shrink-0" style={{ color: "#F87171" }} />
            )}
            {r.texto}
          </li>
        ))}
      </ul>
    </motion.section>
  );
}
