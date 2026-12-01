# Expediente de auditoría interna — Base comercial

## 1. Alcance

- **Organización auditada:** Comercializadora Norte S.A. de C.V.
- **Sistemas y despliegue evaluados:**
  - **PostgreSQL 16.16**, desplegado en contenedor Docker (`laboratorio`), base de datos `comercializadora` (esquemas `public`, `auditoria`, `dba` y `gobierno`).
  - **MongoDB 7.0.43 Community Edition**, desplegado en contenedor Docker con autenticación SCRAM-SHA-256 habilitada (`security.authorization: enabled`), base de datos `comercializadora` (colecciones `clientes` y `system.profile`) y `auditoria` (`instantaneas_privilegios`).
- **Periodo revisado:** Del **2026-11-17** (primeros eventos registrados en `bitacora-lab01.log` y `auditoria.cambios_clientes`) al **2026-12-01** (corte de captura en `E5-bitacora-postgresql.log` y `logs/actividad7.txt`), incluyendo la extracción de perfilado y bitácora de MongoDB del **2026-11-23**.
- **Solicitudes cubiertas (A1–A6):** Inventario y responsables (A1), significado y sensibilidad de columnas (A2), eventos registrados y conservación (A3), políticas prácticas (A4), conciliación de cambios en producción (A5) y limitaciones conocidas / riesgos aceptados (A6).
- **Responsable de integración del expediente:** Administrador de Base de Datos (DBA, en calidad de **Custodio técnico**). La validación y conciliación independiente corresponden a **Auditoría Interna / CISO**.

---

## 2. Configuración de auditoría (A3)

### 2.1 PostgreSQL 16 (LAB-01 y LAB-03)

1. **Colector y bitácora del servidor:** El servidor opera con parámetros persistentes en archivo de configuración (`source = configuration file`):
   - `logging_collector = on`
   - `log_connections = on` y `log_disconnections = on`
   - `log_statement = ddl` (registra `CREATE`, `ALTER`, `DROP`, `GRANT`, `REVOKE`, `COMMENT`)
   - `log_line_prefix = '%m [%p] user=%u db=%d app=%a client=%h '`
   - `log_min_error_statement = error` (`default`)
2. **Extensión `pgaudit` activa:** En E5-bitacora-postgresql.log (líneas 16, 18, 29, 39, 50, 52, 54) se observa el registro estructurado de sesión (`LOG: AUDIT: SESSION,...`) para sentencias DDL y de roles.
3. **Auditoría de datos a nivel de fila (DML):** Disparador `trg_auditoria_clientes` habilitado sobre la tabla `clientes`, verificado en E3-disparadores.txt (línea 3). Almacena la trazabilidad de `INSERT`, `UPDATE` y `DELETE` en `auditoria.cambios_clientes`, cuya muestra de metadatos (eventos `10` al `19`) consta en E4-muestra-auditoria.txt (líneas 3–12).
4. **Privilegios vigentes sobre `public.clientes`:** Documentados en E2-privilegios.txt (líneas 3–4): `app_ventas` con `SELECT, UPDATE` y `soporte_ana` con `SELECT`.

### 2.2 MongoDB 7.0.43 Community (LAB-02 / E6)

1. **Bitácora estructurada (`mongod`):** Emitida en formato JSON a la salida estándar del contenedor Docker, capturada en bitacora-mongod.log (1,411 líneas), registrando conexiones, metadatos de cliente, autenticaciones exitosas (`id: 5286306`), fallos de autorización (`id: 20436`) y cambios de configuración del perfilador.
2. **Perfilador de operaciones (`system.profile`):** Colección circular (*capped*) de 1 MB configurada para capturar operaciones CRUD (`query`, `update`, `remove`), exportada en system-profile.json (líneas 1–59).
3. **Evaluación comparativa:** La matriz de capacidades entre PostgreSQL, MongoDB Community y MongoDB Enterprise/Atlas se documenta en 09-comparacion.md (líneas 7–16).

---

## 3. Bitácora interpretada (A3, A5)

