# 4. De la interfaz al Banco Central

## El cliente HTTP de nuestra aplicación

[fetchIndicatorObservations](../../src/lib/indicator-client.ts) recibe fecha inicial, fecha final e indicador. Para un día de UF, el componente llama:

```ts
fetchIndicatorObservations("2026-11-10", "2026-11-10", "uf")
```

La función construye una petición como esta:

```http
GET /api/uf?startDate=2026-11-10&endDate=2026-11-10
```

Usar el mismo inicio y fin expresa que queremos un solo día. El monto no viaja en esta petición.

`URLSearchParams` construye los parámetros. `fetch` envía la petición y `response.json()` lee el cuerpo JSON como datos de JavaScript.

Si `response.ok` es falso, se lanza un error. Un HTTP de error no rechaza automáticamente todas las promesas de `fetch`; por eso es necesaria esa comprobación explícita. Un fallo de conexión también puede rechazar la operación.

La firma del cliente utiliza `DollarObservation[]`. Aunque el nombre menciona dólar, el código UF lo reutiliza porque ambos registros tienen la misma estructura de fecha, valor y estado. Esta anotación de TypeScript no transforma ni valida el JSON recibido.

## La ruta dinámica decide el indicador

En [src/app/api/[indicator]/route.ts](../../src/app/api/%5Bindicator%5D/route.ts), el segmento `[indicator]` toma el valor de la URL:

| URL | Indicador | Destino |
| --- | --- | --- |
| `/api/uf` | `uf` | Handler UF. |
| `/api/dollar` | `dollar` | Handler del dólar. |
| Otro indicador | Otro texto | HTTP 404. |

El handler hace `await params` para obtener el indicador y delega en la función correspondiente. Esa ruta no calcula equivalencias.

## El handler UF

[uf-route.ts](../../src/routes/uf-route.ts) lee `startDate` y `endDate` desde la URL y llama a `validateDateRange` con hoy en Santiago.

Si hay un problema con el rango, responde HTTP 400 antes de consultar al proveedor. Si la consulta funciona, responde con una lista JSON. Si falla, responde HTTP 502 y un mensaje genérico.

Ejemplo simulado de respuesta exitosa:

```json
[
  {
    "indexDateString": "10-11-2026",
    "value": "40000.25",
    "statusCode": "OK"
  }
]
```

Una lista vacía con HTTP 200 significa que la consulta terminó correctamente, pero no hay observaciones disponibles tras el filtrado. No significa que 1 UF valga cero.

| Situación | Respuesta de nuestra API |
| --- | --- |
| Datos disponibles | HTTP 200 y lista de observaciones. |
| Sin observaciones válidas | HTTP 200 y `[]`. |
| Rango rechazado | HTTP 400 y `{ "error": "..." }`. |
| Fallo del proveedor o de su consulta | HTTP 502 y un aviso genérico. |

La validación compartida se aplica a `/api/uf` y `/api/dollar` antes de consultar al proveedor. Se comprueba en este orden y se devuelve HTTP 400 con `{ "error": mensaje }` al primer problema:

| Condición | Mensaje |
| --- | --- |
| Algún parámetro omitido o vacío | Debes enviar ambas fechas |
| Formato distinto de `YYYY-MM-DD` o fecha inexistente | Las fechas deben ser válidas y tener formato YYYY-MM-DD |
| Inicio posterior al fin | La fecha inicial no puede ser posterior a la fecha final |
| Alguna fecha posterior a hoy en Santiago | Las fechas no pueden ser posteriores a hoy |

No se recortan espacios ni se normalizan las fechas recibidas. Se rechazan días inexistentes, como `2026-02-30` o `1900-02-29`; se aceptan fechas bisiestas válidas, como `2000-02-29` y `2024-02-29`. Corregir los parámetros permite consultar de nuevo y recibir la respuesta habitual. El operador `!` al leer los parámetros de la URL es una afirmación para TypeScript; la validación al ejecutar la realiza `validateDateRange`.

## La consulta al proveedor

[getUfSeries](../../src/lib/uf.ts) se ejecuta en el servidor. Su módulo contiene `import "server-only"`, que impide utilizarlo como una dependencia normal del código cliente.

La petición al Banco Central utiliza:

| Parámetro | Valor o procedencia |
| --- | --- |
| `function` | `GetSeries`. |
| `timeseries` | `F073.UFF.PRE.Z.D`, la serie elegida para UF. |
| `firstdate` | Fecha inicial recibida. |
| `lastdate` | Fecha final recibida. |
| `token` | Variable de entorno `BCCH_API_TOKEN` del servidor. |

El navegador llama a nuestra API sin conocer ese token. Nuestra API añade la credencial al consultar al proveedor y devuelve solamente las observaciones o un aviso genérico. Los ejemplos de esta documentación no necesitan credenciales reales.

Hay dos comprobaciones al recibir la respuesta externa: que el HTTP sea exitoso y que `data.Codigo === 0`. Una respuesta HTTP 200 del proveedor todavía puede contener un código de error propio de su servicio.

## Filtrar observaciones

Antes de devolver la lista, `getUfSeries` conserva únicamente registros que cumplan todas estas condiciones:

```ts
statusCode === "OK" &&
typeof value === "string" &&
value.trim() !== "" &&
Number.isFinite(Number(value))
```

`trim()` elimina espacios en los extremos para comprobar si el texto está vacío. Se comprueba antes de convertir a número porque `Number("")` y `Number("   ")` producen cero. Sin ese filtro, un dato ausente podría confundirse con un precio real.

