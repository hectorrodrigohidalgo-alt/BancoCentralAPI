# `ipc-panel.tsx`: coordinar selección, datos y meta

## Para qué sirve

Es la parte visible del IPC: elige inicialmente el último año con observaciones, permite cambiarlo y presenta el gráfico, la fuente o un mensaje. Por ejemplo, pasar de 1991 a 1995 debe cambiar juntos datos y referencia, aunque las respuestas de red lleguen en distinto orden.

## Dónde participa

Código: [src/app/ipc-panel.tsx](../../src/app/ipc-panel.tsx). [page.tsx](../../src/app/page.tsx) lo carga con `dynamic` y `ssr: false`. Consulta la [ruta IPC](ipc-route.ts.md), importa únicamente el tipo de [ipc.ts](ipc.ts.md), calcula la meta con [inflation-target.ts](inflation-target.ts.md) y entrega las propiedades al [gráfico compartido](../../src/app/indicator-chart.tsx), explicado en la [guía general](README.md).

Las pruebas de [selección reciente](latest-selection.spec.ts.md), [año vacío](empty-year.spec.ts.md) y [error](query-error.spec.ts.md) permiten seguir sus principales transiciones.

## Cómo funciona paso a paso

### 1. Entrada de cliente e importaciones

`"use client"` declara una entrada de componentes de cliente: necesita estado, efectos y eventos. Importa `useEffect`, `useRef` y `useState`, funciones de React conocidas como hooks. `import type { IpcObservation }` se usa para comprobar tipos durante el desarrollo y no lleva las funciones de servidor al navegador. `IpcPanel()` no recibe propiedades; su salida es JSX.

### 2. Estado y meta derivada

| Nombre | Inicio | Para qué se usa |
| --- | --- | --- |
| `year` | `""` | Año seleccionado como texto, igual que el valor de `<select>`. |
| `years` | `[]` | Años numéricos ofrecidos en orden descendente. |
| `observations` | `[]` | Registros que podrá dibujar el gráfico. |
| `isEmpty` | `false` | Indica que una consulta vigente terminó sin registros. |
| `hasError` | `false` | Indica que una consulta de datos falló. |
| `requestVersion` | Referencia con `0` | Número de la última petición de cambio de año. |

`const [year, setYear] = useState("")` extrae el valor y su función de actualización. Un setter pide un nuevo render; no reasigna la variable de la ejecución actual. `target = getInflationTarget(Number(year))` se recalcula al renderizar: no es un estado independiente que pueda olvidarse de actualizar.

### 3. Efecto inicial: dos consultas

`useEffect(..., [])` configura el trabajo de montaje. Una variable local `active = true` permite comprobar si ese efecto sigue vigente. React puede repetir montaje y limpieza en desarrollo; cada ejecución conserva su propio indicador.

La primera consulta usa `/api/ipc`. Comprueba `response.ok`, lee el JSON y, si sigue activa, toma el año de `observations[0]?.indexDateString.slice(-4) ?? ""`, guarda la lista y calcula si está vacía. Si falla, borra el año y activa el error. El año inicial se deduce de los datos devueltos, no del reloj del navegador.

La segunda consulta usa `/api/ipc?coverage=true`. Un HTTP fallido se convierte en `null`. Si llega cobertura válida y el efecto sigue activo, crea una lista con `Array.from`: la longitud es `lastYear - firstYear + 1` y cada posición vale `lastYear - index`. Si hay un fallo de red o procesamiento, deja `years` vacío. No activa `hasError` por un fallo de cobertura.

La limpieza devuelve una función que pone `active = false`. Las peticiones pueden seguir en la red, pero sus continuaciones iniciales no actualizan estado después de esa limpieza.

### 4. Cambiar de año y descartar respuestas antiguas

```ts
// Fragmento anotado: ++ incrementa y entrega el nuevo número de petición.
const version = ++requestVersion.current;
setYear(selectedYear); // Actualiza el selector.
setObservations([]);   // Retira datos del año anterior durante la espera.
setIsEmpty(false);
setHasError(false);
```

