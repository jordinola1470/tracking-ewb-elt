-- Tablero · una fila por año lectivo. Participación = un docente en un año (int_fs_docente_anio: sin duplicados).
-- Componentes: ana_filtro_anio, ana_texto_resumen, ana_kpi_participaciones, ana_kpi_ied_unicas,
--              ana_kpi_constancia, ana_kpi_asistencia, ana_graf_constancia_anio, ana_graf_pruebas_presentadas,
--              ana_graf_ied_atendidas
select
    anio_lectivo,
    count(*)                                                                    as participaciones,
    count(distinct codigo_dane)                                                 as ied_unicas,
    count(*) filter (where tiene_entrada and tiene_salida)                      as con_entrada_salida,
    -- Pruebas presentadas en el año (gráfico ana_graf_pruebas_presentadas)
    count(*) filter (where tiene_entrada)                                       as con_entrada,
    count(*) filter (where tiene_salida)                                        as con_salida,
    count(*) filter (where not tiene_entrada)                                   as sin_entrada,
    count(*) filter (where not tiene_salida)                                    as sin_salida,
    sum(constancia)                                                             as con_constancia,
    count(constancia)                                                           as con_dato_constancia,
    -- Sin constancia = tienen el dato y es "No" (para la barra apilada de constancia por año)
    count(constancia) - coalesce(sum(constancia), 0)                            as sin_constancia,
    -- % sobre quienes tienen el dato de constancia (vacío si el año aún no lo trae)
    round(avg(constancia)::numeric, 4)                                          as pct_constancia,
    -- Asistencia promedio sin contar retirados (escala 0-1)
    round((avg(asistencia) filter (where not es_retirado))::numeric, 4)         as asistencia_promedio,
    count(*) filter (where es_retirado)                                         as retirados
from {{ ref('int_fs_docente_anio') }}
group by anio_lectivo
