"use client";
// Tablero completo: cabecera, barra lateral y pestañas Analítica, Perfiles y Reporte.
// Solo compone: cada pestaña vive en su carpeta y el estado compartido, en sus hooks.
import Image from "next/image";
import { useMemo } from "react";
import type { DatosTablero } from "@/lib/datos";
import { useBarraLateral } from "./usar_barra_lateral";
import { useEstadoUrl, type Pestana } from "./usar_estado_url";
import { AnaPestana } from "./analitica/ana_pestana";
import { PerPestana, useBusquedaPerfiles } from "./perfiles/per_pestana";
import { RepFactSheet } from "./reporte/rep_fact_sheet";
import { RepDescargas } from "./reporte/rep_descargas";
import { BarraAvisos } from "./comunes/barra_avisos";
import { MenuPerfil } from "./comunes/menu_perfil";

// Fact sheet desactivado por ahora: sus datos deben validarse antes de volver a publicarlo.
// El código se conserva (componentes/reporte/rep_fact_sheet.tsx y modelos tab_fs_* de dbt); para mostrarlo, cambiar a true.
// Mientras tanto, la pestaña Reporte solo tiene la descarga del entregable SED (correos autorizados).
const MOSTRAR_FACT_SHEET = false;

export default function Tablero({ datos, usuario, salir, puedeDescargar }: {
  datos: DatosTablero; usuario: string; salir: () => Promise<void>; puedeDescargar: boolean;
}) {
  // Reporte se ve si el fact sheet está activo o si la cuenta puede descargar el entregable SED
  const mostrarReporte = MOSTRAR_FACT_SHEET || puedeDescargar;
  const PESTANAS: Pestana[] = mostrarReporte ? ["analitica", "perfiles", "reporte"] : ["analitica", "perfiles"];
  const anios = useMemo(() => datos.kpis.map((k) => k.anio_lectivo), [datos.kpis]);
  const { pestana, setPestana, vista, setVista, anio, setAnio, filtros, setFiltros } = useEstadoUrl(anios, mostrarReporte);
  const [contraida, alternarBarra] = useBarraLateral();
  const busqueda = useBusquedaPerfiles(datos.perfiles, filtros);

  return (
    <div className="mk">
      {/* Contenedor superior, aparte: solo el título y el perfil del usuario.
          Debajo empiezan, a la misma altura, el botón EwB y la hoja elegida */}
      <header className="mk-cabecera mk-bloque">
      <div className="mk-head">
        {/* Título en dos líneas (como la portada del fact sheet) */}
        <h1 className="mk-titulo-2l"><span>English Without</span><span>Borders</span></h1>
        {/* Como en la portada del fact sheet: | y los logos de los aliados en blanco, sin etiqueta */}
        <div className="mk-cab-aliados" data-componente="aliados">
          <span>Un programa de</span>
          <Image src="/logos/cobranding-azul-oscuro.png" alt="Alcaldía de Barranquilla y British Council" width={3114} height={396} priority />
        </div>
        {/* Menú secundario arriba a la derecha: perfil del usuario (sin cerrar sesión) */}
        <div className="mk-acciones">
        {/* Avisos (actualizado el + resumen) e información básica */}
        <BarraAvisos act={datos.actualizacion} />
        {/* Perfil: abre un menú con el correo y "Cerrar sesión" */}
        <MenuPerfil usuario={usuario} salir={salir} />
        </div>
      </div>
      </header>

      <div className={`mk-app${contraida ? " mk-app-contraida" : ""}`}>
      {/* Barra lateral vertical: marca · navegación · usuario abajo */}
      <aside className="mk-lateral">
        {/* Arriba: botón de menú (☰ abre · ← contrae), como el "navigation rail" de Material 3 */}
        <div className="mk-marca mk-bloque">
          <button type="button" className="mk-lateral-toggle" onClick={alternarBarra} aria-expanded={!contraida}
            aria-label={contraida ? "Expandir la barra lateral (Ctrl + B)" : "Contraer la barra lateral (Ctrl + B)"}
            title={contraida ? "Expandir · Ctrl + B" : "Contraer · Ctrl + B"}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              {contraida ? <path d="M4 7h16M4 12h16M4 17h16" /> : <path d="M19 12H5M11 6l-6 6 6 6" />}
            </svg>
          </button>
          {/* Logo EwB pequeño, sin burbuja (se oculta con la barra contraída) */}
          <span className="mk-marca-ewb" aria-hidden>EwB</span>
        </div>
        <nav className="mk-tabs mk-bloque" role="tablist" aria-orientation="vertical">
          {PESTANAS.map((p) => (
            <button key={p} className="mk-tab" role="tab" aria-selected={pestana === p} onClick={() => setPestana(p)}>
              {p === "analitica" && (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
              )}
              {p === "perfiles" && (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a6 6 0 0 0-4-5.6" /></svg>
              )}
              {p === "reporte" && (
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></svg>
              )}
              <span className="mk-tab-txt">{p === "analitica" ? "Analítica" : p === "perfiles" ? "Perfiles" : "Reporte"}</span>
            </button>
          ))}
        </nav>
        {/* Sello al pie de la barra vertical */}
        <small className="mk-sello">Desarrollado por TeseoDev · Medellín&nbsp;©</small>
      </aside>

      <div className="mk-contenido">
      {pestana === "analitica" && (
        <AnaPestana datos={datos} anios={anios} vista={vista} cambiarVista={setVista} anio={anio} cambiarAnio={setAnio} />
      )}

      {mostrarReporte && pestana === "reporte" && (MOSTRAR_FACT_SHEET ? <RepFactSheet fs={datos.factSheet} /> : <RepDescargas />)}

      {pestana === "perfiles" && (
        <PerPestana perfiles={datos.perfiles} historial={datos.historial} filtros={filtros} cambiarFiltros={setFiltros}
          busqueda={busqueda} puedeDescargar={puedeDescargar} />
      )}
      </div>
      </div>
    </div>
  );
}
