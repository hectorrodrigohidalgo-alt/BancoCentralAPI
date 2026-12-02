# `change-year.spec.ts`: actualizar el gráfico al seleccionar un año

## Para qué sirve

Comprueba que al pasar de 2025 a 2024 cambian las observaciones y el tooltip, y que al volver se recuperan los datos del año elegido.

## Dónde participa

Código: [e2e/ipc/change-year.spec.ts](../../e2e/ipc/change-year.spec.ts). Ejercita `changeYear` de [ipc-panel.tsx](ipc-panel.tsx.md) y el [gráfico compartido](../../src/app/indicator-chart.tsx). Complementa [historical-targets.spec.ts](historical-targets.spec.ts.md), que verifica metas, y [latest-selection.spec.ts](latest-selection.spec.ts.md), que introduce respuestas demoradas.

## Cómo funciona paso a paso

1. Intercepta UF y dólar para devolver `[]` y registra un mock para `**/api/ipc*`, patrón que incluye las consultas IPC con parámetros.
2. El mock lee `new URL(route.request().url()).searchParams`. Si pide cobertura devuelve 2024–2025; si `year=2024`, enero de 2024 con `"3.8"`; en los demás casos, enero de 2025 con `"4.9"`.
3. Abre `/`, busca sección, selector y gráfico por sus roles. Exige selección inicial 2025 y atributo `aria-label` que contenga 4.9.
4. Recorre dos pasos: elegir 2024 y después 2025. `selectOption` dispara la interacción del `<select>`.
5. Para cada paso exige el valor nuevo en `aria-label`, desplaza el gráfico a la vista y mueve el ratón sobre la posición horizontal de «Enero».
6. Exige el tooltip exacto del año elegido y confirma que el selector mantiene ese año.

```ts
// Fragmento anotado: observa tanto el dato accesible como la selección.
await selector.selectOption(year);
await expect(chart).toHaveAttribute("aria-label", value);
```

## Conceptos necesarios

Un **mock condicionado por parámetros** puede atender la carga inicial y las siguientes consultas con respuestas distintas. Una expresión regular como `/3\.8/` busca el texto `3.8`; el punto escapado representa un punto literal. `as const` mantiene precisos los tipos de las parejas de datos de prueba. `boundingBox` da las coordenadas para consultar un tooltip mediante el ratón.

Se comprueba el nombre accesible y el tooltip porque ambos dependen de las observaciones. Comprobar solo el valor del selector permitiría que el gráfico conservara datos antiguos sin detectar el fallo.

## Ejemplo completo

Ejemplo **simulado**: carga inicial 2025, enero 4.9 %. Tras elegir 2024, el mock recibe `year=2024` y devuelve enero 3.8 %. El gráfico debe describir 3.8 y mostrar «Enero: 3.8 %». Al volver a 2025 debe mostrar «Enero: 4.9 %» y el selector `2025`.

```powershell
npm.cmd run test:e2e -- e2e/ipc/change-year.spec.ts
```

Desde la raíz, con el entorno descrito en la [guía](README.md).

## Qué conviene recordar

Esta prueba cambia de año de manera secuencial, esperando los resultados. No introduce una carrera entre respuestas ni comprueba las fuentes históricas. Todas sus observaciones son simuladas y el gráfico real debe reflejarlas en cada cambio.
