-- Tablero · docentes por rango de edad actual (todos los años). El rango de cada docente es el del año más
-- reciente con edad (tab_perfiles). Solo docentes con edad registrada: el % es sobre ellos.
-- Componente: ana_graf_rango_edad
with con_edad as (
    select rango_edad, count(*) as docentes
    from {{ ref('tab_perfiles') }}
    where rango_edad is not null
    group by rango_edad
)

select
    rango_edad,
    case rango_edad when '≤30' then 1 when '31-45' then 2 when '46-55' then 3 when '56+' then 4 end as orden,
    docentes,
    round(docentes::numeric / sum(docentes) over (), 4)     as pct_docentes,
    sum(docentes) over ()                                   as docentes_con_edad
from con_edad
