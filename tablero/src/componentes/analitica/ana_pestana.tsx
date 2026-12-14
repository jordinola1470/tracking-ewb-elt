"use client";
// Pestaña Analítica: subcategorías Histórico y Por año. Solo filtra por año filas ya calculadas por dbt (sin cálculos).
import { useMemo } from "react";
import type { DatosTablero } from "@/lib/datos";
import type { VistaAnalitica } from "../usar_estado_url";
import { AnaFiltroAnio, AnaTextoResumen } from "./ana_encabezado";
import { AnaKpis } from "./ana_kpis";
import {
  AnaGrafConstanciaAnio, AnaGrafConstanciaCargo, AnaGrafConstanciaNivel, AnaGrafCargoDocentes, AnaGrafRangoEdad,
  AnaGrafIedAtendidas, AnaGrafNivelFormacion, AnaGrafNivelUltimo, AnaGrafPermanencia, AnaGrafPruebasPresentadas,
} from "./ana_graficos";
import { AnaGrafNivelCargoTabla } from "./ana_nivel_cargo";

export function AnaPestana({ datos, anios, vista, cambiarVista, anio, cambiarAnio }: {
  datos: DatosTablero; anios: number[];
  vista: VistaAnalitica; cambiarVista: (v: VistaAnalitica) => void;
  anio: number; cambiarAnio: (a: number) => void;
}) {
  const kpi = datos.kpis.find((k) => k.anio_lectivo === anio);
  const nivelesAnio = useMemo(() => datos.niveles.filter((n) => n.anio_lectivo === anio), [datos.niveles, anio]);
  const cargosAnio = useMemo(() => datos.cargos.filter((c) => c.anio_lectivo === anio), [datos.cargos, anio]);
  return (
    <>
      {/* Arriba de la hoja Analítica: resumen del año y subcategorías Histórico / Por año */}
      <div className="mk-hoja-cab mk-bloque">
        <div className="mk-subbarra">
          <nav className="mk-subtabs" role="tablist" aria-label="Vista de analítica">
            {(["historico", "por_anio"] as VistaAnalitica[]).map((v) => (
              <button key={v} className="mk-subtab" role="tab" aria-selected={vista === v} onClick={() => cambiarVista(v)}>
                {v === "historico" ? "Histórico" : "Por año"}
              </button>
            ))}
          </nav>
          {vista === "por_anio" && <AnaFiltroAnio anios={anios} valor={anio} cambiar={cambiarAnio} />}
        </div>
        {/* El resumen es del año elegido: solo en "Por año", debajo de los botones y en letra pequeña */}
        {vista === "por_anio" && <AnaTextoResumen kpi={kpi} />}
      </div>
      {vista === "historico" && (
        <section className="mk-panel" data-seccion="historico">
          <div className="mk-grid mk-grid-2">
            <AnaGrafConstanciaAnio kpis={datos.kpis} />
            <AnaGrafPermanencia permanencia={datos.permanencia} totales={datos.totales} />
            <AnaGrafIedAtendidas totales={datos.totales} kpis={datos.kpis} />
            <AnaGrafCargoDocentes cargos={datos.cargoDocentes} totales={datos.totales} />
            <AnaGrafRangoEdad rangos={datos.rangoEdad} />
            <AnaGrafNivelUltimo niveles={datos.nivelUltimo} totales={datos.totales} />
            <AnaGrafNivelCargoTabla filas={datos.nivelCargo} />
          </div>
        </section>
      )}

      {vista === "por_anio" && (
        <>
          <section className="mk-panel" data-seccion="por_anio_kpis">
            <AnaKpis kpi={kpi} />
          </section>
          {/* Intercambio: nivel de formación arriba (ancho) y pruebas presentadas abajo */}
          <section className="mk-panel" data-seccion="por_anio_nivel">
            <AnaGrafNivelFormacion niveles={nivelesAnio} />
          </section>
          <section className="mk-panel" data-seccion="por_anio_graficos">
            <div className="mk-grid mk-grid-3">
              <AnaGrafConstanciaNivel niveles={nivelesAnio} />
              <AnaGrafConstanciaCargo cargos={cargosAnio} />
              <AnaGrafPruebasPresentadas kpi={kpi} />
            </div>
          </section>
        </>
      )}
    </>
  );
}