El filtro no escoge el día solicitado. Esa coincidencia exacta se comprueba después, en el KPI y en el formulario, comparando `indexDateString`.

## Lectura guiada del cliente HTTP

El cuerpo real de la función se puede leer así:

```ts
const query = new URLSearchParams({ startDate, endDate });
const response = await fetch(`/api/${indicator}?${query}`);
if (!response.ok) throw new Error("Consulta fallida");
const data = await response.json();
return data ?? [];
```

1. `{ startDate, endDate }` abrevia `{ startDate: startDate, endDate: endDate }`.
2. `new URLSearchParams(...)` representa esos valores como parámetros de URL.
3. Las comillas invertidas crean un texto con interpolaciones `${...}`. Si `indicator` es `"uf"`, la dirección empieza por `/api/uf`.
4. El primer `await` espera la respuesta HTTP. `response` es un objeto de respuesta, todavía no la lista de observaciones.
5. `response.ok` indica si el estado HTTP está en el rango exitoso. `throw new Error(...)` impide seguir leyendo una respuesta de error como si fueran observaciones.
6. `response.json()` devuelve otra promesa: leer e interpretar el cuerpo también es una operación asíncrona.
7. `return data ?? []` devuelve los datos o una lista vacía si llegaron `null` o `undefined`.

La función no recibe ni usa el token. Tampoco atrapa el error: deja que su promesa se rechace para que el KPI o el formulario decidan qué mostrar.

## Lectura guiada del handler UF

```ts
const { searchParams } = new URL(request.url);
const startDate = searchParams.get("startDate")!;
const endDate = searchParams.get("endDate")!;
```

`request` representa la petición que llegó al servidor. `new URL(...)` separa sus partes y `{ searchParams }` extrae la colección de parámetros. El texto de `.get(...)` debe coincidir con la clave que construyó el cliente HTTP.

```ts
const validationError = validateDateRange(startDate, endDate, getTodayInSantiago());
if (validationError) {
  return Response.json({ error: validationError }, { status: 400 });
}
```

`Response.json` construye la respuesta HTTP: el primer objeto es su contenido y el segundo configura opciones como el estado. `return` termina el handler con esa respuesta, evitando el acceso al proveedor.

La función compartida comprueba presencia y formato y luego interpreta cada fecha en UTC: si no puede interpretarla o su representación ISO no coincide con el texto recibido, la rechaza. Después compara inicio y fin y, finalmente, las fechas con hoy en Santiago. Para fechas válidas en formato `YYYY-MM-DD`, el orden de sus caracteres coincide con el orden de las fechas. Por eso el aviso de rango invertido conserva la prioridad sobre el aviso de fechas futuras.

```ts
try {
  return Response.json(await getUfSeries(startDate, endDate));
} catch {
  return Response.json(
    { error: "No fue posible consultar la UF. Intenta nuevamente." },
    { status: 502 },
  );
}
```

Se espera la lista antes de construir la respuesta exitosa. Si `getUfSeries` lanza un error o su promesa se rechaza, el `catch` devuelve HTTP 502. No se usa el detalle interno del error en el mensaje público.

## Lectura guiada del módulo del proveedor

```ts
export type UfObservation = {
  indexDateString: string;
  value: string;
  statusCode: string;
};
```

`type` declara una forma de datos para TypeScript. Cada observación debe tener esas tres propiedades de texto según el contrato que usa el código. El tipo no es una clase ni una función que revise automáticamente una respuesta en producción.

La firma `getUfSeries(startDate: string, endDate: string): Promise<UfObservation[]>` indica que se reciben dos textos y se devuelve una promesa que, si tiene éxito, entrega una lista de esa forma.

```ts
const url = new URL("https://si3.bcentral.cl/SieteRestWS/SieteRestWS.ashx");
url.search = new URLSearchParams({
  token: process.env.BCCH_API_TOKEN!,
  function: "GetSeries",
  timeseries: "F073.UFF.PRE.Z.D",
  firstdate: startDate,
  lastdate: endDate,
}).toString();
```

`url.search` es la parte de parámetros de esa dirección. `.toString()` obtiene su representación textual. `process.env` lee variables del entorno del servidor; no es una petición del navegador. El `!` que aparece junto al token tampoco crea una credencial: el entorno debe tenerla configurada.

```ts
if (!response.ok || data.Codigo !== 0) {
  throw new Error("Error en la consulta al Banco Central");
}
```

`||` significa que basta con que una de las dos condiciones sea verdadera. Se rechaza si el HTTP falló **o** si el servicio informó un código distinto de cero. El error sube al `catch` del handler y se transforma en la respuesta HTTP 502 de nuestra API.

### Probar mentalmente el filtro

`filter` evalúa su callback para cada observación y crea una lista nueva solo con las que devolvieron verdadero. No escoge una única observación como `find`.

| `statusCode` | `value` | ¿Se conserva? | Motivo |
| --- | --- | --- | --- |
| `"OK"` | `"40000.25"` | Sí | Texto no vacío que puede convertirse a número finito. |
| `"ND"` | `"40000.25"` | No | El estado no es OK. |
| `"OK"` | `"   "` | No | `trim()` deja una cadena vacía. |
| `"OK"` | `null` | No | No es un texto. |
| `"OK"` | `"Infinity"` | No | No es finito. |

Gracias al orden de `&&`, si `typeof value === "string"` es falso, no se intenta ejecutar `trim()` sobre ese valor. A esto se le llama evaluación con cortocircuito.
