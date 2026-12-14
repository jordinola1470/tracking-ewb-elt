"use client";
// ana_graf_nivel_cargo_tabla: etiquetas por nivel (filtro) + mapa de calor por cargo. Fuente: tab_nivel_cargo.
// Todos los totales, % y órdenes vienen calculados de dbt; aquí solo se acomodan las filas y se dibujan.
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
const NIVELES_TODOS = NIVELES_CARGO.map((n) => n.nivel);
const nombreNivel = (n: string) => n.replace("_", " ");

/** Etiquetas (grupo_nivel de dbt) en su orden, con el tono de cada una */
const ETIQUETAS_NIVEL: { titulo: string; tono: Tono }[] = [
  { titulo: "PRE A1", tono: "medio" },
  { titulo: "A1", tono: "principal" },
  { titulo: "A2", tono: "mezcla" },
  { titulo: "A2+", tono: "verde-oscuro" },
  { titulo: "B1 o más", tono: "verde" },
];

type Celda = { n: number; p: number };
type FilaCargo = {
  cargo: string; orden: number; total: number; b1: Celda;
  niveles: Record<string, Celda>; grupos: Record<string, Celda & { orden: number }>;
};

/** Acomoda por cargo las filas de dbt (sin calcular nada): celdas por nivel y valores por grupo */
function acomodar(filas: NivelCargo[]) {
  const porCargo = new Map<string, FilaCargo>();
  const grupos: Record<string, Celda & { niveles: string[] }> = {};
  filas.forEach((d) => {
    const f = porCargo.get(d.cargo) ?? {
      cargo: d.cargo, orden: d.orden_cargo, total: d.docentes_cargo,
      b1: { n: d.b1_o_mas_cargo, p: d.pct_b1_o_mas_cargo }, niveles: {}, grupos: {},
    };
    f.niveles[d.nivel] = { n: d.docentes, p: d.pct_cargo };
    if (d.grupo_nivel) {
      f.grupos[d.grupo_nivel] = { n: d.docentes_grupo_cargo, p: d.pct_grupo_cargo, orden: d.orden_cargo_grupo };
      const g = grupos[d.grupo_nivel] ?? { n: d.docentes_grupo, p: d.pct_grupo, niveles: [] };
      if (!g.niveles.includes(d.nivel)) g.niveles.push(d.nivel);
      grupos[d.grupo_nivel] = g;
    }
    porCargo.set(d.cargo, f);
  });
  return { cargos: [...porCargo.values()].sort((a, b) => a.orden - b.orden), grupos };
}

/** ana_kpis_nivel · etiquetas por nivel que funcionan como filtro del mapa de calor (fuente: tab_nivel_cargo) */
function AnaKpisNivel({ grupos, elegido, elegir }: {
  grupos: Record<string, Celda>; elegido: string | null; elegir: (t: string | null) => void;
}) {
  return (
    <div className="mk-kpis mk-kpis-nivel" data-componente="ana_kpis_nivel">
      {ETIQUETAS_NIVEL.map((e) => {
        const g = grupos[e.titulo], activo = elegido === e.titulo;
        return (
          <button key={e.titulo} type="button" className={`mk-kpi-boton${activo ? " activo" : ""}${elegido && !activo ? " apagado" : ""}`}
            aria-pressed={activo} title={activo ? "Ver todos los niveles" : `Ver solo ${e.titulo}`} onClick={() => elegir(activo ? null : e.titulo)}>
            {/* % sobre TODOS los docentes (también los que no tienen nivel registrado), calculado en dbt */}
            <Kpi tono={e.tono} nombre={`ana_kpi_nivel_${e.titulo}`} icono="nivel" titulo={e.titulo} texto={entero(g?.n ?? 0)}
              pie={<span className="mk-chip">{g ? pct(g.p) : "—"} del total</span>} />
          </button>
        );
      })}
    </div>
  );
}

/** Celda del mapa de calor: verde más intenso cuanto mayor es el % de la fila (el % viene de dbt) */
const fondoCalor = (p: number) => `rgba(64, 152, 76, ${Math.min(0.9, 0.08 + p * 1.6).toFixed(2)})`;
function CeldaCalor({ celda }: { celda?: Celda }) {
  const n = celda?.n ?? 0, p = celda?.p ?? 0;
  return (
    <td style={{ textAlign: "center", background: n ? fondoCalor(p) : undefined, color: p > 0.35 ? "#fff" : "var(--color-fg)", padding: "8px 6px" }}>
      {n ? <><b>{entero(n)}</b><br /><small>{pct(p)}</small></> : "—"}
    </td>
  );
}

/** ana_graf_nivel_cargo_tabla · etiquetas por nivel + mapa de calor por cargo; al elegir una etiqueta, la tabla muestra solo ese nivel */
export function AnaGrafNivelCargoTabla({ filas }: { filas: NivelCargo[] }) {
  const { cargos, grupos } = acomodar(filas);
  const [elegido, setElegido] = useState<string | null>(null);
  const grupo = elegido ? grupos[elegido] : undefined;
  const columnas = (grupo ? grupo.niveles : NIVELES_TODOS).filter((n) => NIVELES_TODOS.includes(n) && cargos.some((c) => c.niveles[n]))
    .sort((a, b) => NIVELES_TODOS.indexOf(a) - NIVELES_TODOS.indexOf(b));
  // Con un nivel elegido, los cargos van en el orden de dbt por su % en ese nivel (los que no lo tienen, al final)
  const filasTabla = elegido
    ? [...cargos].sort((a, b) => (a.grupos[elegido]?.orden ?? Infinity) - (b.grupos[elegido]?.orden ?? Infinity) || a.orden - b.orden)
    : cargos;
  const resumen = elegido && grupo && grupo.niveles.length > 1;
  return (
    <Tarjeta nombre="ana_graf_nivel_cargo_tabla" ancho titulo="Nivel por cargo"
      nota={elegido
        ? <>Mostrando <b>{elegido}</b>: cargos ordenados por su % en ese nivel. Vuelve a hacer clic en la etiqueta para ver todos.</>
        : "Haz clic en una etiqueta para ver solo ese nivel. En la tabla, cantidad y % de cada cargo por nivel; el verde más intenso marca dónde se concentran los docentes."}>
      <AnaKpisNivel grupos={grupos} elegido={elegido} elegir={setElegido} />
      <div style={{ overflowX: "auto" }}>
        <table className="mk-table" style={{ minWidth: elegido ? 0 : 820 }}>
          <thead><tr>
            <th style={{ textAlign: "left" }}>Cargo</th>
            {columnas.map((n) => <th key={n} style={{ textAlign: "center" }}>{nombreNivel(n)}</th>)}
            {resumen && <th style={{ textAlign: "center", color: "var(--marca-verde)" }}>{elegido}</th>}
            <th style={{ textAlign: "center" }}>Total</th>
            {!elegido && <th style={{ textAlign: "center", color: "var(--marca-verde)" }}>B1 o más</th>}
          </tr></thead>
          <tbody>
            {filasTabla.map((c) => (
              <tr key={c.cargo}>
                <td style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{c.cargo}</td>
                {columnas.map((n) => <CeldaCalor key={n} celda={c.niveles[n]} />)}
                {resumen && <CeldaCalor celda={c.grupos[elegido]} />}
                <td style={{ textAlign: "center", fontWeight: 700 }}>{entero(c.total)}</td>
                {!elegido && <td style={{ textAlign: "center", fontWeight: 800, color: "var(--marca-verde)" }}>{entero(c.b1.n)}<br /><small>{pct(c.b1.p)}</small></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Tarjeta>
  );
}
