# `annual-chart.spec.ts`: mostrar meses y porcentajes

## Para qué sirve

Comprueba que el gráfico IPC presenta el eje anual completo y permite consultar los valores publicados con el puntero. Por ejemplo, enero y diciembre deben mostrar su porcentaje, aunque solo se simulen esos dos puntos.

## Dónde participa

Código: [e2e/ipc/annual-chart.spec.ts](../../e2e/ipc/annual-chart.spec.ts). Recorre el [panel](ipc-panel.tsx.md) y [indicator-chart.tsx](../../src/app/indicator-chart.tsx). El mapeo de meses está explicado en la [guía general](README.md). [incomplete-year.spec.ts](incomplete-year.spec.ts.md) profundiza en meses faltantes y [mobile-months.spec.ts](mobile-months.spec.ts.md) en anchos pequeños.

## Cómo funciona paso a paso

1. Importa Playwright y fija el reloj en enero de 2026. Intercepta UF y dólar con listas vacías.
2. Responde cobertura 2025–2025 y datos simulados de enero `"4.9"` y diciembre `"3.5"` de 2025. Así el caso no depende de datos económicos actuales.
3. Abre `/`. Localiza el gráfico por `role="img"` y nombre que contiene «IPC en doce meses», dentro de la sección IPC.
4. Exige que el SVG sea visible. Recorre los doce nombres, de «Enero» a «Diciembre», y exige que cada etiqueta exacta esté visible.
5. Desplaza el gráfico a la vista con `scrollIntoViewIfNeeded` y obtiene su rectángulo con `boundingBox`.
6. Para enero y diciembre obtiene la posición de la etiqueta y mueve el puntero a su centro horizontal, a media altura del gráfico. Exige que el elemento con rol `tooltip` muestre exactamente «Enero: 4.9 %» o «Diciembre: 3.5 %».

```ts
// Fragmento anotado: se apunta al mes, dentro de la altura del gráfico.
await page.mouse.move(label.x + label.width / 2, bounds.y + bounds.height / 2);
await expect(page.getByRole("tooltip")).toHaveText(expected);
```

## Conceptos necesarios

SVG es el formato gráfico que ECharts inserta en el DOM, el árbol de elementos de la página. `locator("svg")` limita la búsqueda a esa parte. `boundingBox()` devuelve coordenadas y dimensiones o `null`; el `!` de TypeScript afirma que aquí se espera un elemento medible, sin comprobarlo por sí mismo. El tooltip se localiza en toda la página porque puede estar fuera del SVG.

Las comprobaciones de texto y visibilidad esperan automáticamente; el movimiento de ratón provoca la interacción real del gráfico, sin llamar directamente a su función de formato.

## Ejemplo completo

Datos **simulados**: dos observaciones, enero 4.9 % y diciembre 3.5 %. El gráfico debe tener doce etiquetas de eje y dos puntos de datos, sin agregar valores para febrero a noviembre. Al pasar el puntero por diciembre debe aparecer «Diciembre: 3.5 %»; una unidad monetaria o un mes incorrecto hacen fallar la comprobación.

```powershell
npm.cmd run test:e2e -- e2e/ipc/annual-chart.spec.ts
```

Ejecuta desde la raíz con los requisitos de la [guía](README.md).

## Qué conviene recordar

Doce etiquetas no significan doce observaciones. El caso comprueba SVG, eje y dos tooltips; no inspecciona todos los puntos de la línea ni escucha un lector de pantalla. Las respuestas de API están simuladas, pero el panel y ECharts se ejecutan realmente en Chromium.
