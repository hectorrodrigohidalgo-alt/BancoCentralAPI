# Historia 5.1 — Revisión y cierre UF tras las correcciones

## Objetivo

Validar la Historia 5.1 con las correcciones 5.1.1, 5.1.2 y 5.1.3 ya incorporadas, resolver los impedimentos restantes y dejar evidencia suficiente para su cierre técnico y documental.

**Estado: cierre técnico y documental completado el 29 de noviembre de 2026.** La revisión independiente, el diagnóstico, los tres ciclos de corrección y la validación automática están registrados debajo. El usuario aprobó la revisión visual final y solicitó posteriormente crear y publicar los commits; el resultado de Git se informa en esta conversación.

## Estado comprobado al rehacer el plan — antecedente inicial

| Área | Evidencia actual | Consecuencia para el cierre |
| --- | --- | --- |
| Rama | `feat/explorar-comparar-uf`, HEAD `730fb64`, adelantada 18 commits respecto de la referencia local `origin/feat/explorar-comparar-uf`. No se consultó el remoto mediante fetch. | El estado de publicación del plan anterior quedó desactualizado. Confirmar el remoto antes de una publicación solicitada. |
| 5.1.1 — Montos decimales | El campo conserva texto e interpreta coma o punto decimal. Hay E2E de escritura, botones, formatos rechazados, reutilización y `1.000` como una UF. | Revisar y revalidar la corrección existente; no volver a planificar su implementación. |
| 5.1.2 — Fechas válidas | La validación compartida comprueba presencia, formato y existencia antes de rango invertido y futuro. UF y dólar la usan antes del proveedor. `tests/routes.test.mjs` cubre rechazos, bisiestos, recuperación y prioridad de avisos. | La implementación y las pruebas existen, pero los criterios del plan 5.1.2 siguen sin marcar. Conciliar el documento después de validar. |
| 5.1.3 — Equivalencias calculables | Hay controles de resultado finito en consulta, conversión directa y reutilización; tres E2E comprueban aviso, contexto y recuperación. | Revisar y revalidar los tres recorridos existentes. |
| Documentación UF | Las guías de formulario, API y pruebas ya explican las correcciones. El último commit es `730fb64`, sobre equivalencias calculables. | Contrastar las explicaciones con el resultado final; actualizar discrepancias. |
| Regresión del dólar | El antecedente registrado es una ejecución con 20 fallos y cierre interrumpido. `e2e/dollar-loading.spec.ts` todavía busca estados en todo `main` y solo simula dólar. | Reproducir y clasificar los fallos actuales. La inspección del selector no demuestra cuántos fallan hoy. |
| Cambios locales | `BACKLOG.MD` y el plan principal están modificados; este plan, el backlog de correcciones y el plan 5.1.2 aparecen sin seguimiento. | Conservar los cambios previos y revisar qué documentación forma parte del cierre. |

Antecedentes registrados: 5.1.1 terminó con 30 E2E UF y 19 pruebas de integración; 5.1.3 registra 33 E2E UF y 24 de integración, con lint y tipos aprobados. Son resultados de sesiones anteriores, no comprobaciones ejecutadas al actualizar este archivo. La ejecución antigua de 23 E2E UF ya no representa la cobertura actual.

## Fuentes

- [Instrucciones del repositorio](../../AGENTS.md) y guías pertinentes en `node_modules/next/dist/docs/` antes de escribir código.
- [Historia 5.1 y criterios originales](PLAN%20-%20Historia%205.1%20-%20KPI%20y%20conversion%20UF.md).
- [5.1.1 — Montos decimales](correcciones%20finales/PLAN%20-%20Historia%205.1.1%20-%20Montos%20decimales.md).
- [5.1.2 — Fechas válidas](correcciones%20finales/PLAN%20-%20Historia%205.1.2%20-%20Fechas%20v%C3%A1lidas.md).
- [5.1.3 — Equivalencias calculables](correcciones%20finales/PLAN%20-%20Historia%205.1.3%20-%20Equivalencias%20calculables.md).
- [Guía UF](../../documentacion/uf/README.md), `src/app/uf-form.tsx`, `src/app/uf-kpi.tsx`, `src/lib/date-range-validation.ts`, handlers en `src/routes/`, ruta pública en `src/app/api/[indicator]/route.ts`, `e2e/uf/`, E2E del dólar y `tests/`.

