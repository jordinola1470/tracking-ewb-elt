-- Tablero · una fila por año lectivo y cargo (cargo_estandar: CARGO_ROL con las categorías de la SED).
-- Participación = un docente en un año (int_fs_docente_anio: sin duplicados).
-- Componente: ana_graf_constancia_cargo
select
    anio_lectivo,
    coalesce(cargo_estandar, 'Sin dato')               as cargo,
    count(*)                                           as participaciones,
    count(constancia)                                  as con_dato_constancia,
    round(avg(constancia)::numeric, 4)                 as pct_constancia
from {{ ref('int_fs_docente_anio') }}
group by anio_lectivo, cargo_estandar
