# 3. Formulario, botones y cálculos

Código principal: [uf-form.tsx](../../src/app/uf-form.tsx).

## Qué guarda el componente

| Variable | Qué representa |
| --- | --- |
| `today` | Límite de fecha, calculado en Santiago al montar el componente. |
| `result` | Objeto con `date`, `value` y `amount`, o `null` si no hay dato disponible. |
| `error` | Texto del aviso. Una cadena vacía significa que no hay aviso. |
| `conversion` | Resultado numérico del botón «Convertir», o `null`. |
| `amount` | Texto del campo de monto; empieza vacío. |
| `amountConfirmed` | Indica que se salió del campo después de editarlo. |
| `isLoading` | Indica que hay una petición en curso. |
| `formRevision` | Contador de ediciones, conservado con `useRef`. |

El campo usa `type="text"` y guarda el monto como texto para conservar la coma o el punto decimal, incluso mientras se escribe. `Number(amount.replace(",", "."))` interpreta ambos separadores de forma equivalente para validar, elegir la acción y calcular, sin cambiar el texto visible.

Una única coma o punto siempre representa decimales: `1.000` significa una UF, mientras que `1000` significa mil UF. No se admiten separadores de miles.

`result.amount` es una copia del monto en el momento de la consulta. No es una referencia al texto que el usuario esté editando después.

## Cuándo se habilitan los botones

Estas son las condiciones del código:

```tsx
const numericAmount = Number(amount.replace(",", "."));
const validAmount = !isLoading && amountConfirmed && Number.isFinite(numericAmount) && numericAmount > 0;
const canConsult = validAmount && Number.isInteger(numericAmount);
const canConvert = validAmount && !Number.isInteger(numericAmount);
```

`&&` exige que todas las condiciones sean verdaderas. `!` niega una condición. `Number.isFinite` descarta `NaN` e infinitos, y `Number.isInteger` comprueba si el valor numérico es entero.

| Monto al salir del campo | Consultar UF | Convertir |
| --- | --- | --- |
| Vacío, cero o negativo | Deshabilitado | Deshabilitado |
| `100`, `1000`, `10000` | Habilitado | Deshabilitado |
| `2,0`, `2.0` o `1.000` | Habilitado | Deshabilitado |
| `2,5`, `2.5`, `0,5` o `0.5` | Deshabilitado | Habilitado |
| No finito | Deshabilitado | Deshabilitado |
| Separadores mezclados o repetidos, como `2,5.0`, `2,,5` o `2..5` | Deshabilitado | Deshabilitado |

La clasificación depende del valor, no de cómo se escribió: tras normalizar la coma, tanto `2,0` como `2.0` valen `2` y son enteros. Los formatos mezclados o repetidos producen `NaN` y mantienen ambas acciones deshabilitadas al salir del campo, sin consultar.

`onChange` actualiza el texto, marca `amountConfirmed` como `false` y retira la conversión. `onBlur`, que ocurre al salir del campo, lo marca como `true`. Por eso escribir un número no habilita inmediatamente una acción.

## Dos entradas a la misma función

```tsx
queryUf(form)       // Consultar un entero
queryUf(form, true) // Convertir un fraccionario
```

El segundo parámetro se llama `convert` y su valor predeterminado es `false`. Cambia el comportamiento de la función sin crear dos recorridos HTTP separados.

«Consultar UF» es un botón `type="submit"`. Ejecuta `onSubmit`, donde `event.preventDefault()` evita el envío HTML y la recarga de la página.

«Convertir» tiene `type="button"`: su clic llama directamente a `queryUf` con `true`. `event.currentTarget.form` obtiene el formulario al que pertenece ese botón. El `!` de TypeScript indica al compilador que el desarrollador espera un formulario no nulo; no es una comprobación en tiempo de ejecución.

## Recorrido de queryUf

1. Para una conversión, comprobar que `canConvert` sea verdadero.
2. Leer `ufDate` con `new FormData(form)`.
3. Rechazar fecha vacía y usar `validateDateRange` para comprobar que no sea posterior a hoy.
4. Mantener comprobaciones de cero y de montos fraccionarios enviados a «Consultar UF».
5. Limpiar el aviso anterior.
6. Si se está convirtiendo y `result.date` coincide con la fecha elegida, comprobar que el producto con `result.value` sea finito antes de guardarlo; terminar sin petición.
7. Si hace falta consultar, activar carga y esperar `fetchIndicatorObservations(date, date, "uf")`.
8. Descartar la respuesta si hubo una edición mientras se esperaba.
9. Buscar la observación de la fecha exacta y guardarla con el monto utilizado.
10. Si hay observación, comprobar que el producto sea finito; si no lo es, mostrar el aviso y terminar conservando `result`. Al convertir un producto finito, guardarlo en `conversion`. Si no hay observación, mostrar el aviso de ausencia de datos.

