"use client";
// ana_graf_nivel_cargo_tabla: etiquetas por nivel (filtro) + mapa de calor por cargo. Fuente: tab_nivel_cargo.
import { useState } from "react";
import { Kpi, type Tono } from "./ana_kpis";
import { Tarjeta } from "./ana_tarjeta";
import type { NivelCargo } from "@/lib/datos";
import { entero, pct } from "../comunes/graficos";

/** Niveles en orden, de claro a oscuro (escala secuencial de la marca); los oscuros llevan el número en blanco */
export const NIVELES_CARGO: { nivel: string; color: string; claro?: boolean }[] = [
  { nivel: "PRE_A1", color: "#A9D3AF" }, { nivel: "A1", color: "#8DC495" }, { nivel: "A2", color: "#70B47A" },
  { nivel: "A2+", color: "#56A562", claro: true }, { nivel: "B1", color: "#40984C", claro: true }, { nivel: "B1+", color: "#2C7A44", claro: true },
  { nivel: "B2", color: "#1B5745", claro: true }, { nivel: "C1", color: "#0C343D", claro: true },
];
/** B1 o más: orden_nivel 5 (B1) a 8 (C1) */
const ES_B1_O_MAS = (orden: number) => orden >= 5 && orden <= 8;
type FilaCargo = { cargo: string; total: number; b1: number; niveles: Record<string, number> };

/** Reagrupa por cargo las filas ya calculadas por dbt para el último año de corte (todo el programa) */
function agruparPorCargo(filas: NivelCargo[]) {
  const corte = Math.max(...filas.map((d) => d.anio_corte));
  const porCargo = new Map<string, FilaCargo>();
  filas.filter((d) => d.anio_corte === corte).forEach((d) => {
    const f = porCargo.get(d.cargo) ?? { cargo: d.cargo, total: 0, b1: 0, niveles: {} };
    f.total += d.docentes; f.niveles[d.nivel] = (f.niveles[d.nivel] ?? 0) + d.docentes;
    if (ES_B1_O_MAS(d.orden_nivel)) f.b1 += d.docentes;
    porCargo.set(d.cargo, f);
  });
  return { cargos: [...porCargo.values()].sort((a, b) => b.total - a.total) };
}
const nombreNivel = (n: string) => n.replace("_", " ");
const NIVELES_TODOS = NIVELES_CARGO.map((n) => n.nivel);

/** Etiquetas por nivel (mismo formato que las de «Por año»): PRE A1, A1, A2, A2+ y B1 o más */
const ETIQUETAS_NIVEL: { titulo: string; niveles: string[]; tono: Tono }[] = [
  { titulo: "PRE A1", niveles: ["PRE_A1"], tono: "medio" },
  { titulo: "A1", niveles: ["A1"], tono: "principal" },
  { titulo: "A2", niveles: ["A2"], tono: "mezcla" },
  { titulo: "A2+", niveles: ["A2+"], tono: "verde-oscuro" },
  { titulo: "B1 o más", niveles: ["B1", "B1+", "B2", "C1"], tono: "verde" },
];

/** ana_kpis_nivel · etiquetas por nivel que funcionan como filtro del mapa de calor (fuente: tab_nivel_cargo) */
function AnaKpisNivel({ cargos, elegido, elegir }: { cargos: FilaCargo[]; elegido: string | null; elegir: (t: string | null) => void }) {
  const suma = (niveles: string[]) => cargos.reduce((s, c) => s + niveles.reduce((t, n) => t + (c.niveles[n] ?? 0), 0), 0);
  // % sobre TODOS los docentes (incluidos los que no tienen nivel registrado, aunque no tengan etiqueta propia)
  const todos = cargos.reduce((s, c) => s + c.total, 0);
  return (
    <div className="mk-kpis mk-kpis-nivel" data-componente="ana_kpis_nivel">
      {ETIQUETAS_NIVEL.map((e) => {
        const n = suma(e.niveles), activo = elegido === e.titulo;
        return (
          <button key={e.titulo} type="button" className={`mk-kpi-boton${activo ? " activo" : ""}${elegido && !activo ? " apagado" : ""}`}
            aria-pressed={activo} title={activo ? "Ver todos los niveles" : `Ver solo ${e.titulo}`} onClick={() => elegir(activo ? null : e.titulo)}>
            <Kpi tono={e.tono} nombre={`ana_kpi_nivel_${e.titulo}`} icono="nivel" titulo={e.titulo} texto={entero(n)}
              pie={<span className="mk-chip">{todos ? pct(n / todos) : "—"} del total</span>} />
          </button>
        );
      })}
    </div>
  );
}

