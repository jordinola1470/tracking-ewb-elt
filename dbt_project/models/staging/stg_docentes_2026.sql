{% set src = source('raw_tracking_ewb', 'base_docentes_2026') %}
with source as (
    select * from {{ src }}
),

-- Fila limpia de la base del año, con la IED ya resuelta
base as (
    select
        -- DOCENTE
        trim(cast(docente_id as varchar)) as docente_id,
        -- 2026 trae nombres y apellidos por separado
        {{ nombre_propio("concat_ws(' ', trim(cast(nombres as varchar)), trim(cast(apellidos as varchar)))") }} as docente_nombre,
        {{ nombre_propio('nombres') }} as nombres,
        {{ nombre_propio('apellidos') }} as apellidos,
        -- 2026 viene como 'CC - CEDULA DE CIUDADANIA'; se deja solo el código (CC, CE...) como en 2023/2024
        trim(split_part(cast(tipo_documento as varchar), ' - ', 1)) as tipo_documento,
        -- Sexo: columna GENERO o SEXO del Excel (se agrega después); mientras no exista queda NULL
        nullif({{ texto_opcional(src, 'genero') }}, '-') as genero,
        cast(null as varchar) as fecha_nacimiento,
        {{ correo('correo_electronico') }} as correo_electronico,
        trim(cast(telefono_celular as varchar)) as telefono_celular,

        -- IED: DANE y nombre oficiales según la lista oficial (macro resolver_ied)
        ied.colegio_oficial as colegio_nombre,
        ied.dane_oficial as codigo_dane,
        cast(null as varchar) as ubicacion_geo,

        -- PERFIL
        trim(cast(nivel_formacion as varchar)) as nivel_formacion,
        trim(cast(cargo_rol as varchar)) as cargo_rol,
        trim(cast(tipo_nombramiento as varchar)) as tipo_nombramiento,
        cast(null as varchar) as jornada_laboral,
        cast(null as varchar) as grado_dicta,

        -- CURSO
        trim(cast(grupo_id as varchar)) as grupo_id,
        trim(cast(nivel_asignado as varchar)) as nivel_asignado,

        -- METRICAS / HECHOS
        -- Entrada 2026: el puntaje es el valor numérico y el MCER el valor con forma de nivel ("-" queda vacío).
        case
            when trim(cast(nivel_mcer_entrada_2026 as varchar)) ~ '^[0-9]+(\.[0-9]+)?$' then cast(trim(cast(nivel_mcer_entrada_2026 as varchar)) as numeric)
            when trim(cast(english_score_entrada_2026 as varchar)) ~ '^[0-9]+(\.[0-9]+)?$' then cast(trim(cast(english_score_entrada_2026 as varchar)) as numeric)
            else null
        end as score_entrada,
        case
            when upper(trim(cast(nivel_mcer_entrada_2026 as varchar))) ~ '^(PRE[ -]*A1|[ABC][12]\+?)$' then trim(cast(nivel_mcer_entrada_2026 as varchar))
            when upper(trim(cast(english_score_entrada_2026 as varchar))) ~ '^(PRE[ -]*A1|[ABC][12]\+?)$' then trim(cast(english_score_entrada_2026 as varchar))
            else null
        end as mcer_entrada,

        -- Salida 2026: columnas ES SALIDA 2026 - NIVEL SCORE / NIVEL MCER (si existen en el Excel),
        -- separadas por contenido igual que la entrada
        case
            when {{ texto_opcional(src, 'english_score_salida_2026') }} ~ '^[0-9]+(\.[0-9]+)?$' then cast({{ texto_opcional(src, 'english_score_salida_2026') }} as numeric)
            when {{ texto_opcional(src, 'nivel_mcer_salida_2026') }} ~ '^[0-9]+(\.[0-9]+)?$' then cast({{ texto_opcional(src, 'nivel_mcer_salida_2026') }} as numeric)
            else null
        end as score_salida,
        case
            when upper({{ texto_opcional(src, 'nivel_mcer_salida_2026') }}) ~ '^(PRE[ -]*A1|[ABC][12]\+?)$' then {{ texto_opcional(src, 'nivel_mcer_salida_2026') }}
            when upper({{ texto_opcional(src, 'english_score_salida_2026') }}) ~ '^(PRE[ -]*A1|[ABC][12]\+?)$' then {{ texto_opcional(src, 'english_score_salida_2026') }}
            else null
        end as mcer_salida,

        case
            when cast(porcentaje_final as varchar) ~ '^[0-9]+(\.[0-9]+)?$' then cast(porcentaje_final as numeric)
            else null
        end as asistencia_porcentaje,
        -- Constancia: columna «Recibe Constancia?» (si existe en el Excel)
        {{ si_no(texto_opcional(src, 'recibe_constancia')) }} as recibe_constancia,

        -- ENTREGABLE SED
        -- Normalización: EDAD de raw pasa de texto a número ("45" → 45; "-" u otro texto → vacío)
        case when trim({{ texto_opcional(src, 'edad') }}) ~ '^[0-9]+(\.[0-9]+)?$'
            then cast(trim({{ texto_opcional(src, 'edad') }}) as numeric) end   as edad,
        -- Normalización: PROGRAMA de raw en minúsculas y sin espacios sobrantes ("EWB_PLUS" → ewb_plus)
        lower({{ texto_opcional(src, 'programa') }})                  as programa,
        -- Normalización: APROBADO SED de raw sin espacios sobrantes (vacío → NULL)
        {{ texto_opcional(src, 'aprobado_sed') }}                     as aprobado_sed,
        -- Retirado según la base: solo son activas las filas con ESTADO DE PERMANENCIA "Activo" o "Alerta";
        -- cualquier "Retiro …" (BC, Voluntario, SED, Cambio 2.0) o el grupo "Retirados …" es retiro
        (coalesce(lower(trim(cast(estado_de_permanencia as varchar))) not in ('activo', 'alerta'), false)
            or {{ es_retirado() }})                                   as retirado_segun_base,
        -- Retirado para el tablero: la misma regla
        (coalesce(lower(trim(cast(estado_de_permanencia as varchar))) not in ('activo', 'alerta'), false)
            or {{ es_retirado() }})                                   as es_retirado

    from source
    {{ resolver_ied("trim(cast(source.codigo_dane as varchar))", nombre_ied('source.colegio_nombre')) }}
),

-- Docentes en dos programas el mismo año: nivel válido (PRE_A1 a C1) de su OTRO programa
otro_programa as (
    select p.docente_id, p.programa,
        (array_agg(o.nivel order by {{ orden_nivel('o.nivel') }} desc))[1] as nivel_otro_programa
    from base p
    join (select b.docente_id, b.programa, {{ nivel_base('b', 2026) }} as nivel from base b) o
        on o.docente_id = p.docente_id and o.programa is distinct from p.programa
        and {{ orden_nivel('o.nivel') }} between 1 and 8
    group by 1, 2
)

-- Nivel y cargo estandarizados (macros nivel_estandar y cargo_estandar)
select
    b.*,
    {{ nivel_estandar('b', 2026, 'op.nivel_otro_programa') }} as nivel_estandar,
    {{ cargo_estandar('b.cargo_rol') }} as cargo_estandar,
    -- Rango de edad: ≤30, 31-45, 46-55 y 56+; sin edad → vacío
    case
        when b.edad <= 30 then '≤30'
        when b.edad <= 45 then '31-45'
        when b.edad <= 55 then '46-55'
        when b.edad > 55  then '56+'
    end as rango_edad
from base b
left join otro_programa op
    on op.docente_id = b.docente_id and op.programa is not distinct from b.programa
