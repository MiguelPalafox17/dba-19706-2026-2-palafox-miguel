# POL-05 — Uso de datos sensibles

**Objetivo:** Reducir el riesgo de exposición, uso indebido o filtración de datos personales sensibles (nombre, correo, teléfono, RFC, edad), garantizando que solo el personal y las aplicaciones con una finalidad legítima y documentada accedan a estos datos en su forma íntegra, y que todo acceso quede trazado de manera que pueda auditarse.

**Alcance:** Aplica a todos los datos clasificados como **datos personales directos** e **indirectos** en el diccionario de datos (`evidencias/03-diccionario.md`) de la base `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7): nombre, correo, teléfono, RFC, edad, ciudad y código postal de la tabla `clientes` y sus equivalentes en MongoDB.

**Regla:**
1. Los datos sensibles no deben consultarse en su forma íntegra sin una finalidad de negocio documentada y vigente. Los roles operativos (`soporte_ana`, `app_ventas`) acceden únicamente a través de **vistas restringidas o enmascaradas** que ocultan los campos sensibles no requeridos para la tarea.
2. Cualquier consulta directa a la tabla `clientes` que exponga datos en claro (sin vistas) solo está permitida al DBA y debe quedar justificada en el ticket o folio de trabajo correspondiente. El parámetro `log_statement` configurado en `'mod'` o `'all'` registrará la sentencia, generando trazabilidad.
3. Los datos personales no deben exportarse, copiarse ni enviarse fuera de los sistemas autorizados sin aprobación explícita del Propietario del dato. Está prohibido copiar datos de producción a ambientes de desarrollo o pruebas sin anonimización previa.
4. Las consultas analíticas sobre datos personales se ejecutan siempre sobre vistas o conjuntos agregados que impidan la re-identificación de individuos (ninguna consulta analítica devuelve filas individuales con nombre + correo + RFC al mismo tiempo).

**Responsable:**
- *Decide quién accede y con qué finalidad:* Propietario del dato (Gerencia Comercial para datos de contacto; Gerencia de Finanzas para RFC).
- *Implementa y mantiene los controles técnicos (vistas, roles, enmascaramiento):* DBA.
- *Revisa el cumplimiento mensual:* DBA (revisión de privilegios y bitácora) + CISO.

**Excepciones:** En el contexto de una investigación interna de seguridad o por requerimiento formal de autoridad, el CISO puede autorizar el acceso directo a datos en claro. Dicha autorización debe quedar registrada con el nombre del investigador, la finalidad, el periodo y el alcance del acceso.

**Evidencia:**
- Vistas enmascaradas vigentes verificables mediante `\dv` en psql o consulta a `information_schema.views`.
- Privilegios vigentes sobre la tabla `clientes` y las vistas: `evidencias/E2-privilegios.txt` (Actividad 8 del LAB-03).
- Líneas de bitácora que muestren accesos a `clientes` con el usuario y la sentencia: `evidencias/E5-bitacora-postgresql.log`.
- Registro del trigger `trg_auditoria_clientes` activo: `evidencias/E3-disparadores.txt`.
- Hoy **no existe** una vista de enmascaramiento formalmente implementada en este entorno de laboratorio; es una limitación conocida declarada en la sección 9 del expediente.

**Revisión:** Semestral, o inmediatamente tras cualquier incidente de acceso no autorizado o cambio en la clasificación de los datos.
