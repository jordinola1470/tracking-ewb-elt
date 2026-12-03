# Tablero · Formación docente en inglés

> Parte de la [documentación del proyecto](../../README.md#documentación).

Aplicación **Next.js** con inicio de sesión (**Auth.js**: Google y Microsoft), publicada en **Vercel**.
Lee las tablas finales `tab_*` de Supabase con el rol de **solo lectura** `ewb_tablero`.
**El tablero no calcula:** todos los cálculos están en dbt (`dbt_project/models/tablero/`); aquí solo se filtra por año y se dibuja.

## Estructura

```
tablero/
├── src/
│   ├── auth.ts                         Login con Google y Microsoft (Auth.js)
│   ├── app/
│   │   ├── page.tsx                    Página principal: sin sesión → /login; con sesión → datos + tablero
│   │   ├── login/page.tsx              Botones "Iniciar sesión con Google / Microsoft"
│   │   ├── api/auth/[...nextauth]/     Rutas internas del login
│   │   └── globals.css                 Diseño: variables de color/tipografía y clases
│   ├── lib/
│   │   ├── db.ts                       Conexión de solo lectura (servidor)
│   │   └── datos.ts                    Lectura de las tablas tab_* (servidor)
│   └── componentes/
│       ├── Tablero.tsx                 Pestañas, filtro de año, búsqueda y selección
│       ├── analitica/                  Componentes ana_*
│       ├── perfiles/                   Componentes per_*
│       └── comunes/graficos.tsx        Gráficos d3 reutilizables
├── .env.example                        Plantilla de variables (sin valores reales)
└── package.json                        Dependencias y comandos (dev, build)
```

## Cómo editar

| Quiero cambiar… | Archivo |
| :--- | :--- |
| Un indicador, gráfico o tabla de **Analítica** | `src/componentes/analitica/` (busca el nombre `ana_*`) |
| La lista, ficha o historial de **Perfiles** | `src/componentes/perfiles/per_componentes.tsx` |
| Cómo se dibuja un tipo de gráfico (barras, torta) | `src/componentes/comunes/graficos.tsx` |
| Colores, tipografía o espacios | `src/app/globals.css` |
| Barra vertical, título superior, botones de arriba a la derecha | `src/componentes/Tablero.tsx` (estilos en `globals.css`, clases `mk-lateral`, `mk-cabecera`, `mk-acciones`) |
| Ancho de la barra vertical | `globals.css`, regla `.mk-app` (`grid-template-columns`) |
| Qué columnas se leen de cada tabla | `src/lib/datos.ts` |
| Avisos (actualizado el) e Información de la barra superior | `src/componentes/comunes/barra_avisos.tsx` |
| Menú del perfil (Cerrar sesión) | `src/componentes/comunes/menu_perfil.tsx` |
| Logos de los aliados | `public/logos/` (título en `Tablero.tsx`, portada del fact sheet en `rep_fact_sheet.tsx`, inicio de sesión en `src/app/login/page.tsx`) |
| Textos del ícono ⓘ de cada gráfico | `src/componentes/analitica/ana_graficos.tsx` (constante `INFO`) |
| El fact sheet (pestaña Reporte) y su PDF | `src/componentes/reporte/rep_fact_sheet.tsx` (estilos de impresión en `globals.css`, `@media print`) |
| **Los datos o cálculos** | dbt: `dbt_project/models/tablero/` (no en el tablero) |

## Componentes y su fuente

Cada componente tiene el atributo `data-componente="<nombre>"` para ubicarlo en la página.

| Componente | Tabla dbt |
| :--- | :--- |
| `ana_filtro_anio`, `ana_texto_resumen`, `ana_kpi_*`, `ana_graf_constancia_anio`, `ana_graf_pruebas_presentadas` | `tab_kpis_anio` |
| `ana_graf_constancia_nivel`, `ana_graf_nivel_formacion` | `tab_pruebas_nivel_anio` |
| `ana_graf_constancia_cargo` | `tab_constancia_cargo_anio` |
| `ana_graf_permanencia` | `tab_permanencia` |
| `per_buscador`, `per_tabla_docentes`, `per_ficha_docente` | `tab_perfiles` |
| `per_tabla_historial` | `tab_historial` |
| `ana_graf_ied_atendidas` · `ana_graf_cargo_docentes` · `ana_graf_nivel_ultimo` | `tab_totales` + `tab_kpis_anio` · `tab_cargo_docentes` · `tab_nivel_ultimo` |
| `rep_fact_sheet` | `tab_fs_resumen`, `tab_fs_anio`, `tab_fs_distribucion` |

## Paleta de colores

Mezcla de los dos colores institucionales sobre **fondo gris** con **paneles blancos** (sin modo oscuro).
Color principal azul petróleo `#0C343D` y verde institucional `#40984C`. Las variables viven en `src/app/globals.css`.

| Variable | Color | Uso |
| :--- | :--- | :--- |
| `--marca-principal` | `#0C343D` | Color principal: títulos, KPIs, pestaña activa, primera serie de los gráficos |
| `--marca-verde` | `#40984C` | Color secundario: subcategoría activa, acentos, segunda serie de los gráficos |
| `--marca-texto` | `#141C28` | Texto general |
| `--principal-medio` | `#617B81` | Tercera serie de los gráficos (principal con blanco) |
| `--verde-medio` | `#8CC194` | Cuarta serie de los gráficos (verde con blanco) |
| `--mezcla` | `#266644` | Quinta serie (mitad principal, mitad verde) |
| `--principal-claro` | `#DBE1E2` | Bordes, ejes y fondo del rayado "sin prueba" |
| `--principal-suave` | `#F3F5F5` | Tarjetas dentro de los paneles, filas alternas de las tablas |
| `--verde-claro` | `#D9EBDB` | Fila elegida, estado "Sí" y píldoras de permanencia |
| `--color-fondo` | `#D5DCDE` | Fondo gris de la página (más oscuro para dar contraste a los paneles blancos) |
| `--marca-negro` | `#22333B` | Gris pizarra con matiz azul petróleo: títulos y números principales, opción elegida de la barra lateral, píldora EwB, botón de descarga (ejes e íconos ⓘ en `--negro-suave` `#56676D`) |

Orden de uso en gráficos: `--chart-1` (principal) → `--chart-2` (verde) → `--chart-3` → `--chart-4` → `--chart-5`.
Para cambiar un color en todo el tablero, se edita solo la variable en `globals.css`.

**Reglas de estilo**
- **Título:** siempre en MAYÚSCULAS, **Arial Bold** (también los títulos de sección).
- **Bordes:** de **1 px** (variable `--borde`); esquinas redondeadas y píldoras (`--radio-pildora`).
- **Sombras (efecto 3D):** paneles, etiquetas, botones y píldoras usan `--sombra` / `--sombra-suave`.
- **Rayado con contraste:** lo "sin dato" (sin prueba, sin constancia) va rayado oscuro sobre claro del mismo color.

**Distribución de la página**
- **Arriba:** contenedor del título (franja oscura en degradado) con botones buscar/avisos/información y el perfil del usuario.
- **Izquierda:** barra vertical a la altura de la ventana: EwB, navegación (Analítica, Perfiles), usuario con botón salir y el sello "Desarrollado por TeseoDev · Medellín ©".
- **Derecha:** la hoja elegida; es lo único que se desplaza. En Analítica, arriba van el resumen del año y Histórico / Por año.

**Orden de la vista Analítica**
1. **Histórico · todos los años** (no usa filtros): `ana_graf_constancia_anio` (barras verticales apiladas con %), `ana_graf_permanencia`.
2. **Por año** (todo responde al filtro): `ana_filtro_anio`, `ana_texto_resumen`, `ana_kpi_*` (participaciones, docentes únicos, IED únicas, constancia, asistencia), `ana_graf_nivel_formacion` (ancho), `ana_graf_constancia_nivel`, `ana_graf_constancia_cargo`, `ana_graf_pruebas_presentadas` (Entrada, Salida, Sin prueba de entrada, Sin prueba de salida).

## Desarrollo local

```bash
cd tablero
npm install
cp .env.example .env.local      # completar con valores reales (nunca se sube)
npm run dev                     # http://localhost:3000
```

Para revisar el diseño sin credenciales de Google/Microsoft, en `.env.local` agrega `TABLERO_SIN_LOGIN=1`
(solo funciona con `npm run dev`; en producción se ignora). Apunta los `TABLERO_DB_*` a **staging** (datos ficticios).

## Seguridad

- Sin sesión, la página solo responde con la redirección a `/login`: ningún dato sale del servidor.
- Las credenciales de la base solo existen en el servidor (Vercel); el navegador nunca las ve.
- `ewb_tablero` solo puede leer `public` y sus transacciones son de solo lectura.
