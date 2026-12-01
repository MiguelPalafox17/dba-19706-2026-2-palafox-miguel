# POL-01 — Acceso a datos

**Objetivo:** Reducir el riesgo de acceso no autorizado a datos confidenciales, garantizando que únicamente el personal y las aplicaciones con necesidad demostrada de negocio obtengan privilegios sobre los objetos de la base de datos comercial, y que dichos privilegios se revisen periódicamente para detectar y revocar los que ya no estén justificados.

**Alcance:** Aplica a todos los roles, usuarios y aplicaciones que accedan a las bases de datos `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7) en cualquier ambiente de la organización (desarrollo, pruebas y producción). Incluye accesos directos vía psql/mongosh, accesos mediante aplicaciones y accesos otorgados a consultores externos.

**Regla:** Todo acceso a la base de datos debe solicitarse por escrito al Propietario del dato del conjunto afectado y ser aprobado por éste antes de que el DBA ejecute cualquier sentencia `GRANT` o cree un rol. El DBA revisa mensualmente los privilegios vigentes mediante la consulta a `information_schema.role_table_grants` y la concilia con las solicitudes aprobadas; cualquier privilegio sin respaldo documental se revoca de inmediato y se registra como hallazgo. Los accesos otorgados a terceros o consultores externos se revisan en cada cierre de proyecto.

**Responsable:**
- *Decide:* Propietario del dato (Gerencia Comercial para `clientes`; Dirección de Auditoría Interna para `auditoria.cambios_clientes`).
- *Ejecuta:* DBA (sentencias `GRANT` / `REVOKE` en PostgreSQL; administración de roles en MongoDB).

**Excepciones:** Los accesos de emergencia requeridos fuera del horario laboral por incidentes críticos de producción pueden otorgarse sin aprobación previa, siempre que el DBA notifique al Propietario del dato y al CISO dentro de las siguientes 2 horas y la solicitud formal retroactiva se complete antes del cierre del día hábil siguiente.

**Evidencia:** 
- Solicitud de acceso por escrito (correo electrónico o sistema de tickets con folio) firmada por el Propietario del dato.
- Resultado de la consulta mensual de privilegios vigentes: `evidencias/E2-privilegios.txt` (generado en la Actividad 8 del LAB-03).
- Líneas `statement: GRANT` o `statement: REVOKE` en la bitácora de PostgreSQL: `evidencias/E5-bitacora-postgresql.log`.
- Hoy **no existe** un registro formal centralizado de solicitudes de acceso aprobadas; hasta que se implemente, el DBA conserva los correos electrónicos de aprobación en una carpeta de archivo numerada.

**Revisión:** Anual, o cuando ocurra un cambio de personal en los roles de Propietario, DBA o en la estructura organizacional.
