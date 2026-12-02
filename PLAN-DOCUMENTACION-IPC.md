# Documentación del IPC para desarrolladores junior

## Objetivo y organización

Crear **23 archivos Markdown** en `documentacion/ipc/`: un `README.md` y un documento por cada uno de los **22 archivos creados** en la historia 5.2.

Cada documento conservará el nombre completo del archivo original más `.md`, por ejemplo: `ipc-panel.tsx.md` o `annual-chart.spec.ts.md`. Todos estarán directamente en `documentacion/ipc/`.

La explicación estará dirigida a alguien que conoce variables, funciones y HTML, pero está aprendiendo React, TypeScript, Next.js y ECharts.

## Cómo se explicará cada archivo

Los documentos seguirán este orden:

1. **Para qué sirve:** explicar su responsabilidad con palabras sencillas y un ejemplo.
2. **Dónde participa:** indicar quién utiliza el archivo y con qué otros archivos se comunica. Incluir enlaces relativos al código original y a la documentación relacionada.
3. **Cómo funciona paso a paso:** recorrer los bloques del código en orden, explicando qué sucede y por qué.
4. **Conceptos necesarios:** explicar los tipos, operadores, promesas o herramientas utilizados cuando aparezcan.
5. **Ejemplo completo:** mostrar entradas, recorrido y resultado esperado.
6. **Qué conviene recordar:** resumir las decisiones importantes y los errores habituales.

Se usarán fragmentos cortos de código comentados y tablas cuando faciliten la comprensión. Los términos técnicos se explicarán antes de utilizarlos.

Los cuatro documentos de implementación explicarán sus funciones, tipos, entradas, salidas, estados, consultas y manejo de errores.

Los dos documentos de pruebas de integración y los dieciséis documentos E2E explicarán qué comportamiento comprueban, por qué se simulan respuestas, qué hace cada comprobación y cómo ejecutar el archivo mediante `npm.cmd`.

## Guía general

El `README.md` incluirá un índice, orden de lectura, vocabulario básico y recorrido completo de una consulta anual. También explicará cómo intervienen la página, la API y el gráfico compartido existentes.

La guía cubrirá la cobertura desde marzo de 1929, la selección del último año disponible, las metas históricas y sus fuentes, las vigencias, las líneas y bandas, los meses incompletos, las consultas vacías o fallidas, las respuestas fuera de orden, la accesibilidad y el ajuste de escala.

## Verificación y entrega

Comprobar la correspondencia entre los 22 archivos y sus documentos, los enlaces y la fidelidad de las explicaciones al código actual. Los ejemplos simulados estarán identificados y no se incluirán credenciales.

Los cambios de implementación de este plan se limitarán a la documentación. El commit requerirá una solicitud expresa.
