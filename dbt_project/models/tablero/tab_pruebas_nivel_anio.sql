-- Tablero · una fila por año lectivo y nivel de formación (nivel_estandar = nivel del grupo asignado).
-- Participación = un docente en un año (int_fs_docente_anio: sin duplicados).
-- Componentes: ana_graf_constancia_nivel, ana_graf_nivel_formacion
select
    anio_lectivo,
    coalesce(nivel_estandar, 'Sin dato')                                      as nivel_formacion,
    {{ orden_nivel('nivel_estandar') }}                                       as orden_nivel,
    count(*)                                                                  as matriculados,
    -- % sobre TODAS las participaciones del año (también las de nivel sin dato)
    round(count(*)::numeric / sum(count(*)) over (partition by anio_lectivo), 4) as pct_matriculados,
    count(*) filter (where tiene_entrada and tiene_salida)                    as con_entrada_salida,
    count(*) filter (where tiene_entrada and not tiene_salida)                as solo_entrada,
    count(*) filter (where not tiene_entrada)                                 as sin_entrada,
    round((count(*) filter (where tiene_entrada and tiene_salida))::numeric / count(*), 4) as pct_entrada_salida,
    round(avg(constancia)::numeric, 4)                                        as pct_constancia
from {{ ref('int_fs_docente_anio') }}
group by anio_lectivo, nivel_estandar
