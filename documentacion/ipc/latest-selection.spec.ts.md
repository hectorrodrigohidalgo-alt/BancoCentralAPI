# `latest-selection.spec.ts`: ignorar respuestas de una selección anterior

## Para qué sirve

Reproduce una carrera de peticiones: una consulta antigua responde después de una más nueva. Comprueba que quedan visibles los datos y la meta del último año seleccionado y que no se conservan datos anteriores durante otra espera.

## Dónde participa

Código: [e2e/ipc/latest-selection.spec.ts](../../e2e/ipc/latest-selection.spec.ts). Verifica el contador `requestVersion` y la limpieza de observaciones de [ipc-panel.tsx](ipc-panel.tsx.md). Complementa el cambio secuencial de [change-year.spec.ts](change-year.spec.ts.md) y la selección de metas de [inflation-target.ts](inflation-target.ts.md).

## Cómo funciona paso a paso

1. Importa `test`, `expect` y el tipo `Route`. Crea una promesa `delayed` y guarda su función de resolución en `captureOldResponse`. Así la prueba puede conservar una petición de 1991 sin responderla todavía.
2. Simula respuestas vacías para UF y dólar. El mock IPC devuelve cobertura 1991–1995. Si ve `year=1991`, entrega la ruta a `captureOldResponse` sin completarla; para el resto responde diciembre de 1995 con valor simulado `"8.2"`.
3. Abre la página, localiza selector y gráfico, y exige inicialmente «Diciembre: 8.2 %» en el nombre accesible.
4. Selecciona 1991 y espera `delayed`: esto confirma que la petición antigua ya quedó capturada. Prepara `waitForResponse` para 1995 antes de seleccionar ese año; así no pierde el evento si la respuesta llega rápido.
5. Espera la respuesta de 1995 y exige su dato 8.2 %. Luego prepara la espera de la respuesta antigua y la libera manualmente con diciembre de 1991, valor `"18.7"`.
6. Espera el fin de esa respuesta y dos cuadros de animación con `requestAnimationFrame`, dando tiempo a que una actualización incorrecta pudiera hacerse visible.
7. Exige selector 1995, dato 8.2 % y etiqueta exacta «Meta de inflación: 8 % (diciembre 1995)». Finalmente vuelve a seleccionar 1991, deja su nueva petición pendiente y exige que ya no exista el gráfico.

```ts
// Fragmento anotado: la respuesta vieja se envía deliberadamente al final.
await oldRequest.fulfill({ json: [
  { indexDateString: "01-12-1991", value: "18.7", statusCode: "OK" },
] });
```

## Conceptos necesarios

Una promesa representa un resultado futuro; guardar su función `resolve` permite decidir cuándo entregar ese resultado. `Route` describe la petición interceptada, no la respuesta económica. El `!` en la declaración de `captureOldResponse` asegura a TypeScript que se asignará antes de usarla; no añade una comprobación en ejecución.

`waitForResponse` espera un evento de red y `.finished()` espera su terminación. `toHaveAccessibleName` comprueba el nombre expuesto a tecnologías de asistencia. `toHaveCount(0)` exige ausencia del elemento: detecta que los datos anteriores se retiraron durante la nueva carga.

## Ejemplo completo

Todo el escenario usa respuestas **simuladas**: inicio en 1995, selección 1991 pendiente, vuelta a 1995 que responde primero y llegada tardía de 1991. El resultado esperado sigue siendo 1995, 8.2 % observado y meta 8 %. El último paso espera sin datos visibles al volver a 1991, hasta que pueda llegar una respuesta vigente.

```powershell
npm.cmd run test:e2e -- e2e/ipc/latest-selection.spec.ts
```

Ejecuta desde la raíz con el entorno de la [guía](README.md).

## Qué conviene recordar

La prueba controla el orden con promesas y eventos, sin pausas de duración arbitraria. Este archivo libera una respuesta antigua exitosa; no contiene variantes de respuesta antigua vacía o fallida. El código también compara versiones en el manejo de errores, pero no debe atribuirse esa cobertura adicional a este caso.