### Evento 1 — Incidente de modificación del RFC de María García en MongoDB
- **Fuente:** system-profile.json (líneas 13–32), correlacionado con [evidencias/bitacora-mongod.log](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/bitacora-mongod.log) (líneas 381–419).
- **Quién:** Usuario `app_ventas@comercializadora` mediante la aplicación `app-ventas-web` (`driver: nodejs|mongosh`).
- **Cuándo:** `2026-11-23T01:41:48.428Z` (sesión autenticada con `SCRAM-SHA-256` a las `01:41:48.245Z` / `01:41:48.429Z`).
- **Desde dónde:** `127.0.0.1` (conexiones `conn24`–`conn26` dentro del entorno de contenedor).
- **Qué ocurrió:** Se ejecutó una operación `update` sobre `comercializadora.clientes` filtrando por `{ "_id": 3 }` (registro correspondiente a María García, `maria.garcia@example.test`) para asignar `$set: { "rfc": "GAMA780912XYZ" }`. Previamente, en PostgreSQL también se registraron actualizaciones sobre los registros `3` y `8` el `2026-11-17 03:09:03.8837+00` por `postgres` desde `psql` ([evidencias/E4-muestra-auditoria.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E4-muestra-auditoria.txt), líneas 9 y 12).
- **Tipo de evento:** Modificación de dato personal y fiscal sensible (`DML / update`).
- **Qué prueba:** Demuestra el origen técnico exacto del cambio en MongoDB (cuenta `app_ventas`, aplicación, IP y marca de tiempo), pero confirma la limitación crítica de MongoDB Community: `system.profile` solo registra el nuevo valor (`GAMA780912XYZ`) y **no conserva el valor anterior** del RFC, además de carecer de folio de autorización y de conciliación automática entre motores.

### Evento 2 — Intento fallido y desactivación efectiva del disparador de auditoría en PostgreSQL
- **Fuente:** `bitacora-lab01.log` (líneas 28–30 y 32–33), documentado en 06-conciliacion.md.
- **Quién:** Primero `app_ventas` (`app=app-ventas-web`, líneas 28–30); posteriormente `postgres` (`app=psql`, líneas 32–33).
- **Cuándo:** `2026-11-17 03:03:27.327 UTC` (intento rechazado) y `2026-11-17 03:04:13.607 UTC` – `03:04:13.631 UTC` (desactivación y reactivación).
- **Desde dónde:** `127.0.0.1` (`port=52682`) para `app_ventas`; socket `[local]` para `postgres`.
- **Qué ocurrió:** `app_ventas` ejecutó `ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes`, recibiendo `ERROR: must be owner of table clientes`. Cuarenta y seis segundos después, `postgres` ejecutó con éxito `ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes;` y reactivó el disparador ~24 ms después (`ENABLE TRIGGER`), todo sin folio en `gobierno.solicitudes_cambio`.
- **Tipo de evento:** Cambio de control de auditoría / intento de evasión y evasión administrativa (`DDL`).
- **Qué prueba:** Prueba que el control de acceso contuvo a la cuenta de aplicación `app_ventas`, pero demuestra que la cuenta administrativa (`postgres`) puede suspender temporalmente la auditoría de datos (`auditoria.cambios_clientes`) creando un punto ciego sin autorización previa (violación de `POL-06`).

### Evento 3 — Cambio de esquema autorizado dentro de ventana en producción (`CAM-2026-014`)
- **Fuente:** E5-bitacora-postgresql.log (líneas 51–54) y 06-conciliacion.md.
- **Quién:** `postgres` (`app=psql`), ejecutando el cambio solicitado por `Gerencia Comercial` y aprobado por `Comité de cambios`.
- **Cuándo:** `2026-12-01 03:05:40.085 UTC` (`ALTER TABLE`) y `2026-12-01 03:05:53.618 UTC` (`COMMENT ON COLUMN`), dentro de la ventana vigente (`dentro_de_ventana = t`).
- **Desde dónde:** `client=[local]` en `comercializadora`.
- **Qué ocurrió:** Se añadió la columna `canal_alta VARCHAR(20)` a `public.clientes` y se registró su comentario vinculando el folio `CAM-2026-014`. El evento quedó trazado tanto en la bitácora estándar (`LOG: statement:`) como en `pgaudit` (`LOG: AUDIT: SESSION,5,1,DDL,ALTER TABLE,...`).
- **Tipo de evento:** Cambio estructural autorizado en producción (`DDL` conforme a `POL-06`).
- **Qué prueba:** Demuestra el funcionamiento integral del ciclo de control de cambios cuando existe solicitud previa aprobada, ejecución acotada a ventana y rastro verificable conciliable contra la bitácora.

