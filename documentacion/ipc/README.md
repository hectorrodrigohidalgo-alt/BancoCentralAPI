# IPC: guía para desarrolladores junior

Esta guía explica el código actual de la historia 5.2. Está pensada para quien conoce variables, funciones y HTML y empieza con React, TypeScript, Next.js y ECharts. Hay 22 documentos de archivos y esta guía general. Todos conservan el nombre del archivo original más `.md`.

La pantalla muestra la **variación del IPC en doce meses (%)** para un año y la meta de inflación documentada para ese año. No calcula el índice, la variación mensual ni un pronóstico. Los datos numéricos de los recorridos y de las pruebas son **simulados**, salvo las metas que se transcriben del catálogo del código; no describen publicaciones actuales del proveedor.

## Índice y orden de lectura

Lee primero esta guía, después los cuatro archivos de implementación, las dos pruebas de integración y los casos de navegador que te interesen. Cada documento recorre su archivo en orden y termina con un ejemplo y recordatorios.

| Orden | Documento | Responsabilidad |
| --- | --- | --- |
| 1 | [ipc.ts](ipc.ts.md) | Consulta de observaciones y cobertura en el servidor. |
| 2 | [inflation-target.ts](inflation-target.ts.md) | Catálogo de metas, vigencias y fuentes. |
| 3 | [ipc-route.ts](ipc-route.ts.md) | Respuestas de nuestra API. |
| 4 | [ipc-panel.tsx](ipc-panel.tsx.md) | Selector, consultas y estados de pantalla. |
| 5 | [ipc.test.mjs](ipc.test.mjs.md) | Nueve pruebas de consulta y API con proveedor simulado. |
| 6 | [inflation-target.test.mjs](inflation-target.test.mjs.md) | Tres pruebas del catálogo histórico. |
| 7 | [initial-year.spec.ts](initial-year.spec.ts.md) | Año inicial según los datos disponibles. |
| 8 | [coverage-years.spec.ts](coverage-years.spec.ts.md) | Opciones del selector. |
| 9 | [annual-chart.spec.ts](annual-chart.spec.ts.md) | Eje anual y consulta con el puntero. |
| 10 | [change-year.spec.ts](change-year.spec.ts.md) | Actualización de observaciones. |
| 11 | [latest-selection.spec.ts](latest-selection.spec.ts.md) | Respuestas que llegan fuera de orden. |
| 12 | [point-target.spec.ts](point-target.spec.ts.md) | Meta puntual y su fuente. |
| 13 | [range-target.spec.ts](range-target.spec.ts.md) | Banda histórica y distinción respecto de tolerancia. |
| 14 | [historical-targets.spec.ts](historical-targets.spec.ts.md) | Cambios de vigencia y fuente. |
| 15 | [undocumented-target.spec.ts](undocumented-target.spec.ts.md) | Ausencia de meta documentada. |
| 16 | [incomplete-year.spec.ts](incomplete-year.spec.ts.md) | Meses ausentes, negativos y cero. |
| 17 | [empty-year.spec.ts](empty-year.spec.ts.md) | Respuesta vacía y recuperación. |
| 18 | [query-error.spec.ts](query-error.spec.ts.md) | Fallos HTTP y de red. |
| 19 | [accessible-year.spec.ts](accessible-year.spec.ts.md) | Descripción de los doce meses. |
| 20 | [mobile-months.spec.ts](mobile-months.spec.ts.md) | Etiquetas de meses en móvil. |
| 21 | [target-label-contrast.spec.ts](target-label-contrast.spec.ts.md) | Contraste de texto sobre la banda. |
| 22 | [target-band-scale.spec.ts](target-band-scale.spec.ts.md) | Banda completa en la escala vertical. |

## Vocabulario antes de leer el código

