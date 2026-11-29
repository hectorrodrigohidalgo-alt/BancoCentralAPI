# 5. Pruebas y depuración

## Qué comprueba cada grupo

| Ubicación | Comportamiento comprobado |
| --- | --- |
| [e2e/uf/kpi.spec.ts](../../e2e/uf/kpi.spec.ts) | Valor y fecha de hoy, carga, ausencia de datos y errores del KPI. |
| [e2e/uf/form.spec.ts](../../e2e/uf/form.spec.ts) | Inicio vacío, consulta histórica, validaciones, reintentos y equivalencias de 100, 1000 y 10000 UF. |
| [e2e/uf/conversion.spec.ts](../../e2e/uf/conversion.spec.ts) | Activación al salir del campo, conversión directa, reutilización de UF, redondeo e invalidación de respuestas y errores anteriores. |
| [tests/uf.test.mjs](../../tests/uf.test.mjs) | Consulta del servidor, filtrado, validaciones del handler y errores del proveedor. |
| [e2e/dashboard-indicator.spec.ts](../../e2e/dashboard-indicator.spec.ts) | Convivencia del KPI UF con la consulta y comparación del dólar. |

Las pruebas E2E usan un navegador para interactuar con campos y botones. Las pruebas de integración de UF invocan funciones del servidor y handlers, sustituyendo la respuesta externa.

Para montos decimales, `pressSequentially` escribe carácter por carácter y `toHaveValue` comprueba que se conserve el separador. Esto detecta que `2,0` termine convertido en `20`, algo que no se demuestra rellenando solo valores con punto.

Los casos de 5.1.1 cubren equivalencias con coma y punto, botones durante la escritura y al salir, montos inválidos sin consultas, separadores mezclados o repetidos, `1.000` como una UF y reutilización del valor al modificar el monto. Al contar peticiones, distinguen la carga automática del KPI de la consulta del formulario.

Los tres casos de 5.1.3 cubren desbordamiento al consultar un entero, convertir obteniendo la UF y convertir reutilizándola. Verifican el aviso exacto, la ausencia de equivalencias inválidas o anteriores, la conservación de fecha y valor UF y la recuperación. La reutilización también comprueba que no haya nuevas peticiones.

La consulta usa un monto `1e308` y una UF `40000.25`. Para provocar desbordamiento con un fraccionario, se simula una UF extrema `1e300` y se convierte `1000000000.5`; ambos operandos son finitos. Los montos corregidos `1.5e-300` y `2.5e-300` producen totales presentados de `$2` y `$3` respectivamente. Estos valores UF son datos sintéticos para probar el límite numérico.

## Ejecutarlas

Desde la raíz del repositorio, con las dependencias instaladas:

```powershell
# Todas las pruebas de interfaz de UF
npx.cmd playwright test e2e/uf

# Solo las consultas del formulario
npx.cmd playwright test e2e/uf/form.spec.ts

# Un caso concreto
npx.cmd playwright test e2e/uf/form.spec.ts --grep "ceros a la derecha"

# Los tres casos de desbordamiento
npm.cmd run test:e2e -- e2e/uf --grep "avisa ante desbordamiento"

# Toda la interfaz, incluido el dolar
npm.cmd run test:e2e

# Integracion del proyecto
npm.cmd run test:integration

# Revisar reglas de codigo y tipos
npm.cmd run lint
npm.cmd run typecheck
```

Los sufijos `.cmd` evitan invocar los archivos `.ps1` de npm y npx cuando PowerShell restringe la ejecución de scripts. En otras terminales puedes usar `npm` y `npx`.

[playwright.config.ts](../../playwright.config.ts) apunta a `http://localhost:3000`, arranca el servidor de desarrollo si hace falta y puede reutilizar uno existente fuera de CI. También necesita que el navegador de Playwright esté disponible en el entorno.

## Por qué se simulan las respuestas

Un ejemplo utilizado por las pruebas es:

```ts
await page.route("**/api/uf?*", (route) => route.fulfill({ json: [
  { indexDateString: "11-11-2026", value: "40000.25", statusCode: "OK" },
] }));
```

Esto intercepta la petición del navegador a nuestra API y entrega una respuesta conocida. Esa prueba E2E no comprueba la conexión real al Banco Central: comprueba la interfaz con esos datos. Las pruebas del servidor cubren por separado cómo se construye y procesa la petición externa.