### Evento 4 — Intentos no autorizados de consulta y eliminación sobre la tabla de auditoría
- **Fuente:** `bitacora-lab01.log` (líneas 15–20 y 23–27), referenciado en 06-conciliacion.md.
- **Quién:** `app_ventas` (primero vía `app=psql`, líneas 17–19; después vía `app=app-ventas-web`, líneas 25–27).
- **Cuándo:** `2026-11-17 02:57:55.761 UTC` y `2026-11-17 03:03:27.326 UTC`.
- **Desde dónde:** `127.0.0.1` (`port=47368` y `port=52682`).
- **Qué ocurrió:** `app_ventas` intentó ejecutar `SELECT * FROM auditoria.cambios_clientes` y posteriormente `DELETE FROM auditoria.cambios_clientes`. Ambos comandos fueron bloqueados por el motor con `ERROR: permission denied for schema auditoria`.
- **Tipo de evento:** Intento de acceso y manipulación no autorizada sobre evidencia de auditoría (`DML / Seguridad`).
- **Qué prueba:** Demuestra que el aislamiento del esquema `auditoria` impidió a la cuenta de aplicación consultar o destruir la pista de auditoría de datos (segregación de funciones entre operación y auditoría).

---

## 4. Elementos de gobierno (A1, A2)

1. **Matriz de responsables (Actividad 2):** En 02-responsables.md (líneas 7–14) se distinguen **Propietario**, **Custodio** y **Usuarios autorizados** para los seis activos principales: `public.clientes`, `auditoria.cambios_clientes`, bitácora de PostgreSQL / `dba.bitacora`, `clientes` (MongoDB), `system.profile` y `instantaneas_privilegios`. Las tablas de auditoría y bitácoras quedan bajo propiedad de Auditoría Interna / CISO y no pueden ser modificadas por ningún rol operativo ni por el DBA.
2. **Diccionario operativo dentro del motor (Actividad 3):** En 02-comentarios-diccionario.sql (líneas 1–24) se documentaron con `COMMENT` la tabla `clientes` y sus 10 columnas originales (`id` a `segmento`), complementados con la columna `canal_alta` en la Actividad 7. La exportación estructural en CSV se encuentra en diccionario-clientes.csv (líneas 1–11) y la matriz extendida con clasificación, finalidad, control y regla de calidad en 03-diccionario.md (líneas 72–83).
3. **Catálogo mínimo de datos (Actividad 4):** En 03-inventario-tablas.sql se inventariaron las tablas técnicas (`auditoria.cambios_clientes` con 19 filas estimadas / 64 kB y `public.clientes` con 12 filas estimadas / 24 kB). En 04-catalogo.md (líneas 26–32) se consolidan los cinco conjuntos (**CAT-01** a **CAT-05**) integrando PostgreSQL 16 y MongoDB 7.

---

## 5. Conservación (A3)

El criterio completo de conservación, almacenamiento, acceso y disposición final alineado a NIST SP 800-92 se detalla en 05-conservacion.md (líneas 7–15):

| Tipo de registro | Periodo propuesto | Almacenamiento / Protección | Acción al vencer |
| :--- | :--- | :--- | :--- |
| Accesos de PostgreSQL | 1 año | Syslog / SIEM con retención WORM | Purga periódica automatizada |
| Cambios de privilegios y estructura (DDL/DCL) | 5 años *(a confirmar con área jurídica)* | Repositorio cifrado en frío con hash SHA-256 | Destrucción segura certificada |
| Modificaciones de datos (`log_statement = 'mod'`) | 2 años | Almacenamiento comprimido y cifrado AES-256 | Purga segura por sobrescritura |
| `auditoria.cambios_clientes` | 5 años *(a confirmar con área jurídica / CFF)* | Particionado anual + almacenamiento en frío cifrado | Anonimización irreversible o depuración segura |
| Bitácora de `mongod` | 1 año | SIEM / Elasticsearch corporativo | Eliminación segura de índices |
| `system.profile` (MongoDB) | 90 días *(volcados)* | Volcados semanales JSON comprimidos | Sobrescritura cíclica en motor; purga a los 90 días |
| Instantáneas de privilegios (MongoDB) | 3 años | Base de auditoría solo lectura + respaldos con SHA-256 | Purga segura programada |

