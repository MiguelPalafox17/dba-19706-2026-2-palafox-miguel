# Evidencia 05 — Criterio de conservación de bitácoras


### Matriz de criterios de conservación de bitácoras (conforme a NIST SP 800-92)

| Registro | Ubicación actual | Riesgo de pérdida observado | Sensibilidad | Periodo propuesto | Justificación | Dónde se conserva | Quién puede leerlo | Acción al vencer |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Accesos de PostgreSQL** (Conexiones y desconexiones) | Archivo del colector (`pg_current_logfile()`) | Rotación por tiempo o tamaño (`log_rotation_age`), y recreación o reinicio del contenedor sin volumen persistente. | Media | 1 año | Detección de patrones anómalos de conexión, intentos de fuerza bruta y accesos fuera de horario laboral. | Servidor centralizado de logs (Syslog / SIEM) con retención WORM. | Oficial de Seguridad, Auditoría de TI y el DBA. | Depuración segura y purga periódica automatizada. |
| **Cambios de privilegios y estructura** *(DDL y DCL: GRANT, REVOKE, ALTER)* | Archivo del colector de PostgreSQL | Reescritura por rotación de logs; falta de extracción externa del host local. | Alta | **5 años** *(Plazo a confirmar con el área jurídica según normativa contable y fiscal)* | Evidencia de control interno, integridad arquitectónica y cumplimiento del principio de menor privilegio ante auditorías externas. | Repositorio central de auditoría cifrado en frío, con cálculo y firma de hash SHA-256. | Dirección de Auditoría Interna, CISO, Oficial de Cumplimiento. | Purga y destrucción segura certificada de medios. |
| **Modificaciones de datos** *(`log_statement = 'mod'`)* | Archivo del colector de PostgreSQL | Crecimiento desmedido en ambientes transaccionales de alto volumen; saturación rápida de disco. | Alta *(Contiene texto literal de sentencias con datos de clientes)* | **2 años** | Trazabilidad de sentencias DML para conciliación ante incidentes de manipulación de datos en producción. | Almacenamiento secundario comprimido y cifrado en reposo (AES-256). | Auditoría de TI, CISO. | Purga segura mediante sobreescritura de archivos históricos. |
| **`auditoria.cambios_clientes`** | Tabla en base de datos `comercializadora` (PostgreSQL) | Crecimiento no acotado de la tabla; desactivación no autorizada del trigger por un usuario administrador. | Alta *(Contiene datos personales e identificadores fiscales)* | **5 años** *(Plazo a confirmar con el área jurídica según el Código Fiscal de la Federación - CFF)* | Demostrar qué usuario modificó o borró registros fiscales o de clientes (trazabilidad y no repudio). | Particionado anual en el motor (1 año activo) y migración a almacenamiento en frío cifrado. | Exclusivo Auditoría Interna y CISO (solo lectura). | Anonimización irreversible o depuración criptográfica segura. |
| **Bitácora de mongod** | Archivo `/var/log/mongodb/mongod.log` (o stdout) | En contenedores Docker, la destrucción del contenedor borra el log si no está en un bind mount; `getLog` solo reside en memoria RAM volátil. | Media-Alta | **1 año** | Diagnóstico del estado del servicio, inicios/apagados del cluster y eventos de autenticación. | Servidor centralizado SIEM / Elasticsearch corporativo. | DBA NoSQL, Administradores de Infraestructura. | Eliminación segura de índices antiguos. |
| **`system.profile`** *(MongoDB)* | Colección limitada (*Capped Collection* de 1 MB) | Se sobrescribe de forma circular continua en pocos minutos u horas ante ráfagas de consultas. | Media-Alta *(Captura filtros de búsqueda con datos personales)* | **90 días** *(mediante volcados periódicos)* | Análisis forense reciente y optimización de índices para sentencias que superen el umbral de consulta lenta. | Volcados semanales en JSON comprimido hacia almacenamiento secundario. | DBA NoSQL, Arquitectos de Software. | Sobreescritura cíclica en el motor; purga de volcados al cumplir 90 días. |
| **Instantáneas de privilegios** *(MongoDB)* | Colección `auditoria.instantaneas_privilegios` | Borrado accidental o intencional de la colección por falta de permisos restrictivos; pérdida en migraciones. | Alta | **3 años** | Monitoreo histórico de privilegios y evidencia periódica de segregación de funciones en bases documentales. | Base de auditoría de solo lectura y respaldos exportados protegidos con SHA-256. | Auditoría Interna, CISO. | Purga segura programada. |

---

## Preguntas y Respuestas

### 1. ¿Por qué la bitácora de cambios de privilegios merece más tiempo de conservación que la de consultas rutinarias?
* **Impacto persistente en la seguridad:** Un cambio de privilegios (`GRANT`, `REVOKE`, creación de roles) altera de forma permanente el modelo de control de acceso del sistema. Si se otorga un privilegio indebido o se crea un rol con permisos excesivos, el riesgo activo se prolonga hasta que se detecte y revoque, que puede tardar meses o años.
* **Tiempo promedio de detección de incidentes (*Dwell Time*):** Las intrusiones complejas y el abuso de privilegios suelen descubrirse muchos meses o años después de haber ocurrido (medias industriales de 200+ días). Conservar esta bitácora por 5 años asegura la capacidad de reconstrucción pericial del evento.
* **Relación volumen vs. valor probatorio:** Las consultas rutinarias generan un volumen masivo de registros con bajo valor forense individual, mientras que los cambios de privilegios son eventos infrecuentes con altísimo valor probatorio para auditorías internas, revisiones regulatorias y litigios. No tiene sentido igualar los plazos de conservación entre ambos tipos.

### 2. ¿Qué control de integridad aplicarás a las bitácoras exportadas?
* **Cálculo de Hash Criptográfico (SHA-256)**
* **Segregación de permisos en el sistema de archivos**

### 3. ¿Qué diferencia hay entre conservar una bitácora y respaldar una base de datos?
* **Propósito:**
  - **Conservar una bitácora:** Su objetivo primordial es el **no repudio, la trazabilidad forense y el cumplimiento normativo** (demostrar qué ocurrió, quién lo hizo, cuándo y bajo qué contexto).
  - **Respaldar una base de datos:** Su objetivo primordial es la **disponibilidad y continuidad operativa del negocio** (recuperar el estado operacional de los datos ante desastres o fallos catastróficos, garantizando RPO y RTO).
* **Naturaleza del contenido:**
  - **Bitácora:** Registro secuencial, cronológico e inmutable de eventos, sentencias y transacciones a lo largo del tiempo.
  - **Respaldo:** Fotografía o instantánea del estado de los datos (tablas, índices, esquemas) en un momento determinado.
* **Modo de empleo:**
  - **Bitácora:** Se analiza mediante motores de búsqueda forense, herramientas SIEM y scripts de conciliación; nunca se restaura para sustituir datos operativos.
  - **Respaldo:** Se restaura en un servidor para volver a levantar los servicios de la empresa tras una caída o pérdida de información.
