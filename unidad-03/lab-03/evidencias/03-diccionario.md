# Evidencia 03 — Diccionario de datos operativo dentro del motor

## Evidencia de ejecución

```sql
comercializadora=# COMMENT ON TABLE clientes IS 'Clientes de Comercializadora Norte. Propietario: Gerencia Comercial. Custodio: DBA. Clasificación: confidencial (contiene datos personales).';
COMMENT ON COLUMN clientes.id IS 'Identificador interno del cliente. Generado por el sistema.';
COMMENT ON COLUMN clientes.nombre IS 'Nombre completo. Dato personal identificador directo.';
COMMENT ON COLUMN clientes.correo IS 'Correo de contacto. Dato personal. Uso: notificaciones al cliente.';
COMMENT ON COLUMN clientes.rfc IS 'RFC del cliente. Dato personal. Uso: facturación. Cambios auditados en auditoria.cambios_clientes.';
COMMENT ON COLUMN clientes.edad IS 'Edad en años cumplidos. Dato personal. Uso: analítica agregada.';
COMMENT ON COLUMN clientes.telefono IS 'Numero de contacto. Dato personal. Uso: contacto telefonico al cliente';
COMMENT ON COLUMN clientes.ciudad IS 'Ciudad donde se encuentra el cliente. Dato personal identificador indirecto. Uso: logistica';
COMMENT ON COLUMN clientes.codigo_postal IS 'Codigo postal del cliente. Dato personal identificador indirecto. Uso: logistica';
COMMENT ON COLUMN clientes.fecha_alta IS 'Fecha del registro del cliente. Generado por el sistema';
COMMENT ON COLUMN clientes.segmento IS 'Frecuencia del cliente. Uso: analitica agregada';
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT
COMMENT

comercializadora=# SELECT c.ordinal_position          AS pos,
       c.column_name               AS columna,
       c.data_type                 AS tipo,
       c.character_maximum_length  AS longitud,
       c.is_nullable               AS acepta_nulos,
       c.column_default            AS valor_por_defecto,
       col_description('public.clientes'::regclass, c.ordinal_position) AS descripcion
FROM information_schema.columns c
WHERE c.table_schema = 'public'
  AND c.table_name = 'clientes'
ORDER BY c.ordinal_position;

 pos |    columna    |       tipo        | longitud | acepta_nulos |          valor_por_defecto           |                                            descripcion                                             
-----+---------------+-------------------+----------+--------------+--------------------------------------+----------------------------------------------------------------------------------------------------
   1 | id            | bigint            |          | NO           | nextval('clientes_id_seq'::regclass) | Identificador interno del cliente. Generado por el sistema.
   2 | nombre        | character varying |      120 | NO           |                                      | Nombre completo. Dato personal identificador directo.
   3 | correo        | character varying |      150 | NO           |                                      | Correo de contacto. Dato personal. Uso: notificaciones al cliente.
   4 | telefono      | character varying |       20 | YES          |                                      | Numero de contacto. Dato personal. Uso: contacto telefonico al cliente
   5 | rfc           | character varying |       13 | YES          |                                      | RFC del cliente. Dato personal. Uso: facturación. Cambios auditados en auditoria.cambios_clientes.
   6 | edad          | integer           |          | YES          |                                      | Edad en años cumplidos. Dato personal. Uso: analítica agregada.
   7 | ciudad        | character varying |       80 | YES          |                                      | Ciudad donde se encuentra el cliente. Dato personal identificador indirecto. Uso: logistica
   8 | codigo_postal | character varying |       10 | YES          |                                      | Codigo postal del cliente. Dato personal identificador indirecto. Uso: logistica
   9 | fecha_alta    | date              |          | YES          | CURRENT_DATE                         | Fecha del registro del cliente. Generado por el sistema
  10 | segmento      | character varying |       20 | YES          |                                      | Frecuencia del cliente. Uso: analitica agregada
(10 rows)

docker exec laboratorio psql -U postgres -d comercializadora --csv -c "SELECT c.column_name AS columna, c.data_type AS tipo, c.character_maximum_length AS longitud, c.is_nullable AS acepta_nulos, col_description('public.clientes'::regclass, c.ordinal_position) AS descripcion FROM information_schema.columns c WHERE c.table_schema = 'public' AND c.table_name = 'clientes' ORDER BY c.ordinal_position" > evidencias/diccionario-clientes.csv

columna,tipo,longitud,acepta_nulos,descripcion
id,bigint,,NO,Identificador interno del cliente. Generado por el sistema.
nombre,character varying,120,NO,Nombre completo. Dato personal identificador directo.
correo,character varying,150,NO,Correo de contacto. Dato personal. Uso: notificaciones al cliente.
telefono,character varying,20,YES,Numero de contacto. Dato personal. Uso: contacto telefonico al cliente
rfc,character varying,13,YES,RFC del cliente. Dato personal. Uso: facturación. Cambios auditados en auditoria.cambios_clientes.
edad,integer,,YES,Edad en años cumplidos. Dato personal. Uso: analítica agregada.
ciudad,character varying,80,YES,Ciudad donde se encuentra el cliente. Dato personal identificador indirecto. Uso: logistica
codigo_postal,character varying,10,YES,Codigo postal del cliente. Dato personal identificador indirecto. Uso: logistica
fecha_alta,date,,YES,Fecha del registro del cliente. Generado por el sistema
segmento,character varying,20,YES,Frecuencia del cliente. Uso: analitica agregada
```