- **Conflicto retención vs. privacidad:** Se resuelve bloqueando el acceso operativo al extinguirse la finalidad comercial y aplicando **anonimización irreversible de campos personales** en la auditoría histórica al vencer el plazo legal, manteniendo los metadatos forenses (en consonancia con `POL-03`).

---

## 6. Políticas (A4)

Todas las políticas están redactadas como reglas verificables en `politicas/`:

| ID | Política | Archivo | Regla clave verificable | Evidencia nombrada (y brecha actual) |
| :--- | :--- | :--- | :--- | :--- |
| **POL-01** | Acceso | POL-01-acceso.md | Todo acceso requiere aprobación previa del Propietario; conciliación mensual contra privilegios vigentes. | E2-privilegios.txt, E5-bitacora-postgresql.log. *Brecha: no existe registro centralizado de solicitudes de acceso.* |
| **POL-02** | Respaldo | POL-02-respaldo.md | Respaldo completo semanal + incremental diario fuera del servidor; prueba mensual de restauración. | *El procedimiento técnico se definirá en la Unidad V; hoy no existe proceso automatizado implementado.* |
| **POL-03** | Retención | POL-03-retencion.md | Respetar plazos aprobados y anonimizar campos personales en auditoría al vencer el plazo legal (coherente con ≥2 años de POL-05). | 05-conservacion.md. *Brecha: operación automática de purga pendiente.* |
| **POL-04** | Restauración | POL-04-restauracion.md | En producción requiere autorización del Propietario + CAB y captura de estado previo. | Folios en `gobierno.solicitudes_cambio`. *El procedimiento técnico se definirá en la Unidad V; hoy no existe proceso documentado/probado.* |
| **POL-05** | Uso de datos sensibles | POL-05-datos-sensibles.md | Acceso operativo solo por vistas enmascaradas/restringidas; prohibido copiar producción sin anonimizar. | E2-privilegios.txt, E3-disparadores.txt, E5-bitacora-postgresql.log. *Brecha: falta implementar vistas enmascaradas en el motor.* |
| **POL-06** | Cambios en producción | POL-06-cambios-produccion.md | Todo cambio en producción exige folio aprobado en `gobierno.solicitudes_cambio`, ventana vigente y conciliación posterior. | 06-conciliacion.md, E5-bitacora-postgresql.log, E2-privilegios.txt. |

---

## 7. Conciliación de cambios (A5)

En 04-registro-cambios.sql se creó el esquema `gobierno` y la tabla `gobierno.solicitudes_cambio`. Al cruzar la bitácora activa de `dba.bitacora` (4 sentencias DDL/DCL del `2026-12-01`) junto con los eventos DDL/DCL de `bitacora-lab01.log` (`2026-11-17`) en 06-conciliacion.md, el resultado de los **9 eventos conciliados** fue:

- **1 cambio autorizado dentro de ventana:** `ALTER TABLE clientes ADD COLUMN canal_alta VARCHAR(20);` (`2026-12-01 03:05:40.085 UTC`, línea 51 de `actividad7.txt`), amparado por el folio `CAM-2026-014` (`dentro_de_ventana = t`, aprobado por `Comité de cambios`).
- **5 eventos de preparación sin folio:** Revocación sobre función auditora y creación de `trg_auditoria_clientes` en LAB-01 (`bitacora-lab01.log`, lín. 1–4); creación del esquema `gobierno`, `REVOKE` y tabla `gobierno.solicitudes_cambio` en LAB-03 (`actividad7.txt`, lín. 15, 17, 19).
- **2 hallazgos de cambio/evasión no autorizados y 1 reactivación sin folio:** Intento fallido de `app_ventas` por desactivar `trg_auditoria_clientes` (`bitacora-lab01.log`, lín. 28–30), desactivación efectiva por `postgres` sin folio (`bitacora-lab01.log`, lín. 32) y reactivación inmediata (`bitacora-lab01.log`, lín. 33).

---

## 8. Hallazgos