| Término | Significado aquí |
| --- | --- |
| Módulo | Archivo que comparte funciones o tipos mediante `export`; otro archivo los usa mediante `import`. |
| Tipo | Descripción de los valores permitidos en TypeScript; no valida por sí sola un JSON recibido. |
| Componente | Función de React que describe una parte de la pantalla. |
| JSX | Etiquetas parecidas a HTML con expresiones JavaScript entre `{}`. |
| Propiedad o prop | Dato que un componente entrega a otro, por ejemplo `indicator="ipc"`. |
| Estado y render | React conserva un valor de estado; al actualizarlo vuelve a ejecutar el componente para calcular su interfaz. |
| Efecto | Trabajo que React ejecuta después de renderizar, como iniciar una consulta o un gráfico. |
| Referencia | Contenedor que conserva un valor entre renders sin provocar otro render al cambiarlo. |
| Promesa | Resultado futuro de una operación; `await` espera ese resultado y `.then()` procesa su llegada. |
| HTTP, API y endpoint | Protocolo de peticiones, interfaz de datos y URL que las atiende, como `/api/ipc`. |
| JSON | Formato de texto para transmitir objetos y listas; `response.json()` lo convierte en valores JavaScript. |
| Observación | Registro con `indexDateString`, `value` y `statusCode`. |
| Cobertura | Años inicial y final disponibles; no garantiza doce meses válidos en cada año. |
| Meta y vigencia | Referencia de inflación y período al que corresponde: diciembre o continuo. |
| SVG | Elementos gráficos que ECharts inserta en el documento del navegador. |
| Tooltip | Texto que aparece al colocar el puntero sobre un mes. |
| Aserción | Comprobación de una prueba; falla si lo obtenido difiere de lo esperado. |
| Mock y E2E | Un mock sustituye una dependencia con datos controlados; E2E comprueba la experiencia usando un navegador. |

En los fragmentos, `[]` representa una lista y `T[]` una lista de elementos del tipo `T`. `number | undefined` permite un número o ausencia. `===` compara tipo y valor; `!==` comprueba diferencia. `&&` encadena condiciones y en JSX permite mostrar una etiqueta si la condición se cumple. `condición ? a : b` elige una alternativa. `?.` evita leer una propiedad de `null` o `undefined`; `??` proporciona un reemplazo solo para esos dos valores. Cero sigue siendo un valor válido.

Una función flecha, como `(item) => Number(item.value)`, puede pasarse a otra función para que la ejecute después: es un **callback**. `map` transforma cada elemento de una lista y `filter` conserva los que cumplen una condición. `throw` señala un error; `catch` lo atiende. `void fetch(...)` inicia una promesa sin esperar su resultado en esa línea; los `.catch()` posteriores siguen siendo necesarios.

## Recorrido completo de una consulta anual

1. [page.tsx](../../src/app/page.tsx) es un componente de cliente y carga `IpcPanel` con `dynamic(() => import("./ipc-panel"), { ssr: false })`. Esto evita prerenderizar ese panel en el servidor; se monta en el navegador. No espera a que el usuario elija IPC: la página lo incluye junto con UF y dólar.
2. Al montarse, [ipc-panel.tsx](../../src/app/ipc-panel.tsx) inicia dos consultas independientes: `/api/ipc` para el último año con datos y `/api/ipc?coverage=true` para las opciones del selector. Ninguna lleva credenciales del Banco Central.
3. [api/[indicator]/route.ts](../../src/app/api/%5Bindicator%5D/route.ts) espera `params`, una promesa de Next.js. Si `indicator` es `ipc`, delega en [ipc-route.ts](../../src/routes/ipc-route.ts). Los otros indicadores tienen sus propios manejadores; uno desconocido recibe 404.
4. Sin `year`, la ruta pide a [ipc.ts](../../src/lib/ipc.ts) el año de la última observación de la serie `F074.IPC.IND.Z.EP09.C.M`. Usa `SearchSeries` mensual y después `GetSeries` para ese año. No usa el reloj ni la fecha de actualización del catálogo para elegirlo.
5. El módulo de servidor conserva observaciones con estado `OK` y texto numérico finito no vacío. Las fechas vienen como `DD-MM-AAAA`, los parámetros enviados al proveedor como `AAAA-MM-DD` y los valores se conservan como texto.
6. Ejemplo **simulado**: si el catálogo termina en `01-12-2025`, la API devuelve dos observaciones de 2025: enero `"4.9"` y diciembre `"3.5"`. El panel toma `2025` de la primera fecha. Una cobertura simulada 2023–2025 genera las opciones 2025, 2024 y 2023.
7. El panel consulta localmente [inflation-target.ts](../../src/lib/inflation-target.ts): para 2025 obtiene valor `3`, vigencia continua y fuente. Entrega las observaciones y esa referencia al gráfico compartido.
8. Al elegir 1991, limpia el gráfico anterior, conserva la selección y solicita `/api/ipc?year=1991`. Cuando llega la respuesta vigente, muestra sus datos y la banda 15–20 % rotulada para diciembre de 1991. El enlace de fuente también cambia.