`await` permite esperar una promesa dentro de una función `async` sin bloquear toda la página. React puede seguir respondiendo a las ediciones mientras la petición está en curso.

`finally` termina la carga tanto si hubo datos como si hubo un fallo. Los errores que siguen siendo relevantes se propagan a los `catch` de los eventos, que retiran `result` y muestran un mensaje genérico.

## Cómo se calcula y se presenta el total

La operación es:

```ts
monto * Number(valorUf)
```

Al consultar un entero, se calcula al renderizar con `result.amount` y `result.value`. Al convertir un fraccionario, se guarda el producto en `conversion`.

Un monto finito y un valor UF finito pueden producir un producto infinito por desbordamiento. Se comprueba `Number.isFinite` sobre el producto en la consulta, la conversión directa y la reutilización. Antes de presentar un total entero también se exige que su producto sea finito.

Si desborda, se muestra «No es posible calcular una equivalencia finita con este monto. Ingresa un monto menor», sin equivalencia inválida ni anterior. Se conservan la fecha y el valor unitario UF. Al corregir el monto y ejecutar la acción correspondiente con un producto finito, se retira el aviso y se presenta el total habitual.

La notación científica sigue admitida: `1e3` representa 1000 UF. `1e308` es un monto finito que puede desbordar al multiplicarse por la UF; `1e309` ya es un monto infinito y mantiene ambos botones deshabilitados.

Ejemplos con un valor unitario de `$40.000,25`:

| Monto | Multiplicación | Total presentado |
| --- | --- | --- |
| `2,0` o `2.0` UF | `2 * 40000.25` | $80.001 |
| `2,5` o `2.5` UF | `2.5 * 40000.25` | $100.001 |
| 100 UF | `100 * 40000.25` | $4.000.025 |
| 1000 UF | `1000 * 40000.25` | $40.000.250 |
| 10000 UF | `10000 * 40000.25` | $400.002.500 |

Para los totales, `Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" })` presenta pesos sin decimales y redondea al peso más cercano. El código actual no llama a `Math.round`: el redondeo es de presentación, y `conversion` conserva el producto numérico.

Para el valor de 1 UF se especifican dos decimales. Así se conserva, por ejemplo, `$40.000,25` como dato utilizado aunque el total se presente sin centavos.

## Por qué no aparecen dos resultados simultáneos

- Con `result` y `conversion === null`, se muestra el bloque de consulta.
- Con `result` y `conversion !== null`, se muestra el bloque de conversión.

El total entero solo aparece si el monto está confirmado, `result.amount` es entero, coincide con el monto actual y su producto por el valor UF es finito. Si editas otro monto, puede conservarse la fecha y el valor unitario como dato disponible, pero no se muestra un total entero asociado a otro monto.

## Evitar que una respuesta vieja vuelva a aparecer

`useRef(0)` conserva un contador entre renders. Cambiar `formRevision.current` no provoca por sí mismo un render; por eso sirve para identificar ediciones, mientras `useState` mantiene lo que la interfaz necesita mostrar.

Al editar la fecha o el monto se incrementa ese contador. Antes de esperar la API, se copia su valor:

```tsx
const requestedRevision = formRevision.current;
```

Al llegar los datos se compara la copia con el contador actual:

```tsx
if (requestedRevision !== formRevision.current) return;
```

Por ejemplo: se solicita una conversión con la revisión 5, el usuario edita y pasa a la revisión 6, y luego llega la respuesta de la revisión 5. El `return` evita guardar ese resultado anterior.

La misma idea se aplica a los errores: solo se relanzan si ambas revisiones siguen coincidiendo. La petición no se cancela; se ignora su resultado o error. Mientras tanto, los botones permanecen bloqueados por `isLoading` hasta que se ejecuta `finally`.

## Presentación adaptable

Los estilos `.uf-form` de [globals.css](../../src/app/globals.css) crean dos columnas en pantallas amplias y una columna hasta `36rem`. Cada etiqueta se coloca encima de su campo. Los bloques de resultado ocupan el ancho completo, y `gap` separa controles y botones.

## Lectura guiada de los eventos

### El input de monto, instrucción por instrucción

Este es el bloque real, separado en más líneas para leerlo:

