# `inflation-target.test.mjs`: comprobar el catálogo de metas

## Para qué sirve

Comprueba que el catálogo devuelve el valor, la vigencia y la fuente esperados. Por ejemplo, 2006 debe devolver un rango continuo 2–4 % y 2007 debe devolver una meta puntual continua 3 %, con páginas de fuente diferentes.

## Dónde participa

Código: [tests/inflation-target.test.mjs](../../tests/inflation-target.test.mjs). Importa la función real de [inflation-target.ts](inflation-target.ts.md). La prueba de [metas históricas en navegador](historical-targets.spec.ts.md) verifica cómo el [panel](ipc-panel.tsx.md) muestra estos datos. Las URLs del catálogo están reunidas en la [guía general](README.md).

## Cómo funciona paso a paso

1. Importa `assert` desde `node:assert/strict` y `test` desde `node:test`. Cada `test` registra un caso y su callback importa el módulo TypeScript con `await import`.
2. El primer caso declara el objeto de fuente común para 1991–2000. Recorre los diez pares `[year, value]`: rangos 15–20, 13–16, 10–12 y 9–11; puntos 8, 6.5, 5.5, 4.5, 4.3 y 3.5. Para cada año exige igualdad profunda con `{ value, horizon: "december", source }`. Así comprueba números, forma del valor, vigencia, nombre y URL de fuente.
3. El segundo caso recorre explícitamente 2001, 2002, 2003, 2004, 2005 y 2006. Cada resultado debe tener `[2, 4]`, `"continuous"` y la referencia Transición de 2007, página 13. Incluir ambos extremos ayuda a detectar errores de límites del intervalo.
4. El tercer caso define tres objetos de fuente: histórica (Transición, página 14), Memoria Anual 2018 y Política Monetaria. Recorre todos los años de 2007 a 2026 con la fuente correspondiente y exige `{ value: 3, horizon: "continuous", source }`. Incluye expresamente las excepciones 2018 y 2026.

```js
// Fragmento anotado: comprueba todo el objeto, no solo que haya una meta.
assert.deepEqual(getInflationTarget(year), {
  value: 3, horizon: "continuous", source,
});
```

No hay simulación de red: la función es local y no hace peticiones. Los resultados esperados están escritos por separado en la prueba para detectar cambios del catálogo. Tampoco se descargan los documentos oficiales para verificar su texto.

## Conceptos necesarios

La **igualdad profunda** compara propiedades y listas por su contenido; dos objetos creados separadamente pueden tener contenido igual. La **desestructuración**, `for (const [year, source] of ...)`, extrae las dos posiciones de cada pareja. Un bucle permite comprobar varios años con la misma regla sin omitir la fuente particular.

Un archivo `.mjs` usa módulos de JavaScript. El código probado es `.ts`; el entorno Node.js 24 del proyecto lo ejecuta. Estos casos son asíncronos por el import dinámico, aunque `getInflationTarget` devuelve el objeto directamente, sin promesa.

## Ejemplo completo

Recorrido con el catálogo actual: en la pareja `[2018, source2018]`, se llama `getInflationTarget(2018)`. El módulo entra en 2007–2026 y elige la excepción de fuente 2018. La comparación exige número `3`, vigencia `"continuous"` y el enlace completo a Memoria Anual 2018. Devolver `[2, 4]` o la fuente histórica haría fallar el caso.

Desde la raíz, ejecuta solo este archivo mediante npm:

```powershell
npm.cmd exec --call="node --conditions=react-server --test tests/inflation-target.test.mjs"
```

Para toda la integración: `npm.cmd run test:integration`. Se mantiene la condición `react-server` del proyecto, aunque este módulo del catálogo por sí mismo no importa `server-only`.

## Qué conviene recordar

Son tres pruebas que recorren muchos años. No prueban el dibujo, los tooltips ni el destino real de los enlaces. Tampoco incluyen una aserción directa sobre años sin documentación: ese comportamiento del panel se comprueba en [undocumented-target.spec.ts](undocumented-target.spec.ts.md). Las metas se verifican como catálogo versionado, sin presumir que una fuente web se actualiza automáticamente en nuestro código.
