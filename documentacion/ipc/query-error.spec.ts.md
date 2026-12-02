# `query-error.spec.ts`: mostrar errores de consulta y permitir recuperación

## Para qué sirve

Comprueba cómo se presenta un fallo HTTP o de red, tanto al cargar como al cambiar de año. Por ejemplo, una respuesta 503 no debe confundirse con una lista vacía ni dejar el gráfico anterior visible.

## Dónde participa

Código: [e2e/ipc/query-error.spec.ts](../../e2e/ipc/query-error.spec.ts). Verifica las cadenas de promesas y `hasError` de [ipc-panel.tsx](ipc-panel.tsx.md). [ipc-route.ts](ipc-route.ts.md) traduce los fallos reales del proveedor a HTTP 502; este caso simula el fallo en la API del navegador usando 503 o una interrupción de red. [ipc.test.mjs](ipc.test.mjs.md) prueba el error de la biblioteca.

## Cómo funciona paso a paso

1. Declara `failure = "http"` e `initialFailure = true`. Simula UF y dólar vacíos. La cobertura IPC siempre responde 2017–2018.
2. Para datos, el mock falla si `initialFailure` está activo o se pide 2017. En modo `network` usa `route.abort("failed")`; en modo HTTP devuelve 503 y un detalle interno ficticio. Cuando corresponde éxito devuelve diciembre de 2018 con `"2.6"`.
3. Recorre `"http"` y `"network"`. En cada vuelta vuelve a activar el fallo inicial y abre `/`.
4. Exige una alerta con el texto público exacto «No fue posible consultar el IPC. Intenta nuevamente.». Exige cero estados `status` y cero gráficos, distinguiendo error de vacío.
5. Desactiva el fallo inicial y recarga. Tras comprobar gráfico visible, selecciona 2017. Exige otra vez alerta pública, ausencia de gráfico, de estado vacío y de fuente.
6. Selecciona 2018 para recuperarse: exige gráfico visible y que desaparezca la alerta. Después repite todo con la otra modalidad de fallo.

```ts
// Fragmento anotado: interrumpir la red no es devolver una respuesta HTTP fallida.
failure === "network"
  ? route.abort("failed")
  : route.fulfill({ status: 503, json: { error: "Detalle interno del proveedor" } });
```

## Conceptos necesarios

`fetch` puede resolver su promesa con HTTP 503: por eso el panel comprueba `response.ok`. Una interrupción de red rechaza la promesa y llega directamente al `catch`. Las dos ramas deben terminar en el mismo mensaje público, sin presentar el detalle ficticio como texto de la alerta.

`role="alert"` permite identificar un error que requiere atención. Los localizadores se vuelven a resolver sobre la página actual después de navegar o recargar; no son una copia fija de un elemento anterior.

## Ejemplo completo

Ejemplo **simulado**: la carga inicial devuelve 503 y la pantalla muestra alerta sin gráfico. Una recarga exitosa trae diciembre de 2018 y elimina el fallo. Elegir 2017 produce otro 503 y retira datos y fuente; volver a 2018 restaura el gráfico. En la segunda vuelta se reproduce lo mismo abortando las peticiones en lugar de responder HTTP.

```powershell
npm.cmd run test:e2e -- e2e/ipc/query-error.spec.ts
```

Desde la raíz, siguiendo la [guía](README.md).

## Qué conviene recordar

La cobertura se mantiene exitosa en este caso. No se prueba un botón de reintento: la recuperación se hace con recarga o selector. El caso tampoco introduce respuestas antiguas fuera de orden; eso pertenece a [latest-selection.spec.ts](latest-selection.spec.ts.md). El 503 simulado no cambia el 502 que devuelve nuestra ruta ante el fallo real del proveedor.
