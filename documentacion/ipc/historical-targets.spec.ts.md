# `historical-targets.spec.ts`: actualizar referencia, vigencia y fuente

## Para qué sirve

Comprueba varios cambios de año en una misma pantalla. Cada selección debe actualizar conjuntamente la etiqueta de la meta y su enlace de fuente. Por ejemplo, pasar de 2000 a 2001 cambia un punto para diciembre por un rango continuo.

## Dónde participa

Código: [e2e/ipc/historical-targets.spec.ts](../../e2e/ipc/historical-targets.spec.ts). Recorre [ipc-panel.tsx](ipc-panel.tsx.md) y [inflation-target.ts](inflation-target.ts.md), más el [gráfico compartido](../../src/app/indicator-chart.tsx). Complementa las comprobaciones exhaustivas del objeto en [inflation-target.test.mjs](inflation-target.test.mjs.md).

## Cómo funciona paso a paso

1. Simula UF y dólar vacíos. El mock IPC devuelve cobertura 1991–2026 y una observación de diciembre del año pedido, usando 1991 cuando no hay parámetro. El valor es siempre `"18.7"`: es deliberadamente ficticio para todos los años, no una serie histórica real.
2. Abre `/`, localiza selector y gráfico, y exige selección inicial 1991.
3. Declara URLs de las fuentes comunes para evitar repetirlas en cada pareja del recorrido. Cada URL conserva su fragmento de página cuando corresponde.
4. Recorre la siguiente tabla. Tras `selectOption(year)`, exige que el texto que empieza por «Meta de inflación:» sea exactamente el esperado y que el enlace de fuente tenga el `href` de esa fila.

| Año elegido | Etiqueta exacta esperada | Fuente |
| --- | --- | --- |
| 1995 | Meta de inflación: 8 % (diciembre 1995) | Economía Chilena, página 38. |
| 2000 | Meta de inflación: 3.5 % (diciembre 2000) | Economía Chilena, página 38. |
| 2001 | Meta de inflación: 2–4 % (vigencia continua) | Transición, página 13. |
| 2006 | Meta de inflación: 2–4 % (vigencia continua) | Transición, página 13. |
| 2007 | Meta de inflación: 3 % | Transición, página 14. |
| 2026 | Meta de inflación: 3 % | Política Monetaria. |

```ts
// Fragmento anotado: identifica la etiqueta por su prefijo y compara todo el texto.
await expect(svg.getByText(/^Meta de inflación:/)).toHaveText(label);
```

## Conceptos necesarios

En una expresión regular, `^` exige el inicio del texto. La **desestructuración** de cada triple extrae año, etiqueta y fuente. Una cadena con `${regimeSource}#page=13` construye el enlace a una página concreta del PDF; el fragmento también forma parte de la comparación.

Simular observaciones constantes aísla la actualización de la referencia. La meta sigue viniendo del módulo real: este caso no la inyecta en la API.

## Ejemplo completo

Escenario **simulado**: se selecciona 2000, llega diciembre con 18.7 % ficticio y se muestra meta 3.5 % para diciembre. Al seleccionar 2001 llega otra fecha con el mismo valor ficticio; debe aparecer la banda 2–4 % de vigencia continua y el enlace debe cambiar de Economía Chilena a Transición, página 13. La referencia cambia por año, no por porcentaje observado.

```powershell
npm.cmd run test:e2e -- e2e/ipc/historical-targets.spec.ts
```

Ejecuta desde la raíz con los requisitos de la [guía](README.md).

## Qué conviene recordar

El caso toma muestras representativas y límites entre regímenes; no visita cada año. No verifica que las páginas externas sigan disponibles ni modela cambios dentro del año. La excepción de fuente 2018 tiene un caso propio en [point-target.spec.ts](point-target.spec.ts.md).
