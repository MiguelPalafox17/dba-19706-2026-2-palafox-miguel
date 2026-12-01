# Evidencia 01 — Calidad de datos desde la operación

## Evidencia de ejecución

```sql
comercializadora=# \dn
        List of schemas
   Name    |       Owner       
-----------+-------------------
 auditoria | postgres
 dba       | postgres
 public    | pg_database_owner
(3 rows)

comercializadora=# SHOW log_statement;
 log_statement 
---------------
 ddl
(1 row)

comercializadora=# SELECT count(*) FROM dba.bitacora;
 count 
-------
    17
(1 row)

comercializadora=# INSERT INTO clientes (nombre, correo, telefono, rfc, edad, ciudad, codigo_postal) VALUES
('Ana Lopez', 'ANA.LOPEZ@example.test', '6671234567', 'LOAA850315AB', 41, 'Culiacan', '80000'),
('Jorge Díaz', 'sin-correo', '667', NULL, -3, 'Culiacán', '8000');
INSERT 0 2

comercializadora=# SELECT lower(correo) AS correo_normalizado, count(*) AS registros, string_agg(id::text, ', ') AS ids
FROM clientes GROUP BY lower(correo) HAVING count(*) > 1;
     correo_normalizado     | registros |   ids    
----------------------------+-----------+----------
 laura.sanchez@example.test |         2 | 5, 10
 luis.torres@example.test   |         2 | 4, 9
 carlos.perez@example.test  |         2 | 7, 2
 maria.garcia@example.test  |         2 | 8, 3
 ana.lopez@example.test     |         3 | 6, 1, 12
(5 rows)

comercializadora=# SELECT id, nombre, rfc FROM clientes WHERE rfc IS NULL OR rfc !~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$';
 id |   nombre   |     rfc      
----+------------+--------------
 12 | Ana Lopez  | LOAA850315AB
 13 | Jorge Díaz | 
(2 rows)

comercializadora=# SELECT id, nombre, edad FROM clientes WHERE edad IS NOT NULL AND (edad < 18 OR edad > 120);
 id |   nombre   | edad 
----+------------+------
 13 | Jorge Díaz |   -3
(1 row)

comercializadora=# SELECT count(*) AS total, count(*) FILTER (WHERE telefono IS NULL) AS sin_telefono, count(*) FILTER (WHERE rfc IS
NULL) AS sin_rfc FROM clientes;
 total | sin_telefono | sin_rfc 
-------+--------------+---------
    12 |            0 |       1
(1 row)
```

### Tabla de registro de hallazgos de calidad

| # | Hallazgo | Registros | Regla de calidad | ¿Quién decide la corrección? | Acción propuesta |
| :--- | :--- | :--- | :--- | :--- | :--- |
| C1 | Clientes duplicados por correo | 1, 6, 12 (`ana.lopez`), 2, 7, etc. | Unicidad del correo electrónico (`lower(correo)`) | Gerencia Comercial (Propietario del dato) | Conciliar con el área comercial cuál es el registro vigente, unificar cuentas y consolidar o dar de baja duplicados. |
| C2 | RFC incompleto o formato invalido | 12 - Ana López | Estructura oficial del RFC (13 caracteres que contengan 4 letras, 6 números, 3 homoclave) | Finanzas y Facturación | Solicitar la constancia de Situación Fiscal. |
| C3 | RFC ausente o valor nulo | 13 - Jorge Díaz | Obligatoriedad del dato | Facturación o Gerencia Comercial | Verificar si el cliente requiere factura, y en caso de que la necesite recabar su RFC. |
| C4 | Formato de correo electrónico inválido | 13 - Jorge Díaz | Utilizar un formato estándar `usuario@dominio.tld` | Gerencia de Servicio y Atención a Clientes | Contactar al cliente vía telefónica para recabar su cuenta de correo electrónico funcional. |
| C5 | Edad en valor negativo `-3` | 13 - Jorge Díaz | Debe estar en rango de 18 a 120 años | Gerencia Comercial y Mercadotecnia | Confirmar la fecha de nacimiento real o en dado caso establecer el valor en `NULL` si no es un dato obligatorio. |
| C6 | Teléfono y Código Postal incompletos | 13 - Jorge Díaz | Longitud reglamentaria (10 dígitos para teléfono, 5 dígitos para código postal) | Gerencia de Logística / Despacho | Validar la dirección de entrega y recabar los números telefónicos y código postal completos para envíos. |

---

## Preguntas y Respuestas

### 1. ¿Por qué el DBA no debe corregir por su cuenta el RFC del registro 7?
Porque el DBA es **custodio técnico** de la base de datos, no **propietario del dato**. Su función es garantizar disponibilidad, seguridad y rendimiento, pero no alterar datos de negocio.

### 2. ¿Qué restricción (CHECK, UNIQUE) habría evitado cada hallazgo? ¿Quién debería aprobar agregarla?
* **Para C1 (Duplicados):**
  ```sql
  CREATE UNIQUE INDEX clientes_correo_lower ON clientes (lower(correo));
  ```
* **Para C2 y C3 (Formato y obligatoriedad de RFC):**
  ```sql
  ALTER TABLE clientes ADD CONSTRAINT clientes_rfc 
  CHECK (rfc ~ '^[A-ZÑ&]{3,4}[0-9]{6}[A-Z0-9]{3}$');
  ```
* **Para C4 (Sintaxis de correo):**
  ```sql
  ALTER TABLE clientes ADD CONSTRAINT clientes_correo 
  CHECK (correo ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');
  ```
* **Para C5 (Rango de edad):**
  ```sql
  ALTER TABLE clientes ADD CONSTRAINT clientes_edad 
  CHECK (edad IS NULL OR (edad >= 18 AND edad <= 120));
  ```
* **Para C6 (Longitud de teléfono y código postal):**
  ```sql
  ALTER TABLE clientes ADD CONSTRAINT clientes_telefono CHECK (telefono IS NULL OR telefono ~ '^[0-9]{10}$');
  ALTER TABLE clientes ADD CONSTRAINT clientes_codigo_postal CHECK (codigo_postal IS NULL OR codigo_postal ~ '^[0-9]{5}$');
  ```
* **¿Quién debe aprobar agregarlas?:**
  - El propietario del dato (Gerencia Comercial y Gerencia de Finanzas) en conjunto con el Control de Cambios (CAB). 
  - El DBA formula la propuesta técnica, pero la empresa evalúa el impacto en los sistemas de clientes existentes y aprueba formalmente su implementación mediante una solicitud de cambio.

### 3. Si el DBA corrige un dato, ¿qué mecanismo del LAB-01 (Parte B) dejará evidencia del cambio?
* El disparador de auditoría a nivel de fila (**`trg_auditoria_clientes`**), implementado en el LAB-01 Parte B. Este disparador se ejecuta automáticamente ante cualquier operación `UPDATE` sobre `clientes` e inserta un registro en `auditoria.cambios_clientes` con la marca de tiempo, el usuario de sesión, la operación realizada y los valores antes y después del cambio (`valores_antes`, `valores_despues`).
* La **bitácora del motor PostgreSQL**: si `log_statement` está configurado en `'mod'` o `'all'`, el servidor registrará además la sentencia SQL literal ejecutada, reforzando la trazabilidad forense.