La cobertura se limita desde **marzo de 1929**: antes de 1929 la consulta devuelve `[]` sin llamar al proveedor; para 1929 comienza el 1 de marzo. `getIpcCoverage()` usa el mayor entre 1929 y el año inicial del catálogo. Es una regla de esta implementación para la variación en doce meses, aunque los metadatos puedan comenzar antes.

## Cómo interviene el gráfico compartido existente

[indicator-chart.tsx](../../src/app/indicator-chart.tsx) ya existía y también sirve para UF y dólar. No es uno de los 22 archivos nuevos; su funcionamiento para IPC se explica aquí porque completa el recorrido.

El panel envía `result={{ mode: "single", observations }}`. Aunque el tipo interno usa `DollarObservation[]`, los registros IPC tienen los mismos campos y son compatibles por su estructura. El IPC usa la rama `single`; la rama de comparación de períodos corresponde al dashboard de otros indicadores.

El archivo registra los módulos de ECharts que necesita: línea, ejes y área de dibujo, leyenda, accesibilidad, línea y área de referencia, tooltip y salida SVG. Una referencia apunta al `<div>` de altura 360. Un efecto crea el gráfico con `init`, configura sus opciones con `setOption`, observa cambios de tamaño mediante `ResizeObserver` y llama a `resize`. La limpieza desconecta el observador y libera el gráfico con `dispose`. El efecto se repite cuando cambian datos, indicador, meta o vigencia.

```ts
// Fragmento anotado de la transformación específica de IPC.
[Number(item.indexDateString.slice(3, 5)) - 1, Number(item.value)]
// "01-03-2025", "0" se convierte en [2, 0]: marzo ocupa el índice 2.
```

El eje horizontal siempre contiene enero a diciembre. La serie contiene solo las observaciones publicadas, con su posición mensual explícita. No se agregan puntos para los meses ausentes ni se rellenan con cero; la línea puede unir puntos separados por meses sin dato. La descripción accesible y los tooltips describen las observaciones, no inventan valores para las doce etiquetas del eje.

| Opción de ECharts | Resultado en IPC |
| --- | --- |
| `aria.enabled` y `aria.label.description` | Nombre accesible con cada mes publicado y su porcentaje en español. |
| `tooltip.formatter` | Mes completo y valor con `%`; se consulta el punto de la serie. |
| `media` con `maxWidth: 600` | Abrevia las etiquetas a tres caracteres y las rota 55° según el ancho del gráfico; la otra configuración conserva nombres completos y rota 35°. |
| `markLine` con meta numérica | Línea rotulada `Meta de inflación: 3 %`, por ejemplo. |
| `markArea` con dos límites | Banda con ambos porcentajes; etiqueta interior de color `#172b3a`, sin borde de texto. |
| `yAxis.dataMax` con el límite superior de una banda | Incluye ese límite en la extensión de la escala; no fija el máximo del eje ni recorta observaciones más altas. |

Una meta para diciembre añade `(diciembre AAAA)` a su etiqueta, usando el año de la primera observación. Las bandas continuas añaden `(vigencia continua)`. Las líneas continuas muestran el porcentaje sin ese sufijo. La referencia se dibuja horizontalmente, incluso cuando la etiqueta dice diciembre; esa etiqueta expresa su vigencia, no una meta mensual para todos los puntos.

## Metas históricas y fuentes del catálogo

Los valores están escritos en el módulo, no se descargan con cada consulta. `horizon` indica `december` (diciembre) o `continuous` (continuo). La meta central de 3 % no se transforma en banda 2–4 % por la existencia de una tolerancia.

