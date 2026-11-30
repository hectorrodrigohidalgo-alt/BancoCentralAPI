# Backlog — Correcciones y cierre UF

## Contexto

Correcciones de la Historia 5.1 para que los visitantes consulten y conviertan montos UF con resultados fiables. Cierre técnico y documental completado el 29-11-2026: correcciones 5.1.1, 5.1.2 y 5.1.3 verificadas, regresión del dólar aprobada y revisión visual confirmada por el usuario. Evidencia en el [plan de revisión y cierre](../PLAN%20-%20Historia%205.1%20-%20Revision%20y%20cierre%20UF.md). El usuario solicitó posteriormente crear y publicar los commits; el resultado de Git se informa en esta conversación.

Decisiones costosas: ninguna adicional a las ya acordadas.

## Backlog

- **5.1.1 — Montos decimales:** Como visitante, quiero ingresar montos UF con coma o punto decimal para obtener la equivalencia del monto que escribí.
- **5.1.2 — Fechas válidas:** Como consumidor de la API, quiero recibir un aviso cuando envío fechas ausentes o inválidas para poder corregir mi consulta.
- **5.1.3 — Equivalencias calculables:** Como visitante, quiero recibir un aviso cuando mi monto no permita calcular una equivalencia finita para evitar interpretar un resultado inválido como un precio.
