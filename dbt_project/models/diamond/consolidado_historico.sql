{{ config(
    materialized='table',
    schema='public'
) }}

with unioned as (

select
    docente_id,
    tipo_documento,
    docente_nombre,
    nombres,
    apellidos,
    genero,
    fecha_nacimiento,
    correo_electronico,
    cast(2023 as integer) as anio_lectivo,
    nivel_formacion,
    codigo_dane,
    colegio_nombre,
    cargo_rol,
    grupo_id,
    nivel_asignado,
    asistencia_porcentaje as asistencia_porcentaje_fix,
    score_entrada,
    mcer_entrada,
    score_salida,
    mcer_salida,
    recibe_constancia,
    -- Versión 2 (entregable SED)
    edad, programa, aprobado_sed, retirado_segun_base, es_retirado,
    -- Nivel, cargo y rango de edad ya calculados en staging
    nivel_estandar, cargo_estandar, rango_edad
from {{ ref('stg_docentes_2023') }}

union all

select
    docente_id,
    tipo_documento,
    docente_nombre,
    nombres,
    apellidos,
    genero,
    fecha_nacimiento,
    correo_electronico,
    cast(2024 as integer) as anio_lectivo,
    nivel_formacion,
    codigo_dane,
    colegio_nombre,
    cargo_rol,
    grupo_id,
    nivel_asignado,
    asistencia_porcentaje as asistencia_porcentaje_fix,
    score_entrada,
    mcer_entrada,
    score_salida,
    mcer_salida,
    recibe_constancia,
    -- Versión 2 (entregable SED)
    edad, programa, aprobado_sed, retirado_segun_base, es_retirado,
    -- Nivel, cargo y rango de edad ya calculados en staging
    nivel_estandar, cargo_estandar, rango_edad
from {{ ref('stg_docentes_2024') }}

union all

select
    docente_id,
    tipo_documento,
    docente_nombre,
    nombres,
    apellidos,
    genero,
    fecha_nacimiento,
    correo_electronico,
    cast(2025 as integer) as anio_lectivo,
    nivel_formacion,
    codigo_dane,
    colegio_nombre,
    cargo_rol,
    grupo_id,
    nivel_asignado,
    asistencia_porcentaje as asistencia_porcentaje_fix,
    score_entrada,
    mcer_entrada,
    score_salida,
    mcer_salida,
    recibe_constancia,
    -- Versión 2 (entregable SED)
    edad, programa, aprobado_sed, retirado_segun_base, es_retirado,
    -- Nivel, cargo y rango de edad ya calculados en staging
    nivel_estandar, cargo_estandar, rango_edad
from {{ ref('stg_docentes_2025') }}

union all

select
    docente_id,
    tipo_documento,
    docente_nombre,
    nombres,
    apellidos,
    genero,
    fecha_nacimiento,
    correo_electronico,
    cast(2026 as integer) as anio_lectivo,
    nivel_formacion,
    codigo_dane,
    colegio_nombre,
    cargo_rol,
    grupo_id,
    nivel_asignado,
    asistencia_porcentaje as asistencia_porcentaje_fix,
    score_entrada,
    mcer_entrada,
    score_salida,
    mcer_salida,
    recibe_constancia,
    -- Versión 2 (entregable SED)
    edad, programa, aprobado_sed, retirado_segun_base, es_retirado,
    -- Nivel, cargo y rango de edad ya calculados en staging
    nivel_estandar, cargo_estandar, rango_edad
from {{ ref('stg_docentes_2026') }}

),

-- Un solo nombre por docente: el del año más reciente (ya con formato "María del Carmen Pérez")
nombre_docente as (
    select docente_id,
        (array_agg(docente_nombre order by anio_lectivo desc) filter (where docente_nombre is not null))[1] as nombre_unico
    from unioned
    where docente_id is not null
    group by docente_id
)

select
    u.docente_id, u.tipo_documento,
    coalesce(nd.nombre_unico, u.docente_nombre) as docente_nombre, u.nombres, u.apellidos,
    u.genero, u.fecha_nacimiento, u.correo_electronico, u.anio_lectivo,
    u.nivel_formacion, u.codigo_dane, u.colegio_nombre, u.cargo_rol, u.grupo_id, u.nivel_asignado, u.asistencia_porcentaje_fix,
    u.score_entrada, u.mcer_entrada, u.score_salida, u.mcer_salida, u.recibe_constancia,
    u.edad, u.programa, u.aprobado_sed, u.retirado_segun_base, u.es_retirado,
    u.nivel_estandar, u.cargo_estandar, u.rango_edad
from unioned u
left join nombre_docente nd on nd.docente_id = u.docente_id
