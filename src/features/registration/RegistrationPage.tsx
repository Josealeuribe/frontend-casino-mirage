import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import {
  PiUserFill,
  PiIdentificationCardFill,
  PiPhoneFill,
  PiEnvelopeSimpleFill,
  PiLockKeyFill,
  PiCaretDownBold,
  PiEyeBold,
  PiEyeSlashBold,
  PiTimerFill,
  PiWarningCircleFill,
  PiCheckCircleFill,
  PiBuildingsFill,
  PiGiftFill,
} from "react-icons/pi";
import { leerBonoPendiente, borrarBonoPendiente } from "@/shared/bonoPendiente";
import VolverInicio from "@/shared/components/VolverInicio";
import LegalModal, { type DocumentoLegal } from "@/shared/components/LegalModal";
import { useTituloVista } from "@/shared/hooks/useTituloVista";
import { useCuentaRegresiva } from "@/shared/hooks/useCuentaRegresiva";
import { useAuth, type ContextoRegistro } from "@/features/auth/AuthContext";
import {
  ApiError,
  checkDisponibilidad,
  decodeTicketExpiraEnMs,
  fetchUbicaciones,
  registerCliente,
  type RegistroPayload,
  type Ubicacion,
} from "@/shared/api/client";
import type { Prize } from "@/features/landing/data/prizes";
// Copia "-web" (357x340) de fichardo-mirage-billetes.png.
import fichardoBilletes from "@/imports/fichardo-navidad-mirage/fichardo-mirage-billetes-web.png";

type DocType = RegistroPayload["docType"];

const TIPOS_DOCUMENTO: DocType[] = ["Cédula de Ciudadanía", "Pasaporte", "Tarjeta de Extranjería"];

// El formulario vive en estado de React; se persiste en sessionStorage para
// que sobreviva si el componente se remonta (recarga, o la pagina /registro
// al volver de otra vista). La contraseña NO se guarda a proposito.
const BORRADOR_KEY = "ccm_registro_borrador";
const CONTEXTO_KEY = "ccm_registro_contexto";

type FormDraft = Omit<RegistroPayload, "pass" | "passConfirm" | "ticket">;

function leerBorrador(): Partial<FormDraft> | null {
  try {
    const guardado = sessionStorage.getItem(BORRADOR_KEY);
    return guardado ? (JSON.parse(guardado) as FormDraft) : null;
  } catch {
    return null;
  }
}