| ID | Hallazgo | Fuente | Severidad | Impacto | Recomendación | Decisión requerida de |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **H-01** | Desactivación efectiva del disparador `trg_auditoria_clientes` por `postgres` sin folio ni aprobación | `bitacora-lab01.log` (lín. 32); 06-conciliacion.md | **Alta** | Punto ciego temporal en `auditoria.cambios_clientes`; permite modificar/borrar datos sin dejar rastro de valores anteriores y posteriores. | Exigir folio aprobado por CISO/CAB para cualquier `DISABLE TRIGGER` (POL-06) y alertar en tiempo real sobre DDL en triggers. | CISO / Comité de Control de Cambios (CAB) |
| **H-02** | Modificación del RFC de María García (`_id: 3` → `GAMA780912XYZ`) en MongoDB sin folio ni respaldo de valor anterior | system-profile.json (lín. 13–32) | **Alta** | Imposibilidad de verificar desde la bitácora cuál era el RFC previo en MongoDB o validar si el cambio correspondía a una corrección autorizada; riesgo fiscal y de integridad entre motores. | Definir a PostgreSQL como fuente única de verdad (*Golden Record*) para RFC y validar el RFC real con el cliente. | Gerencia de Finanzas / Gerencia Comercial |
| **H-03** | Intento no autorizado desde `app_ventas` (`app-ventas-web`) de desactivar trigger y consultar/borrar `auditoria.cambios_clientes` | `bitacora-lab01.log` (lín. 18–19, 26–30) | **Media** | Aunque el motor bloqueó los comandos por permisos insuficientes, revela código o uso anómalo desde la cuenta de aplicación intentando evadir controles. | Investigar el origen de las sentencias en `app-ventas-web`, rotar credenciales de `app_ventas` y revisar integridad de la aplicación. | CISO / Gerencia de Desarrollo |
| **H-04** | Privilegios en `public.clientes` a nivel de tabla completa (`E2`) sin vistas restringidas/enmascaradas de Unidad II | E2-privilegios.txt, 08-evidencias.md | **Media** | `soporte_ana` (`SELECT`) y `app_ventas` (`SELECT, UPDATE`) acceden en claro a columnas sensibles como `rfc` y `telefono` sin permisos por columna ni enmascaramiento. | Crear vistas restringidas/enmascaradas según la matriz de Unidad II y revocar `SELECT`/`UPDATE` directo sobre columnas fiscales. | Gerencia Comercial / Gerencia de Finanzas |
| **H-05** | Problemas de calidad en `public.clientes`: 5 correos duplicados (`C1`), RFC de 12 caracteres (`C2`), RFC nulo (`C3`), correo inválido (`C4`), edad `-3` (`C5`), teléfono/CP truncos (`C6`) | 01-calidad.md | **Media** | Afectación a facturación (CFDI), entregas logísticas, duplicidad de identidad y analítica errónea. *(Registros preservados sin corregir silenciosamente).* | Escalar cada registro a su Propietario para saneamiento documental y aprobar despliegue de restricciones `UNIQUE`/`CHECK` vía CAB. | Gerencia Comercial, Finanzas y Logística |
| **H-06** | Cobertura incompleta de bitácora histórica: `E1` con `log_statement = ddl` (no `mod`), ausencia de logs previos a `2026-11-17 02:55:05` y rotación entre `bitacora-lab01.log` y `E5` | E1-configuracion-registro.txt, `bitacora-lab01.log`, E5-bitacora-postgresql.log | **Media** | Huecos de evidencia en periodos sin registro DML o con archivos rotados no exportados; impide conciliar al 100 % el inicio del laboratorio y eventos intermedios. | Centralizar logs en servidor externo (SIEM), fijar `log_statement = 'mod'` o mantener `pgaudit` para DML/lecturas y exportar logs de `pg_ls_logdir()`. | DBA / Auditoría Interna / CISO |
| **H-07** | Ausencia de procedimientos implementados de respaldo/restauración (`POL-02`, `POL-04`), registro formal de accesos (`POL-01`) y purga (`POL-03`) | POL-01 a POL-04 | **Baja** | Las reglas están definidas pero carecen aún de automatización técnica y actas periódicas en este entorno. | Implementar respaldos y pruebas mensuales en la Unidad V y habilitar registro formal de tickets de acceso. | DBA / Gerencia Comercial / CISO |

---

## 9. Limitaciones conocidas y riesgos aceptados (A6)

