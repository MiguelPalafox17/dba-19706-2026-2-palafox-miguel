# Evidencia 09 — Comparar los tres escenarios

## Tabla comparativa de capacidades de auditoría y trazabilidad

A continuación se presenta la matriz de comparación entre PostgreSQL (LAB-01), MongoDB Community Edition (este laboratorio) y MongoDB Enterprise / Atlas (REF-U3-04), utilizando los criterios solicitados: **Sí (observado)**, **Parcial (explica)**, **No**, o **Documentado, no practicado**:

| Evento auditable | PostgreSQL (bitácora + disparador) | MongoDB Community (perfilador + bitácora) | MongoDB Enterprise/Atlas (auditoría nativa) |
|---|---|---|---|
| **Acceso exitoso** | **Sí (observado)**<br>Registrado en bitácora mediante `log_connections = on`. | **Sí (observado)**<br>Registrado en bitácora con `msg: "Successfully authenticated"`, usuario, IP y appName. | **Documentado, no practicado** |
| **Acceso fallido** | **Sí (observado)**<br>Registrado en bitácora con severidad `FATAL: password authentication failed`. | **Sí (observado)**<br>Registrado en bitácora con `msg: "Failed to authenticate"`, id 5286307 y causa interna detallada. | **Documentado, no practicado** |
| **Cambio de privilegios** | **Sí (observado)**<br>Registrado con `log_statement = 'ddl'` o extensión `pgaudit`. | **Parcial (explica)**<br>El motor no lo audita. Solo se detecta el estado final mediante el control compensatorio de instantáneas periódicas, sin registrar autor ni timestamp exacto. | **Documentado, no practicado** |
| **Cambio de estructura** | **Sí (observado)**<br>Capturado en bitácora con `log_statement = 'ddl'` (CREATE, ALTER, DROP). | **No** | **Documentado, no practicado** |
| **Modificación de datos** | **Sí (observado)**<br>Capturado mediante disparador a tabla histórica o con `log_statement = 'mod'` / `pgaudit`. | **Sí (observado)**<br>Capturado en `system.profile` en nivel 2 o nivel 1 con filtro (`insert`, `update`, `remove`). | **Documentado, no practicado** |
| **Valor anterior del dato** | **Sí (observado)**<br>Almacenado fielmente mediante disparadores `BEFORE/AFTER UPDATE` usando el registro `OLD.*`. | **No** | **No** |
| **Lectura de datos sensibles** | **Sí (observado)**<br>Capturado en bitácora con `log_statement = 'all'` o extensión `pgaudit`. | **Sí (observado)**<br>Capturado en `system.profile` con nivel 2 (operación `query` con filtros y proyecciones). | **Documentado, no practicado** |
| **Cambio de configuración del registro** | **Sí (observado)**<br>Registrado en bitácora al recargar parámetros (`parameter "log_statement" changed`). | **Sí (observado)**<br>Registrado en bitácora con `msg: "Profiler settings changed"`, correlacionable vía `ctx`. | **Documentado, no practicado** |

---

## Conclusiones comparativas

1. **PostgreSQL** nos permite alcanzar un nivel forense integral en su edición libre gracias al soporte nativo de extensiones avanzadas como `pgaudit` y el poder de los **disparadores transaccionales (triggers)**, que permiten capturar el valor anterior de los datos modificados.
2. **MongoDB Community Edition** carece de auditoría nativa y de disparadores internos en el motor. Aunque el perfilador y la bitácora ofrecen trazabilidad aceptable para conexiones y consultas DML activas, presentan brechas críticas, ya que no guardan el valor anterior de los datos ni auditan cambios de privilegios.
3. **MongoDB Enterprise / Atlas** resuelve las limitaciones de cumplimiento y auditoría de seguridad corporativa registrando eventos estructurados de autorización, esquema y operaciones CRUD, pero sigue sin ofrecer por sí misma la imagen anterior de los datos modificados.
