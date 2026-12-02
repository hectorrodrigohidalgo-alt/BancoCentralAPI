# `range-target.spec.ts`: distinguir banda histórica y meta central

## Para qué sirve

Comprueba que 1991 muestra su rango histórico 15–20 % para diciembre y que al pasar a 2018 aparece la meta central 3 %, sin conservar una etiqueta de rango. Así evita presentar la tolerancia como si fuera la meta de rango de ese segundo año.

## Dónde participa

Código: [e2e/ipc/range-target.spec.ts](../../e2e/ipc/range-target.spec.ts). Usa el [panel](ipc-panel.tsx.md), [inflation-target.ts](inflation-target.ts.md) y las referencias `markArea` y `markLine` del [gráfico](../../src/app/indicator-chart.tsx). Véanse [point-target.spec.ts](point-target.spec.ts.md) y el catálogo en la [guía](README.md).

## Cómo funciona paso a paso

1. Sustituye dólar y UF por listas vacías.
2. El mock IPC devuelve cobertura 1991–2018. Para `year=2018` devuelve diciembre de 2018 con `"2.6"`; para la carga inicial y los demás casos devuelve diciembre de 1991 con `"18.7"`. Son observaciones simuladas.
3. Navega a `/`, localiza la sección IPC y su gráfico SVG. La fecha de la observación inicial hace que se seleccione 1991.
4. Exige visible «Meta de inflación: 15–20 % (diciembre 1991)». Exige además un enlace con el nombre de Economía Chilena, diciembre 2008, cuadro 2, y su URL exacta con `#page=38`.
5. Selecciona 2018. Exige visible «Meta de inflación: 3 %» y cero textos dentro del SVG que coincidan con `/15–20|2–4/`.

```ts
// Fragmento anotado: tras cambiar de año no debe quedar una etiqueta de rango.
await expect(svg.getByText(/15–20|2–4/)).toHaveCount(0);
```

## Conceptos necesarios

Una banda representa dos límites; el catálogo entrega una tupla `[15, 20]`. El gráfico utiliza `Array.isArray` para elegir `markArea`. Un número simple activa `markLine`. La expresión regular `a|b` busca cualquiera de dos textos: aquí el rango anterior o uno que se hubiera confundido con tolerancia.

`getByRole("link", { name: ... })` localiza la fuente sin depender de clases CSS. `toHaveCount(0)` detecta etiquetas antiguas que podrían quedar después de actualizar el gráfico.

## Ejemplo completo

Ejemplo **simulado**: comienza con diciembre de 1991, observado 18.7 %; la referencia viene del catálogo y es 15–20 % para diciembre. Después llega diciembre de 2018, observado 2.6 %, y se usa la referencia central 3 %. Debe desaparecer el texto 15–20 y no aparecer 2–4 como meta de 2018.

```powershell
npm.cmd run test:e2e -- e2e/ipc/range-target.spec.ts
```

Desde la raíz y con el entorno de la [guía](README.md).

## Qué conviene recordar

El caso comprueba etiquetas y fuente inicial, no mide el área dibujada ni todas las fuentes después de cada cambio. El rango continuo 2–4 % sí corresponde a 2001–2006 en el catálogo; aquí se exige que no se use en 2018. Los valores observados no determinan la meta.
