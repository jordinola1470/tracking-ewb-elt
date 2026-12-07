{#
  Estandarización de textos (se aplica en staging, así gold y diamond reciben el mismo formato).
  Un solo lugar para cambiar las reglas.
#}

{# Espacios: quita los de los extremos y deja uno solo entre palabras; vacío -> NULL #}
{% macro limpiar_espacios(col) -%}
    nullif(regexp_replace(trim(cast({{ col }} as varchar)), '\s+', ' ', 'g'), '')
{%- endmacro %}

{# Partículas en minúscula dentro del nombre ("María del Carmen de la Hoz") #}
{% macro _particulas_minuscula(expr) -%}
    replace(replace(replace(replace(replace(replace(replace(' ' || {{ expr }} || ' ',
        ' De ', ' de '), ' Del ', ' del '), ' La ', ' la '), ' Las ', ' las '), ' Los ', ' los '), ' Y ', ' y '), ' E ', ' e ')
{%- endmacro %}

{# Nombre de persona: "MARÍA DEL CARMEN PÉREZ" / "maria del carmen" -> "María del Carmen Pérez" #}
{% macro nombre_propio(col) -%}
    nullif(trim({{ _particulas_minuscula('initcap(lower(' ~ limpiar_espacios(col) ~ '))') }}), '')
{%- endmacro %}

{# Nombre de la IED con el estilo de la lista oficial (raw.referencia_ied): MAYÚSCULAS y prefijo completo.
   "IED Las Américas" / "I.E.D. ..." -> "INSTITUCION EDUCATIVA DISTRITAL LAS AMÉRICAS"; "ENS ..." -> "ESCUELA NORMAL SUPERIOR ...";
   "# 201" / "No. 201" -> "NO. 201". En staging se reemplaza por el nombre oficial (macro resolver_ied). #}
{% macro nombre_ied(col) -%}
    nullif(trim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
        upper({{ limpiar_espacios(col) }}),
        '^INSTITUCI[OÓ]N EDUCATIVA DISTRITAL\s*|^I\.?\s?E\.?\s?D\.?\s+', 'INSTITUCION EDUCATIVA DISTRITAL '),
        '^ENS\s+', 'ESCUELA NORMAL SUPERIOR '),
        '(#|\mNO\.?|N°)\s*([0-9]+)', 'NO. \2', 'g'),
        '\s+', ' ', 'g')), '')
{%- endmacro %}

