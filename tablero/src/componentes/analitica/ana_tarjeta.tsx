// Tarjeta de los gráficos de Analítica: título con ícono de su tema, ⓘ «Qué mide» y nota.
// Un solo lugar para editar textos, temas e íconos de cada gráfico.

/** Qué mide cada gráfico (ícono ⓘ junto al título). Un solo lugar para editar los textos. */
const INFO: Record<string, string> = {
  ana_graf_pruebas_presentadas: "Participaciones del año con prueba de entrada, con prueba de salida y sin cada una. Una participación es un docente en un año.",
  ana_graf_constancia_anio: "Docentes con y sin constancia en cada año. El % se calcula sobre quienes tienen el dato; un año sin ese campo muestra «sin dato».",
  ana_graf_permanencia: "Años distintos en que participó cada docente. «Consecutivos» = sin interrumpir; «continua» = 2 años o más consecutivos.",
  ana_graf_constancia_nivel: "% de participaciones con constancia, por nivel de formación (nivel del grupo asignado), en el año elegido.",
  ana_graf_constancia_cargo: "% de participaciones con constancia, por cargo, en el año elegido.",
  ana_graf_nivel_formacion: "Participaciones del año según el nivel del grupo al que se asignó a cada docente.",
  ana_graf_ied_atendidas: "Instituciones distintas (por código DANE) con al menos un docente: total de todos los años y por año.",
  ana_graf_cargo_docentes: "Docentes de todos los años; cada uno cuenta una vez, con el último cargo registrado.",
  ana_graf_rango_edad: "Docentes de todos los años según su edad actual (la del año más reciente con edad registrada). El % es sobre los docentes con edad registrada.",
  ana_graf_nivel_cargo_tabla: "Docentes de 2023 a 2026; cada uno cuenta una vez, con su último cargo (CARGO_ROL) y su último nivel cursado (nivel cursado, no certificado). B1 o más = B1, B1+, B2 y C1. Haz clic en una etiqueta para ver solo ese nivel.",
  ana_graf_nivel_ultimo: "Docentes según el último nivel que cursaron, del más bajo (PRE A1) al más alto (C1); los retirados cuentan con el nivel del curso del que se retiraron.",
};

/** Tema de cada gráfico: color de acento e ícono del título, agrupados por significado (el fondo sigue neutro) */
type Tema = "constancia" | "niveles" | "docentes" | "ied";
const TEMA: Record<string, Tema> = {
  ana_graf_constancia_anio: "constancia", ana_graf_constancia_nivel: "constancia", ana_graf_constancia_cargo: "constancia",
  ana_graf_pruebas_presentadas: "niveles", ana_graf_nivel_formacion: "niveles", ana_graf_nivel_ultimo: "niveles",
  ana_graf_nivel_cargo_tabla: "niveles",
  ana_graf_permanencia: "docentes", ana_graf_cargo_docentes: "docentes", ana_graf_rango_edad: "docentes",
  ana_graf_ied_atendidas: "ied",
};
/** Ícono propio de cada gráfico (en el círculo del color de su tema); ninguno repite el de Perfiles (personas) */
const ICONO: Record<string, React.ReactNode> = {
  // Constancia año por año: calendario con visto bueno
  ana_graf_constancia_anio: <><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4" /></>,
  // Constancia por nivel: medalla
  ana_graf_constancia_nivel: <><circle cx="12" cy="9" r="5" /><path d="m9 13.5-1.5 7.5 4.5-2.5 4.5 2.5-1.5-7.5" /></>,
  // Constancia por cargo: diploma con sello
  ana_graf_constancia_cargo: <><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M7 8h6M7 11h4" /><circle cx="16" cy="15" r="3" /><path d="m14.5 17.5-.5 3.5 2-1 2 1-.5-3.5" /></>,
  // Pruebas presentadas: portapapeles con lista
  ana_graf_pruebas_presentadas: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 10l1.5 1.5L13 9M9 16h6" /></>,
  // Nivel de formación: escalones
  ana_graf_nivel_formacion: <path d="M4 20V15h5v-5h5V5h6v15H4z" />,
  // Nivel actual: bandera de meta
  ana_graf_nivel_ultimo: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  // Nivel por cargo: tabla
  ana_graf_nivel_cargo_tabla: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 9h18M3 14.5h18M9 4v16M15 4v16" /></>,
  // Permanencia: reloj
  ana_graf_permanencia: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  // Docentes por cargo: maletín
  ana_graf_cargo_docentes: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></>,
  // Rango de edad: reloj de arena
  ana_graf_rango_edad: <path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" />,
  // IED atendidas: edificio
  ana_graf_ied_atendidas: <><path d="M3 21h18M5 21V10l7-5 7 5v11" /><path d="M10 21v-5h4v5" /></>,
};

export function Tarjeta({ nombre, titulo, nota, ancho, children }: { nombre: string; titulo: string; nota: React.ReactNode; ancho?: boolean; children: React.ReactNode }) {
  const tema = TEMA[nombre];
  return (
    <div className="mk-card" data-componente={nombre} data-tema={tema} style={ancho ? { gridColumn: "1/-1" } : undefined}>
      <h2 className="mk-titulo-info">
        {tema && ICONO[nombre] && (
          <span className="mk-titulo-icono" aria-hidden>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{ICONO[nombre]}</svg>
          </span>
        )}
        {titulo}
        {INFO[nombre] && (
          <span className="mk-info" tabIndex={0} role="note" aria-label={`Qué mide: ${INFO[nombre]}`}>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
            <span className="mk-info-texto" aria-hidden>{INFO[nombre]}</span>
          </span>
        )}
      </h2>
      <p className="mk-note">{nota}</p>
      {children}
    </div>
  );
}
