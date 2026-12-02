# `mobile-months.spec.ts`: abreviar el eje sin perder información

## Para qué sirve

Comprueba que en una pantalla pequeña los meses se abrevian para caber, mientras el tooltip conserva el nombre completo. Después verifica que al ampliar la ventana vuelvan las etiquetas completas de enero y diciembre.

## Dónde participa

Código: [e2e/ipc/mobile-months.spec.ts](../../e2e/ipc/mobile-months.spec.ts). Ejercita la configuración `media` y el ajuste mediante `ResizeObserver` del [gráfico compartido](../../src/app/indicator-chart.tsx), descritos en la [guía](README.md). El [panel](ipc-panel.tsx.md) aporta los datos. Complementa [annual-chart.spec.ts](annual-chart.spec.ts.md).

## Cómo funciona paso a paso

1. `test.use({ viewport: { width: 390, height: 844 } })` fija el tamaño inicial del área visible del navegador.
2. Simula UF y dólar vacíos, cobertura 2025–2025 y dos observaciones IPC: enero `"4.9"`, diciembre `"3.5"`.
3. Abre `/`, localiza gráfico y SVG, y recorre las doce abreviaturas: Ene, Feb, Mar, Abr, May, Jun, Jul, Ago, Sep, Oct, Nov y Dic. Cada una debe ser visible con texto exacto.
4. Desplaza el gráfico a la vista, obtiene sus dimensiones y las de las etiquetas Ene y Dic. Mueve el ratón usando esas coordenadas.
5. Exige tooltips «Enero: 4.9 %» y «Diciembre: 3.5 %». Así detecta una abreviación que también se hubiera aplicado indebidamente al detalle.
6. Cambia el tamaño a 1440 × 1000 y exige etiquetas exactas «Enero» y «Diciembre» visibles.

```ts
// Fragmento anotado: redimensiona la misma página, no abre un segundo gráfico.
await page.setViewportSize({ width: 1440, height: 1000 });
await expect(svg.getByText("Enero", { exact: true })).toBeVisible();
```

## Conceptos necesarios

El **viewport** es el área de la página que muestra el navegador. La regla de ECharts usa el ancho del gráfico, con límite 600, que depende también del contenedor; no lee directamente el ancho de pantalla de esta prueba. `ResizeObserver` informa de cambios del contenedor y permite a ECharts recalcular su tamaño y configuración.

Las abreviaturas son etiquetas del eje. El tooltip usa el nombre completo de la categoría, por lo que puede seguir mostrando el mes entero. `page.mouse.move` prueba interacción de puntero incluso en este tamaño reducido; no simula un gesto táctil.

## Ejemplo completo

Datos **simulados**: enero 4.9 % y diciembre 3.5 %. A 390 píxeles de ventana se ven Ene a Dic; el puntero sobre Dic muestra «Diciembre: 3.5 %». Tras ampliar a 1440, la misma instancia debe ajustarse y mostrar «Enero» y «Diciembre» completos en el eje.

```powershell
npm.cmd run test:e2e -- e2e/ipc/mobile-months.spec.ts
```

Desde la raíz, con los requisitos de la [guía](README.md).

## Qué conviene recordar

El caso verifica doce abreviaturas al inicio y dos nombres completos al ampliar. No comprueba todos los tamaños posibles, la rotación exacta ni interacción táctil en un dispositivo real. La reducción visual no debe reducir la información del tooltip ni los datos accesibles.
