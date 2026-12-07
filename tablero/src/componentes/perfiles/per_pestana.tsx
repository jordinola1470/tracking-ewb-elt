"use client";
// Pestaña Perfiles: búsqueda, filtros, tabla de docentes y ficha del docente elegido.
import { useMemo, useState } from "react";
import type { Historial, Perfil } from "@/lib/datos";
import { PerBuscador, PerFichaDocente, PerFiltros, PerTablaDocentes, type FiltrosPerfil } from "./per_componentes";

/** Búsqueda y docente elegido. Se usa en Tablero para que no se pierdan al cambiar de pestaña.
 *  Sin cálculos: solo se comparan los valores que ya trae tab_perfiles */
export function useBusquedaPerfiles(perfiles: Perfil[], filtros: FiltrosPerfil) {
  const [busqueda, setBusqueda] = useState("");
  const [busquedaDoc, setBusquedaDoc] = useState("");
  const [seleccionado, setSeleccionado] = useState<string | undefined>(perfiles[0]?.docente_id);
  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const doc = busquedaDoc.replace(/\D/g, "");  // N° Documento: solo dígitos (ignora puntos y espacios)
    return perfiles.filter((p) =>
      (!q || `${p.docente_nombre ?? ""} ${p.colegio ?? ""}`.toLowerCase().includes(q)) &&
      (!doc || p.docente_id.replace(/\D/g, "").includes(doc)) &&
      (!filtros.nivel || (p.ultimo_nivel_formacion ?? "Sin dato") === filtros.nivel) &&
      (!filtros.cargo || (p.cargo ?? "Sin dato") === filtros.cargo) &&
      (!filtros.ied || (p.colegio ?? "Sin dato") === filtros.ied) &&
      (!filtros.permanencia || p.permanencia === filtros.permanencia) &&
      (!filtros.constancia || p.constancia === filtros.constancia));
  }, [perfiles, busqueda, busquedaDoc, filtros]);
  return { busqueda, setBusqueda, busquedaDoc, setBusquedaDoc, seleccionado, setSeleccionado, filtrados };
}

export function PerPestana({ perfiles, historial, filtros, cambiarFiltros, busqueda, puedeDescargar }: {
  perfiles: Perfil[]; historial: Historial[]; filtros: FiltrosPerfil; cambiarFiltros: (f: FiltrosPerfil) => void;
  busqueda: ReturnType<typeof useBusquedaPerfiles>; puedeDescargar: boolean;
}) {
  const { seleccionado, filtrados } = busqueda;
  const perfil = perfiles.find((p) => p.docente_id === seleccionado);
  const historialDocente = useMemo(() => historial.filter((h) => h.docente_id === seleccionado), [historial, seleccionado]);
  return (
    <section className="mk-panel">
      <div className="mk-perf">
        <div className="mk-card">
          <h2>Docentes</h2>
          <p className="mk-note">Busca por nombre, colegio o N° Documento y selecciona una fila para ver su ficha.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <PerBuscador texto={busqueda.busqueda} cambiar={busqueda.setBusqueda} />
            <PerBuscador texto={busqueda.busquedaDoc} cambiar={busqueda.setBusquedaDoc} placeholder="Buscar por N° Documento…" nombre="per_buscador_documento" />
          </div>
          <PerFiltros perfiles={perfiles} filtros={filtros} cambiar={cambiarFiltros} total={filtrados.length}
            descarga={puedeDescargar ? () => ({ tipo: "perfiles", ids: filtrados.map((p) => p.docente_id) }) : undefined} />
          <PerTablaDocentes filas={filtrados} seleccionado={seleccionado} elegir={busqueda.setSeleccionado} />
        </div>
        <div className="mk-card">
          <h2>Ficha del docente</h2>
          <PerFichaDocente perfil={perfil} historial={historialDocente} puedeDescargar={puedeDescargar} />
        </div>
      </div>
    </section>
  );
}
