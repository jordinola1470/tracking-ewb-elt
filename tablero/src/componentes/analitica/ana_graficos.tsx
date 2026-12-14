// Gráficos de la vista Analítica. Cada uno indica su fuente (tabla dbt).
import type { CargoAnio, CargoDocentes, RangoEdad, KpiAnio, NivelAnio, NivelUltimo, Permanencia, Totales } from "@/lib/datos";
import { pctEje, BarrasHorizontales, BarrasVerticales, BarrasVerticalesApiladas, COLORES, COLORES_SERIE, Dona, RAYADO_PRINCIPAL, RAYADO_VERDE, entero, pct } from "../comunes/graficos";
import { Tarjeta } from "./ana_tarjeta";
import { NIVELES_CARGO } from "./ana_nivel_cargo";

/** Categorías del gráfico de pruebas: solo reacomoda los conteos que ya calculó dbt (sin cálculos) */
type FilaPrueba = { categoria: string; valor: number; sin: boolean };
const ESTILO_PRUEBA = (d: FilaPrueba) => (d.sin ? { rayado: RAYADO_PRINCIPAL } : { color: d.categoria === "Salida" ? COLORES[1] : COLORES[0] });

/** ana_graf_pruebas_presentadas · fuente: tab_kpis_anio (del año) */
export function AnaGrafPruebasPresentadas({ kpi }: { kpi?: KpiAnio }) {
  const filas: FilaPrueba[] = kpi ? [
    { categoria: "Entrada", valor: kpi.con_entrada, sin: false },
    { categoria: "Salida", valor: kpi.con_salida, sin: false },
    { categoria: "Sin prueba de entrada", valor: kpi.sin_entrada, sin: true },
    { categoria: "Sin prueba de salida", valor: kpi.sin_salida, sin: true },
  ] : [];
  return (
    <Tarjeta nombre="ana_graf_pruebas_presentadas" titulo="Pruebas presentadas" nota="Participaciones del año según la prueba presentada.">
      <BarrasHorizontales filas={filas} categoria={(d) => d.categoria} valor={(d) => d.valor} formato={entero} estilo={ESTILO_PRUEBA}
        etiqueta="Participaciones del año con y sin prueba de entrada y de salida" />
    </Tarjeta>
  );
}

/** ana_graf_constancia_anio · fuente: tab_kpis_anio (todos los años) */
export function AnaGrafConstanciaAnio({ kpis }: { kpis: KpiAnio[] }) {
  return (
    <Tarjeta nombre="ana_graf_constancia_anio" titulo="Constancia, año por año" nota="Cada año se mide por separado; no se acumula. Arriba, el % con constancia.">
      <div className="mk-legend">
        <span><i style={{ background: COLORES[0] }} />Con constancia</span>
        <span><i className="mk-rayado-verde" />Sin constancia</span>
      </div>
      <BarrasVerticalesApiladas filas={kpis} categoria={(d) => String(d.anio_lectivo)}
        etiquetaArriba={(d) => (d.pct_constancia == null ? "sin dato" : pct(d.pct_constancia))}
        etiqueta="Docentes con y sin constancia en cada año"
        tramos={[
          { valor: (d) => d.con_constancia ?? 0, nombre: "Con constancia", color: COLORES[0] },
          { valor: (d) => d.sin_constancia ?? 0, nombre: "Sin constancia", rayado: RAYADO_VERDE },
        ]} />
    </Tarjeta>
  );
}

/** ana_graf_permanencia · fuente: tab_permanencia (grupos y %) y tab_totales (docentes y continuos) */
export function AnaGrafPermanencia({ permanencia, totales }: { permanencia: Permanencia[]; totales: Totales | null }) {
  const total = totales?.docentes_total ?? 0, continuos = totales?.docentes_continuos ?? 0;
  return (
    <Tarjeta nombre="ana_graf_permanencia" titulo="Permanencia de los docentes"
      nota="Cuántos años ha participado cada docente. «Continua»: dos años o más sin interrupción.">
      <div className="mk-progreso" role="img" aria-label={`${continuos} de ${total} docentes en forma continua`}>
        <div className="mk-progreso-relleno" style={{ width: `${(totales?.pct_continuos ?? 0) * 100}%` }} />
      </div>
      <div className="mk-progreso-l">
        <span><b>{entero(continuos)}</b> en forma continua</span>
        <span>de <b>{entero(total)}</b> docentes</span>
      </div>
      <div className="mk-dona-fila">
        <Dona filas={permanencia} categoria={(d) => d.permanencia} valor={(d) => d.docentes}
          centro={entero(total)} subcentro="docentes" etiqueta="Docentes según los años en que participaron" />
        <ul className="mk-lista mk-lista-tabla">
          <li className="mk-lista-cab" aria-hidden><i /><span>Permanencia</span><span>Docentes</span><span>%</span></li>
          {permanencia.map((d, i) => (
            <li key={d.permanencia}>
              <i style={{ background: COLORES_SERIE[i % COLORES_SERIE.length] }} />
              <span className="mk-lista-nombre">{d.permanencia}</span>
              <span className="mk-lista-num">{entero(d.docentes)}</span>
              <b className="mk-lista-num">{pct(d.pct_docentes)}</b>
            </li>
          ))}
        </ul>
      </div>
    </Tarjeta>
  );
}

