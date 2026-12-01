# POL-06 — Cambios en producción

**Objetivo:** Reducir el riesgo de que modificaciones no autorizadas, no planeadas o mal ejecutadas en el ambiente de producción afecten la disponibilidad, integridad o seguridad de los datos y sistemas de la organización, estableciendo qué debe ocurrir antes, durante y después de cualquier cambio.

**Alcance:** Aplica a todos los cambios realizados en el ambiente de **producción** de las bases de datos `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7), incluyendo: cambios de esquema (DDL: `CREATE`, `ALTER`, `DROP`), cambios de configuración del servidor, cambios de privilegios (`GRANT`, `REVOKE`), habilitación o deshabilitación de triggers, instalación de extensiones y migraciones de datos. Se entiende por **ambiente de producción** aquel que soporta directamente las operaciones del negocio con datos reales de clientes y transacciones.

**Regla:**
1. **Antes del cambio:** Todo cambio en producción debe registrarse en `gobierno.solicitudes_cambio` con un folio único (`CAM-YYYY-NNN`), la descripción técnica del cambio, el nombre del solicitante, la aprobación del Propietario del dato o del CAB, y una ventana de tiempo autorizada para su ejecución. Ningún cambio puede ejecutarse sin folio aprobado.
2. **Durante el cambio:** El DBA ejecuta el cambio exclusivamente dentro de la ventana autorizada, verifica que `ventana_inicio <= now() <= ventana_fin` y confirma que el folio está en estado aprobado. Si el cambio no puede completarse en la ventana, se detiene y se abre una nueva solicitud.
3. **Después del cambio:** El DBA verifica que el cambio fue registrado en la bitácora de PostgreSQL (`log_statement`) y concilia la línea de bitácora con el folio que lo autorizó. Cualquier cambio en la bitácora sin folio correspondiente se declara hallazgo de auditoría.

**Responsable:**
- *Solicita el cambio:* Cualquier área de negocio o el propio DBA, mediante un folio formal.
- *Aprueba el cambio:* Propietario del dato (para cambios que afecten datos confidenciales) y/o CAB (para cambios estructurales o de alto impacto).
- *Ejecuta el cambio:* DBA dentro de la ventana autorizada.
- *Concilia bitácora vs. solicitudes:* DBA (ejecución) + Auditoría Interna (revisión independiente, mensual).

**Excepciones:** En incidentes críticos de producción que requieran una acción inmediata (por ejemplo, deshabilitar un disparador corrupto que esté bloqueando transacciones), el DBA puede ejecutar el cambio de emergencia notificando simultáneamente al Propietario del dato y al CISO, y abriendo el folio retroactivo antes del cierre del día hábil siguiente.

**Evidencia:**
- Folio aprobado en `gobierno.solicitudes_cambio` para cada cambio ejecutado.
- Verificación de ventana: `SELECT folio, aprobado_por, ventana_inicio <= now() AND now() <= ventana_fin AS dentro_de_ventana FROM gobierno.solicitudes_cambio;`
- Línea correspondiente en la bitácora de PostgreSQL (`statement: ALTER / CREATE / DROP / GRANT / REVOKE`): `evidencias/E5-bitacora-postgresql.log`.
- Tabla de conciliación bitácora vs. solicitudes: `evidencias/06-conciliacion.md` (Actividad 7 del LAB-03).
- Resultado de la consulta E2 de privilegios vigentes tras el cambio: `evidencias/E2-privilegios.txt`.

**Revisión:** Semestral, o tras cualquier hallazgo de cambio no autorizado detectado en la conciliación mensual de bitácora.
