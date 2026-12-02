# `ipc.ts`: obtener observaciones y cobertura

## Para qué sirve

Este módulo consulta al Banco Central desde el servidor. Por ejemplo, `getIpcSeries(2025)` obtiene observaciones de la variación del IPC en doce meses para 2025. No calcula esa variación a partir de un índice ni consulta la variación mensual.

## Dónde participa

Código: [src/lib/ipc.ts](../../src/lib/ipc.ts). Lo utiliza [ipc-route.ts](ipc-route.ts.md), que entrega sus resultados al [panel](ipc-panel.tsx.md). [ipc.test.mjs](ipc.test.mjs.md) sustituye la conexión al proveedor para comprobar parámetros, filtrado y fallos. El panel importa únicamente su tipo mediante `import type`, no sus funciones de servidor. Vuelve al [recorrido general](README.md) para ver el gráfico.

## Cómo funciona paso a paso

1. `import "server-only"` marca el módulo para impedir su uso como código de cliente. La variable de entorno `BCCH_API_TOKEN` se lee aquí, en el servidor.
2. `IpcObservation` describe tres campos de texto: fecha `indexDateString`, valor `value` y estado `statusCode`. Una fecha de ejemplo es `"01-03-2025"`; no es una instancia de `Date`.
3. `getIpcSeries(year)` devuelve inmediatamente `[]` si el año es menor que 1929. Para el resto crea una `URL` del servicio `SieteRestWS.ashx` y construye sus parámetros con `URLSearchParams`, que codifica los valores correctamente.
4. La consulta usa `function=GetSeries` y `timeseries=F074.IPC.IND.Z.EP09.C.M`. Empieza el 1 de enero, salvo en 1929, que empieza el 1 de marzo. Termina el 31 de diciembre del año solicitado.
5. Dentro de `try`, espera `fetch` y después `response.json()`. Comprueba tanto el éxito HTTP (`response.ok`) como `Codigo === 0`, que es el indicador de éxito del proveedor. Un HTTP 200 con `Codigo` distinto de cero también falla.
6. Lee `data.Series.Obs ?? []`: si `Obs` es nulo o indefinido, usa una lista vacía. Conserva solo observaciones válidas con este filtro:

```ts
// Todas las condiciones deben cumplirse; no se exige que el valor sea positivo.
statusCode === "OK" && typeof value === "string"
  && value.trim() !== "" && Number.isFinite(Number(value))
```

7. Devuelve los registros conservando sus valores como texto y su orden de entrada. El filtro comprueba estado y valor, no formato de fecha. `catch` convierte fallos de HTTP, código del proveedor, red, JSON o lectura de su estructura en «No fue posible consultar el IPC. Intenta nuevamente.», sin propagar el detalle interno.
8. `getLatestIpcYear()` hace otra consulta con `function=SearchSeries` y `frequency=MONTHLY`. Busca el identificador exacto de esta serie, toma `lastObservation`, lo divide por `-` y convierte su tercer segmento en año. No usa la serie de índice ni la fecha actual.
9. `getIpcCoverage()` repite la consulta de catálogo, toma `firstObservation` y `lastObservation` de esa misma serie y devuelve `{ firstYear, lastYear }`. `Math.max(1929, añoInicial)` fija el límite inferior de la cobertura admitida.

Las dos funciones de catálogo suponen que existen `SeriesInfos`, la serie buscada y las fechas esperadas; no comprueban `response.ok` ni `Codigo` como lo hace `getIpcSeries`. Sus errores no tienen `catch` local: la ruta los captura. No hay una validación completa del JSON en tiempo de ejecución.

## Conceptos necesarios

| Sintaxis o herramienta | Cómo leerla |
| --- | --- |
| `async` y `Promise<IpcObservation[]>` | La función entregará una lista en el futuro; una excepción rechaza la promesa. |
| `await` | Espera una operación asíncrona dentro de la función. |
| `process.env.BCCH_API_TOKEN!` | `!` afirma a TypeScript que existe; no crea ni verifica la variable al ejecutar. |
| `find(({ seriesId }) => ...)` | Busca el primer registro que coincide; la desestructuración extrae el campo. |
| `split("-")[2]` | Separa `DD-MM-AAAA` y toma el tercer elemento, contando desde cero. |
| `Number.isFinite(Number(value))` | Convierte el texto y rechaza resultados como `NaN` o infinito. |
| `?? []` | Sustituye solo ausencia, no valida cualquier estructura recibida. |

Las entradas de las tres funciones son un año numérico o ningún argumento para las de catálogo. Las salidas son una lista, un año o un objeto de cobertura. No mantienen estado de React: cada llamada consulta y devuelve su resultado.

## Ejemplo completo

Ejemplo **simulado**: `getIpcSeries(1929)` envía fechas `1929-03-01` y `1929-12-31`. Supongamos que el proveedor responde `Codigo: 0` y estos registros dentro de `Series.Obs`:

| Mes | `value` | `statusCode` | Resultado |
| --- | --- | --- | --- |
| Marzo | `"-0.4"` | `OK` | Se conserva. |
| Abril | `"0"` | `OK` | Se conserva. |
| Mayo | `" "` | `OK` | Se descarta por texto vacío al quitar espacios. |
| Junio | `"4"` | `ND` | Se descarta por estado. |

La función devuelve los dos primeros objetos originales. Si se llama con 1928, devuelve `[]` sin realizar ninguna petición. Si falla la red con 1929, rechaza la promesa con el mensaje público; la [ruta](ipc-route.ts.md) lo convierte en HTTP 502.

## Qué conviene recordar

La cobertura admitida empieza en marzo de 1929, aunque el catálogo pueda anunciar fechas anteriores. Cero y negativos son válidos. No se ordenan, completan ni convierten permanentemente los valores. Las funciones de catálogo no verifican tantos casos como la consulta anual; documentar el tipo no equivale a validar el proveedor. Mantén el token en el servidor y evita imprimir la URL completa que lo contiene.
