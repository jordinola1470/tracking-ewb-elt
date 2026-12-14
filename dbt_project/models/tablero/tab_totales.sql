-- Tablero · una sola fila con totales de todos los años (participación = un docente en un año, sin duplicados).
-- Componentes: ana_graf_ied_atendidas (IED en total), ana_graf_permanencia (docentes y continuos),
--              ana_graf_cargo_docentes y ana_graf_nivel_ultimo (docentes en total)
with permanencia as (
    select
        count(*) filter (where es_continuo)                                  as docentes_continuos,
        round((count(*) filter (where es_continuo))::numeric / count(*), 4)  as pct_continuos
    from {{ ref('int_permanencia_docente') }}
)

select
    count(distinct d.codigo_dane)   as ied_total,
    count(distinct d.docente_id)    as docentes_total,
    count(*)                        as participaciones_total,
    max(p.docentes_continuos)       as docentes_continuos,
    max(p.pct_continuos)            as pct_continuos
from {{ ref('int_fs_docente_anio') }} d
cross join permanencia p