## Criterios de cierre

- [x] Revisión independiente de las correcciones registrada, con hallazgos resueltos o decisiones explícitas del usuario sobre cualquier pendiente.
- [x] Conservados el KPI de hoy en Santiago, su independencia del formulario, botones al salir del monto, redondeo, reutilización por fecha e invalidación de respuestas y errores anteriores.
- [x] Verificadas las correcciones de coma/punto decimal, fechas válidas en ambos indicadores y equivalencias finitas en los tres recorridos.
- [x] Suite E2E completa, incluidos dólar y UF, terminada satisfactoriamente; integración, lint y tipos aprobados.
- [x] Revisión visual conjunta y documentación coherentes con el comportamiento final y las evidencias actuales; aprobación explícita del usuario registrada en esta conversación.

Se conserva la regla de producto: enteros positivos habilitan solo «Consultar UF» y fraccionarios positivos solo «Convertir», después de salir del campo. `2,0` y `2.0` son enteros; `1.000` significa una UF. No se agregan separadores de miles, límites comerciales, conversión inversa, gráficos UF ni refactors durante este cierre.

## Plan actualizado — cinco pasos

1. **Revisión independiente de la versión corregida.** Entregar este plan en un contexto nuevo y contrastar los criterios de las cuatro historias con código, pruebas y documentación. Registrar hallazgos con gravedad, archivo y línea, reproducción e impacto; distinguir aplicación, pruebas y documentación. No modificar código en esta revisión. La inspección usada para actualizar este plan no satisface este paso.
2. **Diagnóstico actual de la regresión del dólar.** Ejecutar la suite completa para obtener una línea base terminada y reproducir por separado los fallos observados. Examinar selectores de formularios, estados y alertas, peticiones UF sin simular, reloj y reutilización del servidor. Investigar la espera de cierre si reaparece. Registrar causas comprobadas sin asumir que los 20 fallos históricos siguen vigentes o comparten causa.
3. **Correcciones pendientes con `pair`.** Presentar los casos que realmente requieren cambios y obtener aprobación de sus nombres y nivel. Por cada caso aprobado: demostrar rojo, aplicar el cambio mínimo y comprobar verde; un ciclo por turno salvo indicación expresa. Para corregir pruebas, reproducir primero el fallo y conservar la expectativa de comportamiento, sin omitir casos ni debilitarla. Si el ciclo supera unas 50 líneas o tres archivos, proponer su división; detenerse ante decisiones funcionales nuevas o dos intentos sin verde.
4. **Validación final automática y manual.** Ejecutar los comandos indicados debajo y registrar resultados reales, fecha y finalización. Repetir la revisión visual conjunta sobre la versión final en 1440, 390 y 320 px. Solicitar revisión independiente de cualquier corrección de aplicación surgida durante el cierre; si requiere cambios, volver al ciclo correspondiente antes de validar definitivamente.
5. **Conciliación documental y entrega para cierre.** Actualizar el plan principal, los criterios y evidencias de 5.1.2 y las guías afectadas; conservar resultados antiguos como antecedentes. Registrar hallazgos resueltos, comprobaciones, limitaciones y pendientes. Revisar el diff y entregar los archivos relacionados y mensajes de commit sugeridos. Bajo `pair`, el usuario realiza los commits; la publicación se gestiona únicamente si la solicita.

## Lista de comprobaciones aprobada y completada

Los nombres siguientes definen la cobertura aprobada para este cierre. Se ejecutaron las pruebas existentes y se aprobaron individualmente los tres ciclos de ajuste, sin duplicar pruebas. Las comprobaciones manuales también quedaron completadas.