function leerContexto(): ContextoRegistro | null {
  try {
    const guardado = sessionStorage.getItem(CONTEXTO_KEY);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

// --- Reglas de los campos numericos -------------------------------------
// El celular son exactamente 10 digitos; el documento, de 5 a 10. Se filtran
// al escribir: cualquier caracter que no sea digito se descarta y no se
// deja pasar de 10, asi el campo nunca llega a tener un valor imposible.
const soloDigitos = (v: string, max: number) => v.replace(/\D/g, "").slice(0, max);
const celularValido = (v: string) => /^\d{10}$/.test(v);
const documentoValido = (v: string) => /^\d{5,10}$/.test(v);

const MESES_NACIMIENTO = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

function diasEnMes(mes: number, anio: number): number {
  return new Date(anio, mes, 0).getDate();
}

function edadValida(fechaISO: string): boolean {
  if (!fechaISO) return false;
  const nacimiento = new Date(fechaISO);
  if (Number.isNaN(nacimiento.getTime())) return false;
  const edad = Math.floor((Date.now() - nacimiento.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return edad >= 18;
}

function passwordCumplePolitica(pass: string): boolean {
  return pass.length >= 8 && /[A-Z]/.test(pass) && /[0-9]/.test(pass);
}

// --- Piezas visuales -----------------------------------------------------

function Campo({
  label,
  error,
  ayuda,
  children,
}: {
  label: string;
  error?: string | null;
  ayuda?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: "rgba(237,232,252,0.55)" }}>
        {label}
      </span>
      {children}
      {error ? (
        <span className="mt-1.5 flex items-center gap-1 text-[11px]" style={{ color: "#FCA5A5" }}>
          <PiWarningCircleFill size={12} /> {error}
        </span>
      ) : ayuda ? (
        <span className="mt-1.5 block text-[11px]" style={{ color: "rgba(237,232,252,0.35)" }}>
          {ayuda}
        </span>
      ) : null}
    </label>
  );
}

/** Caja de texto con icono a la izquierda (y opcionalmente algo a la
 *  derecha, como el ojo de la contraseña). */
function Entrada({
  icono,
  invalida,
  derecha,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { icono: React.ReactNode; invalida?: boolean; derecha?: React.ReactNode }) {
  return (
    <span className="relative block">
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "rgba(236,200,76,0.75)" }}>
        {icono}
      </span>
      <input {...props} className={`registro-campo pl-10 ${derecha ? "pr-11" : "pr-3.5"}`} data-invalida={invalida || undefined} />
      {derecha && <span className="absolute right-2 top-1/2 -translate-y-1/2">{derecha}</span>}
    </span>
  );
}

/** Selector con aspecto propio: sin la flecha del sistema, con chevron
 *  dorado, icono opcional y el mismo foco que las cajas de texto. Sigue
 *  siendo un <select> nativo debajo, asi que en el celular abre la lista
 *  del propio sistema (mas comoda que un desplegable dibujado a mano). */
function Selector({
  icono,
  invalida,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { icono?: React.ReactNode; invalida?: boolean }) {
  return (
    <span className="relative block">
      {icono && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: "rgba(236,200,76,0.75)" }}>
          {icono}
        </span>
      )}
      <select
        {...props}
        className={`registro-campo registro-selector pr-9 ${icono ? "pl-10" : "pl-3.5"}`}
        data-invalida={invalida || undefined}
        data-vacio={props.value === "" || props.value == null || undefined}
      >
        {children}
      </select>
      <PiCaretDownBold
        size={13}
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
        style={{ color: "#ECC84C" }}
      />
    </span>
  );
}

/** Fecha de nacimiento con 3 selectores propios (dia/mes/año) en vez del
 *  <input type="date"> nativo: el nativo usa el calendario del sistema y en
 *  produccion un iPhone con calendario japones mostro años de la era Reiwa.
 *  Con listas fijas el calendario es SIEMPRE gregoriano. */
