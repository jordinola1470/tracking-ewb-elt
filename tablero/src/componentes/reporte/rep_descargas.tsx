"use client";
// Pestaña Reporte (mientras el fact sheet está desactivado): descarga del entregable SED, un botón por formato.
// Fuente: public.sed_entregable_ancho y public.sed_entregable_largo (Diamond). Solo para correos autorizados.
import { BotonDescarga } from "../comunes/boton_descarga";

/** Cada formato con una descripción breve para que se entienda la diferencia antes de descargar */
const FORMATOS = [
  {
    formato: "ancho", titulo: "Formato ancho",
    descripcion: "Una fila por docente (2023-2026). Trae sus datos más recientes, la primera prueba de entrada, la última de salida y, por cada año, el nivel cursado, el estado y el puntaje de salida. Útil para ver la trayectoria completa de cada docente.",
  },
  {
    formato: "largo", titulo: "Formato largo",
    descripcion: "Una fila por participación (un docente en un año). Cada fila trae los datos de ese año, así que un docente aparece una vez por cada año en que participó (en 2026, una vez por programa). Útil para filtrar o comparar por año.",
  },
] as const;

export function RepDescargas() {
  return (
    <section className="mk-panel" data-seccion="reporte_descargas">
      <div className="mk-grid mk-grid-2">
        {FORMATOS.map((f) => (
          <div key={f.formato} className="mk-card" data-componente={`rep_descarga_sed_${f.formato}`}>
            <h2>Entregable SED · {f.titulo}</h2>
            <p className="mk-note">{f.descripcion}</p>
            <BotonDescarga nombre={`rep_boton_sed_${f.formato}`} texto={`Descargar ${f.titulo.toLowerCase()}`} cuerpo={() => ({ tipo: "sed", formato: f.formato })} />
          </div>
        ))}
      </div>
    </section>
  );
}