| Nombre | Nivel |
| --- | --- |
| KPI UF de hoy en Santiago: fecha, valor, carga, ausencia y error | E2E |
| Montos con coma o punto: escritura, botones al salir, equivalencia y formatos rechazados | E2E |
| Equivalencias de enteros con ceros a la derecha y redondeo chileno | E2E |
| Conversión directa y reutilización de UF exclusivamente para la misma fecha | E2E |
| Invalidación de resultados, respuestas y errores al editar monto o fecha | E2E |
| Desbordamiento en consulta, conversión directa y reutilización, con contexto y recuperación | E2E |
| Fechas omitidas, vacías, mal formadas o inexistentes en UF y dólar sin consultar al proveedor | Integración de la API pública |
| Fechas bisiestas y consultas corregidas, prioridad de rango invertido y futuro, y hoy en Santiago | Integración de la API pública |
| Consulta y comparación del dólar junto al KPI y formulario UF | E2E |
| Estados de carga y avisos del dólar con consultas UF simultáneas | E2E |
| Jerarquía, etiquetas, separación y resultados en 1440, 390 y 320 px | Verificación manual conjunta |
| Coherencia de criterios, guías y evidencias finales | Verificación manual documental |

Las pruebas existentes se ejecutan como regresión. El ciclo rojo → verde se aplica a las correcciones pendientes, no a reescribir funcionalidad que ya tiene cobertura.

## Comandos y evidencia de validación

Desde la raíz del repositorio:

```powershell
npm.cmd run test:e2e
npm.cmd run test:integration
npm.cmd run lint
npm.cmd run typecheck
```

Para diagnosticar, ejecutar el archivo o nombre concreto con Playwright; esos resultados no sustituyen la suite completa. Registrar si Playwright reutilizó un servidor o lo inició y comparar ambos modos si el fallo lo requiere. Simular las dependencias externas ajenas al comportamiento probado para que el resultado no dependa del proveedor.

| Comprobación final | Estado al actualizar el plan | Evidencia que falta registrar |
| --- | --- | --- |
| Revisión independiente tras las correcciones | Realizada; hallazgo P2 atendido en sus tres pruebas | Revisor en contexto nuevo `revision_uf`; resolución en los tres ciclos descritos debajo |
| E2E completa UF y dólar | Validación final aprobada el 29-11-2026 | `npm.cmd run test:e2e`: 73 aprobadas, 0 fallidas, 0 omitidas; 48,7 s; salida 0, después de los tres ciclos |
| Integración | Aprobada el 29-11-2026 | `npm.cmd run test:integration`: 24 aprobadas, 0 fallidas, 0 omitidas; salida 0 |
| Lint y tipos | Aprobados el 29-11-2026 | `npm.cmd run lint` y `npm.cmd run typecheck`: salida 0 en ambos |
| Revisión visual final | Aprobada por el usuario el 29-11-2026 | Nueve capturas de inicio, consulta y conversión en 1440, 390 y 320 px; aprobación explícita en esta conversación |
| Cierre documental | Completado | Plan principal, plan 5.1.2, backlog de correcciones y este registro conciliados; enlaces comprobados |

No marcar verde un comando todavía activo, interrumpido o fallido. Registrar bloqueos del entorno como tales. No incorporar `test-results/`, `playwright-report/` ni otros artefactos generados a los cambios de cierre.

## Ejecución de revisión y diagnóstico — 29 de noviembre de 2026

La orden «ejecuta el plan» aprobó el inicio y la lista de comprobaciones propuesta. La revisión independiente se delegó al contexto nuevo `revision_uf`, con acceso de solo lectura al código, criterios, pruebas y documentación. No encontró defectos adicionales confirmados en la aplicación UF; detectó el hallazgo de pruebas descrito debajo. El agente principal ejecutó las comprobaciones automáticas y las reproducciones de navegador; el revisor no ejecutó suites ni comprobó la interfaz visualmente.

