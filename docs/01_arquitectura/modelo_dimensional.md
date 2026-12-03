# Modelo dimensional (capa Gold · `marts`)

> Parte de la [documentación del proyecto](../../README.md#documentación).

Diseño del esquema de estrella de la capa Gold: la tabla de hechos `fct_docentes`, sus dimensiones y las reglas
con que se construyen. Reúne lo que antes estaba en tres documentos (estandarización de dimensiones, estructura y
arquitectura de `fct_docentes`). Visión general de las capas en [modelo_datos.md](modelo_datos.md).

---

## Tablas

| Tabla | Tipo | Llave | Contenido |
| :--- | :--- | :--- | :--- |
| `fct_docentes` | Hechos | `docente_id` + `anio_lectivo` | Puntajes y MCER de entrada y salida, asistencia y constancia, con llaves a las dimensiones |
| `dim_docentes` | Dimensión | `docente_id` | Datos del docente |
| `dim_ied` | Dimensión | `codigo_dane` | Institución educativa |
| `dim_curso` | Dimensión | `grupo_id` | Grupo asignado |
| `dim_perfil` | Dimensión | `perfil_id` | Perfil laboral del docente en cada año (cargo, nombramiento, formación) |
| `dim_mcer` | Catálogo | `mcer_id` | Niveles MCER: `PRE_A1` = 0, `A1` = 1, `A2` = 2, `B1` = 3, `B2` = 4, `C1` = 5, `C2` = 6 |
| `fct_helpdesk_retiros` | Hechos | `docente_id` + `anio_lectivo` | Nivel del curso del que se retiró cada docente (helpdesk) |
| `fct_helpdesk_matricula` | Hechos | `docente_id` + `anio_lectivo` | Nivel del curso en que se matriculó cada docente (helpdesk) |

---

## Cómo se construye `fct_docentes`

1. **Unión de los años:** apila 2023, 2024, 2025 y 2026 desde las vistas `stg_docentes_<año>` (capa Silver).
2. **Métricas seguras:** los puntajes y la asistencia llegan limpios desde staging; un texto como «No presentó» o
   «-» queda como `NULL` para que los promedios no se rompan.
3. **Llaves a las dimensiones:**
   - `docente_id`, `codigo_dane` y `grupo_id` se heredan tal cual.
   - `perfil_id` es una llave sustituta: `md5(docente_id || '-' || anio_lectivo)`. Permite seguir cómo cambia el
     perfil de un docente de un año a otro.
   - `mcer_entrada_id` y `mcer_salida_id` convierten el nivel MCER en su número de `dim_mcer` (`PRE A1`, `PRE-A1`
     y `PRE_A1` se leen igual). Así se pueden comparar niveles y calcular avances.

---

## Estandarización de columnas entre años

Cada encabezado del Excel se lleva a un nombre estándar en la carga (capa Bronze), con
[`config/column_mapping.yaml`](../../config/column_mapping.yaml) como **única fuente** del mapeo por año. Reglas:

1. **Identificador:** `docente_id` (N° de documento) es la llave para seguir a un docente entre años.
2. **Columnas que un año no trae:** quedan en `NULL`, para que todos los años tengan las mismas columnas.
3. **Nombres:** si el nombre completo viene incompleto, se arma con nombres y apellidos.
4. **Textos en columnas numéricas** (puntajes, asistencia, edad): se convierten a `NULL`.

---

## Por qué no hay llaves primarias ni foráneas físicas en PostgreSQL

Las tablas de `marts` no declaran `PRIMARY KEY` ni `FOREIGN KEY`. Es una práctica habitual en un almacén analítico
construido con dbt:

- **dbt reconstruye las tablas en cada ejecución** (borra y vuelve a crear). Las restricciones físicas entre tablas
  bloquearían ese proceso.
- **La integridad se valida en dbt**, no en la base: las pruebas `unique`, `not_null` y `relationships` de
  [`_marts.yml`](../../dbt_project/models/marts/_marts.yml) detienen el pipeline antes de publicar datos con errores.
- **Las tablas son de solo lectura** para el tablero y los análisis: nadie inserta ni modifica filas a mano, que es
  lo que protegen esas restricciones en un sistema transaccional.

---

Consultas de ejemplo sobre este modelo en [consultas_sql.md](../05_analitica/consultas_sql.md).
