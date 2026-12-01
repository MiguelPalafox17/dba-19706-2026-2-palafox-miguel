# POL-04 — Restauración de datos

**Objetivo:** Reducir el riesgo de que una restauración de base de datos se ejecute sin autorización, en el ambiente incorrecto o con un respaldo no verificado, lo que podría sobrescribir datos de producción vigentes, generar pérdidas de información más reciente o introducir datos inconsistentes en el ambiente operativo.

**Alcance:** Aplica a cualquier restauración total o parcial de las bases de datos `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7), independientemente del ambiente destino (producción, pruebas o desarrollo) y del origen del respaldo (copia más reciente, respaldo histórico o respaldo de auditoría).

**Regla:**
1. Toda restauración en el **ambiente de producción** requiere autorización previa y por escrito del Propietario del dato y del Comité de Control de Cambios (CAB). Solo en caso de incidente crítico con interrupción total de operaciones puede el DBA iniciar la restauración antes de obtener la autorización, notificando simultáneamente al Propietario del dato y al CISO; la autorización formal retroactiva debe obtenerse dentro de las siguientes 2 horas.
2. Toda restauración en ambientes de **desarrollo o pruebas** requiere únicamente la aprobación del líder técnico responsable del ambiente, y nunca debe utilizar datos personales reales de producción sin un proceso previo de anonimización.
3. Antes de ejecutar una restauración en producción, el DBA debe documentar el estado actual de la base de datos (tamaño, número de registros en las tablas críticas y última transacción registrada en la bitácora) para detectar posibles diferencias tras la restauración.
4. El procedimiento técnico detallado (comandos `pg_restore`, `mongorestore`, verificación de integridad del respaldo) se definirá en la Unidad V.

**Responsable:**
- *Autoriza la restauración en producción:* Propietario del dato + CAB.
- *Autoriza la restauración en desarrollo/pruebas:* Líder técnico del ambiente.
- *Ejecuta la restauración:* DBA.
- *Verifica la consistencia post-restauración:* DBA (técnica) + Propietario del dato (negocio).

**Excepciones:** Las restauraciones de prueba mensuales establecidas en POL-02 se ejecutan en ambientes distintos a producción y no requieren aprobación caso por caso; están pre-autorizadas por la propia política de respaldo.

**Evidencia:**
- Folio de solicitud de cambio en `gobierno.solicitudes_cambio` que ampare la restauración (Actividad 7 del LAB-03).
- Registro del estado previo a la restauración (captura de métricas del DBA antes de ejecutar).
- Log de ejecución de la restauración con resultado, fecha y usuario que la ejecutó.
- Acta de verificación de consistencia firmada por el DBA y el Propietario del dato.
- Hoy **no existe** un proceso de restauración documentado ni probado para este entorno; la implementación técnica queda pendiente para la Unidad V.

**Revisión:** Semestral, o tras cualquier cambio en la arquitectura de respaldo o en los sistemas que dependen de la base de datos.
