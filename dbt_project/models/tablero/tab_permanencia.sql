-- Tablero · una fila por grupo de permanencia (todos los años), con % sobre todos los docentes.
-- Componente: ana_graf_permanencia
select
    permanencia,
    anios_participados,
    es_continuo,
    count(*)                                              as docentes,
    round(count(*)::numeric / sum(count(*)) over (), 4)   as pct_docentes
from {{ ref('int_permanencia_docente') }}
group by permanencia, anios_participados, es_continuo