```tsx
<input
  type="text"
  name="ufAmount"
  value={amount}
  onChange={(event) => {
    formRevision.current += 1;
    setAmount(event.currentTarget.value);
    setAmountConfirmed(false);
    setConversion(null);
  }}
  onBlur={() => setAmountConfirmed(true)}
/>
```

| Instrucción | Explicación |
| --- | --- |
| `type="text"` | Conserva lo escrito, incluidos coma y punto. El componente interpreta y valida el monto. |
| `name="ufAmount"` | Da nombre al campo dentro de un formulario; no declara una variable JavaScript. |
| `value={amount}` | El texto visible se obtiene del estado de React. Por eso se llama campo controlado. |
| `onChange={(event) => ...}` | Registra el código que React ejecuta cuando cambia el contenido del campo. |
| `event.currentTarget` | Es el input donde se registró este manejador. |
| `.value` | Lee su texto actual, por ejemplo `"100"`, `"2,5"` o `"2.5"`. |
| `formRevision.current += 1` | Suma uno al contador que invalida peticiones anteriores. |
| `setAmount(...)` | Solicita guardar el nuevo texto para el siguiente render. |
| `setAmountConfirmed(false)` | Indica que ese texto todavía se está editando. |
| `setConversion(null)` | Retira una equivalencia fraccionaria calculada con otro monto. |
| `onBlur` | Ocurre cuando el campo pierde el foco. Aquí confirma el monto. |

**Tener el foco** significa que ese control recibe lo que escribes. Puedes salir del campo con Tab o seleccionando otro control. `onBlur` no quiere decir que el número sea válido: solo cambia una condición; las otras comprobaciones siguen siendo necesarias.

### Qué cambia al escribir 100 y salir

En este ejemplo no hay una petición en curso:

| Momento | `amount` | `amountConfirmed` | `numericAmount` | `canConsult` | `disabled={!canConsult}` |
| --- | --- | --- | --- | --- | --- |
| Al cargar | `""` | `false` | `0` | `false` | `true` |
| Escribes 100 | `"100"` | `false` | `100` | `false` | `true` |
| Sales del campo | `"100"` | `true` | `100` | `true` | `false` |
| Editas a 1000 | `"1000"` | `false` | `1000` | `false` | `true` |
| Sales otra vez | `"1000"` | `true` | `1000` | `true` | `false` |

La secuencia es **evento → setter de estado → nuevo render → nuevas condiciones → atributo disabled**. No se modifica el botón directamente con una instrucción como `button.disabled = false`.

Aunque `Number("")` produzca `0`, la condición `numericAmount > 0` impide considerarlo válido. Si escribes `2.5` y sales, la confirmación es verdadera, pero `Number.isInteger(2.5)` es falsa: se habilita convertir, no consultar.

### La fecha usa defaultValue, no value

```tsx
<input type="date" name="ufDate" defaultValue={today} onChange={() => {
  formRevision.current += 1;
  setResult(null);
  setConversion(null);
}} />
```

`defaultValue` establece el contenido inicial. Después, el navegador mantiene el valor del control; no existe un estado `date` del formulario que se actualice con cada edición. Por eso `queryUf` lee la fecha desde el elemento HTML con `FormData`.

El evento no guarda la fecha nueva: incrementa la revisión y limpia resultados. Esto evita mantener una equivalencia calculada para otra fecha.

## Por qué void no habilita el botón

El bloque del botón Convertir tiene dos partes distintas:

```tsx
<button type="button" disabled={!canConvert} onClick={(event) => {
  void queryUf(event.currentTarget.form!, true).catch(() => {
    setResult(null);
    setError("No fue posible consultar la UF. Intenta nuevamente.");
  });
}}>Convertir</button>
```

`disabled={!canConvert}` decide si el control está disponible. `onClick` registra lo que se hará **después de pulsar un botón disponible**. La habilitación ya tuvo que ocurrir antes de que ese clic pueda producir la conversión.

Lee la expresión que empieza con `void` desde dentro hacia afuera:

1. `event.currentTarget` es el botón de este manejador.
2. `.form` obtiene el formulario al que pertenece; el `!` es la afirmación de TypeScript de que no será nulo.
3. `queryUf(..., true)` se ejecuta y devuelve una promesa.
4. `.catch(...)` conecta un manejador para un posible rechazo y también devuelve una promesa.
5. `void` descarta el valor de esa última promesa. La operación que ya empezó continúa ejecutándose.

