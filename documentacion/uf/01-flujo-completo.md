# 1. El flujo completo

## Al abrir la página

[Home](../../src/app/page.tsx) coloca los componentes en este orden:

```tsx
<UfKpi />
<UfForm />
<DateRange />
```

`DateRange` corresponde al dólar. Sigue funcionando aunque el KPI o el formulario UF no tengan datos.

La página usa `dynamic(() => import(...), { ssr: false })` para montar estos componentes en el navegador. En esta implementación, las consultas del KPI y las interacciones del formulario empiezan allí. Las llamadas al Banco Central siguen ejecutándose en nuestro servidor.

El KPI consulta hoy automáticamente. El formulario, en cambio, espera una acción del visitante. La respuesta del KPI no se entrega como propiedad al formulario: cada uno tiene su propio estado.

## Recorrido de los datos

```mermaid
sequenceDiagram
    participant U as Visitante
    participant C as KPI o formulario
    participant H as Cliente HTTP
    participant A as API de la aplicación
    participant B as Banco Central
    U->>C: Abre la página o pulsa una acción
    C->>H: fetchIndicatorObservations(fecha, fecha, "uf")
    H->>A: GET /api/uf?startDate=...&endDate=...
    A->>A: Comprueba el rango
    A->>B: Consulta la serie UF con el token del servidor
    B-->>A: Observaciones
    A-->>H: Lista filtrada en JSON
    H-->>C: Datos o rechazo de la promesa
    C-->>U: Valor, equivalencia o aviso
```

El tramo del Banco Central se omite si la API rechaza las fechas. El recorrido completo también se omite al convertir si el formulario ya tiene una UF disponible para esa misma fecha.

## Consultar un entero: ejemplo con 100 UF

Supongamos que la UF del día elegido vale `$40.000,25`:

1. El visitante selecciona la fecha y escribe `100`.
2. Mientras escribe, ambos botones están deshabilitados.
3. Sale del campo de monto: se habilita únicamente «Consultar UF».
4. Al pulsarlo, `queryUf(form)` valida y solicita el valor UF de esa fecha.
5. El formulario conserva el valor unitario y el monto consultado.
6. La interfaz calcula `100 * 40000.25` y muestra `$4.000.025`, además de la fecha y del valor de 1 UF utilizado.

El monto no se envía al Banco Central. El proveedor entrega el valor unitario; nuestra interfaz hace la multiplicación.

## Convertir un fraccionario: ejemplo con 2,5 UF

Con un valor unitario simulado de `$40.000,40`:

1. El visitante escribe `2.5` y sale del campo.
2. Se habilita únicamente «Convertir».
3. Al pulsarlo, se ejecuta `queryUf(form, true)`.
4. Si `result` ya tiene el valor de esa fecha, se reutiliza. Si no, se consulta nuestra API.
5. Se calcula `2.5 * 40000.40 = 100001`.
6. Aparece «Equivalencia: $100.001», con fecha y valor UF utilizados. El bloque de consulta deja de mostrarse.

No hace falta pulsar antes «Consultar UF». Tampoco se reutiliza el dato del KPI: la reutilización ocurre dentro del formulario.

## Qué pasa al editar

| Acción | Consecuencia |
| --- | --- |
| Editar el monto | Retira la conversión y deshabilita ambos botones hasta salir del campo. Conserva el valor UF disponible. |
| Editar la fecha | Retira el valor consultado y la conversión. No inicia otra petición automáticamente. |
| Editar durante una petición | La respuesta o el error de esa petición se descartan cuando llegan. La carga termina al finalizar la petición. |

La fecha de referencia se calcula cuando se monta cada componente. El código actual no programa una actualización automática al llegar la medianoche.

## Seguir una consulta con datos concretos

Imagina que hoy es `2026-11-11` y quieres consultar 100 UF del `2026-11-10`. Lee esta tabla de arriba hacia abajo. Cada fila muestra una etapa distinta, no operaciones que se ejecuten todas al mismo tiempo.

| Etapa | Lugar | Dato o acción |
| --- | --- | --- |
| 1 | Input de fecha | Su valor de máquina es `"2026-11-10"`. |
| 2 | Input de monto | Escribes `"100"`; todavía es texto. |
| 3 | `onChange` | Guarda el texto y marca el monto como no confirmado. |
| 4 | `onBlur` | Confirma el monto al salir del campo. |
| 5 | Nuevo render | `Number("100")` da `100`; es positivo y entero, así que se habilita consultar. |
| 6 | `onSubmit` | Evita la recarga y llama a `queryUf` con el formulario. |
| 7 | `queryUf` | Lee la fecha y la valida antes de enviar una petición. |
| 8 | Cliente HTTP | Solicita `/api/uf?startDate=2026-11-10&endDate=2026-11-10`. |
| 9 | Servidor | Añade el token y consulta el valor unitario al proveedor. |
| 10 | Respuesta | Llega `[{ indexDateString: "10-11-2026", value: "40000.25", statusCode: "OK" }]`. |
| 11 | `setResult` | Guarda `{ date: "2026-11-10", value: "40000.25", amount: 100 }`. |
| 12 | Nuevo render | Calcula `100 * 40000.25` y muestra `$4.000.025`. |

Observa las tres representaciones: el input conserva texto, el cálculo utiliza un número y la presentación convierte el total a texto con formato chileno. Son etapas diferentes.

## Qué código corre en cada lugar

El navegador ejecuta los eventos, mantiene los estados y dibuja resultados. Nuestro servidor recibe peticiones a `/api/uf` y se comunica con el Banco Central. La variable `BCCH_API_TOKEN` se utiliza en este segundo lugar.

Que el componente tenga una función `async` no la convierte en código del servidor. `queryUf` es una función del componente cliente; llega al servidor únicamente cuando llama a `fetchIndicatorObservations`, que a su vez hace `fetch` a nuestra API.

## Leer la carga dinámica de la página

```tsx
const UfForm = dynamic(() => import("./uf-form"), { ssr: false });
```

1. `import("./uf-form")` solicita el módulo del componente y devuelve una promesa.
2. `() => ...` entrega a `dynamic` una función para cargar ese módulo.
3. `{ ssr: false }` configura este componente para no prerenderizarlo en el servidor.
4. `UfForm` es el componente que después aparece como `<UfForm />` en el JSX de `Home`.

Esto organiza cómo se carga la interfaz. No ejecuta la conversión ni habilita sus botones.

## Comprobar que entendiste el recorrido

- **¿Enviar 100 UF hace que el proveedor devuelva cien observaciones?** No. Pedimos un día y el formulario multiplica el precio unitario por 100.
- **¿El KPI y el formulario comparten `result`?** No. `result` pertenece a `UfForm`; el KPI tiene su propio `value`.
- **¿Editar una fecha consulta inmediatamente la API?** No. Limpia los resultados; la petición ocurre al pulsar una acción.
- **¿Cuándo hace una petición Convertir?** Cuando falta una UF disponible en el formulario para la fecha seleccionada.