`changeYear(selectedYear: string)` hace lo anterior y pide `/api/ipc?year=${selectedYear}`. Cada llamada conserva su `version` local. Tras comprobar el estado HTTP y leer el JSON, compara esa versión con la referencia actual: si difieren, retorna sin guardar nada. Si coinciden, guarda datos y estado vacío.

El `catch` también comprueba la versión antes de limpiar datos y mostrar error. Una respuesta vieja, sea correcta o fallida, no sustituye el resultado de una selección posterior. No hay cancelación con `AbortController`. El contador se usa para `changeYear`; las consultas del efecto inicial se protegen mediante `active`.

### 5. Describir la interfaz con JSX

La sección se nombra con el encabezado `ipc-title`. Si `year` no está vacío, muestra el `<label>` «Año IPC» y un selector controlado por `value={year}`. `onChange` entrega el nuevo texto a `changeYear`. Sus opciones se construyen con `map`; `key` da identidad a cada opción. Si no hay cobertura disponible, ofrece solo `[Number(year)]`.

Si hay error muestra un párrafo con `role="alert"`; si terminó vacío muestra uno con `role="status"`. Solo cuando `observations.length > 0` monta `IndicatorChart` en modo `single`, unidad IPC y referencia del año. Con datos y sin meta muestra «No hay una meta de inflación documentada para … en este sitio.». Con datos y meta muestra «Fuente:» y su enlace. Sin datos no hay gráfico, referencia visible ni enlace.

No existe un estado ni mensaje explícito de «cargando». Al cambiar de año hay un intervalo sin gráfico; cuando la primera consulta queda vacía o falla tampoco se muestra selector porque no se conoce un año.

## Conceptos necesarios

| Construcción | Explicación |
| --- | --- |
| `useState<number[]>([])` | Estado que permite una lista de números; los tipos no validan el JSON. |
| `useRef(0)` y `.current` | Conserva un contador entre renders sin provocar otro render al modificarlo. |
| `.then(...).catch(...)` | Procesa una promesa correcta o un fallo; `void` no elimina ese manejo. |
| Función de limpieza del efecto | Se ejecuta antes de volver a configurarlo o cuando se desmonta. |
| `?.` y `??` | Evitan acceder al primer dato ausente y permiten usar texto vacío como alternativa. |
| `target?.value` | Entrega `undefined` al gráfico si no hay meta; no inventa un número. |
| `year && <label>…` | Solo incluye ese elemento cuando el texto del año es verdadero en una condición. |

Un componente controlado recibe su valor desde el estado y actualiza ese estado ante un evento. Una referencia sirve aquí para recordar cuál petición sigue siendo válida; las observaciones sí son estado porque deben cambiar la pantalla.

## Ejemplo completo

Ejemplo **simulado** de respuestas fuera de orden:

| Paso | Selección / versión | Datos visibles |
| --- | --- | --- |
| Inicio | 1995 / 0 | Diciembre 1995: 8.2 %, meta 8 % para diciembre. |
| Seleccionar 1991 | 1991 / 1 | Se retira el gráfico; petición A pendiente. |
| Seleccionar 1995 | 1995 / 2 | Sigue sin gráfico; petición B pendiente. |
| Responde B | 1995 / 2 | Se guarda 8.2 % y se dibuja meta 8 %. |
| Responde A con 18.7 % | 1995 / 2 | Se ignora porque su versión 1 ya no coincide. |

Si la respuesta B fuera `[]`, se mostraría el mensaje de año sin datos; si fallara, la alerta de consulta. Una respuesta A tardía no cambia ninguno de esos estados. La [prueba de concurrencia](latest-selection.spec.ts.md) reproduce el orden de respuestas exitosas y la retirada del gráfico durante una nueva espera.

## Qué conviene recordar

Selección, observaciones y meta deben describir el mismo año. Limpiar al consultar evita mostrar datos anteriores bajo una selección nueva. Mantén la comparación de versión tanto en éxito como en error. El fallo de cobertura usa una alternativa de selector, y no debe confundirse con datos vacíos. El panel confía en el formato de fechas y JSON; sus tipos no comprueban esas estructuras en ejecución. La accesibilidad completa depende también del gráfico compartido y de verificar la lectura con tecnologías de asistencia.