| Años | Referencia del código | Vigencia | Fuente enlazada por el código |
| --- | --- | --- | --- |
| 1991, 1992, 1993, 1994 | 15–20; 13–16; 10–12; 9–11 % | Diciembre | [Economía Chilena, diciembre 2008, cuadro 2, página 38 del PDF](https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38). |
| 1995–2000 | 8; 6.5; 5.5; 4.5; 4.3; 3.5 % respectivamente | Diciembre | Mismo cuadro de Economía Chilena. |
| 2001–2006 | 2–4 % | Continua | [Transición hacia el régimen monetario chileno actual, 2007, página 13](https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=13). |
| 2007–2026 | 3 % | Continua | [Transición, página 14](https://www.bcentral.cl/documents/33528/133214/bcch_presentac_163567_es.pdf/1a3f7733-6d0d-35d2-af94-d3448e7d56b0?t=1698139709970#page=14), con excepciones de fuente para 2018 y 2026. |
| 2018 | 3 % | Continua | [Memoria Anual 2018](https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/). |
| 2026 | 3 % | Continua | [Política Monetaria](https://www.bcentral.cl/areas/politica-monetaria). |

Fuera de 1991–2026 el catálogo actual devuelve `undefined`: significa que **este sitio** no tiene una meta documentada para ese año. El gráfico sigue mostrando los datos y aparece el aviso correspondiente, sin imponer 3 %. No hay lógica de cambios de vigencia dentro de un año ni extensión automática a años posteriores a 2026.

## Estados, concurrencia y accesibilidad

| Situación | Comportamiento actual |
| --- | --- |
| Primera consulta pendiente | No hay selector hasta conocer un año; no se muestra un mensaje de carga específico. |
| Cambio de año pendiente | Se retiran observaciones y mensajes anteriores; permanece el selector. |
| Lista vacía | `role="status"`: «Sin datos de IPC para el año seleccionado.»; no hay gráfico ni fuente. Si ocurre al inicio, tampoco hay selector. |
| Error de datos | `role="alert"`: «No fue posible consultar el IPC. Intenta nuevamente.»; no hay gráfico ni fuente. Al inicio se borra el año. |
| Fallo solo de cobertura | No se presenta un aviso de error de datos; si hay año, el selector ofrece ese único año como alternativa. |
| Respuesta antigua tras otra selección | Se ignora mediante el contador `requestVersion`, tanto en éxito como en error de `changeYear`. No se cancela la petición de red. |

El indicador `active` impide que las consultas iniciales actualicen estado tras limpiar el efecto. El contador protege los cambios de año; no es un mecanismo global que versione todas las consultas iniciales. No confundir «fuera de orden» de respuestas HTTP con orden cronológico de las observaciones: el módulo no ordena las observaciones recibidas.

La sección tiene nombre accesible mediante `aria-labelledby="ipc-title"`; el `<label>` nombra «Año IPC». El gráfico describe todos los meses publicados y sus porcentajes mediante ARIA, atributos que ayudan a las tecnologías de asistencia. Las pruebas verifican esos atributos, el contraste calculado y las etiquetas en móvil. La escucha efectiva con un lector de pantalla sigue siendo una comprobación manual distinta de inspeccionar el nombre accesible.

## Ejecutar y comprobar

Desde la raíz del repositorio, con Node.js 24 y dependencias instaladas según el [README del proyecto](../../README.md):

```powershell
npm.cmd run test:integration
npm.cmd run test:e2e -- e2e/ipc
```

Los dos documentos de integración indican cómo ejecutar cada archivo mediante el script de npm. Cada documento E2E incluye su comando exacto. [playwright.config.ts](../../playwright.config.ts) selecciona Chromium, usa `http://localhost:3000` y arranca el servidor de desarrollo; fuera de CI puede reutilizar uno ya abierto. Si falta Chromium, instala el navegador de Playwright en el entorno de desarrollo antes de ejecutar los E2E.

Las pruebas de integración sustituyen `fetch` del servidor; las de navegador interceptan peticiones a nuestra API, por lo que los casos controlados de IPC no requieren credenciales reales. Algunas pruebas no interceptan la consulta de cobertura; se señalan en sus documentos. Para consultar el proveedor real, configura `BCCH_API_TOKEN` solo en el entorno del servidor siguiendo el README, sin copiar valores a documentos, comandos ni código de cliente.

Estas explicaciones se contrastaron con los archivos actuales y con las guías locales de Next.js 16.4.6 en `node_modules/next/dist/docs/`. Como referencia adicional de sus convenciones, consulta [Route Handlers](https://nextjs.org/docs/app/api-reference/file-conventions/route) y [carga diferida de componentes](https://nextjs.org/docs/app/guides/lazy-loading).