De la misma forma, fijar la hora con `page.clock.setFixedTime(...)` permite afirmar qué día es hoy. Varias pruebas usan el navegador en Tokio y un instante en que Santiago aún está en el día anterior para comprobar que se utiliza `America/Santiago`.

El resultado esperado se escribe explícitamente. Por ejemplo, la prueba de 100 UF espera `$4.000.025`; no reutiliza el cálculo del componente para decidir si el propio componente acertó.

## Investigar un botón deshabilitado

Sigue estas preguntas en orden:

1. ¿El monto está vacío, es cero, negativo, no finito o tiene separadores mezclados o repetidos? Ninguna acción debería habilitarse.
2. ¿Saliste del campo? `amountConfirmed` todavía es falso mientras editas. Puedes pulsar Tab.
3. ¿Hay una petición en curso? `isLoading` bloquea las acciones.
4. ¿El valor es entero? Solo debería habilitarse «Consultar UF».
5. ¿Tiene parte fraccionaria? Solo debería habilitarse «Convertir».

En una prueba, `fill` escribe y conserva el foco. Usa `blur()` o pulsa Tab antes de comprobar los botones o intentar pulsarlos. Un clic automatizado que espera un botón habilitado no sustituye necesariamente ese paso.

## Investigar un resultado incorrecto

En las herramientas del navegador, revisa la petición `/api/uf`:

- Inicio y fin deben coincidir con la fecha elegida.
- La respuesta debe incluir una observación cuya fecha coincida exactamente.
- `value` debe ser el valor de **una** UF, no el total del monto.
- Para 100 UF con valor unitario `40000.25`, el bloque principal debe mostrar `$4.000.025`.
- Al convertir con una UF ya disponible para esa fecha, no debería generarse otra petición del formulario.

La petición automática del KPI también utiliza `/api/uf`. Distínguela por sus fechas y por el momento en que se envía: no demuestra que el formulario ya tenga ese valor.

## Investigar carga y errores

| Lo que ves | Qué revisar |
| --- | --- |
| «Sin datos de UF para la fecha seleccionada» | Lista vacía o sin coincidencia exacta de fecha. |
| «No fue posible consultar la UF» | Estado HTTP de nuestra API o fallo de red. En servidor, respuesta del proveedor. |
| «No es posible calcular una equivalencia finita con este monto. Ingresa un monto menor» | El producto desborda aunque los operandos sean finitos. Reducir el monto y ejecutar otra vez; deben conservarse fecha y valor UF. |
| Resultado anterior después de editar durante una espera | Incremento y comparación de `formRevision`. |
| Una prueba encuentra dos formularios | Su selector debe distinguir UF del formulario del dólar. |

`role="status"`, `role="alert"` y las regiones con nombre permiten a las pruebas localizar el contenido por su significado. Por ejemplo, `getByRole("region", { name: "Resultado de consulta UF" })` identifica el resultado de consulta sin depender de la posición del elemento en la página.

## Qué queda fuera de estas comprobaciones

Las pruebas con respuestas simuladas no certifican la disponibilidad real del proveedor ni sustituyen revisar visualmente el diseño. Para comprobar la conexión real, se necesita una credencial válida configurada en el servidor; para revisar presentación, hay que observar las vistas de escritorio y móvil.

## Leer una prueba real de principio a fin

Este caso está en `e2e/uf/form.spec.ts`. El archivo configura la zona horaria del navegador en Tokio; el caso fija un instante concreto y espera que se use el día de Santiago.

```ts
test("Inicializa el formulario con hoy, monto vacío y ambas acciones deshabilitadas", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-11-12T01:00:00Z"));
  await page.route("**/api/dollar?*", (route) => route.fulfill({ json: [] }));
  await page.route("**/api/uf?*", (route) => route.fulfill({ json: [] }));
  await page.goto("/");
  const form = page.getByRole("form", { name: "Consulta y conversión UF", exact: true });
  await expect(form).toBeVisible();
  await expect(form.getByLabel("Fecha UF", { exact: true })).toHaveValue("2026-11-11");
  await expect(form.getByLabel("Monto en UF", { exact: true })).toHaveValue("");
  await expect(form.getByRole("button", { name: "Consultar UF", exact: true })).toBeDisabled();
  await expect(form.getByRole("button", { name: "Convertir", exact: true })).toBeDisabled();
});
```

### Preparación

`test` registra el caso con un nombre que describe su comportamiento. Su callback es `async` porque abrir la página y esperar a que aparezcan elementos son operaciones asíncronas.