**P2 — Selectores del dólar incluyen estados y alertas UF.** En `e2e/dollar-loading.spec.ts:11`, `e2e/dollar-error.spec.ts:9` y `e2e/dollar-empty.spec.ts:24`, las expectativas abarcan todo `main` mientras solo se simula la API dólar. La consulta automática UF puede añadir otro estado o alerta. El resultado depende de la respuesta y el tiempo de una dependencia ajena al caso probado. La corrección propuesta es acotar las expectativas al formulario del dólar y controlar las respuestas UF, conservando las expectativas del comportamiento original.

Reproducciones ejecutadas contra `http://localhost:3000` con Chromium y respuestas controladas mediante Playwright, sin modificar pruebas existentes:

- Ambas APIs retenidas: 2 roles `status` en `main` y 1 dentro del formulario del dólar; la expectativa global de texto falla con `strict mode violation`.
- UF vacía y dólar con HTTP 503: 2 roles `alert` globales y 1 dentro del formulario del dólar.
- Ambas respuestas vacías: 1 rol `alert` global (UF) y 0 dentro del formulario del dólar; exigir cero alertas globales confunde ambos flujos.

La suite completa terminó normalmente con las 73 pruebas aprobadas. Los 20 fallos históricos no se reprodujeron en esta ejecución; no se atribuye automáticamente a este hallazgo cada fallo anterior. Tampoco reapareció la espera de cierre. Se usó un servidor ya existente: Playwright no informó un arranque y un intento posterior de iniciar Next en el puerto 3000 terminó con `EADDRINUSE`. No se detuvo ese servidor ni se realizó comparación con un arranque limpio.

La revisión técnica de documentación no detectó otras discrepancias de flujo. Se conciliaron en el plan 5.1.2 sus tres criterios con las pruebas de API aprobadas. La revisión visual conjunta final de 1440, 390 y 320 px se completó posteriormente con las capturas y la aprobación del usuario registradas debajo.

**Ciclo 1 aprobado y completado:** «Carga del dólar con UF pendiente» — E2E. Se retuvo la respuesta UF durante la carga inicial y la consulta manual del dólar. Rojo: el selector global esperaba cero estados tras finalizar dólar y encontraba uno de UF (salida 1). Cambio mínimo: acotar el selector de estado al formulario con «Activar comparación», conservando las expectativas originales y comprobando que UF sigue cargando. Verde: `npm.cmd run test:e2e -- e2e/dollar-loading.spec.ts`, 1 aprobada, salida 0; ESLint del archivo y comprobación de espacios del diff aprobados. No se modificó código de aplicación.

**Ciclo 2 aprobado y completado:** «Error del dólar con aviso UF» — E2E. Se simuló UF sin datos y se comprobó su aviso antes de evaluar el error HTTP 503 del dólar. Rojo: el selector global encontró las dos alertas y falló por modo estricto (salida 1). Cambio mínimo: acotar las comprobaciones de error, fin de carga y ausencia de mensaje sin datos al formulario del dólar, conservando tanto la consulta inicial como la manual. Verde: `npm.cmd run test:e2e -- e2e/dollar-error.spec.ts e2e/dollar-loading.spec.ts`, 2 aprobadas, salida 0; ESLint del archivo y comprobación de espacios del diff aprobados. No se modificó código de aplicación.

**Ciclo 3 aprobado y completado:** «Dólar sin datos con aviso UF» — E2E, con respuestas `[]` y `null`. Se simuló UF sin datos y se comprobó su aviso. Rojo: ambos casos encontraron dos alertas al validar un rango invertido y fallaron por modo estricto (salida 1). Cambio mínimo: acotar las expectativas al formulario del dólar, conservando ausencia de gráfico, fin de carga y recuperación tras corregir las fechas. Verde: `npm.cmd run test:e2e -- e2e/dollar-empty.spec.ts e2e/dollar-error.spec.ts e2e/dollar-loading.spec.ts`, 4 aprobadas, salida 0. No se modificó código de aplicación.