/** ana_graf_constancia_nivel · fuente: tab_pruebas_nivel_anio (del año) */
export function AnaGrafConstanciaNivel({ niveles }: { niveles: NivelAnio[] }) {
  return (
    <Tarjeta nombre="ana_graf_constancia_nivel" titulo="% con constancia por nivel de formación" nota="Del año elegido.">
      <BarrasHorizontales filas={niveles} categoria={(d) => d.nivel_formacion} valor={(d) => d.pct_constancia} formato={pct} max={1}
        etiqueta="Porcentaje con constancia por nivel de formación" />
    </Tarjeta>
  );
}

/** ana_graf_constancia_cargo · fuente: tab_constancia_cargo_anio (del año) */
export function AnaGrafConstanciaCargo({ cargos }: { cargos: CargoAnio[] }) {
  return (
    <Tarjeta nombre="ana_graf_constancia_cargo" titulo="% con constancia por cargo" nota="Del año elegido.">
      <BarrasHorizontales filas={cargos} categoria={(d) => d.cargo} valor={(d) => d.pct_constancia} formato={pct} max={1} color={COLORES[1]}
        etiqueta="Porcentaje con constancia por cargo" />
    </Tarjeta>
  );
}

/** ana_graf_nivel_formacion · fuente: tab_pruebas_nivel_anio (del año) */
export function AnaGrafNivelFormacion({ niveles }: { niveles: NivelAnio[] }) {
  // Mismo diseño que «Nivel actual»: PRE A1 arriba, color incremental, % junto a la barra y total a la derecha.
  // Solo se dibujan los niveles válidos (PRE A1 a C1); el % (dbt) es sobre TODAS las participaciones del año
  const filas = niveles.filter((d) => d.orden_nivel <= 8)
    .map((d) => ({ nivel: d.nivel_formacion, n: d.matriculados, pct: d.pct_matriculados }));
  return (
    <Tarjeta nombre="ana_graf_nivel_formacion" ancho titulo="Nivel de formación de los docentes"
      nota="Participaciones del año por nivel del grupo asignado, de arriba (más bajo) hacia abajo (más alto). Junto a cada barra, el % del año; a la derecha, el total.">
      <BarrasHorizontales filas={filas} categoria={(d) => d.nivel.replace("_", " ")} valor={(d) => d.pct} formato={pct} formatoEje={pctEje}
        estilo={(d) => ({ color: NIVELES_CARGO.find((n) => n.nivel === d.nivel)?.color ?? COLORES[0] })}
        etiquetaBarra={(d) => pct(d.pct)} etiquetaValor={(d) => entero(d.n)} ejes encabezadoValor="Total"
        etiqueta="Participaciones por nivel de formación, de PRE A1 a C1" />
    </Tarjeta>
  );
}

/** ana_graf_ied_atendidas · fuente: tab_totales (total) y tab_kpis_anio (por año) */
export function AnaGrafIedAtendidas({ totales, kpis }: { totales: Totales | null; kpis: KpiAnio[] }) {
  return (
    <Tarjeta nombre="ana_graf_ied_atendidas" titulo="IED atendidas" nota="Instituciones distintas con docentes en el programa: total de todos los años y cada año.">
      <div className="mk-total-grande"><b>{totales ? entero(totales.ied_total) : "—"}</b><span>IED en total</span></div>
      <BarrasVerticales filas={kpis} categoria={(d) => String(d.anio_lectivo)} valor={(d) => d.ied_unicas} formato={entero}
        etiqueta="IED atendidas en cada año" />
    </Tarjeta>
  );
}

