# 2. Cómo funciona el KPI de hoy

Código principal: [uf-kpi.tsx](../../src/app/uf-kpi.tsx).

## El componente cliente

La primera línea es:

```tsx
"use client";
```

Declara que el componente utiliza capacidades de React para el cliente, como estado y efectos. La página además lo importa con `ssr: false`, por lo que este componente no se prerenderiza en el servidor en esta implementación.

## Los estados

```tsx
const [today] = useState(getTodayInSantiago);
const [value, setValue] = useState<string | null>(null);
const [isLoading, setIsLoading] = useState(true);
const [hasError, setHasError] = useState(false);
```

`useState` devuelve el valor actual y una función para actualizarlo. Llamar a `setValue`, por ejemplo, hace que React vuelva a evaluar qué debe mostrar.

| Estado | Valor inicial | Uso |
| --- | --- | --- |
| `today` | Fecha de hoy en Santiago | Fecha exacta solicitada. |
| `value` | `null` | Precio unitario recibido como texto, o ausencia de valor. |
| `isLoading` | `true` | Permite mostrar «Cargando…». |
| `hasError` | `false` | Distingue un fallo de una respuesta exitosa sin dato. |

Pasar `getTodayInSantiago` a `useState` indica que esa función inicializa el estado. No se llama para recalcular la fecha en cada render normal del componente.

El tipo `string | null` significa «texto o null». `null` expresa que todavía no tenemos un valor; no equivale a una UF de cero pesos.

## Fechas para solicitar y para comparar

`getTodayInSantiago()` produce una fecha como `2026-11-11`, usando explícitamente `America/Santiago`. No depende de que el visitante tenga su dispositivo configurado en Chile.

El proveedor identifica las observaciones con otra presentación:

```tsx
const date = today.split("-").reverse().join("-");
```

Para `2026-11-11`, `split` crea las tres partes, `reverse` cambia su orden y `join` vuelve a unirlas: `11-11-2026`.

## La consulta automática con useEffect

`useEffect` ejecuta la consulta después de montar el componente. Su lógica tiene cuatro partes:

1. Solicitar `fetchIndicatorObservations(today, today, "uf")`.
2. Buscar la observación cuya fecha coincide exactamente con `date`.
3. Guardar su valor o, si no existe, guardar `null`.
4. Marcar el error si la promesa falla y terminar la carga con `finally`.

`find` devuelve la primera coincidencia o `undefined`. La expresión del código:

```tsx
observations.find(({ indexDateString }) => indexDateString === date)?.value ?? null
```

usa `?.` para acceder a `value` solo si existe una observación, y `??` para usar `null` cuando el resultado es `null` o `undefined`.

Buscar la fecha exacta evita presentar una UF anterior como si fuera la de hoy.

## Por qué existe active

Dentro del efecto se declara `let active = true`, y su limpieza devuelve una función que cambia ese valor a `false`.

Los callbacks de la promesa comprueban `active` antes de actualizar estados. Si React limpia el efecto, esa ejecución deja de modificar la interfaz. Esto no cancela una petición que ya se haya enviado.

El inicio usa `Promise.resolve().then(...)`, que pospone el trabajo hasta una microtarea. Si el efecto fue limpiado antes de que esa tarea empiece, se evita iniciar la petición de esa ejecución. Esto importa en desarrollo, donde React puede ejecutar una comprobación adicional de montaje y limpieza.

`void` indica que el efecto no devuelve esa promesa. No espera la petición de manera síncrona; sus resultados se atienden con `then`, `catch` y `finally`.

## Cómo decide qué mostrar

- `isLoading`: un párrafo con `role="status"`.
- `hasError`: un párrafo con `role="alert"`.
- Sin carga, sin error y con `value === null`: aviso de ausencia de datos.
- Con valor: fecha y precio unitario.

`<time dateTime={today}>` mantiene la fecha de máquina en formato año-mes-día y muestra el texto día-mes-año.

El precio usa `Intl.NumberFormat("es-CL", ...)` con moneda `CLP` y dos decimales explícitos. Así, `"40000.25"` se convierte primero con `Number` y se presenta como `$40.000,25`.

## Lectura guiada del efecto completo

El bloque siguiente conserva la lógica del código y añade comentarios. El callback principal de `useEffect` es una función normal: devuelve la limpieza, no una promesa.

