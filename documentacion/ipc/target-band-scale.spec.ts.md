# `target-band-scale.spec.ts`: incluir la referencia completa en la escala

## Para qué sirve

Comprueba que una banda no quede recortada porque los datos observados sean más bajos que su límite superior. Para 2002, la meta es 2–4 % y las observaciones simuladas no pasan de 3 %; el eje debe permitir ver también 4 %.

## Dónde participa

Código: [e2e/ipc/target-band-scale.spec.ts](../../e2e/ipc/target-band-scale.spec.ts). Usa [ipc-panel.tsx](ipc-panel.tsx.md), la meta de [inflation-target.ts](inflation-target.ts.md) y `yAxis.dataMax` del [gráfico compartido](../../src/app/indicator-chart.tsx). La [guía general](README.md) explica el ajuste de escala y [range-target.spec.ts](range-target.spec.ts.md) verifica otros rangos.

## Cómo funciona paso a paso

1. Simula listas vacías de UF y dólar y cobertura IPC 2002–2002.
2. Devuelve cuatro observaciones controladas: enero 2.8 %, octubre 3 %, noviembre 3 % y diciembre 2.8 %. No incluye registros del resto del año; no es una consulta histórica real.
3. Abre `/` y localiza el gráfico IPC y su SVG.
4. Exige la etiqueta exacta «Meta de inflación: 2–4 % (vigencia continua)» visible.
5. Exige que los textos exactos `"2"` y `"4"` sean visibles en el SVG. Son la comprobación de que la escala presenta los límites necesarios, especialmente el superior que no aportan los datos.
6. Exige que el nombre accesible conserve «Octubre: 3 %; Noviembre: 3 %; Diciembre: 2.8 %». Cambiar la escala no debe alterar las observaciones descritas.

```ts
// Fragmento anotado: 4 debe verse aunque ninguna observación llegue a 4 %.
await expect(svg.getByText("4", { exact: true })).toBeVisible();
```

## Conceptos necesarios

La **escala vertical** determina qué valores caben en el gráfico. `markArea` dibuja la referencia, pero esta implementación también entrega el límite superior de la banda en `yAxis.dataMax` para extender la escala.

`dataMax` no es `max`: no impone un techo fijo que corte datos mayores que la meta. La configuración deja a ECharts calcular el eje incluyendo las observaciones y esa extensión. Una prueba con datos cuyo máximo es menor que cuatro permite detectar el recorte que quedaría oculto si se usaran datos más altos.

## Ejemplo completo

Escenario **simulado**: máximo observado 3 %, meta continua `[2, 4]`. Sin incluir la referencia al extender el eje, el gráfico podría terminar en 3 y recortar la banda aunque su etiqueta diga 2–4. El resultado esperado muestra las marcas 2 y 4, la etiqueta completa y los mismos valores accesibles de octubre a diciembre.

```powershell
npm.cmd run test:e2e -- e2e/ipc/target-band-scale.spec.ts
```

Desde la raíz, con los requisitos de la [guía](README.md).

## Qué conviene recordar

La prueba verifica textos visibles de escala, etiqueta y descripción; no mide píxeles de toda la banda. No comprueba por sí sola datos superiores a 4 %, ni todos los rangos históricos ni todos los tamaños. Su propósito concreto es detectar el recorte superior cuando las observaciones no alcanzan la meta.