Los tres ciclos están completados. Validación posterior: `npm.cmd run test:e2e`, 73 aprobadas en 48,7 s; `npm.cmd run test:integration`, 24 aprobadas; `npm.cmd run lint` y `npm.cmd run typecheck`, sin errores; todos con salida 0. La revisión visual y el cierre documental también quedaron completados. Mensaje sugerido para los tres archivos E2E: `test: aislar estados y avisos del dólar respecto de UF`. Para documentación: `docs: registrar revision y cierre de la historia UF 5.1`. No se hicieron commits ni push.

## Evidencia visual final — aprobada por el usuario

Se capturó la versión actual en Chromium con hoy fijado al 11-11-2026 en Santiago, UF simulada de $40.000,25 y dólar sin datos. Para cada ancho se comprobó el inicio con monto vacío y botones deshabilitados, la consulta de 2 UF ($80.001) y la conversión de 2,5 UF ($100.001), conservando fecha y valor unitario. Se esperó a que ambos apartados estuvieran cargados antes de capturar.

| Ancho | Inicio | Consulta | Conversión |
| --- | --- | --- | --- |
| 1440 px | [Captura](../../test-results/revision-visual-uf/1440-inicial.png) | [Captura](../../test-results/revision-visual-uf/1440-consulta.png) | [Captura](../../test-results/revision-visual-uf/1440-conversion.png) |
| 390 px | [Captura](../../test-results/revision-visual-uf/390-inicial.png) | [Captura](../../test-results/revision-visual-uf/390-consulta.png) | [Captura](../../test-results/revision-visual-uf/390-conversion.png) |
| 320 px | [Captura](../../test-results/revision-visual-uf/320-inicial.png) | [Captura](../../test-results/revision-visual-uf/320-consulta.png) | [Captura](../../test-results/revision-visual-uf/320-conversion.png) |

Inspección del agente: fecha encima del valor del KPI, etiquetas y botones UF completos, resultados legibles y adaptación a una columna en móvil. El ancho del documento coincide con el viewport en las tres medidas, sin desplazamiento horizontal. No se hicieron ajustes de interfaz. Las capturas proceden del servidor de desarrollo e incluyen su indicador flotante; no comprueban datos reales del proveedor. Son artefactos locales ignorados por Git y pueden desaparecer al volver a ejecutar Playwright.

Browser no tenía navegadores conectados; se generaron las capturas con Playwright del proyecto. Un primer intento de captura falló por codificación de caracteres al pasar el script desde PowerShell; se corrigió el script de captura, sin cambiar aplicación ni pruebas, y la ejecución posterior terminó con salida 0. Tras presentar las vistas de 1440, 390 y 320 px y solicitar aprobación visual para registrar el cierre, el usuario respondió «si». Se registra esa aprobación explícita como confirmación conjunta y se completa el criterio visual.

## Entrega y publicación

Todos los criterios de cierre tienen evidencia satisfactoria; la historia queda cerrada técnica y documentalmente. La publicación en Git es una tarea posterior separada y no se registra como realizada.

El flujo inicial `pair` reservaba los commits al usuario. Después de la entrega final y los mensajes sugeridos, el usuario indicó «realizalo», autorizando expresamente su creación y publicación por el agente. Separar el ajuste de las tres pruebas E2E de la documentación de cierre. Conservar y excluir los cambios previos de `BACKLOG.MD`, sin incorporar capturas ni otros artefactos ignorados.

Para la publicación solicitada, confirmar rama y estado remoto actual, publicar sin forzar y comprobar que las referencias coinciden. Si hay divergencia o rechazo del remoto, comunicarlo antes de decidir cómo resolverlo. Informar los commits creados, la coincidencia remota y los cambios locales conservados en la conversación.

## Instrucción para iniciar la revisión independiente

> Revisa la Historia 5.1 UF con las correcciones 5.1.1, 5.1.2 y 5.1.3 ya incorporadas. Lee este plan y los criterios relacionados. Ejecuta la revisión independiente y el diagnóstico de la regresión del dólar sin modificar archivos versionados ni crear commits o hacer push. Usa evidencia actual; los resultados históricos no acreditan la validación final. Entrega hallazgos por gravedad, con archivo y línea, reproducción, impacto y corrección sugerida, y termina con los impedimentos concretos para cerrar la historia.