En este manejador, quitar únicamente `void` no cambiaría la regla `canConvert`. Tampoco haría que el código esperase la petición como lo hace un `await`. Los errores se atienden por `.catch`, no por `void`.

Referencia del lenguaje: [operador void](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/void).

### Enviar el formulario tampoco recarga la página

```tsx
onSubmit={(event) => {
  event.preventDefault();
  void queryUf(event.currentTarget).catch(() => {
    setResult(null);
    setError("No fue posible consultar la UF. Intenta nuevamente.");
  });
}}
```

Aquí `currentTarget` es el **formulario**, porque `onSubmit` está registrado allí. En el clic anterior era un botón. El significado depende del elemento donde se registra el manejador, no del nombre `event`.

`preventDefault()` impide el envío HTML tradicional. `noValidate`, una propiedad del `<form>`, evita que la validación automática del navegador sustituya los avisos del código en el envío; no elimina las comprobaciones JavaScript de `queryUf`.

## Lectura guiada de queryUf

### Firma, parámetro opcional y salida temprana

```tsx
async function queryUf(form: HTMLFormElement, convert = false) {
  if (convert && !canConvert) return;
```

`form` es un parámetro de tipo `HTMLFormElement`. `convert = false` significa que omitir el segundo argumento elige consultar. La condición inicial solo corta una conversión que no esté permitida.

`async` hace que la llamada devuelva una promesa. Incluso un `return` sin valor dentro de una función `async` termina resolviendo esa promesa con `undefined`; no devuelve directamente un resultado monetario al evento.

### Leer el campo por su nombre

```tsx
const date = String(new FormData(form).get("ufDate") ?? "");
```

1. `new FormData(form)` construye un objeto con los campos enviables del formulario.
2. `.get("ufDate")` busca el campo cuyo atributo HTML es `name="ufDate"`.
3. Si no existe, `get` devuelve `null` y `?? ""` proporciona una cadena vacía.
4. `String(...)` convierte el valor obtenido en texto.

`name="ufDate"` y `.get("ufDate")` deben coincidir. La etiqueta visible «Fecha UF» no se usa como clave de `FormData`.

### Validar antes de esperar la API

```tsx
const validationError = !date
  ? "Selecciona una fecha válida"
  : validateDateRange(date, date, today);
if (validationError) {
  setError(validationError);
  return;
}
```

El ternario escoge el aviso si la cadena está vacía; de lo contrario, llama al validador. El rango tiene el mismo inicio y fin porque se consulta un día. El validador devuelve un mensaje o `null`. Una cadena de mensaje entra en el `if`; `null` no entra.

El `return` evita llegar a `fetchIndicatorObservations`. Actualizar `error` muestra un aviso en el próximo render, pero no basta por sí mismo para detener la función: para eso existe ese `return`.

Después se comprueban cero y fraccionarios enviados a consultar. Los controles de la interfaz y las comprobaciones de la función tienen responsabilidades relacionadas, pero no son idénticos: no debe interpretarse `disabled` como una validación del endpoint del servidor.

### Reutilizar una UF de la misma fecha

```tsx
setError("");
if (convert && result?.date === date) {
  if (!Number.isFinite(numericAmount * Number(result.value))) {
    setConversion(null);
    setError("No es posible calcular una equivalencia finita con este monto. Ingresa un monto menor");
    return;
  }
  setConversion(numericAmount * Number(result.value));
  return;
}
```

Primero se retira un aviso anterior. Luego se exigen dos cosas: que sea una conversión y que el dato disponible corresponda a la fecha elegida. Si `result` es `null`, `result?.date` da `undefined` y no coincide.

Solo se guarda una multiplicación finita. Si desborda, se retira la conversión, se muestra el aviso y se conserva `result`. Ambos recorridos terminan sin petición. No existe un almacenamiento histórico general: solo se reutiliza el objeto disponible en el estado de este formulario.

### Esperar y guardar la respuesta

```tsx
setIsLoading(true);
const requestedRevision = formRevision.current;
try {
  const observations = await fetchIndicatorObservations(date, date, "uf");
  if (requestedRevision !== formRevision.current) return;
  const observation = observations.find(({ indexDateString }) =>
    indexDateString === date.split("-").reverse().join("-"));
  setResult(observation ? { date, value: observation.value, amount: numericAmount } : null);
  if (observation && !Number.isFinite(numericAmount * Number(observation.value))) {
    setError("No es posible calcular una equivalencia finita con este monto. Ingresa un monto menor");
    return;
  }
  if (convert && observation) setConversion(numericAmount * Number(observation.value));
  if (!observation) setError("Sin datos de UF para la fecha seleccionada.");
} catch (error) {
  if (requestedRevision === formRevision.current) throw error;
} finally {
  setIsLoading(false);
}
```