### Diccionario extendido con dimensiones de gobierno de datos

| Columna | Clasificación (Unidad II) | Finalidad | Control aplicado | ¿Cambios auditados? | Regla de calidad |
| :--- | :--- | :--- | :--- | :--- | :--- |
| id | Interno / Técnico | Clave primaria | Restricción `PRIMARY KEY`, y generación secuencial inmutable | Sí, capturado como `id_cliente` en auditoría | Entero positivo único no nulo |
| nombre | Dato personal directo | Identificación fiscal y comercial del cliente | Control de acceso por rol (RBAC), permisos por columna | Sí, en auditoria.cambios_clientes | Entre 3 y 120 caracteres alfabéticos y no nulo |
| correo | Dato personal de contacto | Notificaciones, facturas y soporte | Cifrado TLS en tránsito y restricción por rol | Sí, en auditoria.cambios_clientes | Unicidad (`UNIQUE`) y formato estandar (usuario@dominio.tld) |
| telefono | Dato personal de contacto | Contacto telefonico directo con el cliente | Enmascaramiento dinámico para soporte, permisos de columna | Sí, en auditoria.cambios_clientes | Longitud fija de 10 dígitos numéricos |
| rfc | Dato personal fiscal | Comprobantes oficiales fiscales | Cifrado a nivel de columna y vista enmascarada para soporte | Sí, auditoria.cambios_clientes | Formato oficial SAT (^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$), 12 o 13 caracteres |
| edad | Dato personal | Análisis de tendencias y segmentación de mercado | Vistas agregadas disociadas sin identificadores directos | Sí, en auditoria.cambios_clientes | Entero positivo en rango válido de 18 a 120 años |
| ciudad | Dato personal indirecto | Planificación y zonas de cobertura | Control de acceso basado en roles (RBAC) | Sí, en auditoria.cambios_clientes | Pertenencia a catálogo oficial de municipios válidos |
| codigo_postal| Dato geográfico indirecto | Validación fiscal y cálculo de costos de envío | Validación de entrada en formularios y vistas | Sí, en auditoria.cambios_clientes | 5 dígitos numéricos obligatorios |
| fecha_alta | Metadato de auditoría | Trazabilidad del ciclo de vida y antigüedad de cuenta | Asignación por defecto CURRENT_DATE, inmutable | Sí, en auditoria.cambios_clientes | Fecha válida menor o igual a CURRENT_DATE |
| segmento | Dato comercial interno | Estrategia de precios y promociones comerciales | Exclusivo lectura para analistas, actualización batch | Sí, en auditoria.cambios_clientes | Valores predefinidos (`VIP`, `Frecuente`, `Ocasional`, `Nuevo`) |

---

## Preguntas y Respuestas

### 1. ¿Qué ventaja tiene guardar el significado en COMMENT en lugar de solo en un documento aparte?
* **Inseparabilidad del metadato y el dato**: La documentación reside directamente en el catálogo interno del SGBD (`pg_description`), evitando que se desactualice o se extravíe en archivos externos de Word o Excel. Cada vez que el esquema evoluciona, el comentario es parte del mismo objeto y se versiona con él.
* **Accesibilidad programática estandarizada**: Cualquier herramienta cliente, framework ORM o herramienta de catálogo corporativo puede consultar el significado de cada columna vía SQL estándar, sin depender de un repositorio externo de documentación.
* **Claridad operativa para desarrolladores y DBAs:** Permite que cualquier usuario con acceso conozca inmediatamente la finalidad y clasificación de confidencialidad de una columna antes de alterar esquemas o consultar datos sensibles, reduciendo el riesgo de operaciones accidentales sobre campos protegidos.

### 2. ¿Quedaron registrados los COMMENT en la bitácora? ¿Con qué nivel de log_statement?
* **Registro en bitácora:** Sí, quedaron registrados. En el log de la actividad se confirma que el motor respondió con `COMMENT` a cada sentencia ejecutada.
* **Nivel de log_statement:** Las instrucciones `COMMENT ON TABLE` y `COMMENT ON COLUMN` son sentencias de Lenguaje de Definición de Datos (**DDL**). Quedan registradas en la bitácora cuando el parámetro `log_statement` está configurado en `'ddl'` o en `'all'`.

### 3. ¿Qué información del diccionario debe mantenerse fuera del motor? ¿Por qué?
* **Información que debe estar fuera:**
  - Fundamentos jurídicos extensos: artículos específicos de la LFPDPPP, el CFF o el RGPD que sustentan la finalidad y el plazo de cada dato.
  - Políticas detalladas de retención, purga física y destrucción segura de respaldos en frío y en cinta.
  - Procedimientos de escalamiento ante incidentes de fuga de datos, acuerdos de confidencialidad con proveedores y protocolos de notificación forense.
* **Por qué:**
  - El motor de base de datos está diseñado para almacenar descripciones concisas de operación y estructura técnica, no para ser un repositorio de políticas corporativas.
  - Sobrecargar el catálogo interno con textos legales extensos dificulta el mantenimiento técnico y, además, expondría políticas y estrategias legales internas a cualquier usuario técnico con permisos de lectura sobre el catálogo del sistema (`pg_description`).