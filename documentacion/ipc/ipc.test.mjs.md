# `ipc.test.mjs`: comprobar consulta y API sin el proveedor real

## Para qué sirve

Reúne nueve pruebas de integración: ejecutan funciones reales del proyecto juntas y sustituyen solo `fetch`, la salida hacia el proveedor. Por ejemplo, una petición a la ruta pública se transforma en los parámetros correctos de una consulta anual sin utilizar un token real.

## Dónde participa

Código: [tests/ipc.test.mjs](../../tests/ipc.test.mjs). Importa [ipc.ts](ipc.ts.md) y el manejador público [api/[indicator]/route.ts](../../src/app/api/%5Bindicator%5D/route.ts), que delega en [ipc-route.ts](ipc-route.ts.md). Complementa las [pruebas del catálogo de metas](inflation-target.test.mjs.md) y los casos de navegador del [índice](README.md).

## Cómo funciona paso a paso

Primero importa `assert` de Node.js, que compara resultados, y `test`, que registra cada caso. Los callbacks asíncronos reciben `t`, el contexto de la prueba. `t.mock.method(globalThis, "fetch", ...)` instala una sustitución temporal de `fetch`: así controla JSON, estados y fallos, y puede inspeccionar las llamadas. Node restaura esos mocks al terminar cada prueba.

Los imports del código del proyecto ocurren dentro de los casos mediante `await import(...)`. Se ejecuta TypeScript con Node.js 24 y la condición `react-server` permite importar módulos marcados con `server-only`.

| Caso, en orden del archivo | Preparación y comprobaciones |
| --- | --- |
| Consulta de la serie oficial | Guarda la variable de entorno previa, coloca un texto ficticio y registra `t.after` para restaurarla o eliminarla. Devuelve una observación simulada de enero de 2025. `deepEqual` comprueba la lista, `callCount` exige una única petición y las comparaciones de URL verifican origen, ruta, token ficticio, `GetSeries`, identificador y fechas del año completo. |
| Valores válidos e inválidos | Devuelve doce registros: negativos, cero, positivo, vacío, espacios, `null`, `NaN`, infinito, texto no numérico, estado `ND`, campo ausente y número sin formato texto. La igualdad profunda exige conservar solo `"-0.4"`, `"0"` y `"4.9"`, sin alterar los objetos. |
| Ausencia de observaciones | Una variable externa cambia `Obs` entre `null`, `undefined` y `[]`. El bucle exige `[]` para los tres resultados; el mock usa el valor vigente en cada llamada. |
| Fallos del proveedor | Cambia `failure` por `-5`, `12345`, `"http"`, `"network"` y `"json"`. Simula códigos de negocio fallidos, HTTP 503, excepción de red y cuerpo JSON inválido. `assert.rejects` exige exactamente el error público, sin el detalle interno ficticio. |
| Último año disponible | Fija `Date` en enero de 2026. El catálogo contiene una serie distinta que llega a 2026 y la serie IPC correcta que termina en 2025, después en 2024. Exige esos dos últimos años y comprueba URL, `SearchSeries` y frecuencia mensual. Así no se elige por reloj, otra serie o `updatedAt`. |
| API anual | El mock distingue `SearchSeries` de `GetSeries` y las fechas de 2024 de 2025. Llama al manejador público con `?year=2024`, `?year=2025` y sin parámetro. En cada vuelta exige HTTP 200, lista correcta, serie y límites de la última consulta al proveedor. `params: Promise.resolve({ indicator: "ipc" })` reproduce el contrato de Next.js. |
| Cobertura | Incluye otra serie para evitar una selección equivocada. Con inicio en 1928 exige `firstYear: 1929`; luego mueve inicio a 1960 y final a 2024 y exige esos valores. Comprueba además el servicio y parámetros del catálogo mensual. |
| API de cobertura | Invoca `/api/ipc?coverage=true` por el manejador público. Exige HTTP 200, cobertura 1929–2025 y exactamente una llamada a `SearchSeries` mensual: no debe consultar observaciones. |
| Límite marzo de 1929 | El mock permitiría devolver un registro anterior si se enviara `1928-01-01`. La prueba exige `[]` y cero peticiones para 1928; para 1929 exige los datos esperados y fechas `1929-03-01` a `1929-12-31`. |

```js
// Fragmento anotado: rechazar una promesa también es un resultado comprobable.
await assert.rejects(
  getIpcSeries(2025),
  new Error("No fue posible consultar el IPC. Intenta nuevamente."),
);
```

## Conceptos necesarios

`assert.equal` compara un valor simple con rigor de tipo; `assert.deepEqual`, importado desde `node:assert/strict`, compara el contenido completo de objetos y listas. `assert.rejects` espera que una operación asíncrona falle y verifica el error. Una igualdad de lista detecta tanto elementos de más como de menos.

`Response.json` construye una respuesta controlada. `fetchMock.mock.calls[0].arguments[0]` recupera la URL de la primera llamada y `.at(-1)` la última. `Object.fromEntries(url.searchParams)` transforma los pares de parámetros en un objeto fácil de comparar.

Un **cierre** permite al mock leer variables como `failure` u `observations` que se declararon fuera de su función. Por eso un mismo mock produce diferentes casos dentro del bucle. Los textos de token del archivo son ficticios; su finalidad es comprobar parámetros y ocultación de errores, nunca proporcionar acceso real.

## Ejemplo completo

Ejemplo **simulado** del sexto caso: la prueba crea `Request("http://localhost/api/ipc?year=2024")` y parámetros resueltos con `indicator: "ipc"`. El manejador delega, la biblioteca consulta `GetSeries` con `firstdate=2024-01-01`, el mock devuelve diciembre `"4.5"` y las aserciones exigen HTTP 200 y el mismo objeto. No arranca Next.js ni abre un navegador.

Desde la raíz, ejecuta solo este archivo mediante npm:

```powershell
npm.cmd exec --call="node --conditions=react-server --test tests/ipc.test.mjs"
```

`--call` ejecuta la orden dentro del entorno de npm. Para ejecutar toda la integración, usa `npm.cmd run test:integration`. No basta ejecutar el archivo con `node` sin la condición necesaria para `server-only`.

## Qué conviene recordar

Estas pruebas verifican nuestros parámetros y nuestro manejo de respuestas simuladas. No certifican disponibilidad del servicio ni valores publicados hoy. Los nueve casos no cubren toda entrada arbitraria ni todo JSON malformado. Las pruebas de interfaz, escala y accesibilidad están en E2E; no se pueden deducir de la comparación de JSON.