{# Clave para comparar nombres de IED: sin tildes, signos, prefijos ni "NO."/"#" #}
{% macro clave_ied(expr) -%}
    trim(regexp_replace(regexp_replace(regexp_replace(regexp_replace(
        upper(translate({{ expr }}, 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun')),
        '["''.,#°]', ' ', 'g'),
        '^\s*(I?NSTITUCION EDUCATIVA( COMUNITARIA)?( DISTRITAL)?|I\s*E\s*D|IED|IE|ESCUELA NORMAL SUPERIOR|ENS)\M', ' '),
        '\mNO\s+([0-9]+)', '\1', 'g'),
        '\s+', ' ', 'g'))
{%- endmacro %}

{# Correo: sin espacios y en minúscula #}
{% macro correo(col) -%}
    lower({{ limpiar_espacios(col) }})
{%- endmacro %}

{# Sí / No: "SI", "Si", "si" -> "Si"; "NO", "No" -> "No"; otro valor se conserva #}
{% macro si_no(col) -%}
    case upper({{ limpiar_espacios(col) }})
        when 'SI' then 'Si' when 'SÍ' then 'Si' when 'NO' then 'No'
        else {{ limpiar_espacios(col) }} end
{%- endmacro %}

{# ── Resolución de IED, nivel y cargo (se aplican en cada stg_docentes_<año>) ───────────────────── #}

{# Lista oficial de IED (raw.referencia_ied) con su clave de comparación; vacía si la tabla no existe #}
{% macro referencia_ied() -%}
    {%- set relacion = adapter.get_relation(database=target.database, schema='raw', identifier='referencia_ied') -%}
    {%- if relacion -%}
    (select codigo_dane::text as codigo_dane, colegio_oficial, {{ clave_ied('colegio_oficial') }} as clave from {{ relacion }})
    {%- else -%}
    (select null::text as codigo_dane, null::text as colegio_oficial, null::text as clave where false)
    {%- endif -%}
{%- endmacro %}

{# IED oficial de la fila (join lateral "ied" con columnas dane_oficial y colegio_oficial), en este orden:
   1) nombre igual a una IED oficial; 2) nombre contenido en un solo nombre oficial (corrigen DANE equivocados);
   3) nombre oficial de su DANE; 4) si el DANE no está en la lista, el DANE y el nombre de la fila. #}
{% macro resolver_ied(dane, nombre) -%}
left join lateral (
    select
        coalesce(e.codigo_dane, pa.codigo_dane, rd.codigo_dane, p.dane)               as dane_oficial,
        coalesce(e.colegio_oficial, pa.colegio_oficial, rd.colegio_oficial, p.nombre) as colegio_oficial
    from (select {{ dane }} as dane, {{ nombre }} as nombre) d
    cross join lateral (select d.dane, d.nombre, {{ clave_ied('d.nombre') }} as clave) p
    left join {{ referencia_ied() }} e on e.clave = p.clave
    left join lateral (
        select min(r.codigo_dane) as codigo_dane, min(r.colegio_oficial) as colegio_oficial
        from {{ referencia_ied() }} r
        where length(p.clave) >= 6 and position(' ' || p.clave || ' ' in ' ' || r.clave || ' ') > 0
        having count(*) = 1
    ) pa on true
    left join {{ referencia_ied() }} rd on rd.codigo_dane = p.dane
) ied on true
{%- endmacro %}

{# Fila sin nivel en la base: '-', vacío, '0' o 'NULL' #}
{% macro sin_nivel(col) -%}
    ({{ col }} is null or {{ col }} in ('0', 'NULL', '-', ''))
{%- endmacro %}

{# Nivel del curso del que se retiró / en que se matriculó, según el helpdesk (una fila por docente y año) #}
{% macro nivel_helpdesk_retiro(t, anio) -%}
    (select h.nivel_retiro from {{ ref('stg_helpdesk_alertas') }} h where h.docente_id = {{ t }}.docente_id and h.anio_lectivo = {{ anio }})
{%- endmacro %}
{% macro nivel_helpdesk_matricula(t, anio) -%}
    (select h.nivel_matricula from {{ ref('stg_helpdesk_matricula') }} h where h.docente_id = {{ t }}.docente_id and h.anio_lectivo = {{ anio }})
{%- endmacro %}

{# Nivel de la base estandarizado (t = alias de la fila del stg):
   retirados sin nivel → curso del que se retiró (helpdesk); retirados o desertores sin nivel → curso de matrícula
   (helpdesk); eximidos ("Eximido C1") → nivel del grupo; cursos escritos como texto → PRE_A1…B2; '0'/'NULL' → '-' #}
{% macro nivel_base(t, anio) -%}
    case
        when {{ es_retirado(t ~ '.grupo_id') }} and {{ nivel_helpdesk_retiro(t, anio) }} is not null
            and {{ sin_nivel(t ~ '.nivel_asignado') }} then {{ nivel_helpdesk_retiro(t, anio) }}
        when ({{ es_retirado(t ~ '.grupo_id') }} or {{ t }}.retirado_segun_base) and {{ nivel_helpdesk_matricula(t, anio) }} is not null
            and {{ sin_nivel(t ~ '.nivel_asignado') }} then {{ nivel_helpdesk_matricula(t, anio) }}
        when substring(upper({{ t }}.grupo_id) from '^EXIMID[OA]S?\s+([ABC][12]\+?)\s*$') is not null
            and {{ sin_nivel(t ~ '.nivel_asignado') }}
            then substring(upper({{ t }}.grupo_id) from '^EXIMID[OA]S?\s+([ABC][12]\+?)\s*$')
        when lower({{ t }}.nivel_asignado) in ('entry - pre a1', 'entry - pre-a1') then 'PRE_A1'
        when lower({{ t }}.nivel_asignado) in ('fundamentals - a1', 'fundamentals 2 - a1.2') then 'A1'
        when lower({{ t }}.nivel_asignado) in (
            'evolution/specialist - b1/b2/c1', 'connections a - b1-', 'connections b - b1',
            'connections 4 - b1.4', 'connections 2 - b1.2'
        ) then 'B1'
        when lower({{ t }}.nivel_asignado) in ('progress - a2', 'progress 2 - a2.2') then 'A2'
        when lower({{ t }}.nivel_asignado) in ('evolution/specialist - b2/c1', 'evolution 2 - b2.2') then 'B2'
        when {{ t }}.nivel_asignado in ('0', 'NULL') then '-'
        else {{ t }}.nivel_asignado
    end
{%- endmacro %}

{# Nivel final: 1) sin nivel en la base y con otro programa el mismo año → nivel de ese programa (solo 2026);
   2) sin nivel tras la regla base → curso del que se retiró según el helpdesk; 3) la regla base.
   Si nada aplica queda '-': retiros sin otro programa ni helpdesk (hay que pedir su curso inicial). #}
{% macro nivel_estandar(t, anio, nivel_otro_programa=none) -%}
    case
        {%- if nivel_otro_programa %}
        when {{ sin_nivel(t ~ '.nivel_asignado') }} and {{ nivel_otro_programa }} is not null then {{ nivel_otro_programa }}
        {%- endif %}
        when ({{ nivel_base(t, anio) }}) is null or ({{ nivel_base(t, anio) }}) in ('-', '')
            then coalesce({{ nivel_helpdesk_retiro(t, anio) }}, {{ nivel_base(t, anio) }})
        else {{ nivel_base(t, anio) }}
    end
{%- endmacro %}

{# Cargo con la categorización de la SED (8 categorías): solo unifica mayúsculas y tildes; un valor nuevo pasa
   tal cual y la prueba de dbt lo advierte #}
{% macro cargo_estandar(col) -%}
    case lower(translate(trim({{ col }}), 'ÁÉÍÓÚáéíóú', 'AEIOUaeiou'))
        when 'docente de primaria'          then 'Docente de Primaria'
        when 'docente de contenido'         then 'Docente de Contenido'
        when 'docente de ingles'            then 'Docente de Inglés'
        when 'docente de preescolar'        then 'Docente de Preescolar'
        when 'coordinador'                  then 'Coordinador'
        when 'rector'                       then 'Rector'
        when 'docentes sin tipo definido'   then 'Docentes Sin Tipo Definido'
        when 'directivo sin tipo definido'  then 'Directivo Sin Tipo Definido'
        else nullif(trim({{ col }}), '')
    end
{%- endmacro %}