### 9.1 Limitaciones verificadas en los laboratorios
1. **MongoDB Community 7.0.43 sin auditoría nativa ni imagen anterior:** Verificado mediante `db.adminCommand({ buildInfo: 1 }).modules -> []` (09-comparacion.md). `system.profile` es una colección circular de 1 MB que se sobrescribe sola, no captura el valor anterior de los documentos (`OLD.*`) ni audita cambios de privilegios en tiempo real (solo mitigado parcialmente mediante instantáneas periódicas).
   - *Quién debe aceptar formalmente el riesgo:* **CISO y Dirección de Auditoría Interna** (o autorizar presupuesto para licenciar MongoDB Enterprise / Atlas).
2. **Evasión potencial de la auditoría por el administrador (`postgres`):** Verificado en `bitacora-lab01.log` (línea 32), donde `postgres` deshabilitó `trg_auditoria_clientes`. Un superusuario también puede alterar `postgresql.conf` o manipular logs locales si no se envían a un repositorio externo.
   - *Quién debe aceptar formalmente el riesgo:* **CISO y Dirección de Auditoría Interna** (mitigado mediante envío inmediato de bitácoras a SIEM inmutable y conciliación independiente).
3. **Lecturas y manipulaciones en bitácora estándar limitadas por `log_statement = ddl` y exposición de secretos:** Con `log_statement = ddl` (E1-configuracion-registro.txt), las consultas `SELECT` no se auditan salvo mediante `pgaudit` (activo en E5-bitacora-postgresql.log para DDL/ROLE, pendiente de validar cobertura para `READ`/`WRITE`); asimismo, las sentencias DDL de creación de roles pueden dejar contraseñas en texto plano en la bitácora, requiriendo saneamiento previo al compartir evidencias.
   - *Quién debe aceptar formalmente el riesgo:* **CISO y Gerencia Comercial**.
4. **Fragmentación por rotación en `dba.bitacora` y ausencia de respaldo automatizado en contenedor:** `dba.bitacora` solo consulta `pg_current_logfile()`, y en MongoDB la bitácora se emite a salida estándar del contenedor, pudiendo perderse si el contenedor se recrea sin volumen persistente o respaldo en Unidad V.
   - *Quién debe aceptar formalmente el riesgo:* **Líder Técnico de Infraestructura y Gerencia Comercial**.

### 9.2 Controles documentados, no practicados
- **Auditoría nativa de MongoDB Enterprise / Atlas (REF-U3-04):** Documentada en 09-comparacion.md (columna 4); cubriría de forma nativa DDL, administración de clúster, autenticación/autorización y operaciones CRUD, aunque **tampoco** registraría la imagen anterior (`OLD.*`) de un documento modificado.
- **Procedimientos técnicos de respaldo, restauración y purga (`POL-02`, `POL-03`, `POL-04`):** Definidos a nivel de decisión en las políticas; su ejecución técnica corresponde a la **Unidad V**.

---

## 10. Índice de evidencias

### Documentos de evidencia y políticas (`LAB-03/`)
- [EXPEDIENTE.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/EXPEDIENTE.md) — Expediente integrador de auditoría interna (Actividad 9).
- [evidencias/01-calidad.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/01-calidad.md) — Calidad de datos desde la operación (Actividad 1).
- [evidencias/02-responsables.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/02-responsables.md) — Matriz ampliada de propietarios, custodios y usuarios (Actividad 2).
- [evidencias/03-diccionario.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/03-diccionario.md) — Diccionario de datos operativo y extendido (Actividad 3).
- [evidencias/diccionario-clientes.csv](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/diccionario-clientes.csv) — Exportación CSV del diccionario en PostgreSQL.
- [evidencias/04-catalogo.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/04-catalogo.md) — Catálogo mínimo de datos integrado `CAT-01` a `CAT-05` (Actividad 4).
- [evidencias/05-conservacion.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/05-conservacion.md) — Criterio de conservación de bitácoras bajo NIST SP 800-92 (Actividad 5).
- [politicas/POL-01-acceso.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/politicas/POL-01-acceso.md) a [politicas/POL-06-cambios-produccion.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/politicas/POL-06-cambios-produccion.md) — Políticas prácticas de datos (Actividad 6).
- [evidencias/06-conciliacion.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/06-conciliacion.md) — Registro de cambios y conciliación (Actividad 7).
- [evidencias/08-evidencias.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/08-evidencias.md) — Resumen y análisis de evidencias técnicas E1–E6 (Actividad 8).

