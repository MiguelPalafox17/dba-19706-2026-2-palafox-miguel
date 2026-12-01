# Evidencia 04 — Catálogo mínimo de datos

## Evidencia de ejecución

```sql
comercializadora=# ANALYZE;
ANALYZE
comercializadora=# SELECT n.nspname                                   AS esquema,
       c.relname                                   AS tabla,
       pg_get_userbyid(c.relowner)                 AS propietario_tecnico,
       c.reltuples::bigint                         AS filas_estimadas,
       pg_size_pretty(pg_total_relation_size(c.oid)) AS tamano,
       obj_description(c.oid, 'pg_class')          AS descripcion
FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE c.relkind = 'r'
  AND n.nspname NOT IN ('pg_catalog', 'information_schema') ORDER BY 1, 2;

  esquema  |      tabla       | propietario_tecnico | filas_estimadas | tamano |                                                                 descripcion                                                                  
-----------+------------------+---------------------+-----------------+--------+----------------------------------------------------------------------------------------------------------------------------------------------
 auditoria | cambios_clientes | postgres            |              19 | 64 kB  | 
 public    | clientes         | postgres            |              12 | 24 kB  | Clientes de Comercializadora Norte. Propietario: Gerencia Comercial. Custodio: DBA. Clasificación: confidencial (contiene datos personales).
(2 rows)
```

### Catálogo mínimo de datos integrado (PostgreSQL y MongoDB)

| ID | Conjunto de datos | Motor | Ubicación | Propietario | Custodio | Clasificación | Contiene datos personales | Finalidad | Conservación | Diccionario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **CAT-01** | Clientes | PostgreSQL 16 | `pg-server:5432 / comercializadora / public.clientes` | Gerencia Comercial | DBA | Confidencial | Sí | Operación comercial, facturación fiscal y contacto | Duración relación comercial + 5 años fiscal | `diccionario-clientes.csv` |
| **CAT-02** | Auditoría de clientes | PostgreSQL 16 | `pg-server:5432 / comercializadora / auditoria.cambios_clientes` | Dirección de Auditoría Interna / CISO | DBA | Restringido / Crítico | Sí | Trazabilidad probatoria y no repudio de cambios a clientes | 5 años (alineado a fiscal) | Metadatos de auditoría |
| **CAT-03** | Registro de cambios | PostgreSQL 16 | `pg-server:5432 / comercializadora / gobierno.solicitudes_cambio` | Comité de Control de Cambios (CAB) | DBA | Interno / Confidencial | No | Autorización y control de cambios en producción (POL-06) | Permanente / 7 años corporativo | Esquema de gobierno |
| **CAT-04** | Clientes (tienda web) | MongoDB 7 | `mongo-server:27017 / comercializadora / clientes` | Gerencia de Comercio Electrónico | DBA NoSQL | Confidencial | Sí | Operación del portal web y compras en línea | Duración cuenta activa + 2 años de inactividad | Esquema JSON Schema / BSON |
| **CAT-05** | Perfilado (*profiler*) | MongoDB 7 | `mongo-server:27017 / comercializadora / system.profile` | Auditoría de TI / Arquitectura | DBA NoSQL | Interno | Sí | Diagnóstico de rendimiento y consultas lentas | Capped collection 1 MB / Exportaciones 90 días | Especificación BSON profiler |

---

## Preguntas y Respuestas

### 1. ¿Por qué CAT-02 y CAT-05 contienen datos personales aunque su propósito sea la auditoría?
* **Captura literal de la actividad transaccional:**
  - En **CAT-02** (`auditoria.cambios_clientes`), las columnas `valores_antes` y `valores_despues` almacenan en JSON la copia idéntica de las filas de clientes modificadas o borradas, preservando datos como nombres, correos, teléfonos y RFC.
  - En **CAT-05** (`system.profile`), el profiler de MongoDB almacena la representación literal de las consultas ejecutadas (`find`, `insert`, `update`). Si la aplicación consulta o actualiza a un cliente usando sus datos personales como filtro, el documento capturado en la colección incluirá esos valores sensibles.
* **Consecuencia de gobierno:** Los repositorios de auditoría y monitoreo heredan la clasificación de confidencialidad de los datos subyacentes y deben ser protegidos con los mismos controles de acceso y cifrado.

### 2. ¿Qué pasa si CAT-01 y CAT-04 tienen propietarios distintos y el RFC de un cliente difiere entre ambos motores?
* **Conflicto de integridad inter-sistemas (silos de datos):** Al existir dos áreas dueñas independientes (Gerencia Comercial para PostgreSQL y Gerencia de Comercio Electrónico para MongoDB), no hay una cadena jerárquica clara para determinar qué valor es el verídico.
* **Riesgo operativo y fiscal:** La empresa puede emitir comprobantes fiscales digitales (CFDI) con datos inválidos o erróneos en uno de los canales, acarreando sanciones tributarias y quejas de clientes.
* **Solución de gobierno de datos:** Se debe establecer formalmente una política de **Fuente Única de la Verdad (*Golden Record* / MDM)**, designando a la base relacional corporativa (PostgreSQL) como maestra de datos fiscales y sincronizando sus valores hacia MongoDB.

### 3. ¿Qué información del catálogo cambia con más frecuencia y quién debe actualizarla?
* **Información más volátil:** Las métricas técnicas de operación: cantidad de filas estimadas (`reltuples`), tamaño en disco (`pg_total_relation_size`), y estadísticas de uso.
* **Quién las actualiza:**
  - **Métricas técnicas:** Se actualizan dinámicamente mediante el motor y rutinas automatizadas ejecutadas por el **DBA** (como tareas periódicas de `ANALYZE`).
  - **Metadatos de negocio (Propietario, Finalidad, Clasificación):** Cambian con baja frecuencia y deben ser actualizados por el **Propietario del Dato / Oficial de Gobierno de Datos** ante modificaciones organizacionales o regulatorias.
