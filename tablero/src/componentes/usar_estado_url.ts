// Estado en el enlace (URL): pestaña, vista, año y filtros de Perfiles.
// Así se puede compartir lo que se ve y recargar sin perderlo; "atrás" vuelve a la vista anterior.
// No se guardan el docente elegido ni la búsqueda (pueden contener datos personales).
import { useEffect, useRef, useState } from "react";
import { FILTROS_VACIOS, type FiltrosPerfil } from "./perfiles/per_componentes";

export type Pestana = "analitica" | "perfiles" | "reporte";
export type VistaAnalitica = "historico" | "por_anio";

export function useEstadoUrl(anios: number[], mostrarReporte: boolean) {
  const [pestana, setPestana] = useState<Pestana>("analitica");
  const [vista, setVista] = useState<VistaAnalitica>("historico");
  const [anio, setAnio] = useState<number>(anios[anios.length - 1]);
  const [filtros, setFiltros] = useState<FiltrosPerfil>(FILTROS_VACIOS);

  const navegacion = useRef<string | null>(null);
  const [enlaceLeido, setEnlaceLeido] = useState(false);
  // Leer el enlace (al cargar y con "atrás" / "adelante")
  useEffect(() => {
    const aplicar = () => {
      const q = new URLSearchParams(window.location.search);
      const pe = q.get("pestana"), vi = q.get("vista"), an = Number(q.get("anio"));
      const p: Pestana = pe === "perfiles" || (mostrarReporte && pe === "reporte") ? pe : "analitica";
      const v: VistaAnalitica = vi === "por_anio" ? "por_anio" : "historico";
      navegacion.current = `${p}|${v}`;
      setPestana(p);
      setVista(v);
      if (anios.includes(an)) setAnio(an);
      setFiltros({ nivel: q.get("nivel") ?? "", cargo: q.get("cargo") ?? "", ied: q.get("ied") ?? "", permanencia: q.get("permanencia") ?? "", constancia: q.get("constancia") ?? "" });
      setEnlaceLeido(true);
    };
    aplicar();
    window.addEventListener("popstate", aplicar);
    return () => window.removeEventListener("popstate", aplicar);
  }, [anios, mostrarReporte]);
  // Escribir el enlace
  useEffect(() => {
    if (!enlaceLeido) return; // primero se aplica lo que dice el enlace; recién entonces se escribe
    const q = new URLSearchParams();
    if (pestana !== "analitica") q.set("pestana", pestana);
    if (pestana === "analitica" && vista === "por_anio") { q.set("vista", vista); q.set("anio", String(anio)); }
    if (pestana === "perfiles") (Object.entries(filtros) as [string, string][]).forEach(([k, v]) => { if (v) q.set(k, v); });
    const url = `${window.location.pathname}${q.toString() ? `?${q}` : ""}`;
    const nav = `${pestana}|${vista}`;
    if (nav !== navegacion.current) { window.history.pushState(null, "", url); navegacion.current = nav; }
    else window.history.replaceState(null, "", url);
  }, [enlaceLeido, pestana, vista, anio, filtros]);

  return { pestana, setPestana, vista, setVista, anio, setAnio, filtros, setFiltros };
}
