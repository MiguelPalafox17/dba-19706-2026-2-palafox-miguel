# Evidencia 02 — Propietarios, custodios y usuarios


### Matriz ampliada de gobierno de datos y responsabilidades

| Conjunto de datos | Propietario (*Data Owner*) | Custodio (*Data Custodian*) | Usuarios autorizados | Quién aprueba accesos | Quién aprueba correcciones |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`public.clientes`** *(PostgreSQL 16, BD: comercializadora)* | Gerencia Comercial (en coordinación con Finanzas para datos fiscales) | Administrador de Base de Datos (DBA) | `app_ventas`, `soporte_ana`, Ejecutivos de Facturación y Atención a Clientes | Gerente Comercial | Gerente Comercial (datos de contacto) / Gerente de Finanzas (RFC) |
| **`auditoria.cambios_clientes`** *(PostgreSQL 16, BD: comercializadora)* | Dirección de Auditoría Interna / Oficial de Cumplimiento (CISO) | DBA (administración de almacenamiento y disponibilidad) | Auditores Internos, Oficial de Seguridad de la Información (solo lectura) | Director de Auditoría Interna | **Nadie** (Registro inmutable / *append-only*; queda prohibida cualquier alteración o borrado) |
| **Bitácora de PostgreSQL** *(Archivos de log / Vista `dba.bitacora`, BD: comercializadora)* | Oficial de Seguridad de la Información (CISO) / Auditoría de TI | Administrador de Sistemas (SysAdmin) / DBA | DBA, Auditores de Seguridad, Ingenieros de Monitoreo / SOC | CISO / Comité de Seguridad de la Información | **Nadie** (Evidencia forense inmutable protegida por hashes SHA-256) |
| **`clientes`** *(MongoDB 7, BD: comercial)* | Gerencia de Comercio Electrónico / Ventas Digitales | DBA NoSQL / Ingeniero de Datos | Microservicio de tienda web (`app_tienda`), Analistas de comercio digital | Gerente de Comercio Electrónico | Gerente de Comercio Electrónico / Atención a Clientes digital |
| **`system.profile`** *(MongoDB 7, BD: comercial)* | Auditoría de TI / Arquitectura de Desempeño | DBA NoSQL | DBA NoSQL, Especialistas en Desempeño, Auditoría Técnica | Líder Técnico de Infraestructura / CISO | **Nadie** (Colección circular administrada autónomamente por el motor MongoDB) |
| **`instantaneas_privilegios`** *(MongoDB 7, BD: auditoria)* | Dirección de Auditoría Interna / CISO | DBA NoSQL | Auditores de TI, Oficial de Seguridad | Director de Auditoría Interna | **Nadie** (Instantánea periódica inmutable para verificación de menor privilegio) |

---

## Preguntas y Respuestas

### 1. ¿Por qué el propietario de auditoria.cambios_clientes no debería ser el mismo que opera clientes?
* **Principio de Segregación de Funciones:** Quien realiza las operaciones de negocio no puede ser quien custodie ni decida sobre los registros que auditan sus propias acciones.
* **Prevención de conflictos de interés y fraude interno:** Si la Gerencia Comercial fuera dueña de la auditoría, tendría el poder de decidir sobre la supresión, alteración o encubrimiento de registros de cambios indebidos, fraudes o errores cometidos por sus propios usuarios o aplicaciones.
* **Garantía de valor probatorio legal:** La auditoría debe estar bajo el control de un órgano independiente para mantener su imparcialidad y validez probatoria ante revisiones internas y autoridades externas.

### 2. ¿Quién debería poder leer las bitácoras y la vista dba.bitacora? Relaciónalo con lo observado en el LAB-01 (secretos en la bitácora).
* **Usuarios autorizados:** Únicamente el **DBA principal**, el **Oficial de Seguridad de la Información (CISO)** y el equipo de **Auditoría de TI**.
* **Relación con hallazgos del LAB-01:**
  - En el LAB-01 se evidenció que la bitácora del motor captura sentencias DDL y DCL completas que contienen credenciales en texto plano, así como sentencias de manipulación con datos personales sensibles.
  - Si la bitácora o la vista `dba.bitacora` estuvieran accesibles para usuarios operativos o aplicaciones, estos podrían extraer contraseñas administrativas y eludir las restricciones de vistas enmascaradas.

### 3. ¿Qué ocurre con la responsabilidad sobre un dato cuando nadie la tiene asignada? Relaciónalo con el problema inicial de la unidad.
* Se genera una completa falta de rendición de cuentas, asiendo que nadie cuide la calidad, nadie verifica la licitud ni asume el mantenimiento de la información.
* Cuando se detecta un error en la información, nadie tiene la atribución para autorizar el valor correcto, acumulando datos basura en los sistemas.

Ante la modificación indebida del RFC de María García, la falta de un propietario asignado impidió responder de inmediato:
  - ¿Quién autorizó el cambio de ese dato?
  - ¿Bajo qué regla de negocio se modificó?
  - ¿A qué área funcional se debe escalar para validar el RFC legítimo de la clienta?
