-- Entregable SED · versión LARGA
-- Una fila por participación (docente y año), tomada de consolidado_historico.
-- Los docentes de 2026 que están en dos programas tienen dos filas (la columna programa las distingue).
-- Todas las columnas son texto; un dato faltante se muestra como '-'.

select
    -- N.º de fila: año y orden alfabético por apellidos (ICU: local y producción numeran igual)
    row_number() over (
        order by anio_lectivo, apellidos collate "und-x-icu", nombres collate "und-x-icu", docente_id, programa
    )::int                                                          as no,

    -- Identificación (nombres y apellidos del año de la fila)
    {{ o_guion('codigo_dane') }}                                    as dane,
    {{ o_guion('colegio_nombre') }}                                 as ied,
    {{ o_guion('tipo_documento') }}                                 as tipo_documento,
    docente_id                                                      as numero_documento,
    {{ o_guion('nombres') }}                                        as nombres,
    {{ o_guion('apellidos') }}                                      as apellidos,
    {{ o_guion('genero') }}                                         as sexo,
    {{ o_guion('cargo_estandar') }}                                 as cargo,
    {{ o_guion('cast(edad as integer)') }}                          as edad,
    {{ o_guion('rango_edad') }}                                     as rango_edad,

    -- Participación del año
    anio_lectivo                                                    as anio,
    coalesce(programa, 'ewb')                                       as programa,  -- antes de 2026 hay un solo programa
    {{ nivel_cursado() }}                                           as nivel_cursado,
    {{ estado_finalizacion() }}                                     as estado_finalizacion,
    {{ puntaje_texto('score_salida') }}                             as es_salida

from {{ ref('consolidado_historico') }}
where docente_id is not null
