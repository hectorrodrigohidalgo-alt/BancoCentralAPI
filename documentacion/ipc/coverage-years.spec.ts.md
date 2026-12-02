# `coverage-years.spec.ts`: llenar las opciones del selector

## Para qué sirve

Comprueba que el selector ofrece todos los años de la cobertura y los ordena del más reciente al más antiguo. Con cobertura simulada 2023–2025 debe ofrecer exactamente 2025, 2024 y 2023.

## Dónde participa

Código: [e2e/ipc/coverage-years.spec.ts](../../e2e/ipc/coverage-years.spec.ts). Comprueba la construcción de `years` en [ipc-panel.tsx](ipc-panel.tsx.md). [ipc.ts](ipc.ts.md) obtiene la cobertura real; [ipc.test.mjs](ipc.test.mjs.md) verifica su consulta y el límite de 1929. Complementa [initial-year.spec.ts](initial-year.spec.ts.md).

## Cómo funciona paso a paso

1. Importa las herramientas de prueba y fija el reloj en enero de 2026.
2. Sustituye respuestas de dólar y UF por `[]`.
3. Sustituye `/api/ipc` por una observación simulada de diciembre de 2025, valor `"3.5"`.
4. Sustituye `/api/ipc?coverage=true` por `{ firstYear: 2023, lastYear: 2025 }`. Ambos extremos deben participar en la lista.
5. Navega a `/` y localiza el selector «Año IPC» dentro de la sección IPC.
6. `selector.getByRole("option")` selecciona todas sus opciones. `toHaveText(["2025", "2024", "2023"])` comprueba contenido, orden y cantidad. `toHaveValue("2025")` comprueba la selección inicial.

```ts
// Fragmento anotado: una lista esperada también detecta opciones sobrantes.
await expect(selector.getByRole("option"))
  .toHaveText(["2025", "2024", "2023"]);
```

## Conceptos necesarios

Una interceptación permite probar una cobertura pequeña y estable sin depender del catálogo externo. `getByRole("option")` produce un localizador que puede representar varios elementos. Una aserción sobre su lista de textos verifica más que encontrar una opción aislada.

El panel usa `Array.from({ length: lastYear - firstYear + 1 }, (_, index) => lastYear - index)`: `+ 1` incluye ambos extremos y la resta produce orden descendente. `_` indica un argumento que la función no utiliza.

## Ejemplo completo

Ejemplo **simulado**: llegan los límites 2023 y 2025; la longitud calculada es tres. Los índices 0, 1 y 2 generan 2025, 2024 y 2023. La primera observación devuelve el año 2025 y el navegador debe mostrar ese valor seleccionado entre esas tres opciones.

Desde la raíz, siguiendo los requisitos de la [guía](README.md):

```powershell
npm.cmd run test:e2e -- e2e/ipc/coverage-years.spec.ts
```

## Qué conviene recordar

Cobertura y selección inicial vienen de peticiones separadas. Esta prueba no exige doce observaciones por año ni consulta datos para cada opción. No verifica un fallo de cobertura; documenta y comprueba el recorrido correcto con límites controlados.
