# UF: guía para desarrolladores junior

Esta carpeta explica la implementación actual de la historia 5.1. Puedes seguirla si conoces funciones, variables y HTML, aunque todavía estés aprendiendo React, TypeScript o Next.js.

## Orden de lectura

1. [Flujo completo](01-flujo-completo.md): qué sucede desde que abres la página hasta que aparece un resultado.
2. [KPI de hoy](02-kpi.md): consulta automática, estados y ciclo de vida del componente.
3. [Formulario y cálculos](03-formulario.md): campos, botones, consultas, conversiones y respuestas anteriores a una edición.
4. [API y servidor](04-api-y-servidor.md): recorrido de la petición y acceso al Banco Central.
5. [Pruebas y depuración](05-pruebas-y-depuracion.md): cómo comprobar el comportamiento y localizar un problema.

## Qué hace la funcionalidad

La página muestra dos partes de UF:

- **KPI «UF de hoy»:** obtiene automáticamente el valor de hoy en Santiago. Su fecha aparece encima del valor.
- **Formulario «Consulta y conversión UF»:** permite elegir una fecha hasta hoy e ingresar un monto. Los enteros positivos utilizan «Consultar UF»; los positivos con parte fraccionaria utilizan «Convertir».

Ambas acciones calculan pesos. La separación entre botones es una regla de esta aplicación: multiplicar por el valor UF también tiene sentido para un entero.

El formulario empieza con la fecha de hoy, monto vacío y ambos botones deshabilitados. Los botones se actualizan al salir del campo de monto.

## Mapa del código

| Archivo | Responsabilidad |
| --- | --- |
| [page.tsx](../../src/app/page.tsx) | Coloca el KPI, el formulario UF y el dashboard del dólar. |
| [uf-kpi.tsx](../../src/app/uf-kpi.tsx) | Consulta y presenta la UF de hoy. |
| [uf-form.tsx](../../src/app/uf-form.tsx) | Gestiona el formulario y calcula equivalencias. |
| [indicator-client.ts](../../src/lib/indicator-client.ts) | Hace peticiones desde el navegador a nuestra API. |
| [route.ts](../../src/app/api/%5Bindicator%5D/route.ts) | Decide qué indicador debe atender la petición. |
| [uf-route.ts](../../src/routes/uf-route.ts) | Valida el rango y responde por HTTP para UF. |
| [uf.ts](../../src/lib/uf.ts) | Consulta la serie UF del Banco Central desde el servidor. |
| [dates.ts](../../src/lib/dates.ts) | Calcula hoy en la zona horaria de Santiago. |
| [date-range-validation.ts](../../src/lib/date-range-validation.ts) | Comprueba presencia, formato y existencia de fechas, orden del rango y fechas posteriores a hoy en Santiago. |
| [globals.css](../../src/app/globals.css) | Incluye los estilos de `.uf-form`. |

## Vocabulario mínimo

| Término | Significado aquí |
| --- | --- |
| Componente | Función que devuelve una parte de la interfaz. |
| Estado | Información que React conserva y usa para volver a dibujar la interfaz cuando cambia. |
| Petición HTTP | Solicitud del navegador a una URL para obtener datos. |
| Endpoint | URL que nuestra aplicación atiende, por ejemplo `/api/uf`. |
| Observación | Registro recibido con fecha, valor y estado del dato. |
| Promesa | Resultado de una operación que todavía puede estar esperando, como una petición. |
| KPI | Valor destacado que resume un dato; aquí, la UF de hoy. |

Los valores monetarios de los ejemplos son simulados. Sirven para entender el código y sus pruebas.

## Antes de avanzar: cómo leer este código

Los capítulos primero presentan el comportamiento y después descomponen los bloques que lo producen. Los fragmentos con comentarios explicativos son versiones anotadas del código actual; los ejemplos marcados como didácticos sirven para aprender y no son archivos adicionales de la aplicación.

### Imports y exportaciones

```tsx
import { useRef, useState } from "react";
import { getTodayInSantiago } from "../lib/dates";
```

`import` permite utilizar algo definido en otro módulo. `"react"` es un paquete instalado; `"../lib/dates"` es una ruta relativa a un archivo de este proyecto. `..` significa subir una carpeta. Las llaves seleccionan las exportaciones por nombre: aquí pedimos dos funciones a React y una a nuestro módulo de fechas.

```tsx
export default function UfForm() {
  // El cuerpo real está explicado en el capítulo del formulario.
}
```

`function UfForm()` declara la función del componente. `export default` permite que otro módulo la importe como su exportación principal. React la ejecuta para obtener la descripción de la interfaz que debe mostrar.

### JSX: HTML con expresiones de JavaScript

```tsx
<button disabled={!canConsult}>Consultar UF</button>
```

La etiqueta es JSX. Las llaves abren una expresión JavaScript. `canConsult` contiene un booleano y `!` lo invierte: si consultar está permitido, `disabled` recibe `false`.

En JSX, `className` sirve para asignar clases CSS y `onClick` recibe una función que se ejecutará cuando ocurra el clic. Escribir una función como propiedad no es lo mismo que ejecutarla inmediatamente.

### Funciones flecha y callbacks

```tsx
onBlur={() => setAmountConfirmed(true)}
```

`() => ...` crea una función sin parámetros. React recibe esa función y la llama al salir del campo. Una función que entregas a otra parte del programa para que la ejecute después se llama **callback**.