```tsx
useEffect(() => {
  let active = true; // Esta ejecución puede actualizar el estado.
  void Promise.resolve()
    .then(() => active ? fetchIndicatorObservations(today, today, "uf") : [])
    .then((observations) => {
      if (active) setValue(
        observations.find(({ indexDateString }) => indexDateString === date)?.value ?? null
      );
    })
    .catch(() => { if (active) setHasError(true); })
    .finally(() => { if (active) setIsLoading(false); });
  return () => { active = false; };
}, [today, date]);
```

### Primer then: iniciar el trabajo

`Promise.resolve()` crea una promesa ya resuelta. Su `.then` programa un callback para una microtarea; no lo ejecuta dentro de la misma pila síncrona del efecto.

El ternario comprueba `active`. Si sigue siendo verdadero, llama al cliente HTTP y devuelve su promesa. El siguiente `then` espera su resolución y recibe las observaciones. Si se limpió el efecto antes de iniciar ese trabajo, se devuelve `[]` y no se inicia esa consulta.

### Segundo then: elegir el dato

`observations` es el valor resuelto por la etapa anterior. `find` recorre la lista hasta encontrar la fecha exacta. Después, `?.value` toma su precio si existe y `?? null` representa la ausencia de coincidencia.

La comprobación `if (active)` es importante también después de la espera: una ejecución puede iniciar una petición y ser limpiada mientras la petición sigue en curso.

### catch y finally: separar un fallo de una respuesta vacía

`catch` atiende un rechazo o un error propagado por las etapas anteriores. Se solicita `hasError = true`. Una lista vacía no lanza un error por sí misma: llega al segundo `then` y termina dejando `value` en `null`.

`finally` termina la carga de la ejecución todavía activa. Su callback no necesita saber si llegó una lista o un error para solicitar `isLoading = false`.

El `void` delante de la cadena descarta el valor de la expresión, pero todos estos callbacks siguen registrados y ejecutándose. La carga cambia porque se llama a `setIsLoading`, no por `void`.

### La función de limpieza y las dependencias

```tsx
return () => { active = false; };
```

Ese `return` entrega una función a React. No ejecuta `active = false` inmediatamente. React llama a esa limpieza cuando corresponde terminar esa ejecución del efecto. Cada ejecución tiene su propia variable `active`.

`[today, date]` es la lista de dependencias. React compara sus valores entre renders para decidir si debe limpiar y volver a ejecutar el efecto. Una actualización de `value` no cambia esas fechas y, por sí sola, no obliga a repetir esta consulta. En desarrollo puede haber un ciclo adicional de preparación y limpieza para detectar problemas. Referencia: [useEffect](https://react.dev/reference/react/useEffect).

## Seguir los estados con una respuesta simulada

| Etapa | `isLoading` | `hasError` | `value` | Lo que se presenta |
| --- | --- | --- | --- | --- |
| Primer render | `true` | `false` | `null` | Cargando. |
| Llega la fecha exacta | `false` | `false` | `"40000.25"` | Fecha y $40.000,25. |
| Llega una lista vacía, como alternativa | `false` | `false` | `null` | Sin datos de UF para hoy. |
| La petición falla, como alternativa | `false` | `true` | `null` | Error de consulta. |

Las tres últimas filas son desenlaces alternativos de una consulta inicial. La tabla resume el resultado tras procesar las actualizaciones; no exige que cada setter produzca una pantalla intermedia separada.

## Entender la fecha sin memorizar la cadena

Ejemplo didáctico de las mismas operaciones, con otra fecha para distinguir día y mes:

```ts
"2026-11-10".split("-") // ["2026", "11", "10"]
["2026", "11", "10"].reverse() // ["10", "11", "2026"]
["10", "11", "2026"].join("-") // "10-11-2026"
```

En `dates.ts`, `Intl.DateTimeFormat` utiliza `new Date()` como instante actual y la opción `timeZone: "America/Santiago"` para interpretarlo. El KPI usa ese resultado para solicitar hoy, aunque el navegador esté en otro huso horario.

## Leer el JSX que muestra el valor

```tsx
{value !== null && <time dateTime={today}>{date}</time>}
```

Las llaves exteriores contienen la condición de JavaScript. Si hay valor, se devuelve la etiqueta `time`. Dentro de ella, `{date}` inserta el texto visible. `dateTime={today}` conserva el formato de máquina en un atributo HTML.

La expresión monetaria tiene dos pasos: `Number(value)` obtiene un número y `.format(...)` produce el texto que verá la persona. Los dos decimales del precio unitario se configuran con `minimumFractionDigits: 2` y `maximumFractionDigits: 2`.
