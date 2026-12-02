# `incomplete-year.spec.ts`: mostrar solo observaciones publicadas

## Para qué sirve

Comprueba que un año con meses faltantes no anuncia valores inventados y que conserva porcentajes negativos y cero. El ejemplo tiene enero y marzo, sin febrero ni los meses siguientes.

## Dónde participa

Código: [e2e/ipc/incomplete-year.spec.ts](../../e2e/ipc/incomplete-year.spec.ts). Usa el [panel](ipc-panel.tsx.md) y la transformación de puntos y descripción accesible del [gráfico compartido](../../src/app/indicator-chart.tsx), explicadas en la [guía](README.md). El filtrado del proveedor se prueba en [ipc.test.mjs](ipc.test.mjs.md).

## Cómo funciona paso a paso

1. Prepara respuestas vacías de UF y dólar, cobertura 2025–2025 y una respuesta inicial IPC con dos observaciones simuladas: enero `"-0.4"` y marzo `"0"`, ambas `OK`.
2. Abre `/` y localiza el gráfico dentro de la sección IPC por su rol y nombre.
3. Exige un `aria-label` que contenga enero, -0.4, marzo y cero en ese orden. La expresión regular permite texto intermedio.
4. Usa una aserción negativa para exigir que el atributo no contenga febrero ni abril a diciembre. Esto se refiere a la descripción de datos, no a las etiquetas del eje anual.
5. Desplaza el gráfico a la vista. Para enero y marzo obtiene la posición de la etiqueta SVG, mueve allí el puntero y exige los tooltips exactos «Enero: -0.4 %» y «Marzo: 0 %».

```ts
// Fragmento anotado: ausencia de dato no se representa como porcentaje cero.
await expect(chart).not.toHaveAttribute(
  "aria-label", /Febrero|Abril|Mayo|Junio|Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre/,
);
```

## Conceptos necesarios

Una aserción con `.not` exige que la condición no se cumpla. En una expresión regular, `|` separa alternativas y `.*` permite caracteres intermedios. Un cero real es distinto de un mes ausente: `Number("0")` produce un dato numérico válido que debe describirse.

El gráfico conserva doce categorías de eje, pero cada observación lleva el índice de su mes. Marzo ocupa el índice 2 aunque sea el segundo registro recibido. La línea puede unir enero y marzo sin crear un punto de febrero.

## Ejemplo completo

Ejemplo **simulado**: la API entrega enero -0.4 % y marzo 0 %. ECharts recibe puntos `[0, -0.4]` y `[2, 0]`. Deben describirse ambos meses con sus porcentajes, responder a los dos tooltips y omitir los meses sin observación de la descripción accesible. No se espera eliminar sus etiquetas del eje.

```powershell
npm.cmd run test:e2e -- e2e/ipc/incomplete-year.spec.ts
```

Desde la raíz con los requisitos de la [guía](README.md).

## Qué conviene recordar

La prueba no cuenta directamente los puntos SVG ni exige que la línea se corte en cada hueco; comprueba descripción y tooltips. Los registros ya llegan filtrados porque se simula nuestra API; la validez del filtro del servidor pertenece a integración. Completa el caso de [annual-chart.spec.ts](annual-chart.spec.ts.md).
