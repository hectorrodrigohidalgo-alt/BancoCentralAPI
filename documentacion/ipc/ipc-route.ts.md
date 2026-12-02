# `ipc-route.ts`: responder las peticiones del IPC

## Para qué sirve

Traduce una petición a nuestra API en una llamada de servidor y devuelve JSON. Por ejemplo, `/api/ipc?year=2024` pide las observaciones de 2024, mientras `/api/ipc?coverage=true` pide los límites del selector.

## Dónde participa

Código: [src/routes/ipc-route.ts](../../src/routes/ipc-route.ts). Lo llama el manejador de Next.js [api/[indicator]/route.ts](../../src/app/api/%5Bindicator%5D/route.ts), que espera `params` y delega según `indicator`. Este archivo auxiliar no crea una ruta por su ubicación en `src/routes`: la entrada pública es el archivo de `src/app/api/`.

Importa las tres funciones de [ipc.ts](ipc.ts.md). Sus respuestas llegan a [ipc-panel.tsx](ipc-panel.tsx.md). Las pruebas de la API están en [ipc.test.mjs](ipc.test.mjs.md); el tratamiento visible del fallo está en [query-error.spec.ts](query-error.spec.ts.md). La [guía general](README.md) conecta este recorrido con la página y el gráfico.

## Cómo funciona paso a paso

1. Importa `getIpcCoverage`, `getIpcSeries` y `getLatestIpcYear` con sus nombres exportados.
2. Exporta una función `async GET(request: Request)`. Recibe una petición HTTP y finalmente resuelve una `Response`. No devuelve JSX ni mantiene estado de pantalla.
3. Crea `new URL(request.url)`, extrae `searchParams` y lee `year`. Si falta, obtiene `null`; si está presente, obtiene texto.
4. Dentro de `try`, comprueba primero `coverage`. Solo el texto exacto `"true"` activa esta rama. Espera `getIpcCoverage()` y retorna JSON inmediatamente, incluso si también hay `year`.
5. Si no pidió cobertura, elige el año. Con `year === null` espera el último año disponible; en otro caso convierte el texto con `Number(year)`.
6. Espera `getIpcSeries(selectedYear)` y responde JSON. Una lista vacía también es una respuesta correcta, con HTTP 200.
7. Si alguna operación dentro del `try` falla, `catch` devuelve `{ error: "No fue posible consultar el IPC. Intenta nuevamente." }` con HTTP 502, que comunica el fallo al consultar el servicio del que dependemos.

```ts
// Fragmento anotado: solo ausencia del parámetro activa la búsqueda del último año.
const selectedYear = year === null ? await getLatestIpcYear() : Number(year);
return Response.json(await getIpcSeries(selectedYear));
```

## Conceptos necesarios

| Concepto | Aplicación aquí |
| --- | --- |
| `Request` / `Response` | Objetos web para leer la petición y construir la respuesta. |
| Parámetros de consulta | Pares tras `?` en la URL; `year` y `coverage` se leen por nombre. |
| `Response.json(...)` | Convierte un objeto o lista en una respuesta JSON; sin opciones usa estado 200. |
| `async` / `await` | Permiten esperar al proveedor sin devolver una respuesta antes de tener resultado. |
| `try` / `catch` | Separan el resultado correcto del fallo de cualquiera de las consultas esperadas. |
| `return` temprano | La rama de cobertura termina la función; no consulta observaciones. |

El archivo no valida que `year` sea un entero dentro de la cobertura. `Number("")` produce cero y `Number("abc")` produce `NaN`. No hay aquí una respuesta 400 específica para entradas inválidas. La construcción de la URL y la lectura inicial están antes del `try`; las peticiones habituales de Next.js tienen URL absoluta válida. No atribuyas al `catch` una protección de cada línea del archivo.

## Ejemplo completo

Ejemplo **simulado** de entrada: `GET /api/ipc?year=2024`.

1. `year` contiene `"2024"`; no hay `coverage=true`.
2. `selectedYear` queda en `2024` sin consultar el catálogo del último año.
3. La biblioteca recibe 2024 y devuelve `[{ indexDateString: "01-12-2024", value: "4.5", statusCode: "OK" }]`.
4. La respuesta es HTTP 200 con esa lista como cuerpo; el panel presenta diciembre y su meta correspondiente.

Con `/api/ipc` se consulta primero el catálogo y después la serie del último año. Con `/api/ipc?coverage=true&year=2024` solo se devuelve cobertura. Si el proveedor falla, la ruta responde 502 con el mensaje público y el panel muestra su alerta; una respuesta `[]` muestra el estado vacío, sin alerta.

## Qué conviene recordar

La prioridad de cobertura y la distinción entre parámetro ausente y vacío afectan al recorrido. El código no valida años como las rutas de rangos de otros indicadores. El token y las URLs del proveedor permanecen en [ipc.ts](ipc.ts.md); esta respuesta no los incluye. El navegador consulta nuestra API y comprueba su estado HTTP antes de usar los datos.
