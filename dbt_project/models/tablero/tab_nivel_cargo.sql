-- Tablero · «Nivel por cargo»: una fila por cargo y último nivel cursado (todos los años, corte actual).
-- Cada docente cuenta una vez, con su último nivel cursado (misma regla que tab_nivel_ultimo) y su último cargo.
-- Todo el cálculo del gráfico está aquí; el tablero solo lo dibuja:
--   · celda: docentes y % sobre el total del cargo
--   · cargo: total, «B1 o más» (B1, B1+, B2 y C1) y orden (de más a menos docentes)
--   · grupo de nivel (etiquetas PRE A1, A1, A2, A2+ y B1 o más): docentes y % sobre TODOS los docentes,
--     y por cargo: docentes, % sobre el cargo y orden de los cargos por ese %
-- Componentes: ana_kpis_nivel, ana_graf_nivel_cargo_tabla
with docente as (
    select
        docente_id,
        (array_agg(nivel_estandar order by anio_lectivo desc, es_retirado asc)
            filter (where nivel_estandar is not null and nivel_estandar <> '-'))[1] as nivel,
        (array_agg(cargo_estandar order by anio_lectivo desc)  -- cargo: CARGO_ROL (categorías SED)
            filter (where cargo_estandar is not null))[1]                              as cargo
    from {{ ref('consolidado_historico') }}
    where docente_id is not null
    group by docente_id
),

base as (
    select
        coalesce(cargo, 'Sin dato')                       as cargo,
        coalesce(nivel, 'Sin nivel registrado')           as nivel,
        case
            when nivel = 'PRE_A1' then 'PRE A1'
            when nivel in ('A1', 'A2', 'A2+') then nivel
            when nivel in ('B1', 'B1+', 'B2', 'C1') then 'B1 o más'
        end                                               as grupo_nivel
    from docente
),

celdas as (
    select cargo, nivel, grupo_nivel, count(*) as docentes
    from base
    group by cargo, nivel, grupo_nivel
),

calculos as (
    select
        *,
        sum(docentes) over (partition by cargo)                                          as docentes_cargo,
        coalesce(sum(docentes) filter (where grupo_nivel = 'B1 o más') over (partition by cargo), 0) as b1_o_mas_cargo,
        sum(docentes) over (partition by cargo, grupo_nivel)                             as docentes_grupo_cargo,
        sum(docentes) over (partition by grupo_nivel)                                    as docentes_grupo,
        sum(docentes) over ()                                                            as docentes_total
    from celdas
)

select
    cargo,
    nivel,
    {{ orden_nivel('nivel') }}                                                as orden_nivel,
    grupo_nivel,
    docentes,
    round(docentes::numeric / docentes_cargo, 4)                              as pct_cargo,
    docentes_cargo,
    b1_o_mas_cargo,
    round(b1_o_mas_cargo::numeric / docentes_cargo, 4)                        as pct_b1_o_mas_cargo,
    dense_rank() over (order by docentes_cargo desc, cargo)                   as orden_cargo,
    docentes_grupo_cargo,
    round(docentes_grupo_cargo::numeric / docentes_cargo, 4)                  as pct_grupo_cargo,
    dense_rank() over (partition by grupo_nivel order by docentes_grupo_cargo::numeric / docentes_cargo desc, cargo) as orden_cargo_grupo,
    docentes_grupo,
    round(docentes_grupo::numeric / docentes_total, 4)                        as pct_grupo
from calculos
