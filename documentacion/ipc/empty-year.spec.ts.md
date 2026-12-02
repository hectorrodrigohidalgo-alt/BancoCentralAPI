# `empty-year.spec.ts`: informar una consulta sin datos y recuperarse

## Para qué sirve

Comprueba una respuesta correcta pero vacía: debe mostrarse un mensaje de estado y retirarse el gráfico. También comprueba que volver a un año con datos elimina ese mensaje.

## Dónde participa

Código: [e2e/ipc/empty-year.spec.ts](../../e2e/ipc/empty-year.spec.ts). Recorre `isEmpty` y las condiciones de presentación de [ipc-panel.tsx](ipc-panel.tsx.md). La diferencia con un fallo está en [query-error.spec.ts](query-error.spec.ts.md); la API que puede devolver `[]` se explica en [ipc-route.ts](ipc-route.ts.md).

## Cómo funciona paso a paso

1. Declara `initialEmpty = true`. El mock de IPC lee esa variable: devuelve cobertura 2017–2018 y, para datos, `[]` si sigue activa o si se pide 2017. En el resto devuelve diciembre de 2018, valor simulado `"2.6"`. UF y dólar se simulan vacíos.
2. Navega a `/`, localiza sección y gráfico, y exige el texto exacto «Sin datos de IPC para el año seleccionado.» con rol `status`. Exige cero gráficos.
3. Pone `initialEmpty = false` y recarga la página: ahora la consulta inicial responde datos de 2018. Exige gráfico visible y localiza el selector.
4. Selecciona 2017. Exige el mismo estado vacío, ausencia de gráfico y ausencia de enlace de fuente del Banco Central. Así detecta restos de la presentación de 2018.
5. Selecciona otra vez 2018. Exige gráfico visible y cero mensajes `status`.

```ts
// Fragmento anotado: la respuesta vacía es una situación prevista de la consulta.
await expect(ipc.getByRole("status"))
  .toHaveText("Sin datos de IPC para el año seleccionado.");
await expect(chart).toHaveCount(0);
```

## Conceptos necesarios

Un **cierre** permite al manejador de la petición leer `initialEmpty` cuando esta llega. Cambiar la variable altera la siguiente respuesta sin registrar otro mock. `page.reload()` crea una carga nueva; `selectOption` produce un cambio dentro del panel ya montado.

Una respuesta vacía es `[]`, no una excepción ni un fallo HTTP. El panel activa `isEmpty`; no dibuja la meta por sí sola si no hay observaciones. En una carga inicial vacía tampoco conoce un año con el que mostrar el selector.

## Ejemplo completo

Escenario **simulado**: primera carga `[]`, por lo que aparece el mensaje y ningún gráfico. Se recarga con datos de 2018 y aparece el gráfico. Se elige 2017, se recibe `[]` y desaparecen gráfico y fuente. Se vuelve a 2018, regresa el dato 2.6 % y desaparece el estado vacío.

```powershell
npm.cmd run test:e2e -- e2e/ipc/empty-year.spec.ts
```

Desde la raíz, con los requisitos de la [guía](README.md).

## Qué conviene recordar

La prueba cubre vacío inicial, vacío tras selección y recuperación. No comprueba directamente la ausencia de alerta ni la ausencia del selector inicial, aunque el código tenga ese comportamiento. Un año sin meta documentada puede tener datos y gráfico: es el caso distinto de [undocumented-target.spec.ts](undocumented-target.spec.ts.md).