### Scripts SQL y salidas de sesión
- [sql/01-verificaciones-calidad.sql](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/sql/01-verificaciones-calidad.sql) y [logs/actividad1.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/logs/actividad1.txt)
- [sql/02-comentarios-diccionario.sql](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/sql/02-comentarios-diccionario.sql) y [logs/actividad3.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/logs/actividad3.txt)
- [sql/03-inventario-tablas.sql](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/sql/03-inventario-tablas.sql) y [logs/actividad4.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/logs/actividad4.txt)
- [sql/04-registro-cambios.sql](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/sql/04-registro-cambios.sql) y [logs/actividad7.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/logs/actividad7.txt)

### Evidencias técnicas verificables e integridad (hashes SHA-256)
- [evidencias/E1-configuracion-registro.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E1-configuracion-registro.txt)
- [evidencias/E2-privilegios.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E2-privilegios.txt)
- [evidencias/E3-disparadores.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E3-disparadores.txt)
- [evidencias/E4-muestra-auditoria.txt](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E4-muestra-auditoria.txt)
- [evidencias/E5-bitacora-postgresql.log](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E5-bitacora-postgresql.log) — SHA-256 ([E5-bitacora-postgresql.sha256](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/E5-bitacora-postgresql.sha256)):
  `ff1d367240a2aedb75a1b9724e1d2c3aa6c5c897906fc4bf3b0adfa17185e0e7`
- [evidencias/09-comparacion.md](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/09-comparacion.md)
- [evidencias/system-profile.json](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/system-profile.json) — SHA-256 ([hashes.sha256](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/hashes.sha256)):
  `8a92b97d8d64c3cb43cfd1ec250af944ed3374ffa7f595800843ac2d229484af`
- [evidencias/bitacora-mongod.log](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/bitacora-mongod.log) — SHA-256 ([hashes.sha256](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/hashes.sha256)):
  `2f65ce42473bdca17ce92261d06230e3510869295e9692f1b7f85a8ae841f4ea`
- `evidencias/system-profile-2.json` *(referenciado en [hashes.sha256](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-03/evidencias/hashes.sha256); archivo no copiado en `evidencias/`)* — SHA-256:
  `048716af4580c97e052f1dcea987bf00a94168cea87d702a4f7cf5e175d188be`
- `bitacora-lab01.log` *(insumo histórico del LAB-01 aportado para la conciliación de `2026-11-17`)*

--------

# Preguntas de reflexión — LAB-03

## Preguntas y Respuestas

### 1. ¿Por qué el gobierno de datos no es “burocracia” en el contexto del problema inicial de la unidad?
* **Del dato técnico al responsable de negocio:** Los mecanismos de los laboratorios anteriores (bitácoras, `auditoria.cambios_clientes`, `system.profile`) responden **qué** ocurrió, **cuándo** y **qué usuario** ejecutó el comando, pero no permiten responder las preguntas operativas críticas frente a un incidente como la alteración del RFC de María García (`_id: 3` → `GAMA780912XYZ` en system-profile.json):
  - ¿Quién tenía autoridad para decidir si ese RFC podía cambiarse y cuál es el valor correcto? (Propietario del dato).
  - ¿Qué regla formal se incumplió? (Política práctica `POL-06` y `POL-05`).
  - ¿Cómo se distingue una corrección legítima de una alteración indebida? (Conciliación contra `gobierno.solicitudes_cambio`).
* **Sin gobierno mínimo, la tecnología no basta:** Sin catálogo, diccionario, propietarios y políticas verificables, las bitácoras son solo líneas aisladas de texto y el DBA queda paralizado sin poder validar ni corregir datos de negocio con certeza legal.

### 2. ¿Qué diferencia hay entre el propietario técnico de una tabla en PostgreSQL y el propietario del dato?
* **Propietario técnico (`relowner` en `pg_class`):** En se observó que el propietario técnico de `public.clientes` y `auditoria.cambios_clientes` es **`postgres`**. Es un concepto puramente del SGBD que otorga privilegios DDL sobre el objeto (como modificar su estructura, otorgar permisos o incluso deshabilitar triggers, como ocurrió en `bitacora-lab01.log`, línea 32).
* **Propietario del dato (*Data Owner*):** En 02-responsables.md y 04-catalogo.md, el propietario del dato es una figura organizacional de negocio (por ejemplo, **Gerencia Comercial** para `clientes` o **Dirección de Auditoría Interna / CISO** para `auditoria.cambios_clientes`) que decide la finalidad de uso, quién puede acceder, los plazos de conservación y cuándo se corrige o purga la información.
* **Relación práctica:** El DBA (`postgres`) es el **custodio técnico**, no el dueño funcional de la información.