/** Celda del mapa de calor: verde más intenso cuanto mayor es el % de la fila */
const fondoCalor = (p: number) => `rgba(64, 152, 76, ${Math.min(0.9, 0.08 + p * 1.6).toFixed(2)})`;
function CeldaCalor({ n, t }: { n: number; t: number }) {
  const p = t ? n / t : 0;
  return (
    <td style={{ textAlign: "center", background: n ? fondoCalor(p) : undefined, color: p > 0.35 ? "#fff" : "var(--color-fg)", padding: "8px 6px" }}>
      {n ? <><b>{entero(n)}</b><br /><small>{pct(p)}</small></> : "—"}
    </td>
  );
}

/** ana_graf_nivel_cargo_tabla · etiquetas por nivel + mapa de calor por cargo; al elegir una etiqueta, la tabla muestra solo ese nivel */
export function AnaGrafNivelCargoTabla({ filas }: { filas: NivelCargo[] }) {
  const { cargos } = agruparPorCargo(filas);
  const [elegido, setElegido] = useState<string | null>(null);
  const etiqueta = ETIQUETAS_NIVEL.find((e) => e.titulo === elegido);
  const enNivel = (c: FilaCargo) => (etiqueta ? etiqueta.niveles.reduce((t, n) => t + (c.niveles[n] ?? 0), 0) : 0);
  const columnas = (etiqueta ? etiqueta.niveles : NIVELES_TODOS).filter((n) => cargos.some((c) => c.niveles[n]));
  // Con un nivel elegido, los cargos se ordenan por su % en ese nivel (de mayor a menor)
  const filasTabla = etiqueta ? [...cargos].sort((a, b) => enNivel(b) / b.total - enNivel(a) / a.total) : cargos;
  const resumen = etiqueta && etiqueta.niveles.length > 1;
  return (
    <Tarjeta nombre="ana_graf_nivel_cargo_tabla" ancho titulo="Nivel por cargo"
      nota={etiqueta
        ? <>Mostrando <b>{etiqueta.titulo}</b>: cargos ordenados por su % en ese nivel. Vuelve a hacer clic en la etiqueta para ver todos.</>
        : "Haz clic en una etiqueta para ver solo ese nivel. En la tabla, cantidad y % de cada cargo por nivel; el verde más intenso marca dónde se concentran los docentes."}>
      <AnaKpisNivel cargos={cargos} elegido={elegido} elegir={setElegido} />
      <div style={{ overflowX: "auto" }}>
        <table className="mk-table" style={{ minWidth: etiqueta ? 0 : 820 }}>
          <thead><tr>
            <th style={{ textAlign: "left" }}>Cargo</th>
            {columnas.map((n) => <th key={n} style={{ textAlign: "center" }}>{nombreNivel(n)}</th>)}
            {resumen && <th style={{ textAlign: "center", color: "var(--marca-verde)" }}>{etiqueta.titulo}</th>}
            <th style={{ textAlign: "center" }}>Total</th>
            {!etiqueta && <th style={{ textAlign: "center", color: "var(--marca-verde)" }}>B1 o más</th>}
          </tr></thead>
          <tbody>
            {filasTabla.map((c) => (
              <tr key={c.cargo}>
                <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{c.cargo}</td>
                {columnas.map((n) => <CeldaCalor key={n} n={c.niveles[n] ?? 0} t={c.total} />)}
                {resumen && <CeldaCalor n={enNivel(c)} t={c.total} />}
                <td style={{ textAlign: "center", fontWeight: 700 }}>{entero(c.total)}</td>
                {!etiqueta && <td style={{ textAlign: "center", fontWeight: 800, color: "var(--marca-verde)" }}>{entero(c.b1)}<br /><small>{pct(c.b1 / c.total)}</small></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Tarjeta>
  );
}