`observations` es una lista; `observation` es un único elemento de esa lista o `undefined`. En el callback de `find`, `({ indexDateString })` extrae esa propiedad de cada elemento para comparar su fecha.

En `{ date, value: observation.value, amount: numericAmount }`, `date` es una abreviatura de `date: date`. Los otros dos campos reciben expresiones con nombres distintos. El objeto resultante guarda los datos utilizados, no la promesa ni todo el formulario HTML.

`await` pausa esta ejecución de la función hasta tener la respuesta. No congela el navegador. Si la promesa es rechazada, el flujo salta a `catch`. Si sigue siendo la misma revisión, `throw error` propaga el problema al `.catch` del evento. Si se editó, se ignora el error anterior.

`finally` se ejecuta después del `try` o del `catch`, incluso al salir mediante un `return` dentro del `try`. Por eso también termina la carga cuando se descarta una respuesta anterior.

### Una línea temporal del contador de revisiones

| Momento | Revisión actual | Copia de la petición | Consecuencia |
| --- | --- | --- | --- |
| Sale una petición | 5 | 5 | La función comienza a esperar. |
| Editas el monto | 6 | 5 | La petición sigue existiendo, pero su copia no cambia. |
| Llega una respuesta exitosa | 6 | 5 | Son distintas: no se guarda el resultado. |
| En lugar de datos llega un error | 6 | 5 | Son distintas: no se propaga ese aviso. |
| Se ejecuta `finally` | 6 | 5 | Termina la carga. |

La ref conserva un objeto entre renders y permite actualizar `.current` sin programar un render por ese cambio. Las llamadas a los setters en los eventos actualizan, por separado, los valores visibles. Referencia: [useRef](https://react.dev/reference/react/useRef).

## Leer las condiciones del resultado

```tsx
{result && conversion === null && <section aria-label="Resultado de consulta UF"> ... </section>}
```

Esta expresión comprueba que exista `result` y que no haya una conversión. Solo entonces devuelve la sección de consulta. Los puntos suspensivos representan aquí el contenido ya explicado, no código para copiar.

Dentro del bloque, `amountConfirmed && Number.isInteger(result.amount) && result.amount === numericAmount` evita presentar un total de consulta para un monto que todavía se edita o que ya cambió. Además, `Number.isFinite(result.amount * Number(result.value))` impide presentar un total no finito. La fecha y el valor unitario pueden seguir disponibles para una próxima conversión.

`conversion !== null` se utiliza en el otro bloque. La comparación explícita distingue ausencia de resultado de un valor numérico. Finalmente, `Intl.NumberFormat(...).format(...)` transforma ese número en texto para mostrarlo; no consulta la API ni modifica el precio unitario.

## Leer los estilos sin mezclarlos con la lógica

La clase `className="uf-form"` conecta el formulario con reglas de `globals.css`. Una clase CSS cambia presentación; `canConsult` y `canConvert` siguen decidiendo el comportamiento.

| Regla | Efecto visible |
| --- | --- |
| `display: grid` | Organiza los hijos del formulario en una cuadrícula. |
| `grid-template-columns: repeat(2, minmax(0, 1fr))` | Crea dos columnas del mismo ancho que pueden reducirse sin un mínimo impuesto por su contenido. |
| `gap: 1rem` | Deja separación entre filas y columnas. |
| `max-width: 36rem` | Limita el ancho del formulario en pantallas amplias. |
| `margin-block: 2rem` | Separa el formulario de los contenidos de arriba y de abajo. |
| `grid-column: 1 / -1` | Hace que títulos, avisos y resultados ocupen desde la primera hasta la última línea de la cuadrícula. |
| `label { display: grid; gap: 0.5rem; }` | Coloca el texto de la etiqueta y su input en filas separadas. |
| `min-height: 2.75rem` | Da una altura mínima a inputs y botones. |

`:is(h2, p, div, section)` agrupa varios tipos de elementos en el selector, y `>` limita la regla a hijos directos del formulario. `1fr` representa una parte del espacio disponible en la cuadrícula; `rem` toma como referencia el tamaño de letra del elemento raíz.

La regla `@media (max-width: 36rem)` cambia a una sola columna cuando el ancho de la ventana cumple ese límite. No modifica el DOM ni ejecuta un evento React: el navegador aplica las reglas CSS que correspondan a su tamaño.
