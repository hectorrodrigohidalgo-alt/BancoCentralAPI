# Historia 5.1.2 — Fechas válidas

## Story

Como consumidor de la API, quiero recibir un aviso cuando envío fechas ausentes o inválidas para poder corregir mi consulta.

## Acceptance criteria

- [x] Dada una consulta de UF o dólar, cuando falta alguna fecha o está vacía, entonces recibo HTTP 400 con un mensaje que indica que debo enviar ambas fechas.
- [x] Dada una consulta de UF o dólar, cuando alguna fecha no tiene formato `YYYY-MM-DD` o no existe en el calendario, entonces recibo HTTP 400 con un mensaje que indica que debo enviar fechas válidas.
- [x] Dada una consulta rechazada, cuando corrijo ambas fechas con un rango válido hasta hoy, entonces obtengo la respuesta habitual; los rangos invertidos y las fechas futuras siguen devolviendo sus avisos actuales.

## Plan

- Ampliar la validación compartida para comprobar presencia, formato y existencia antes de comparar las fechas.
- Aplicarla a UF y dólar antes de consultar al Banco Central, conservando la respuesta JSON `{ error: mensaje }`.
- Mantener la prioridad actual entre los avisos de rango invertido y fechas futuras, usando hoy en Santiago.
- Verificar parámetros omitidos, vacíos, formatos incorrectos, días inexistentes, años bisiestos y consultas corregidas; comprobar que los rechazos no consultan al proveedor.
- Ejecutar las pruebas de integración, lint y tipos, y actualizar la documentación de validación de fechas.

## Verificación — 29 de noviembre de 2026

- `tests/routes.test.mjs` verifica los tres criterios para UF y dólar mediante la ruta pública, incluidos rechazos sin consultar al proveedor, bisiestos, consultas corregidas, prioridad de avisos y hoy en Santiago.
- `npm.cmd run test:integration`: 24 pruebas aprobadas; lint y tipos aprobados. Los tres comandos terminaron con salida 0.
- Revisión independiente en contexto nuevo sin defectos adicionales confirmados en la validación API. La guía `documentacion/uf/04-api-y-servidor.md` ya explica los avisos y su orden.
- El cierre general de 5.1 se completó posteriormente y está registrado en su plan de revisión y cierre.

## Out of scope

- Cambios en formularios, montos y cálculos de equivalencias.
- Nuevas restricciones sobre antigüedad o duración del rango.
- Cierre general de la Historia 5.1.

## Supuestos y valores propuestos

- La corrección cubre ambos indicadores, según lo acordado.
- Parámetros ausentes o vacíos: «Debes enviar ambas fechas».
- Formato incorrecto o fecha inexistente: «Las fechas deben ser válidas y tener formato YYYY-MM-DD».
- No se corrigen ni normalizan automáticamente las fechas recibidas.
