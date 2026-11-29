# Historia 5.1.3 — Equivalencias calculables

## Story

Como visitante, quiero recibir un aviso cuando mi monto no permita calcular una equivalencia finita para evitar interpretar un resultado inválido como un precio.

## Acceptance criteria

- [x] Dado un monto entero positivo y finito, cuando pulso «Consultar UF» y su equivalencia no es finita, entonces veo «No es posible calcular una equivalencia finita con este monto. Ingresa un monto menor», sin mostrar una equivalencia inválida ni anterior, y conservo la fecha y el valor unitario UF.
- [x] Dado un monto fraccionario positivo y finito, cuando pulso «Convertir» y su equivalencia no es finita, entonces recibo el mismo aviso y conservo la fecha y el valor unitario UF, tanto al obtener la UF como al reutilizar una ya consultada.
- [x] Dado ese aviso, cuando corrijo el monto y ejecuto la acción correspondiente con una equivalencia finita, entonces desaparece el aviso y veo la equivalencia habitual en pesos, redondeada al peso más cercano, junto con la fecha y el valor UF utilizados.

## Plan

- Comprobar que el producto sea finito antes de presentarlo o guardarlo como equivalencia, cubriendo consulta, conversión directa y reutilización.
- Ante un resultado no finito, mostrar el aviso acordado y retirar cualquier equivalencia anterior, conservando la fecha y el valor unitario UF.
- Permitir corregir el monto y volver a operar, manteniendo las reglas actuales de botones, consultas y reutilización.
- Cubrir mediante E2E el desbordamiento con operandos finitos en los tres recorridos, la conservación del contexto y la recuperación; mantener las pruebas de equivalencias habituales.
- Ejecutar las pruebas UF, integración, lint y tipos, y actualizar la documentación del cálculo y sus avisos.

## Validación

- Los tres recorridos se implementaron en ciclos E2E rojo → verde.
- Última ejecución: 33 E2E UF y 24 pruebas de integración aprobadas; lint y tipos sin errores.
- Documentados el aviso, la recuperación, la notación científica admitida y los datos sintéticos de desbordamiento en la guía UF.

## Out of scope

- Límites comerciales de monto, precisión decimal arbitraria y restricciones nuevas para resultados finitos.
- Cambios en la API, validación de fechas, KPI UF o dashboard del dólar.
- Refactors y cierre general de la Historia 5.1.