En `async ({ page })`, las llaves extraen la propiedad `page` del objeto que Playwright entrega al callback. Esa página es el navegador que controla esta prueba.

`new Date("2026-11-12T01:00:00Z")` representa un instante UTC; la `Z` identifica esa referencia. A esa hora todavía es 11 de noviembre en Santiago. Fijar ese instante permite comprobar la fecha esperada sin depender del día real de ejecución.

Las llamadas `page.route` se registran antes de abrir la página. El patrón `**/api/uf?*` selecciona peticiones a ese endpoint con parámetros. El callback recibe la petición interceptada y `route.fulfill({ json: [] })` la contesta con una lista vacía.

### Acción

`page.goto("/")` abre la raíz del sitio configurado como `baseURL` en Playwright. En este caso no se escriben montos ni se pulsan acciones: se está comprobando el estado inicial.

### Localizadores

`page.getByRole("form", ...)` crea un localizador del formulario por su nombre accesible. No lee una variable de React. `exact: true` solicita coincidencia completa del nombre y evita que otro elemento con nombre parecido satisfaga el selector.

`form.getByLabel("Fecha UF", ...)` busca dentro de ese formulario el control asociado a la etiqueta. Mantener las búsquedas dentro de `form` evita confundir sus elementos con los del dólar o del KPI.

### Comprobaciones

| Comprobación | Qué demuestra |
| --- | --- |
| `toBeVisible()` | El formulario se presenta al visitante. |
| `toHaveValue("2026-11-11")` | El control utiliza hoy en Santiago, aunque Tokio ya tenga otra fecha. |
| `toHaveValue("")` | No se precarga ningún monto. |
| `toBeDisabled()` | Ninguna acción está disponible con el monto inicial vacío. |

Los `await expect(...)` de este tipo pueden reintentar la comprobación hasta que se cumpla o venza el tiempo configurado. No es necesario introducir una espera fija para que la interfaz termine de montarse.

## Seguir una prueba de botones

El siguiente fragmento es didáctico y resume las acciones utilizadas en las pruebas de activación:

```ts
await amount.fill("2.5");
await expect(convert).toBeDisabled();
await amount.press("Tab");
await expect(convert).toBeEnabled();
await expect(consult).toBeDisabled();
```

Después de `fill`, el campo sigue enfocado y `onChange` dejó la confirmación en falso. Tab produce la salida del campo; `onBlur` confirma el monto y el nuevo render habilita únicamente convertir. Esta prueba puede detectar el error de habilitar un botón demasiado pronto.

## Cómo se comprueba una petición lenta sin depender de segundos fijos

Las pruebas de carga crean una promesa pendiente y guardan su función de resolución:

```ts
let release!: () => void;
const pending = new Promise<void>((resolve) => { release = resolve; });
```

`resolve` es una función que completa esa promesa. Guardarla en `release` permite controlar cuándo termina la espera. `Promise<void>` indica que la resolución no entrega un dato que la prueba necesite utilizar. El `void` de ese **tipo** es distinto del **operador** `void queryUf(...)`.

En el callback de la petición interceptada se hace `await pending` antes de responder. La prueba puede comprobar «Cargando…» y los botones bloqueados, llamar a `release()` y después comprobar el resultado.

Los bloques `finally` llaman también a `release()` para que una comprobación fallida no deje la petición suspendida durante la limpieza del caso.

## Ejercicios para practicar con el código abierto

Estos ejercicios consisten en seguir el código, no requieren modificarlo:

1. Busca el setter que termina habilitando consultar tras salir de un monto entero. **Respuesta:** `setAmountConfirmed(true)`, junto con las demás condiciones de `validAmount` y `canConsult`.
2. Busca qué evita que un error de una petición anterior aparezca después de editar. **Respuesta:** la comparación de revisiones dentro del `catch` de `queryUf`.
3. Busca dónde se usa el monto 100 para construir la URL del Banco Central. **Respuesta:** no se usa allí; la URL lleva fechas y serie, y la interfaz calcula el total.
4. Explica por qué `setResult(null)` hace desaparecer un resultado. **Respuesta:** programa un render donde la condición `result && ...` no devuelve esa sección.
5. Identifica qué parte podría modificarse sin afectar la regla entero/fraccionario. **Respuesta:** el formato visual de la moneda; la clasificación se calcula antes con `Number.isInteger`.
