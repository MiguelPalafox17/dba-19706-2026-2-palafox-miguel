# POL-02 — Respaldo de datos

**Objetivo:** Reducir el riesgo de pérdida irreversible de información de negocio y de evidencia de auditoría ante fallas de hardware, errores humanos, corrupción de datos o incidentes de seguridad, estableciendo qué se respalda, con qué frecuencia y quién verifica que el respaldo sea íntegro y recuperable.

**Alcance:** Aplica a las bases de datos `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7), incluyendo sus esquemas, tablas, procedimientos, disparadores, roles y datos. También aplica a los archivos de bitácora exportados que formen parte del expediente de auditoría.

**Regla:** 
1. Se debe generar un respaldo completo (*full backup*) de las bases de datos en producción con una frecuencia mínima semanal, y un respaldo incremental diario en los días restantes.
2. Todo respaldo debe almacenarse en un destino físicamente separado del servidor de producción (servidor secundario, almacenamiento en la nube u otro centro de datos).
3. Al menos una vez al mes, el DBA debe ejecutar una restauración de prueba del respaldo más reciente en un ambiente distinto al de producción y documentar su resultado. Un respaldo no probado no cuenta como evidencia de recuperabilidad.
4. El procedimiento técnico detallado (comandos `pg_dump`, `mongodump`, rutas y opciones de compresión) se definirá en la Unidad V.

**Responsable:**
- *Decide qué se respalda y cada cuánto:* Propietario del dato (Gerencia Comercial) en coordinación con el CISO.
- *Ejecuta el respaldo y la restauración de prueba:* DBA.
- *Verifica el resultado de la restauración:* DBA (ejecución) + Propietario del dato (aceptación de que los datos son consistentes).

**Excepciones:** En ambientes de desarrollo, el respaldo puede ser semanal si no contiene datos de producción. Cualquier excepción debe quedar documentada por escrito con la aprobación del Propietario del dato y el CISO.

**Evidencia:**
- Registro de ejecución del respaldo (log de la herramienta utilizada con fecha, tamaño y estado de finalización).
- Acta o registro del resultado de la restauración de prueba mensual, firmado por el DBA y el Propietario del dato.
- Hoy **no existe** un proceso de respaldo automatizado documentado para este entorno de laboratorio; la implementación técnica queda pendiente para la Unidad V.

**Revisión:** Semestral, o tras cualquier cambio significativo en el volumen de datos, en la infraestructura de almacenamiento o en los plazos de retención definidos en POL-03.