### 3. ¿Por qué una política sin evidencia no supera una auditoría?
* **Afirmación vs. hecho verificable:** En auditoría interna, declarar *"los cambios en producción requieren autorización"* o *"se revisan los accesos mensualmente"* es únicamente una **afirmación** sin valor probatorio si no existe un registro verificable que demuestre que el control existió y operó en la práctica.
* **Ejemplo en el laboratorio:** En `POL-06` POL-06-cambios-produccion.md, la política solo se acredita cruzando el folio aprobado en `gobierno.solicitudes_cambio` (`CAM-2026-014`) con la línea real de bitácora E5-bitacora-postgresql.log (línea 51). De forma inversa, en `POL-01` y `POL-02` declaramos explícitamente la brecha de que hoy no existen actas ni registro centralizado de solicitudes de acceso o pruebas de respaldo, pues fingir cumplimiento sin evidencia constituiría un hallazgo grave de auditoría.

### 4. ¿Qué parte del expediente sería la más difícil de mantener actualizada? ¿Cómo lo resolverías?
* **Partes más difíciles de mantener al día:**
  1. La **conciliación continua de cambios y privilegios** 06-conciliacion.md y `E2`, porque cada despliegue de aplicación, rotación de personal o ajuste emergente en producción puede introducir desvíos respecto al registro de folios.
  2. El **catálogo y diccionario de datos** evidencias/03-diccionario.md y evidencias/04-catalogo.md, debido a que métricas técnicas (tamaño, filas estimadas) y columnas nuevas (como `canal_alta` añadida en la Actividad 7) cambian conforme evoluciona el sistema.
* **Cómo resolverlo:**
  - Automatizar la exportación periódica de bitácoras (`E5` + `pg_ls_logdir()`) hacia un repositorio centralizado (SIEM) con cálculo automático de hash SHA-256 y alertas sobre DDL sin folio.
  - Integrar la documentación con `COMMENT` y el registro de folio en `gobierno.solicitudes_cambio` como requisito obligatorio en los scripts de migración/CI-CD antes de aprobar un pase a producción.
  - Programar revisiones periódicas calendarizadas (mensual para conciliación de privilegios/cambios y semestral para políticas) con un responsable independiente del DBA.

### 5. ¿Qué hallazgo de tu expediente tiene mayor impacto y por qué?
* **Hallazgo de mayor impacto:** **H-01 — Desactivación efectiva del disparador `trg_auditoria_clientes` por el usuario `postgres` sin folio ni aprobación** (`bitacora-lab01.log`, línea 32, severidad **Alta** en EXPEDIENTE.md), estrechamente ligado a **H-02** (modificación del RFC de María García en MongoDB sin folio ni respaldo del valor anterior en system-profile.json).
* **Por qué:** Porque invalida la confianza en el control principal de trazabilidad de datos (`auditoria.cambios_clientes`). Mientras el disparador esté deshabilitado, cualquier alteración o borrado sobre información fiscal y personal crítica (`clientes`) ocurre sin dejar rastro de `valores_antes` y `valores_despues`, permitiendo ocultar fraudes o errores operativos detrás de una aparente ausencia de eventos en la tabla de auditoría.

### 6. ¿Por qué documentar una limitación es preferible a ocultarla ante una auditoría?
* **Transparencia y gestión formal del riesgo:** Ningún sistema tiene controles absolutos (por ejemplo, MongoDB Community carece de auditoría nativa, `log_statement = ddl` no captura DML en la bitácora estándar y el superusuario `postgres` puede desactivar triggers). Declarar estas brechas en la Sección 9 de EXPEDIENTE.md permite que la dirección (CISO, Auditoría Interna, Gerencia Comercial) **acepte formalmente el riesgo** o apruebe controles compensatorios y presupuesto para mitigarlo.
* **Credibilidad del expediente:** Si un auditor descubre un punto ciego no declarado (como un periodo con `log_statement = none` o un log rotado faltante), se pierde la confianza en todo el expediente y el problema pasa de ser una *limitación técnica conocida* a un *hallazgo de ocultamiento o negligencia*. Documentar la limitación demuestra madurez operativa y rigor de control interno.