/** ana_graf_cargo_docentes · fuente: tab_cargo_docentes (último cargo de cada docente) y tab_totales (total) */
export function AnaGrafCargoDocentes({ cargos, totales }: { cargos: CargoDocentes[]; totales: Totales | null }) {
  const total = totales?.docentes_total ?? 0;
  return (
    <Tarjeta nombre="ana_graf_cargo_docentes" titulo="Docentes por cargo" nota="Todos los años. Cada docente cuenta una vez, con su último cargo registrado.">
      <div className="mk-total-grande"><b>{entero(total)}</b><span>docentes</span></div>
      <BarrasHorizontales filas={cargos} categoria={(d) => d.cargo} valor={(d) => d.docentes} formato={entero} color={COLORES[1]}
        etiqueta="Docentes por cargo (último cargo registrado)" />
    </Tarjeta>
  );
}

/** ana_graf_rango_edad · fuente: tab_rango_edad (rango de edad actual de cada docente con edad registrada) */
export function AnaGrafRangoEdad({ rangos }: { rangos: RangoEdad[] }) {
  return (
    <Tarjeta nombre="ana_graf_rango_edad" titulo="Docentes por rango de edad" nota="Todos los años. Cada docente cuenta una vez, con su edad actual; solo docentes con edad registrada.">
      {/* Mismo formato que «Permanencia»: dona con el total al centro y lista con cantidad y % (todo de dbt) */}
      <div className="mk-dona-fila mk-dona-fila-centrada">
        <Dona tamano={240} filas={rangos} categoria={(d) => d.rango_edad} valor={(d) => d.docentes}
          centro={entero(rangos[0]?.docentes_con_edad ?? 0)} subcentro="docentes" etiqueta="Docentes por rango de edad actual" />
        <ul className="mk-lista mk-lista-tabla">
          <li className="mk-lista-cab" aria-hidden><i /><span>Rango de edad</span><span>Docentes</span><span>%</span></li>
          {rangos.map((d, i) => (
            <li key={d.rango_edad}>
              <i style={{ background: COLORES_SERIE[i % COLORES_SERIE.length] }} />
              <span className="mk-lista-nombre">{d.rango_edad}</span>
              <span className="mk-lista-num">{entero(d.docentes)}</span>
              <b className="mk-lista-num">{pct(d.pct_docentes)}</b>
            </li>
          ))}
        </ul>
      </div>
    </Tarjeta>
  );
}

/** Color incremental por nivel: más intenso cuanto más alto (C1 el más oscuro) */
const ESTILO_NIVEL_ULTIMO = (d: NivelUltimo) => ({ color: NIVELES_CARGO.find((n) => n.nivel === d.nivel)?.color ?? COLORES[0] });
const PCT_NIVEL_ULTIMO = (d: NivelUltimo) => pct(d.pct_docentes);
const CANTIDAD_NIVEL_ULTIMO = (d: NivelUltimo) => entero(d.docentes);

/** ana_graf_nivel_ultimo · fuente: tab_nivel_ultimo (último nivel cursado de cada docente) y tab_totales (total) */
export function AnaGrafNivelUltimo({ niveles, totales }: { niveles: NivelUltimo[]; totales: Totales | null }) {
  const total = totales?.docentes_total ?? 0;
  // PRE A1 arriba y C1 abajo (dbt los entrega de menor a mayor). Se dibujan solo los niveles válidos, pero el total
  // y los % incluyen a todos los docentes (también los que no tienen nivel registrado)
  const filas = niveles.filter((d) => d.orden_nivel <= 8);
  return (
    <Tarjeta nombre="ana_graf_nivel_ultimo" titulo="Nivel actual de los docentes"
      nota={`Cada docente con su último nivel cursado, de arriba (más bajo) hacia abajo (más alto); el color se intensifica con el nivel. Junto a cada barra, el % del total; a la derecha, el total de docentes.`}>
      <div className="mk-total-grande"><b>{entero(total)}</b><span>docentes en total</span></div>
      <BarrasHorizontales filas={filas} categoria={(d) => d.nivel.replace("_", " ")} valor={(d) => d.pct_docentes} formato={pct} formatoEje={pctEje}
        estilo={ESTILO_NIVEL_ULTIMO} etiquetaBarra={PCT_NIVEL_ULTIMO} etiquetaValor={CANTIDAD_NIVEL_ULTIMO} ejes encabezadoValor="Total"
        etiqueta="Docentes según su último nivel cursado, de PRE A1 a C1" />
    </Tarjeta>
  );
}
