-- Listas de matrícula del helpdesk (raw.helpdesk_matricula, desde data/helpdesk_data/helpdesk_<año>_*.xlsx).
-- Una fila por docente y año, con el nivel del curso en que se matriculó. Lo usa consolidado_historico para el
-- nivel de los retirados que no lo tienen en la base (por ejemplo, los desertores de 2024).
-- El nivel viene en la columna NIVEL INICIAL (2023) o se deduce del nombre del curso (2024: Entry, Fundamentals 2…).
-- Si en un año el docente aparece con dos niveles distintos, queda fuera (no se adivina).
-- Si la tabla raw no existe, el modelo queda vacío.
{%- set matricula = adapter.get_relation(database=target.database, schema='raw', identifier='helpdesk_matricula') %}

with source as (
{%- if matricula %}
    select archivo, anio_lectivo, docente_id, grupo, curso, nivel
    from {{ matricula }}
{%- else %}
    select null::text as archivo, null::bigint as anio_lectivo, null::text as docente_id,
        null::text as grupo, null::text as curso, null::text as nivel
    where false
{%- endif %}
),

limpio as (
    select
        trim(archivo)                                   as archivo,
        cast(anio_lectivo as integer)                   as anio_lectivo,
        trim(cast(docente_id as varchar))               as docente_id,
        {{ limpiar_espacios('grupo') }}                 as grupo,
        {{ limpiar_espacios('curso') }}                 as curso,
        upper({{ limpiar_espacios('nivel') }})          as nivel_texto
    from source
    where nullif(trim(cast(docente_id as varchar)), '') is not null
),

con_nivel as (
    select
        anio_lectivo,
        docente_id,
        case
            when nivel_texto in ('PRE_A1', 'A1', 'A2', 'A2+', 'B1', 'B1+', 'B2', 'C1') then nivel_texto
            else {{ nivel_de_curso('curso') }}
        end as nivel_matricula
    from limpio
)

select
    docente_id,
    anio_lectivo,
    min(nivel_matricula) as nivel_matricula
from con_nivel
where nivel_matricula is not null
group by docente_id, anio_lectivo
having count(distinct nivel_matricula) = 1
