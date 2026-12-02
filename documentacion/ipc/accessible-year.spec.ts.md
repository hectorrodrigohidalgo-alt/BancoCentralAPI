# `accessible-year.spec.ts`: describir todos los meses publicados

## Para qué sirve

Comprueba que el gráfico expone una descripción accesible con los doce meses y sus porcentajes, incluidos noviembre y diciembre. Esto evita depender de una descripción automática que pueda omitir parte de una serie.

## Dónde participa

Código: [e2e/ipc/accessible-year.spec.ts](../../e2e/ipc/accessible-year.spec.ts). El [panel](ipc-panel.tsx.md) entrega observaciones a [indicator-chart.tsx](../../src/app/indicator-chart.tsx), que construye `aria.label.description`. La [guía general](README.md) explica ARIA y [incomplete-year.spec.ts](incomplete-year.spec.ts.md) comprueba que no se anuncien meses sin datos.

## Cómo funciona paso a paso

1. Intercepta UF y dólar para responder `[]`. Intercepta cobertura 2025–2025 y la consulta inicial IPC con doce registros `OK`, de enero a diciembre.
2. Los porcentajes simulados son 4.9, 4.7, 4.5, 4.4, 4.3, 4.1, 4, 3.9, 3.8, 3.7, 3.4 y 3.5, respectivamente. Las fechas usan `01-MM-2025` y los valores son texto.
3. Abre `/` y localiza el gráfico por rol `img` dentro de la región IPC.
4. `toHaveAccessibleName` exige noviembre 3.4 % seguido de diciembre 3.5 %. Esa aserción espera que la descripción del gráfico ya esté disponible.
5. Lee el atributo `aria-label` y recorre los doce textos esperados, usando `toContain` para exigir cada mes con su valor y `%`.

```ts
// Fragmento anotado: verifica expresamente el final del año.
await expect(chart).toHaveAccessibleName(/Noviembre: 3\.4 %.*Diciembre: 3\.5 %/);
```

## Conceptos necesarios

El **nombre accesible** es el texto que el navegador expone a tecnologías de asistencia. `aria-label` puede proporcionarlo. `getAttribute` lee el valor literal del atributo; `toContain` comprueba que incluya una parte del texto. Una expresión regular permite comprobar dos fragmentos en orden sin exigir toda la cadena exacta.

Aquí se necesita una serie controlada de doce registros para detectar omisiones. Los mocks sustituyen la API de datos, mientras el navegador, el panel y la construcción ARIA de ECharts siguen ejecutándose realmente.

## Ejemplo completo

Ejemplo **simulado**: los doce registros llegan y el gráfico genera «IPC en doce meses (%). Enero: 4.9 %; …; Noviembre: 3.4 %; Diciembre: 3.5 %». La prueba exige cada uno de los doce fragmentos concretos; los puntos suspensivos de esta explicación no forman parte del resultado real. Omitir noviembre o convertir julio 4 % en un dato distinto debe fallar.

```powershell
npm.cmd run test:e2e -- e2e/ipc/accessible-year.spec.ts
```

Ejecuta desde la raíz con el entorno de la [guía](README.md).

## Qué conviene recordar

La prueba comprueba el contenido accesible del navegador, no la voz efectiva de un lector de pantalla ni sus comandos de navegación. La escucha manual es una validación adicional. Tampoco exige cada separador ni todo el orden mediante igualdad exacta: exige los doce fragmentos y explícitamente el orden noviembre–diciembre.
