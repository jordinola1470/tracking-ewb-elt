
with source as (
    select * from {{ source('raw_tracking_ewb', 'base_docentes_2024') }}
),

-- Fila limpia de la base del año, con la IED ya resuelta
base as (
    select
        -- DOCENTE
        trim(cast(docente_id as varchar)) as docente_id,
        {{ nombre_propio('docente_nombre') }} as docente_nombre,
        {{ nombre_propio('nombres') }} as nombres,
        {{ nombre_propio('apellidos') }} as apellidos,
        trim(cast(tipo_documento as varchar)) as tipo_documento,
        trim(cast(genero as varchar)) as genero,
        trim(cast(fecha_nacimiento as varchar)) as fecha_nacimiento,
        {{ correo('correo_electronico') }} as correo_electronico,
        trim(cast(telefono_celular as varchar)) as telefono_celular,

        -- IED: DANE y nombre oficiales según la lista oficial (macro resolver_ied)
        ied.colegio_oficial as colegio_nombre,
        ied.dane_oficial as codigo_dane,
        trim(cast(ubicacion_geo as varchar)) as ubicacion_geo,

        -- PERFIL
        trim(cast(nivel_formacion as varchar)) as nivel_formacion,
        trim(cast(cargo_rol as varchar)) as cargo_rol,
        trim(cast(tipo_nombramiento as varchar)) as tipo_nombramiento,
        trim(cast(jornada_laboral as varchar)) as jornada_laboral,
        trim(cast(grado_dicta as varchar)) as grado_dicta,

        -- CURSO
        trim(cast(grupo_id as varchar)) as grupo_id,
        trim(cast(nivel_asignado as varchar)) as nivel_asignado,

        -- METRICAS / HECHOS
        case 
            when cast(english_score_entrada_2024 as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(english_score_entrada_2024 as numeric)
            else null 
        end as score_entrada,
        -- Normalización: "-" en el Excel = no presentó la prueba → vacío
        nullif(trim(cast(nivel_mcer_entrada_2024 as varchar)), '-') as mcer_entrada,
    
        case 
            when cast(english_score_salida_2024 as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(english_score_salida_2024 as numeric)
            else null 
        end as score_salida,
        -- Normalización: "-" en el Excel = no presentó la prueba → vacío
        nullif(trim(cast(nivel_mcer_salida_2024 as varchar)), '-') as mcer_salida,
    
        case 
            -- Viene como texto con '%' (ej. '100.00%'); se normaliza a decimal 0-1 como 2023 y 2025
            when cast("de_participacion_ewb_2024" as varchar) ~ '^[0-9]+(\.[0-9]+)?%$' then round(cast(replace(cast("de_participacion_ewb_2024" as varchar), '%', '') as numeric) / 100, 4)
            else null 
        end as asistencia_porcentaje,
        {{ si_no('recibe_constancia') }} as recibe_constancia,

        -- ENTREGABLE SED
        {% set src = source('raw_tracking_ewb', 'base_docentes_2024') %}
        -- Normalización: EDAD de raw pasa de texto a número ("45" → 45; "-" u otro texto → vacío)
        case when trim({{ texto_opcional(src, 'edad') }}) ~ '^[0-9]+(\.[0-9]+)?$'
            then cast(trim({{ texto_opcional(src, 'edad') }}) as numeric) end   as edad,
        -- Columnas adicionales vacías: raw 2024 no trae PROGRAMA ni APROBADO SED; se crean para que los 4 años
        -- tengan las mismas columnas en la unión de consolidado_historico
        cast(null as varchar)                                          as programa,
        cast(null as varchar)                                          as aprobado_sed,
        -- Retirado según la base: en 2024 la columna "2024 EWB" = 'Deserción'
        coalesce(lower({{ texto_opcional(src, '2024_ewb') }}) in ('deserción', 'desercion'), false) as retirado_segun_base,
        -- Retirado para el tablero: grupo "Retirados …"
        {{ es_retirado() }}                                            as es_retirado

    from source
    {{ resolver_ied("trim(cast(source.codigo_dane as varchar))", nombre_ied('source.colegio_nombre')) }}
)

-- Nivel y cargo estandarizados (macros nivel_estandar y cargo_estandar)
select
    b.*,
    {{ nivel_estandar('b', 2024) }} as nivel_estandar,
    {{ cargo_estandar('b.cargo_rol') }} as cargo_estandar,
    -- Rango de edad: ≤30, 31-45, 46-55 y 56+; sin edad → vacío
    case
        when b.edad <= 30 then '≤30'
        when b.edad <= 45 then '31-45'
        when b.edad <= 55 then '46-55'
        when b.edad > 55  then '56+'
    end as rango_edad
from base b
