# `initial-year.spec.ts`: elegir el año inicial disponible

## Para qué sirve

Comprueba que el selector toma el año de las observaciones iniciales, aunque el reloj ya esté en otro año. Por ejemplo, en enero de 2026 puede seguir mostrando 2025 si los datos corresponden a ese año.

## Dónde participa

Código: [e2e/ipc/initial-year.spec.ts](../../e2e/ipc/initial-year.spec.ts). Ejercita [ipc-panel.tsx](ipc-panel.tsx.md) desde la [página](../../src/app/page.tsx). La elección del año en el servidor se verifica aparte en [ipc.test.mjs](ipc.test.mjs.md); aquí se sustituye la API del navegador. Véase también [coverage-years.spec.ts](coverage-years.spec.ts.md).

## Cómo funciona paso a paso

1. Importa `test` y `expect` de Playwright, la herramienta que controla el navegador y comprueba su contenido.
2. Fija el reloj de la página en `2026-01-03T15:00:00Z`. Este es un valor de prueba, no la fecha de ejecución.
3. Intercepta dólar y UF con listas vacías para aislar el caso del resto de la pantalla.
4. Recorre dos parejas: fecha `01-12-2025` con año esperado `2025` y fecha `01-12-2024` con esperado `2024`. Antes de cada navegación intercepta `/api/ipc` y responde una observación simulada de valor `"3.5"`.
5. Abre `/`, localiza la sección accesible «IPC» y dentro el selector «Año IPC». `toHaveValue` espera y exige el año de esa observación.
6. `page.unroute("**/api/ipc")` retira esa interceptación antes de preparar la siguiente vuelta. No retira las de UF y dólar.

```ts
// Fragmento anotado: 2024 puede ser correcto aunque el reloj marque 2026.
await expect(ipc.getByRole("combobox", { name: "Año IPC", exact: true }))
  .toHaveValue(expectedYear);
```

## Conceptos necesarios

`page.route` instala un **mock** de la respuesta HTTP y `route.fulfill({ json: ... })` devuelve los datos controlados. `page.goto` navega. `getByRole` busca por función accesible y nombre; `exact: true` exige el nombre completo. Las aserciones de Playwright con `await expect` reintentan mientras la interfaz termina de actualizarse.

El patrón `**/api/ipc` no incluye `?coverage=true`: esta prueba no simula cobertura. La consulta de cobertura puede llegar al servidor y usar su alternativa si falla; las aserciones no dependen de ella. No se está comprobando `SearchSeries` real aquí.

## Ejemplo completo

Datos **simulados**: reloj 2026, respuesta inicial con diciembre de 2024, valor `"3.5"`. El panel extrae los últimos cuatro caracteres de la fecha, guarda `"2024"` y el selector debe tener ese valor. La segunda navegación constituye una carga nueva del panel, no una selección manual del año.

Desde la raíz, con las dependencias y Chromium disponibles según la [guía](README.md):

```powershell
npm.cmd run test:e2e -- e2e/ipc/initial-year.spec.ts
```

## Qué conviene recordar

El reloj fijo detecta una elección equivocada por año calendario. Los datos iniciales están simulados: la prueba no verifica disponibilidad del proveedor ni cómo se determina el último año en el servidor. No comprueba los textos de las opciones, que pertenecen a la prueba de cobertura.