function FechaNacimientoSelect({
  value,
  onChange,
  invalida,
}: {
  value: string;
  onChange: (fechaISO: string) => void;
  invalida: boolean;
}) {
  // Estado propio por parte: elegir solo el dia todavia no forma una fecha,
  // y si se derivara de `value` el selector se veria vacio otra vez.
  const inicial = value ? (value.split("-").map(Number) as [number, number, number]) : ([] as const);
  const [anio, setAnio] = useState<number | undefined>(inicial[0]);
  const [mes, setMes] = useState<number | undefined>(inicial[1]);
  const [dia, setDia] = useState<number | undefined>(inicial[2]);

  const anioActual = new Date().getFullYear();
  const anios = Array.from({ length: 100 }, (_, i) => anioActual - i);
  const dias = Array.from({ length: mes && anio ? diasEnMes(mes, anio) : 31 }, (_, i) => i + 1);

  useEffect(() => {
    if (!dia || !mes || !anio) {
      onChange("");
      return;
    }
    // 31 de febrero y similares: se recorta al ultimo dia valido.
    const diaCorregido = Math.min(dia, diasEnMes(mes, anio));
    if (diaCorregido !== dia) setDia(diaCorregido);
    onChange(`${anio}-${String(mes).padStart(2, "0")}-${String(diaCorregido).padStart(2, "0")}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dia, mes, anio]);

  return (
    <div className="grid grid-cols-[0.8fr_1.3fr_1fr] gap-2">
      <Selector aria-label="Día de nacimiento" invalida={invalida} value={dia ?? ""} onChange={(e) => setDia(Number(e.target.value) || undefined)}>
        <option value="">Día</option>
        {dias.map((d) => (
          <option key={d} value={d}>{d}</option>
        ))}
      </Selector>
      <Selector aria-label="Mes de nacimiento" invalida={invalida} value={mes ?? ""} onChange={(e) => setMes(Number(e.target.value) || undefined)}>
        <option value="">Mes</option>
        {MESES_NACIMIENTO.map((nombre, i) => (
          <option key={nombre} value={i + 1}>{nombre}</option>
        ))}
      </Selector>
      <Selector aria-label="Año de nacimiento" invalida={invalida} value={anio ?? ""} onChange={(e) => setAnio(Number(e.target.value) || undefined)}>
        <option value="">Año</option>
        {anios.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </Selector>
    </div>
  );
}

// Solo dos casillas a la vista. El backend exige ademas `edad` y `promo`
// (auth.routes.ts): `edad` se deduce de la fecha de nacimiento, que ya se
// valida como mayor de 18, y `promo` se acepta junto con los terminos. Ver
// handleSubmit.
const CONSENTIMIENTOS: { key: "terminos" | "datos"; label: string; doc: DocumentoLegal }[] = [
  { key: "terminos", label: "Acepto los términos y condiciones", doc: "terminos" },
  { key: "datos", label: "Autorizo el tratamiento de mis datos personales", doc: "datos" },
];

const formatoPesos = (n: number) => `$${n.toLocaleString("es-CO")}`;

// --- Formulario -----------------------------------------------------------

/** Registro de clientes. Nace del ticket firmado que entrega la ruleta al
 *  ganar, pero tambien funciona sin el (el backend crea el cliente sin
 *  bono, ver auth.routes.ts).
 *
 *  Se usa de dos formas: como ventana sobre la vista actual (RegistroModal,
 *  `enModal`) -- la forma normal desde la ruleta y el navbar -- y como pagina
 *  propia en /registro para enlaces directos. */
export function RegistroFormulario({
  contextoRuta,
  enModal = false,
  onClose,
}: {
  contextoRuta: ContextoRegistro | null;
  enModal?: boolean;
  onClose?: () => void;
}) {
  const navigate = useNavigate();
  const { setSessionFromRegistro } = useAuth();

  // Ticket y premio: del contexto recibido; si no hay, del guardado en
  // sessionStorage; y si tampoco, del bono de la ruleta aun sin reclamar
  // dentro de sus 30 minutos (localStorage, ver shared/bonoPendiente.ts).
  // `sinBono` (desde el aviso del navbar) es la excepcion.
  const [state] = useState<{ ticket?: string | null; prize?: Prize | null }>(() => {
    const contexto = contextoRuta ?? (enModal ? null : leerContexto());
    if (contexto?.sinBono) return {};
    if (contexto?.ticket) return contexto;
    const pendiente = leerBonoPendiente();
    return pendiente ? { ticket: pendiente.ticket, prize: pendiente.prize } : (contexto ?? {});
  });
  const prize = state.prize ?? null;

  // Solo la pagina /registro necesita guardar su contexto (para sobrevivir
  // a un remontaje); la ventana lo recibe siempre por props.
  useEffect(() => {
    if (!enModal && contextoRuta) {
      try {
        sessionStorage.setItem(CONTEXTO_KEY, JSON.stringify(contextoRuta));
      } catch {
        /* no critico */
      }
    }
  }, [enModal, contextoRuta]);

  const [ticketExpiraEnMs] = useState(() => (state.ticket ? decodeTicketExpiraEnMs(state.ticket) : null));
  const { etiqueta: tiempoRestante, expirado: tiempoExpirado, restanteMs } = useCuentaRegresiva(ticketExpiraEnMs);

  const [form, setForm] = useState(() => {
    const borrador = leerBorrador() ?? {};
    return {
      nombres: "",
      apellidos: "",
      docType: TIPOS_DOCUMENTO[0] as DocType,
      birth: "",
      dept: "",
      city: "",
      email: "",
      terminos: false,
      datos: false,
      edad: false,
      promo: false,
      comms: false,
      ...borrador,
      // Un borrador de antes de estas reglas podria traer letras o mas
      // digitos: se normaliza al restaurarlo.
      docNum: soloDigitos(borrador.docNum ?? "", 10),
      phone: soloDigitos(borrador.phone ?? "", 10),
      pass: "",
      passConfirm: "",
    };
  });

  useEffect(() => {
    const { pass: _pass, passConfirm: _passConfirm, ...borrador } = form;
    try {
      sessionStorage.setItem(BORRADOR_KEY, JSON.stringify(borrador));
    } catch {
      /* no critico */
    }
  }, [form]);

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [codigoBono, setCodigoBono] = useState<string | null>(null);
  const [sedeAsignada, setSedeAsignada] = useState<{ nombre: string; direccion: string } | null>(null);
  // Separado de `codigoBono`: registrarse SIN premio tambien es exito, y si
  // la pantalla de exito dependiera solo del codigo, ese registro volvia a
  // mostrar el formulario vacio y el segundo envio chocaba con "ya existe".
  const [registroExitoso, setRegistroExitoso] = useState(false);
  const [ubicaciones, setUbicaciones] = useState<Ubicacion[]>([]);
  const [ubicacionesError, setUbicacionesError] = useState(false);
  const [verPass, setVerPass] = useState(false);
  const [docLegal, setDocLegal] = useState<DocumentoLegal | null>(null);

  useEffect(() => {
    fetchUbicaciones()
      .then((r) => setUbicaciones(r.departamentos))
      .catch(() => setUbicacionesError(true));
  }, []);

  const municipiosDelDepartamento = ubicaciones.find((d) => d.nombre === form.dept)?.municipios ?? [];

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  // La ciudad depende del departamento: al cambiarlo se limpia.
  const setDept = (dept: string) => setForm((f) => ({ ...f, dept, city: "" }));

  // --- Validacion en tiempo real (derivada de `form`) -------------------
  const fechaIngresada = form.birth !== "";
  const edadEsInvalida = fechaIngresada && !edadValida(form.birth);
  const passwordTocada = form.pass !== "";
  const passwordEsDebil = passwordTocada && !passwordCumplePolitica(form.pass);
  const confirmacionTocada = form.passConfirm !== "";
  const passwordsNoCoinciden = confirmacionTocada && form.pass !== form.passConfirm;
  const documentoEsInvalido = form.docNum !== "" && !documentoValido(form.docNum);
  const celularEsInvalido = form.phone !== "" && !celularValido(form.phone);
  const todoAceptado = form.terminos && form.datos;

  const formularioValido =
    !edadEsInvalida &&
    fechaIngresada &&
    documentoValido(form.docNum) &&
    celularValido(form.phone) &&
    form.dept !== "" &&
    form.city !== "" &&
    !passwordEsDebil &&
    passwordTocada &&
    !passwordsNoCoinciden &&
    confirmacionTocada &&
    todoAceptado;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!documentoValido(form.docNum)) {
      setError("El número de documento debe tener entre 5 y 10 dígitos.");
      return;
    }
    if (!celularValido(form.phone)) {
      setError("El celular debe tener exactamente 10 dígitos.");
      return;
    }
    if (!edadValida(form.birth)) {
      setError("Debes ser mayor de 18 años para registrarte.");
      return;
    }
    if (form.pass !== form.passConfirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (!passwordCumplePolitica(form.pass)) {
      setError("La contraseña debe tener mínimo 8 caracteres, una mayúscula y un número.");
      return;
    }
    if (!todoAceptado) {
      setError("Debes aceptar los términos y condiciones y el tratamiento de datos personales.");
      return;
    }

    setLoading(true);
    try {
      const disponibilidad = await checkDisponibilidad({ email: form.email, docNum: form.docNum });
      if (disponibilidad.emailDisponible === false) {
        setError("Ya existe una cuenta con ese correo.");
        return;
      }
      if (disponibilidad.docNumDisponible === false) {
        setError("Ya existe una cuenta con ese número de documento.");
        return;
      }

      const resultado = await registerCliente({
        ...form,
        // Ver nota de CONSENTIMIENTOS: sin casilla propia en el formulario.
        edad: edadValida(form.birth),
        promo: form.terminos,
        ticket: state.ticket ?? undefined,
      });
      setSessionFromRegistro(resultado);
      setCodigoBono(resultado.bono?.codigo ?? null);
      setSedeAsignada(resultado.bono?.sedeAsignada ?? null);
      setRegistroExitoso(true);
      // Cuenta creada: borrador y contexto ya no sirven (se limpian solo
      // ahora, para no perder lo escrito si el registro fallaba).
      sessionStorage.removeItem(BORRADOR_KEY);
      sessionStorage.removeItem(CONTEXTO_KEY);
      // El bono quedo en la cuenta (o el servidor lo rechazo por vencido):
      // en cualquier caso deja de estar "pendiente".
      if (state.ticket) borrarBonoPendiente();
      if (resultado.bonoError) setError(resultado.bonoError);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo completar el registro. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const irACuenta = () => {
    onClose?.();
    navigate("/cuenta");
  };

  // --- Panel lateral: Fichardo + premio y su cuenta regresiva ------------
  const progreso = restanteMs == null ? 1 : Math.max(0, Math.min(1, restanteMs / (30 * 60 * 1000)));
  const panel = (
    <aside className="registro-panel relative flex flex-col items-center justify-center overflow-hidden px-6 pb-6 pt-8 text-center lg:px-8 lg:py-10">
      <img
        src={fichardoBilletes}
        alt=""
        className="relative z-10 h-[120px] w-auto lg:h-[210px]"
        style={{ filter: "drop-shadow(0 14px 22px rgba(0,0,0,0.5))" }}
      />
      {prize ? (
        <div className="relative z-10 mt-3 w-full">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: "#ECC84C" }}>
            <PiGiftFill size={14} /> Tu bono
          </p>
          <p
            className="mt-1 font-black leading-none"
            style={{
              fontSize: "clamp(2.25rem, 6vw, 3.25rem)",
              background: "linear-gradient(180deg, #FBE7A1 0%, #ECC84C 45%, #B8891A 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            {formatoPesos(prize.amount)}
          </p>
          <p className="mt-1 text-sm font-bold text-white">Bono de bienvenida</p>

          {tiempoRestante && (
            <div
              className="mx-auto mt-4 max-w-xs rounded-2xl px-4 py-3 text-left"
              style={{
                background: tiempoExpirado ? "rgba(239,68,68,0.1)" : "rgba(0,0,0,0.25)",
                border: `1px solid ${tiempoExpirado ? "rgba(239,68,68,0.3)" : "rgba(212,168,39,0.3)"}`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
                  style={{ color: tiempoExpirado ? "#FCA5A5" : "#ECC84C" }}
                >
                  {tiempoExpirado ? <PiWarningCircleFill size={14} /> : <PiTimerFill size={14} />}
                  {tiempoExpirado ? "Tiempo agotado" : "Reservado por"}
                </span>
                {!tiempoExpirado && (
                  <span className="font-mono text-lg font-black tabular-nums" style={{ color: "#FBE7A1" }}>
                    {tiempoRestante}
                  </span>
                )}
              </div>
              {!tiempoExpirado && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.08)" }}>
                  <div
                    className="h-full rounded-full transition-[width] duration-1000 ease-linear"
                    style={{ width: `${progreso * 100}%`, background: "linear-gradient(90deg, #B8891A, #ECC84C)" }}
                  />
                </div>
              )}
              {tiempoExpirado && (
                <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>
                  El tiempo se venció. Puedes crear tu cuenta igual, pero el bono ya no se asignará.
                </p>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="relative z-10 mt-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.24em]" style={{ color: "#ECC84C" }}>
            Centro Club Mirage
          </p>
          <p className="mt-2 text-xl font-black text-white lg:text-2xl">Únete y vive la experiencia</p>
          <p className="mx-auto mt-2 max-w-xs text-sm" style={{ color: "rgba(237,232,252,0.6)" }}>
            Crea tu cuenta para participar en nuestras promociones y redimir tus bonos en caja.
          </p>
        </div>
      )}
    </aside>
  );

  // --- Pantalla de exito -------------------------------------------------
  const exito = (
    <div className="flex flex-col items-center px-6 py-10 text-center md:px-10">
      <span
        className="mb-4 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em]"
        style={{ color: "#34D399", background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.25)" }}
      >
        <PiCheckCircleFill size={15} /> Cuenta creada
      </span>
      <h2 className="mb-3 text-2xl font-black text-white md:text-3xl">¡Ya eres parte de Centro Club Mirage!</h2>
      <p className="mb-6 max-w-md text-sm leading-relaxed" style={{ color: "rgba(237,232,252,0.6)" }}>
        {codigoBono
          ? "Presenta este código junto con tu documento en la sede asignada para reclamar tu bono."
          : error // bonoError del registro (p.ej. ticket vencido): se avisa, no se pierde en silencio.
            ? error
            : "Tu cuenta ya está lista. Puedes girar la ruleta desde tu cuenta o visitarnos en cualquiera de nuestras sedes."}
      </p>
      {codigoBono && (
        <div
          className="mb-5 rounded-2xl px-8 py-4 font-mono text-2xl font-black tracking-[0.12em]"
          style={{ background: "rgba(212,168,39,0.1)", border: "1px dashed rgba(212,168,39,0.5)", color: "#ECC84C" }}
        >
          {codigoBono}
        </div>
      )}
      {sedeAsignada && (
        <div
          className="mb-6 flex w-full max-w-md items-start gap-3 rounded-2xl px-5 py-4 text-left"
          style={{ background: "rgba(107,50,214,0.1)", border: "1px solid rgba(107,50,214,0.3)" }}
        >
          <PiBuildingsFill size={22} style={{ color: "#C4B5FD", flexShrink: 0 }} />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#C4B5FD" }}>
              Sede asignada para reclamarlo
            </p>
            <p className="mt-0.5 text-base font-bold text-white">{sedeAsignada.nombre}</p>
            <p className="text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>{sedeAsignada.direccion}</p>
          </div>
        </div>
      )}
      <button
        onClick={irACuenta}
        className="rounded-xl px-8 py-3.5 text-sm font-black uppercase tracking-wider transition-all hover:-translate-y-0.5 hover:brightness-110"
        style={{
          background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
          color: "#2A1700",
          boxShadow: "0 10px 26px -8px rgba(212,168,39,0.7)",
        }}
      >
        Ir a mi cuenta
      </button>
    </div>
  );

  // --- Formulario --------------------------------------------------------
  const formulario = (
    <form onSubmit={handleSubmit} noValidate={false} className="space-y-4 px-5 py-6 sm:px-7 md:py-8">
      <div>
        <h2 className="text-2xl font-black text-white md:text-[28px]">Crea tu cuenta</h2>
        <p className="mt-1 text-sm" style={{ color: "rgba(237,232,252,0.55)" }}>
          {prize ? "Completa tus datos para reclamar tu bono." : "Regístrate en Centro Club Mirage."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Nombres">
          <Entrada icono={<PiUserFill size={16} />} required autoComplete="given-name" value={form.nombres} onChange={(e) => set("nombres", e.target.value)} />
        </Campo>
        <Campo label="Apellidos">
          <Entrada icono={<PiUserFill size={16} />} required autoComplete="family-name" value={form.apellidos} onChange={(e) => set("apellidos", e.target.value)} />
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Tipo de documento">
          <Selector icono={<PiIdentificationCardFill size={16} />} value={form.docType} onChange={(e) => set("docType", e.target.value as DocType)}>
            {TIPOS_DOCUMENTO.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </Selector>
        </Campo>
        <Campo
          label="Número de documento"
          error={documentoEsInvalido ? "Debe tener entre 5 y 10 dígitos." : null}
          ayuda="Solo números, de 5 a 10 dígitos."
        >
          <Entrada
            icono={<PiIdentificationCardFill size={16} />}
            required
            inputMode="numeric"
            pattern="\d{5,10}"
            maxLength={10}
            invalida={documentoEsInvalido}
            value={form.docNum}
            onChange={(e) => set("docNum", soloDigitos(e.target.value, 10))}
          />
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Fecha de nacimiento" error={edadEsInvalida ? "Debes ser mayor de 18 años." : null}>
          <FechaNacimientoSelect value={form.birth} onChange={(fechaISO) => set("birth", fechaISO)} invalida={edadEsInvalida} />
        </Campo>
        <Campo
          label="Celular"
          error={celularEsInvalido ? `Debe tener 10 dígitos (llevas ${form.phone.length}).` : null}
          ayuda="10 dígitos, solo números."
        >
          <Entrada
            icono={<PiPhoneFill size={16} />}
            type="tel"
            required
            inputMode="numeric"
            autoComplete="tel-national"
            pattern="\d{10}"
            maxLength={10}
            invalida={celularEsInvalido}
            value={form.phone}
            onChange={(e) => set("phone", soloDigitos(e.target.value, 10))}
          />
        </Campo>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Departamento" error={ubicacionesError ? "No se pudo cargar el listado. Intenta de nuevo." : null}>
          <Selector required disabled={ubicaciones.length === 0} value={form.dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">
              {ubicacionesError ? "No se pudo cargar" : ubicaciones.length === 0 ? "Cargando..." : "Selecciona..."}
            </option>
            {ubicaciones.map((d) => (
              <option key={d.nombre} value={d.nombre}>{d.nombre}</option>
            ))}
          </Selector>
        </Campo>
        <Campo label="Ciudad">
          <Selector required disabled={!form.dept} value={form.city} onChange={(e) => set("city", e.target.value)}>
            <option value="">{form.dept ? "Selecciona..." : "Elige un departamento primero"}</option>
            {municipiosDelDepartamento.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </Selector>
        </Campo>
      </div>

      <Campo label="Correo electrónico">
        <Entrada icono={<PiEnvelopeSimpleFill size={16} />} type="email" required autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
      </Campo>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Campo label="Contraseña" error={passwordEsDebil ? "Mínimo 8 caracteres, una mayúscula y un número." : null} ayuda="Mínimo 8 caracteres, una mayúscula y un número.">
          <Entrada
            icono={<PiLockKeyFill size={16} />}
            type={verPass ? "text" : "password"}
            required
            autoComplete="new-password"
            invalida={passwordEsDebil}
            value={form.pass}
            onChange={(e) => set("pass", e.target.value)}
            derecha={
              <button
                type="button"
                onClick={() => setVerPass((v) => !v)}
                aria-label={verPass ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="rounded-md p-1.5 transition-colors hover:bg-white/10"
                style={{ color: "rgba(237,232,252,0.6)" }}
              >
                {verPass ? <PiEyeSlashBold size={16} /> : <PiEyeBold size={16} />}
              </button>
            }
          />
        </Campo>
        <Campo label="Confirmar contraseña" error={passwordsNoCoinciden ? "Las contraseñas no coinciden." : null}>
          <Entrada
            icono={<PiLockKeyFill size={16} />}
            type={verPass ? "text" : "password"}
            required
            autoComplete="new-password"
            invalida={passwordsNoCoinciden}
            value={form.passConfirm}
            onChange={(e) => set("passConfirm", e.target.value)}
          />
        </Campo>
      </div>

      {/* Consentimientos, cada uno con su "ver" que abre el documento en una
          ventana encima (sin salir de aqui). */}
      <div
        className="space-y-2.5 rounded-2xl px-4 py-4"
        style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)" }}
      >
        {CONSENTIMIENTOS.map((c) => (
          <label key={c.key} className="flex cursor-pointer items-start gap-2.5 text-[13px]" style={{ color: "rgba(237,232,252,0.75)" }}>
            <input type="checkbox" className="registro-check mt-0.5" checked={form[c.key]} onChange={(e) => set(c.key, e.target.checked)} />
            <span>
              {c.label} —{" "}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setDocLegal(c.doc);
                }}
                className="font-semibold underline underline-offset-2"
                style={{ color: "#ECC84C" }}
              >
                ver
              </button>
            </span>
          </label>
        ))}
        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[13px]" style={{ color: "rgba(237,232,252,0.5)" }}>
          <input type="checkbox" className="registro-check mt-0.5" checked={form.comms} onChange={(e) => set("comms", e.target.checked)} />
          <span>Quiero recibir novedades y promociones (opcional)</span>
        </label>
      </div>

      {error && (
        <p
          className="flex items-start gap-2 rounded-xl px-3.5 py-3 text-xs"
          style={{ background: "rgba(239,68,68,0.08)", color: "#FCA5A5", border: "1px solid rgba(239,68,68,0.2)" }}
        >
          <PiWarningCircleFill size={15} style={{ flexShrink: 0 }} /> {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || !formularioValido}
        className="w-full rounded-xl py-3.5 text-sm font-black uppercase tracking-wider transition-all duration-200 enabled:hover:-translate-y-0.5 enabled:hover:brightness-110 disabled:cursor-not-allowed"
        style={
          loading || !formularioValido
            ? { background: "rgba(255,255,255,0.06)", color: "rgba(237,232,252,0.35)", border: "1px solid rgba(255,255,255,0.08)" }
            : {
                background: "linear-gradient(135deg, #F3D774 0%, #D4A827 55%, #B8891A 100%)",
                color: "#2A1700",
                boxShadow: "0 10px 26px -8px rgba(212,168,39,0.7)",
              }
        }
      >
        {loading ? "Creando cuenta..." : prize ? "Crear cuenta y reclamar bono" : "Crear cuenta"}
      </button>
    </form>
  );

  const contenido = (
    <div
      className="registro-caja grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[28px] lg:grid-cols-[0.85fr_1.15fr] lg:grid-rows-[minmax(0,1fr)]"
      style={enModal ? { maxHeight: "92vh" } : undefined}
    >
      {panel}
      <div className={enModal ? "min-h-0 overflow-y-auto" : ""} style={enModal ? { overscrollBehavior: "contain" } : undefined}>
        {registroExitoso ? exito : formulario}
      </div>
    </div>
  );

  return (
    <>
      {enModal ? (
        contenido
      ) : (
        <section className="px-4 pt-4 pb-12 md:pt-6 md:pb-16">
          <div className="mx-auto mb-6 max-w-5xl">
            <VolverInicio />
          </div>
          <div className="mx-auto max-w-5xl">{contenido}</div>
        </section>
      )}
      {docLegal && <LegalModal documento={docLegal} onClose={() => setDocLegal(null)} />}
    </>
  );
}

/** Pagina /registro (enlaces directos). Lo normal es la ventana
 *  RegistroModal, que se abre sobre la vista actual. */
export default function RegistrationPage() {
  useTituloVista("Registro");
  const location = useLocation();
  return <RegistroFormulario contextoRuta={(location.state as ContextoRegistro | null) ?? null} />;
}
