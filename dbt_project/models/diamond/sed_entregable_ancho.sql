-- Entregable SED · versión ANCHA
-- Una fila por persona formada (2023-2026), tomada de consolidado_historico, en el orden de columnas pedido.
-- Reglas:
--   · Identificación: el último dato disponible (año más reciente con valor). En 2026, si el docente está en dos
--     programas, manda la fila que no es ewb_plus (última versión del participante).
--   · ES y nivel MCER: entrada = primera prueba de entrada registrada; salida = última prueba de salida.
--   · Por año: nivel cursado, estado al cierre y ES de salida; 'No aplica' si no participó ese año.
-- Todas las columnas son texto; un dato faltante se muestra como '-'.
{% set anios = [2023, 2024, 2025, 2026] %}
{% set identificacion = [
    ('codigo_dane', 'dane'), ('colegio_nombre', 'ied'), ('tipo_documento', 'tipo_documento'),
    ('genero', 'sexo'), ('cargo_estandar', 'cargo'), ('edad', 'edad'), ('rango_edad', 'rango_edad')
] %}

with c as (
    select
        *,
        {{ prioridad_programa() }}                                    as prioridad,
        {{ orden_nivel('nivel_estandar') }}                           as orden
    from {{ ref('consolidado_historico') }}
    where docente_id is not null
),

-- Último dato disponible de cada campo de identificación
persona as (
    select
        docente_id,
        {%- for col, alias in identificacion %}
        (array_agg({{ col }} order by anio_lectivo desc, prioridad) filter (where {{ col }} is not null))[1] as {{ alias }},
        {%- endfor %}
        -- Nombres y apellidos de la misma fila (no se mezclan años)
        (array_agg(nombres   order by anio_lectivo desc, prioridad) filter (where nombres is not null or apellidos is not null))[1] as nombres,
        (array_agg(apellidos order by anio_lectivo desc, prioridad) filter (where nombres is not null or apellidos is not null))[1] as apellidos,
        count(distinct anio_lectivo)                                  as total_anios_participando
    from c
    group by docente_id
),

-- Primera prueba de entrada y última de salida (puntaje y nivel MCER de la misma prueba)
entrada as (
    select distinct on (docente_id) docente_id, score_entrada, mcer_entrada
    from c
    where {{ tiene_prueba('score_entrada', 'mcer_entrada') }}
    order by docente_id, anio_lectivo asc, prioridad desc
),

salida as (
    select distinct on (docente_id) docente_id, score_salida, mcer_salida
    from c
    where {{ tiene_prueba('score_salida', 'mcer_salida') }}
    order by docente_id, anio_lectivo desc, prioridad asc
),

-- Una fila por docente y año: manda la que no es ewb_plus; luego la no retirada y la de nivel más alto
por_anio as (
    select distinct on (docente_id, anio_lectivo)
        docente_id,
        anio_lectivo,
        {{ nivel_cursado() }}                                         as nivel_cursado,
        {{ estado_finalizacion() }}                                   as estado_finalizacion,
        {{ puntaje_texto('score_salida') }}                           as es_salida
    from c
    order by docente_id, anio_lectivo, prioridad, retirado_segun_base, case when orden < 98 then orden end desc nulls last
),

-- Columnas por año (nivel cursado, estado y ES de salida de 2023 a 2026)
pivote as (
    select
        docente_id
        {%- for a in anios %},
        coalesce(max(nivel_cursado)       filter (where anio_lectivo = {{ a }}), 'No aplica') as nivel_cursado_{{ a }},
        coalesce(max(estado_finalizacion) filter (where anio_lectivo = {{ a }}), 'No aplica') as estado_finalizacion_{{ a }},
        coalesce(max(es_salida)           filter (where anio_lectivo = {{ a }}), 'No aplica') as es_salida_{{ a }}
        {%- endfor %}
    from por_anio
    group by docente_id
)

select
    -- N.º de fila: orden alfabético por apellidos (ICU: local y producción numeran igual)
    row_number() over (order by p.apellidos collate "und-x-icu", p.nombres collate "und-x-icu", p.docente_id)::int as no,

    -- Identificación
    {{ o_guion('p.dane') }}                                           as dane,
    {{ o_guion('p.ied') }}                                            as ied,
    {{ o_guion('p.tipo_documento') }}                                 as tipo_documento,
    p.docente_id                                                      as numero_documento,
    {{ o_guion('p.nombres') }}                                        as nombres,
    {{ o_guion('p.apellidos') }}                                      as apellidos,
    {{ o_guion('p.sexo') }}                                           as sexo,
    {{ o_guion('p.cargo') }}                                          as cargo,
    {{ o_guion('cast(p.edad as integer)') }}                          as edad,
    {{ o_guion('p.rango_edad') }}                                     as rango_edad,
    p.total_anios_participando::int                                   as total_anios_participando,

    -- Resumen de pruebas
    {{ puntaje_texto('e.score_entrada') }}                            as es_entrada,
    {{ puntaje_texto('s.score_salida') }}                             as es_salida,
    {{ o_guion(mcer_etiqueta('e.mcer_entrada')) }}                    as nivel_mcer_entrada,
    {{ o_guion(mcer_etiqueta('s.mcer_salida')) }}                     as nivel_mcer_salida
    {#- Por año: nivel cursado, estado y ES de salida de 2023 a 2026 #}
    {%- for a in anios %},
    v.nivel_cursado_{{ a }},
    v.estado_finalizacion_{{ a }},
    v.es_salida_{{ a }}
    {%- endfor %}
from persona p
join pivote v using (docente_id)
left join entrada e using (docente_id)
left join salida s using (docente_id)
