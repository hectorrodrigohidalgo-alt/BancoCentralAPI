# `inflation-target.ts`: elegir la meta del año

## Para qué sirve

Entrega la meta de inflación documentada para un año, su vigencia y la fuente que debe enlazarse. Por ejemplo, para 1991 devuelve un rango de 15–20 % para diciembre; para 2018 devuelve una meta puntual de 3 % continua.

## Dónde participa

Código: [src/lib/inflation-target.ts](../../src/lib/inflation-target.ts). Lo llama [ipc-panel.tsx](ipc-panel.tsx.md) en cada render. El panel pasa valor y vigencia al [gráfico compartido](../../src/app/indicator-chart.tsx) y muestra la fuente como enlace. [inflation-target.test.mjs](inflation-target.test.mjs.md) comprueba los objetos; [historical-targets.spec.ts](historical-targets.spec.ts.md) comprueba su actualización visible. La [guía general](README.md) reúne las fuentes y su relación con el gráfico.

## Cómo funciona paso a paso

1. El tipo exportado `InflationTarget` tiene `value`, `horizon` y `source`. `value` admite un número o dos límites. `horizon` admite exactamente `"december"` o `"continuous"`. `source` contiene el nombre y la URL.
2. `annualTargets` es una tabla de año a valor para 1991–2000. Los primeros cuatro son rangos: 1991 `[15, 20]`, 1992 `[13, 16]`, 1993 `[10, 12]`, 1994 `[9, 11]`. Después hay puntos: 1995 `8`, 1996 `6.5`, 1997 `5.5`, 1998 `4.5`, 1999 `4.3`, 2000 `3.5`.
3. La constante `source` guarda la fuente compartida de esos diez años: Economía Chilena, diciembre 2008, cuadro 2, con enlace al PDF en la página 38. Es una referencia guardada, no una descarga del PDF.
4. `getInflationTarget(year)` evalúa primero 2007–2026. Devuelve `value: 3` y `horizon: "continuous"`. Elige la fuente con dos condiciones: Memoria Anual para 2018, Política Monetaria para 2026 y Transición hacia el régimen monetario chileno actual, página 14, para los demás años de ese intervalo.
5. Después comprueba 2001–2006. Devuelve `[2, 4]`, vigencia continua y Transición, página 13.
6. Finalmente busca `annualTargets[year]`. Si existe, devuelve ese valor, vigencia de diciembre y la fuente común. Si no existe, devuelve `undefined`.

```ts
// Fragmento anotado del último paso: ausencia no significa meta cero.
const value = annualTargets[year];
return value === undefined ? undefined : { value, horizon: "december", source };
```

No realiza peticiones, no usa promesas ni conserva estado mutable de interfaz. Tampoco valida que la entrada sea un entero: el panel le pasa `Number(year)`. Con `year` vacío, esa conversión produce cero y no hay meta.

## Conceptos necesarios

| Construcción | Significado |
| --- | --- |
| `number \| [number, number]` | Unión: un porcentaje puntual o una pareja de límites. |
| `[number, number]` | Tupla: lista de exactamente dos posiciones, inferior y superior. |
| `Record<number, ...>` | Tabla que se consulta por año numérico. El tipo no garantiza que todas las claves existan al ejecutar. |
| `"december" \| "continuous"` | Unión de textos literales; evita otras etiquetas en código tipado. |
| `InflationTarget \| undefined` | Puede haber objeto o ausencia de documentación. |
| `{ value, source }` | Forma abreviada de `{ value: value, source: source }`. |

La función no lanza un error cuando falta un año: la ausencia es un resultado previsto. Tampoco entrega una meta por defecto ni extiende el intervalo futuro automáticamente.

## Ejemplo completo

Recorrido didáctico con los valores del catálogo: `getInflationTarget(1995)` no entra en 2007–2026 ni en 2001–2006. Encuentra `annualTargets[1995] === 8` y devuelve:

```ts
// Resultado del catálogo actual; no es una consulta al proveedor.
{
  value: 8,
  horizon: "december",
  source: {
    name: "Banco Central de Chile — Economía Chilena, diciembre 2008, cuadro 2",
    url: "https://www.bcentral.cl/documents/33528/133333/bcch_archivo_104215_es.pdf#page=38"
  }
}
```

Con observaciones **simuladas** de diciembre de 1995, el panel entrega `8` y `"december"` al gráfico: aparece una línea «Meta de inflación: 8 % (diciembre 1995)» y el enlace anterior. Para 1980 o 2027, devuelve `undefined` y el panel avisa que no hay meta documentada en este sitio, manteniendo el gráfico si hay datos.

## Qué conviene recordar

Las vigencias pertenecen a la referencia, no a una predicción. El 2–4 % de 2001–2006 es el rango que representa el catálogo; desde 2007 se representa el punto central 3 %, sin convertir la tolerancia en meta de rango. Las fuentes tienen excepciones por año. La implementación no modela cambios dentro de un mismo año y termina su documentación de metas en 2026. Añadir un año exige revisar fuentes y pruebas, no copiar el último valor por suposición.