Ejemplo didáctico de la misma idea, escrito de forma más extensa:

```tsx
function confirmarMonto() {
  setAmountConfirmed(true);
}
// La propiedad del input sería: onBlur={confirmarMonto}
```

El nombre `confirmarMonto` no existe en la implementación; solo ayuda a entender la función anónima.

### Desestructuración y estado

```tsx
const [amount, setAmount] = useState("");
```

Los corchetes extraen los dos elementos que devuelve `useState`: el valor actual y la función para solicitar su actualización. `""` es el valor inicial, una cadena vacía. `setAmount("100")` pide a React un nuevo render con ese texto. No es una asignación como `amount = "100"`.

Un **render** es una ejecución del componente para calcular su JSX. React conserva el estado entre renders. Los setters preparan el estado del próximo render; las variables de una ejecución que ya empezó siguen representando los valores de esa ejecución. Véase la referencia de [useState](https://react.dev/reference/react/useState).

### Tipos de TypeScript

```tsx
const [conversion, setConversion] = useState<number | null>(null);
```

`<number | null>` indica qué valores admite ese estado: un número o `null`. El símbolo `|` aquí significa unión de tipos. `null` representa ausencia de resultado; un resultado numérico no es lo mismo que ausencia.

En `form: HTMLFormElement`, los dos puntos indican el tipo de un parámetro. En `Promise<UfObservation[]>`, los corchetes `[]` significan lista y `Promise<...>` describe un resultado que llegará de forma asíncrona. Los tipos ayudan al compilador; no comprueban por sí mismos el contenido recibido de una API.

### Operadores que se repiten

| Expresión | Cómo leerla | Ejemplo |
| --- | --- | --- |
| `a && b` | Si `a` es verdadero, evaluar `b`. | Las condiciones de un botón deben cumplirse juntas. |
| `!a` | Negar un valor booleano. | `!true` es `false`. |
| `a === b` | Comparar valor y tipo. | `"100" === 100` es `false`. |
| `a !== b` | Comprobar que sean distintos. | Detectar una revisión anterior del formulario. |
| `obj?.date` | Leer `date` si `obj` no es nulo ni indefinido. | `result?.date` no falla cuando `result` es `null`. |
| `a ?? b` | Usar `b` solo si `a` es `null` o `undefined`. | Un parámetro ausente se reemplaza por `""`. |
| `condición ? a : b` | Elegir uno de dos resultados. | Guardar un objeto si hay observación o `null` si falta. |

`??` no trata una cadena vacía ni cero como valores ausentes. Y `&&` no siempre produce un booleano: en JSX se utiliza también para devolver un elemento cuando se cumple una condición.

Hay dos usos distintos de `!` en este proyecto: `!canConsult` es una negación JavaScript, mientras que `event.currentTarget.form!` es una afirmación de TypeScript de que el formulario no es nulo. El segundo no invierte el valor ni lo valida al ejecutar.

### return, throw y void cumplen funciones distintas

| Palabra | Qué hace |
| --- | --- |
| `return` | Termina esa ejecución de la función, con un valor opcional. |
| `throw` | Interrumpe el recorrido normal y propaga un error. En una función `async`, produce el rechazo de su promesa. |
| `void` | Evalúa una expresión y descarta su valor, produciendo `undefined`. |

**`void` no habilita botones.** Tampoco cancela una petición, evita que una función se ejecute ni captura sus errores. Su uso en los clics se explica con detalle en el capítulo 3 y en la referencia del [operador void](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/void).

### Promesas: una respuesta pendiente no es todavía el dato

Una petición no entrega las observaciones inmediatamente. Primero devuelve una promesa, que puede estar pendiente, resolverse con datos o rechazarse con un error.

| Herramienta | Para qué sirve en esta implementación |
| --- | --- |
| `.then(callback)` | Procesa el valor cuando la etapa anterior de la promesa se resuelve. |
| `.catch(callback)` | Atiende un error o rechazo propagado por las etapas anteriores. |
| `.finally(callback)` | Ejecuta la limpieza después del éxito o del rechazo. |
| `await promesa` | Pausa la ejecución de esa función `async` hasta la resolución o el rechazo. |

El KPI usa una cadena de callbacks; el formulario usa principalmente `async/await` con `try/catch/finally`. Son dos formas de organizar operaciones asíncronas. Ninguna hace que una respuesta de red llegue instantáneamente.

Cuando ves `const observations = await fetchIndicatorObservations(...)`, `observations` recibe la lista resuelta. Sin ese `await`, la llamada produce la promesa y no puedes tratarla directamente como la lista para llamar a `find`.

## Ruta de lectura para una duda concreta

| Duda | Dónde empezar |
| --- | --- |
| ¿Qué habilita los botones? | Capítulo 3, «Lectura guiada de los eventos». |
| ¿Qué hace void? | Capítulo 3, «Por qué void no habilita el botón». |
| ¿Cuándo se consulta la API? | Capítulos 1 y 3, recorrido y reutilización de UF. |
| ¿Por qué un dato anterior no vuelve a aparecer? | Capítulo 3, línea temporal del contador de revisiones. |
| ¿Qué hace el useEffect del KPI? | Capítulo 2, «Lectura guiada del efecto completo». |
| ¿Qué significa un error HTTP 502? | Capítulo 4, lectura del handler UF. |
| ¿Cómo se demuestra que todo esto funciona? | Capítulo 5, lectura de una prueba real. |
