# `point-target.spec.ts`: mostrar una meta puntual y su fuente

## Para qué sirve

Comprueba la presentación de una meta con un único porcentaje. Para el año 2018 debe mostrarse «Meta de inflación: 3 %» junto con el enlace de Memoria Anual 2018.

## Dónde participa

Código: [e2e/ipc/point-target.spec.ts](../../e2e/ipc/point-target.spec.ts). Combina el [panel](ipc-panel.tsx.md), el [catálogo](inflation-target.ts.md) y el [gráfico compartido](../../src/app/indicator-chart.tsx). [range-target.spec.ts](range-target.spec.ts.md) trata el otro tipo de referencia. La [guía general](README.md) explica `markLine`, la opción que representa la meta puntual.

## Cómo funciona paso a paso

1. Importa las funciones de Playwright y simula listas vacías de dólar y UF para aislar IPC.
2. Devuelve cobertura 2018–2018 y observaciones simuladas de enero 2.2 % y diciembre 2.6 % de 2018. El catálogo de metas sigue siendo el real del proyecto; no se intercepta ni sustituye.
3. Abre `/` y localiza la sección IPC por nombre accesible. Exige que el selector tenga valor `2018`.
4. Busca el gráfico por rol `img` y nombre «IPC en doce meses». Dentro del SVG exige visible el texto exacto «Meta de inflación: 3 %».
5. Busca el enlace por el nombre exacto «Banco Central de Chile — Memoria Anual 2018» y compara su atributo `href` con la URL completa del catálogo.

```ts
// Fragmento anotado: la etiqueta debe expresar la meta, no el dato observado 2.6 %.
await expect(chart.locator("svg").getByText("Meta de inflación: 3 %", { exact: true }))
  .toBeVisible();
```

## Conceptos necesarios

Una **meta puntual** es un número; el gráfico la representa con `markLine`. Una **aserción de atributo**, `toHaveAttribute("href", ...)`, comprueba el destino del enlace, mientras buscarlo por nombre comprueba su identificación visible y accesible. `exact: true` evita aceptar un texto más largo por coincidencia parcial.

Simular la respuesta de observaciones permite separar datos observados y meta. La meta no se calcula como promedio de esos puntos: procede de `getInflationTarget(2018)`.

## Ejemplo completo

Ejemplo **simulado**: enero 2.2 %, diciembre 2.6 %. El panel deduce 2018, el catálogo devuelve `3` continuo y la fuente especial de ese año. El gráfico muestra la referencia 3 %, aunque los puntos sean inferiores, y la fuente enlaza `https://si2.bcentral.cl/public/publicaciones_digitales/memoriaanual2018/4-politica-monetaria/`.

```powershell
npm.cmd run test:e2e -- e2e/ipc/point-target.spec.ts
```

Desde la raíz con los requisitos de la [guía](README.md).

## Qué conviene recordar

El caso verifica selección, etiqueta y destino de fuente; no abre el sitio externo ni inspecciona la geometría de la línea. Las líneas continuas no añaden el texto «vigencia continua» que sí aparece en las bandas continuas. Los porcentajes de observaciones son simulados.
