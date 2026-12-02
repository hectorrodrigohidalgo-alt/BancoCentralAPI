# `undocumented-target.spec.ts`: conservar datos sin inventar una meta

## Para qué sirve

Comprueba que un año sin referencia en el catálogo muestra sus observaciones y un aviso. Por ejemplo, consultar 1980 no debe heredar la meta 3 % del año 2018 que se veía antes.

## Dónde participa

Código: [e2e/ipc/undocumented-target.spec.ts](../../e2e/ipc/undocumented-target.spec.ts). Verifica el resultado `undefined` de [inflation-target.ts](inflation-target.ts.md), el mensaje del [panel](ipc-panel.tsx.md) y la actualización del [gráfico](../../src/app/indicator-chart.tsx). La [guía general](README.md) describe los límites actuales del catálogo.

## Cómo funciona paso a paso

1. Intercepta dólar y UF con respuestas vacías. El mock IPC devuelve cobertura 1980–2018, diciembre de 1980 con `"31.2"` cuando se elige ese año y diciembre de 2018 con `"2.6"` en los demás casos.
2. Abre `/`, localiza selector y gráfico, y exige que inicialmente exista la etiqueta «Meta de inflación: 3 %» de 2018.
3. Selecciona 1980 y exige un `aria-label` que contenga 31.2. Así comprueba que los datos siguen representados.
4. Exige el estado exacto «No hay una meta de inflación documentada para 1980 en este sitio.». Exige además cero etiquetas de meta en el SVG y cero enlaces de fuente del Banco Central dentro de IPC.
5. Vuelve a seleccionar 2018: exige que regrese la etiqueta de 3 % y que no quede ningún mensaje `status`.

```ts
// Fragmento anotado: el aviso está limitado a la documentación de este sitio.
await expect(ipc.getByRole("status"))
  .toHaveText("No hay una meta de inflación documentada para 1980 en este sitio.");
```

## Conceptos necesarios

`undefined` expresa ausencia de un objeto de meta; no es cero ni una respuesta vacía de observaciones. Una prueba de **transición** comprueba pasar de un estado a otro y volver: detecta restos de la referencia anterior o de un aviso anterior.

`role="status"` identifica información de estado que puede anunciarse mediante tecnologías de asistencia. `toHaveCount(0)` exige que no exista el elemento; no equivale a que tenga texto vacío.

## Ejemplo completo

Datos **simulados**: se ve diciembre de 2018, 2.6 %, con meta 3 %. Se elige 1980 y llega 31.2 %. El gráfico permanece con ese dato, desaparece la etiqueta de meta y se muestra el aviso, sin fuente. Al volver a 2018, desaparece el aviso y reaparece la meta documentada.

```powershell
npm.cmd run test:e2e -- e2e/ipc/undocumented-target.spec.ts
```

Desde la raíz con el entorno de la [guía](README.md).

## Qué conviene recordar

«Sin documentación en este sitio» no afirma que nunca haya existido una meta oficial. La prueba no consulta fuentes externas ni añade una meta predeterminada. La ausencia de referencia y la ausencia de observaciones son estados distintos; el segundo se prueba en [empty-year.spec.ts](empty-year.spec.ts.md).
