# `target-label-contrast.spec.ts`: medir legibilidad sobre la banda

## Para qué sirve

Comprueba que el texto de la referencia de inflación tenga una relación de contraste de al menos 4.5 respecto del fondo de su banda. Por ejemplo, que la etiqueta 15–20 % de 1991 siga siendo legible sobre el área coloreada.

## Dónde participa

Código: [e2e/ipc/target-label-contrast.spec.ts](../../e2e/ipc/target-label-contrast.spec.ts). Comprueba la etiqueta `markArea` de [indicator-chart.tsx](../../src/app/indicator-chart.tsx) junto con el fondo de [globals.css](../../src/app/globals.css). [ipc-panel.tsx](ipc-panel.tsx.md) selecciona la meta del [catálogo](inflation-target.ts.md). La [guía](README.md) explica el color de texto configurado; [range-target.spec.ts](range-target.spec.ts.md) comprueba su identificación.

## Cómo funciona paso a paso

1. Intercepta UF y dólar vacíos. Para IPC usa una condición sobre la URL: si contiene `coverage`, responde 1991–1991; en otro caso responde diciembre de 1991, valor simulado `"18.7"`.
2. Abre `/`, encuentra la etiqueta SVG exacta «Meta de inflación: 15–20 % (diciembre 1991)» dentro de IPC y exige que sea visible.
3. `label.evaluate` ejecuta una función dentro del navegador, con acceso al elemento real y a estilos calculados. Obtiene el rectángulo del texto y busca entre los `path` del SVG uno con relleno y tamaño suficiente para contenerlo completamente: ese será el fondo de la banda usado en la medición.
4. Si no encuentra ese fondo, lanza un error explícito. No inventa un fondo alternativo para aprobar la prueba.
5. La función local `rgb` extrae los canales numéricos de los colores. Lee relleno, opacidad de relleno y opacidad del área; multiplica esos factores y el alfa del color si existe para obtener la transparencia efectiva.
6. Combina el color del área con el fondo del elemento raíz, canal por canal: `relleno × alfa + fondo × (1 - alfa)`.
7. `luminance` convierte los canales de 0–255 a 0–1, aplica la transformación para brillo y suma usando pesos 0.2126, 0.7152 y 0.0722 para rojo, verde y azul.
8. Calcula la razón entre el brillo mayor más 0.05 y el menor más 0.05. Fuera de `evaluate`, `toBeGreaterThanOrEqual(4.5)` exige el umbral usado por la prueba.

```ts
// Fragmento anotado: comparar brillo claro y oscuro produce una razón >= 1.
return (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
  / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
```

## Conceptos necesarios

Una función ejecutada con **evaluate** corre en el contexto del navegador, donde existen `document` y `getComputedStyle`. Un `path` es una figura SVG. `closest("svg")` busca el SVG antecesor del texto; `[...lista]` convierte la colección en una lista para usar `find`.

**Alfa** expresa cuánto se ve un color sobre otro. **Luminancia** representa su brillo según los canales, en vez de comparar solamente sus números de color. `reduce` acumula la contribución de cada canal. `** 2.4` eleva a una potencia; `?? 1` usa opacidad uno si el color no trae un cuarto canal.

## Ejemplo completo

Escenario **simulado**: una observación de 1991 permite dibujar su banda 15–20 %. La prueba encuentra su texto y el área que lo contiene, calcula el fondo combinado y lo compara con el color del texto. Como ejemplo matemático didáctico, luminancias 0 y 1 producirían `(1 + 0.05) / (0 + 0.05) = 21`; la prueba real calcula la razón desde los estilos del gráfico, sin fijar ese resultado.

```powershell
npm.cmd run test:e2e -- e2e/ipc/target-label-contrast.spec.ts
```

Desde la raíz, con el entorno de la [guía](README.md).

## Qué conviene recordar

El caso depende del SVG y del fondo uniforme actual. No analiza todos los textos, temas posibles ni constituye una auditoría completa de accesibilidad. Comprueba una etiqueta concreta y el área que la contiene geométricamente; cambios de estructura gráfica pueden requerir revisar esa búsqueda. El texto oscuro se configura en el gráfico, no se deduce del valor observado.
