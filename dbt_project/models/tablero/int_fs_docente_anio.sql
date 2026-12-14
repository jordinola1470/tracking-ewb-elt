-- Una fila por docente y año: base de TODOS los cálculos anuales del tablero y del fact sheet
-- (un docente nunca cuenta dos veces en un año, aunque el Excel lo traiga en dos programas).
-- Fila principal: la que se gradúa (no retirada, luego con constancia y luego la de nivel más alto);
-- de ella salen IED, cargo, nivel, asistencia y estado.
-- Pruebas y constancia: si el docente las tiene en dos filas, vale la de la fila principal; si solo en una, esa.
with base as (
    select
        *,
        {{ tiene_entrada() }}                                 as te,
        {{ tiene_salida() }}                                  as ts,
        {{ tiene_constancia() }}                              as constancia,
        row_number() over (
            partition by docente_id, anio_lectivo
            order by es_retirado asc, {{ tiene_constancia() }} desc nulls last,
                case when {{ orden_nivel('nivel_estandar') }} < 98 then {{ orden_nivel('nivel_estandar') }} else -1 end desc
        )                                                     as prioridad
    from {{ ref('consolidado_historico') }}
    where docente_id is not null
),

pruebas as (
    select
        docente_id,
        anio_lectivo,
        bool_or(te)                                                           as tiene_entrada,
        bool_or(ts)                                                           as tiene_salida,
        (array_agg(score_entrada order by prioridad) filter (where te))[1]   as score_entrada,
        (array_agg(mcer_entrada  order by prioridad) filter (where te))[1]   as mcer_entrada,
        (array_agg(score_salida  order by prioridad) filter (where ts))[1]   as score_salida,
        (array_agg(mcer_salida   order by prioridad) filter (where ts))[1]   as mcer_salida,
        max(constancia)                                                       as constancia
    from base
    group by docente_id, anio_lectivo
)

select
    b.docente_id,
    b.anio_lectivo,
    b.codigo_dane,
    b.colegio_nombre,
    b.grupo_id,
    b.genero,
    b.nivel_formacion,
    b.cargo_estandar,
    b.nivel_estandar,
    case when {{ orden_nivel('b.nivel_estandar') }} < 98 then {{ orden_nivel('b.nivel_estandar') }} end as orden_nivel,
    b.es_retirado,
    p.tiene_entrada,
    p.tiene_salida,
    {{ orden_mcer('p.mcer_entrada') }}                        as mcer_entrada_orden,
    {{ orden_mcer('p.mcer_salida') }}                         as mcer_salida_orden,
    p.mcer_salida,
    p.score_entrada,
    p.score_salida,
    p.constancia,
    b.asistencia_porcentaje_fix                               as asistencia
from base b
join pruebas p using (docente_id, anio_lectivo)
where b.prioridad = 1
