# Historia 5.1.1 — Montos decimales

## Story

Como visitante, quiero ingresar montos UF con coma o punto decimal para obtener la equivalencia del monto que escribí.

## Acceptance criteria

- [x] Dado un valor UF de $40.000,25 para la fecha seleccionada, cuando ingreso `2,0` o `2.0` y consulto, entonces obtengo $80.001; cuando ingreso `2,5` o `2.5` y convierto, entonces obtengo $100.001, conservando la fecha y el valor UF utilizados.
- [x] Dado el campo de monto, cuando lo edito, entonces ambos botones permanecen deshabilitados; al salir del campo con un monto positivo válido, se habilita únicamente «Consultar UF» para enteros o «Convertir» para fraccionarios.
- [x] Dado un monto vacío, cero, negativo, no finito o con separadores mezclados o repetidos, cuando salgo del campo, entonces ambas acciones permanecen deshabilitadas y no se realiza una consulta del formulario.

## Plan

- Permitir ingresar el monto conservando la coma o el punto decimal.
- Interpretar ambos separadores de forma equivalente para validar, elegir la acción y calcular.
- Conservar la reutilización de UF y la invalidación de resultados al editar.
- Verificar mediante E2E la escritura real de ambos separadores, las equivalencias y los formatos rechazados; ejecutar las pruebas UF, integración, lint y tipos.
- Actualizar la documentación del ingreso de montos.

## Verificación de 5.1.1

- Los siete casos de la lista aprobada están cubiertos en `e2e/uf/form.spec.ts` y `e2e/uf/conversion.spec.ts`.
- Última ejecución: 30 E2E UF y 19 pruebas de integración aprobadas; lint y tipos sin errores.
- Documentación del campo y sus pruebas actualizada en `documentacion/uf/03-formulario.md` y `documentacion/uf/05-pruebas-y-depuracion.md`.
- Revisión desde un contexto nuevo recomendada; el cierre general de 5.1 continúa fuera de alcance.

## Out of scope

- Separadores de miles: una única coma o punto siempre representa el separador decimal; `1.000` significa una UF.
- Validación de fechas de la historia 5.1.2.
- Tratamiento de cálculos que desbordan a infinito de la historia 5.1.3.
- Correcciones de la regresión del dólar y cierre general de la Historia 5.1.
- Cambios en la API o en el KPI UF.
