
with source as (
    select * from {{ source('raw_tracking_ewb', 'base_docentes_2025') }}
),

-- Fila limpia de la base del año, con la IED ya resuelta
base as (
    select
        -- DOCENTE
        trim(cast(docente_id as varchar)) as docente_id,
        {{ nombre_propio('docente_nombre') }} as docente_nombre,
        {{ nombre_propio('nombres') }} as nombres,
        {{ nombre_propio("concat_ws(' ', trim(cast(primer_apellido as varchar)), trim(cast(segundo_apellido as varchar)))") }} as apellidos,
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
            when cast(english_score_entrada_2025 as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(english_score_entrada_2025 as numeric)
            else null 
        end as score_entrada,
        -- Normalización: "-" en el Excel = no presentó la prueba → vacío
        nullif(trim(cast(nivel_mcer_entrada_2025 as varchar)), '-') as mcer_entrada,
    
        case 
            when cast(english_score_salida_2025 as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(english_score_salida_2025 as numeric)
            else null 
        end as score_salida,
        -- Normalización: "-" en el Excel = no presentó la prueba → vacío
        nullif(trim(cast(nivel_mcer_salida_2025 as varchar)), '-') as mcer_salida,
    
        case 
            when cast(porcentaje_final as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(porcentaje_final as numeric)
            else null 
        end as asistencia_porcentaje,
        {{ si_no('recibe_constancia') }} as recibe_constancia,

        -- ENTREGABLE SED
        {% set src = source('raw_tracking_ewb', 'base_docentes_2025') %}
        -- Normalización: EDAD de raw pasa de texto a número ("45" → 45; "-" u otro texto → vacío)
        case when trim({{ texto_opcional(src, 'edad') }}) ~ '^[0-9]+(\.[0-9]+)?$'
            then cast(trim({{ texto_opcional(src, 'edad') }}) as numeric) end   as edad,
        -- Tipo de documento (columna TIPO ID, agregada a la base 2025). Se lee con el nombre del mapeo (tipo_documento)
        -- o con el nombre automático (tipo_id) si la base se cargó antes del mapeo; si no está, queda vacío
        coalesce({{ texto_opcional(src, 'tipo_documento') }}, {{ texto_opcional(src, 'tipo_id') }}) as tipo_documento,
        -- Columna adicional vacía: raw 2025 no trae PROGRAMA; se crea para que los 4 años tengan las mismas
        -- columnas en la unión de consolidado_historico
        cast(null as varchar)                                          as programa,
        -- Normalización: APROBADO SED de raw sin espacios sobrantes (vacío → NULL)
        {{ texto_opcional(src, 'aprobado_sed') }}                      as aprobado_sed,
        -- Retirado según la base: grupo "Retirados …"
        {{ es_retirado() }}                                            as retirado_segun_base,
        -- Retirado para el tablero: grupo "Retirados …"
        {{ es_retirado() }}                                            as es_retirado

    from source
    {{ resolver_ied("trim(cast(source.codigo_dane as varchar))", nombre_ied('source.colegio_nombre')) }}
)

-- Nivel y cargo estandarizados (macros nivel_estandar y cargo_estandar)
select
    b.*,
    {{ nivel_estandar('b', 2025) }} as nivel_estandar,
    {{ cargo_estandar('b.cargo_rol') }} as cargo_estandar,
    -- Rango de edad: ≤30, 31-45, 46-55 y 56+; sin edad → vacío
    case
        when b.edad <= 30 then '≤30'
        when b.edad <= 45 then '31-45'
        when b.edad <= 55 then '46-55'
        when b.edad > 55  then '56+'
    end as rango_edad
from base b
