
with source as (
    select * from {{ source('raw_tracking_ewb', 'base_docentes_2025') }}
)

select
    -- DOCENTE
    trim(cast(docente_id as varchar)) as docente_id,
    {{ nombre_propio('docente_nombre') }} as docente_nombre,
    trim(cast(genero as varchar)) as genero,
    trim(cast(fecha_nacimiento as varchar)) as fecha_nacimiento,
    {{ correo('correo_electronico') }} as correo_electronico,
    trim(cast(telefono_celular as varchar)) as telefono_celular,

    -- IED
    {{ nombre_ied('colegio_nombre') }} as colegio_nombre,
    trim(cast(codigo_dane as varchar)) as codigo_dane,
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
    trim(cast(nivel_mcer_entrada_2025 as varchar)) as mcer_entrada,
    
    case 
        when cast(english_score_salida_2025 as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(english_score_salida_2025 as numeric)
        else null 
    end as score_salida,
    trim(cast(nivel_mcer_salida_2025 as varchar)) as mcer_salida,
    
    case 
        when cast(porcentaje_final as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(porcentaje_final as numeric)
        else null 
    end as asistencia_porcentaje,
    {{ si_no('recibe_constancia') }} as recibe_constancia,

    -- ENTREGABLE SED (columnas nuevas de la base validada con la SED; NULL si el Excel no las trae)
    {% set src = source('raw_tracking_ewb', 'base_docentes_2025') %}
    case when trim({{ texto_opcional(src, 'edad') }}) ~ '^[0-9]+(\.[0-9]+)?$'
        then cast(trim({{ texto_opcional(src, 'edad') }}) as numeric) end   as edad,  -- "-" u otro texto → vacío
    -- Tipo de documento (columna TIPO ID, agregada a la base 2025). Se lee con el nombre del mapeo (tipo_documento)
    -- o con el nombre automático (tipo_id) si la base se cargó antes del mapeo; si no está, queda vacío
    coalesce({{ texto_opcional(src, 'tipo_documento') }}, {{ texto_opcional(src, 'tipo_id') }}) as tipo_documento,
    {{ nombre_propio(texto_opcional(src, 'nombres')) }}           as nombres,
    {{ nombre_propio("nullif(concat_ws(' ', " ~ texto_opcional(src, 'primer_apellido') ~ ", " ~ texto_opcional(src, 'segundo_apellido') ~ "), '')") }} as apellidos,
    cast(null as varchar)                                          as programa,
    {{ texto_opcional(src, 'aprobado_sed') }}                      as aprobado_sed,
    -- Retirado según la base: grupo "Retirados …"
    {{ es_retirado() }}                                            as retirado_segun_base

from source
