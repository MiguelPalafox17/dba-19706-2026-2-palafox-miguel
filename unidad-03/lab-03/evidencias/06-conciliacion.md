# Evidencia 06 — Registro de cambios y conciliación

## Evidencia de ejecución

### A. Registro de cambios y extracción desde `dba.bitacora` (LAB-03, Actividad 7)

```sql
comercializadora=# CREATE SCHEMA gobierno;
REVOKE ALL ON SCHEMA gobierno FROM PUBLIC;
CREATE TABLE gobierno.solicitudes_cambio (
    folio            TEXT PRIMARY KEY,
    descripcion      TEXT NOT NULL,
    solicitado_por   TEXT NOT NULL,
    aprobado_por     TEXT,
    ambiente         TEXT NOT NULL CHECK (ambiente IN ('desarrollo', 'pruebas', 'produccion')),
    fecha_aprobacion TIMESTAMPTZ,
    ventana_inicio   TIMESTAMPTZ,
    ventana_fin      TIMESTAMPTZ
);
CREATE SCHEMA
REVOKE
CREATE TABLE

comercializadora=# COMMENT ON TABLE gobierno.solicitudes_cambio IS 'Registro de solicitudes de cambio en la base comercial. Propietario: Comité de cambios. Custodio: DBA. Evidencia de POL-06.';
COMMENT

comercializadora=# INSERT INTO gobierno.solicitudes_cambio VALUES
('CAM-2026-014', 'Agregar columna canal_alta a clientes', 'Gerencia Comercial',
 'Comité de cambios', 'produccion', now() - interval '1 day',
 now() - interval '5 minutes', now() + interval '1 hour');
INSERT 0 1

comercializadora=# ALTER TABLE clientes ADD COLUMN canal_alta VARCHAR(20);
ALTER TABLE

comercializadora=# COMMENT ON COLUMN clientes.canal_alta IS 'Canal por el que se registró el cliente. Cambio CAM-2026-014.';
COMMENT

comercializadora=# SELECT folio, aprobado_por,       ventana_inicio <= now() AND now() <= ventana_fin AS dentro_de_ventana FROM gobierno.solicitudes_cambio;
    folio     |   aprobado_por    | dentro_de_ventana
--------------+-------------------+-------------------
 CAM-2026-014 | Comité de cambios | t
(1 row)

comercializadora=# SELECT num,
       substr(linea, 1, 23)                    AS momento,
       substring(linea from 'user=([^ ]*)')     AS usuario,
       substring(linea from 'statement: (.*)$') AS sentencia
FROM dba.bitacora WHERE linea ~ 'statement: (CREATE|ALTER|DROP|GRANT|REVOKE)'
ORDER BY num;
 num |         momento         | usuario  |                        sentencia
-----+-------------------------+----------+---------------------------------------------------------
  15 | 2026-12-01 03:04:23.269 | postgres | CREATE SCHEMA gobierno;
  17 | 2026-12-01 03:04:23.302 | postgres | REVOKE ALL ON SCHEMA gobierno FROM PUBLIC;
  19 | 2026-12-01 03:04:23.304 | postgres | CREATE TABLE gobierno.solicitudes_cambio (
  51 | 2026-12-01 03:05:40.085 | postgres | ALTER TABLE clientes ADD COLUMN canal_alta VARCHAR(20);
(4 rows)
```

### `bitacora-lab01.log` (LAB-01)

```text
1:  2026-11-17 02:55:05.295 UTC [40] user=postgres db=comercializadora app=psql client=[local] LOG:  statement: REVOKE ALL ON FUNCTION auditoria.registrar_cambio_cliente() FROM PUBLIC;
2:  2026-11-17 02:55:05.317 UTC [40] user=postgres db=comercializadora app=psql client=[local] LOG:  statement: CREATE TRIGGER trg_auditoria_clientes
3:  	AFTER INSERT OR UPDATE OR DELETE ON clientes
4:  	FOR EACH ROW EXECUTE FUNCTION auditoria.registrar_cambio_cliente();
...
28: 2026-11-17 03:03:27.327 UTC [259] user=app_ventas db=comercializadora app=app-ventas-web client=127.0.0.1 LOG:  statement: ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes
29: 2026-11-17 03:03:27.329 UTC [259] user=app_ventas db=comercializadora app=app-ventas-web client=127.0.0.1 ERROR:  must be owner of table clientes
30: 2026-11-17 03:03:27.329 UTC [259] user=app_ventas db=comercializadora app=app-ventas-web client=127.0.0.1 STATEMENT:  ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes
...
32: 2026-11-17 03:04:13.607 UTC [40] user=postgres db=comercializadora app=psql client=[local] LOG:  statement: ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes;
33: 2026-11-17 03:04:13.631 UTC [40] user=postgres db=comercializadora app=psql client=[local] LOG:  statement: ALTER TABLE clientes ENABLE TRIGGER trg_auditoria_clientes;
```

### Tabla de conciliación

| Momento (bitácora) | Usuario | Sentencia | Folio que lo autoriza | ¿Autorizado? | Hallazgo |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2026-11-17 02:55:05.295` (`bitacora-lab01.log`, lín. 1) | `postgres` | `REVOKE ALL ON FUNCTION auditoria.registrar_cambio_cliente() FROM PUBLIC;` | Sin folio | No formalmente (preparación LAB-01) | Configuración inicial del control de auditoría antes de existir `gobierno.solicitudes_cambio`. |
| `2026-11-17 02:55:05.317` (`bitacora-lab01.log`, lín. 2–4) | `postgres` | `CREATE TRIGGER trg_auditoria_clientes AFTER INSERT OR UPDATE OR DELETE ON clientes ...` | Sin folio | No formalmente (preparación LAB-01) | Implementación del disparador de auditoría de datos (preparación de LAB-01 Parte B). |
| `2026-11-17 03:03:27.327` (`bitacora-lab01.log`, lín. 28–30) | `app_ventas` | `ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes` *(ERROR: must be owner of table clientes)* | Sin folio | **No** (rechazado por el motor) | **Hallazgo (Severidad Media):** Intento no autorizado de deshabilitar la auditoría desde el rol `app_ventas` (`app=app-ventas-web`); bloqueado por menor privilegio. |
| `2026-11-17 03:04:13.607` (`bitacora-lab01.log`, lín. 32) | `postgres` | `ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes;` | Sin folio | **No** | **Hallazgo (Severidad Alta):** Desactivación efectiva del disparador de auditoría por `postgres` sin folio ni ventana aprobada (viola POL-06 y crea punto ciego). |
| `2026-11-17 03:04:13.631` (`bitacora-lab01.log`, lín. 33) | `postgres` | `ALTER TABLE clientes ENABLE TRIGGER trg_auditoria_clientes;` | Sin folio | No formalmente | Reactivación del disparador de auditoría tras ~24 ms de ventana deshabilitada sin folio de cambio. |
| `2026-12-01 03:04:23.269` (`actividad7.txt`, lín. 15) | `postgres` | `CREATE SCHEMA gobierno;` | Sin folio | No formalmente (preparación LAB-03) | Creación inicial del esquema de gobierno sin folio previo; en producción real requeriría aprobación del CAB. |
| `2026-12-01 03:04:23.302` (`actividad7.txt`, lín. 17) | `postgres` | `REVOKE ALL ON SCHEMA gobierno FROM PUBLIC;` | Sin folio | No formalmente (preparación LAB-03) | Endurecimiento de acceso del esquema `gobierno` (preparación de Actividad 7). |
| `2026-12-01 03:04:23.304` (`actividad7.txt`, lín. 19) | `postgres` | `CREATE TABLE gobierno.solicitudes_cambio (` | Sin folio | No formalmente (preparación LAB-03) | Creación de la tabla de registro de cambios (preparación de Actividad 7 antes de poder emitir folios). |
| `2026-12-01 03:05:40.085` (`actividad7.txt`, lín. 51) | `postgres` | `ALTER TABLE clientes ADD COLUMN canal_alta VARCHAR(20);` | `CAM-2026-014` | **Sí** (dentro de ventana: `t`, aprobado por `Comité de cambios`) | `—` (Cumple íntegramente con POL-06). |

---

## Preguntas y Respuestas

### 1. ¿Qué cambios de la bitácora no tienen folio? Clasifícalos: ¿son de preparación del laboratorio o representan hallazgos?
* **Cambios sin folio clasificados como preparación del laboratorio:**
  - En `bitacora-lab01.log`: la revocación pública de la función auditora (`REVOKE ALL ON FUNCTION auditoria.registrar_cambio_cliente() FROM PUBLIC;`, lín. 1) y la creación del disparador `trg_auditoria_clientes` (lín. 2–4), ejecutadas para instrumentar la auditoría en el LAB-01 antes de existir el esquema `gobierno`.
  - En `actividad7.txt`: la creación del esquema `gobierno` (lín. 15), la restricción `REVOKE ALL ON SCHEMA gobierno FROM PUBLIC` (lín. 17) y la creación de `gobierno.solicitudes_cambio` (lín. 19), necesarias para habilitar el registro de cambios en el LAB-03 (aunque en producción real también deberían respaldarse con un folio de despliegue inicial).
* **Cambios sin folio que representan hallazgos reales:**
  - El intento fallido de `app_ventas` de desactivar el disparador de auditoría (`ALTER TABLE clientes DISABLE TRIGGER trg_auditoria_clientes`, lín. 28–30 de `bitacora-lab01.log`), pues evidencia una tentativa de evasión desde la aplicación.
  - La desactivación y posterior reactivación del disparador `trg_auditoria_clientes` por parte de `postgres` (lín. 32 y 33 de `bitacora-lab01.log`), ejecutadas sin folio de cambio ni aprobación del CISO/CAB.
  - *(Adicionalmente, los intentos no autorizados de `app_ventas` por leer y borrar `auditoria.cambios_clientes` en las líneas 18–19 y 26–27 de `bitacora-lab01.log`, aunque fueron bloqueados por permisos y no son DDL, refuerzan el patrón de actividad indebida).*

### 2. La desactivación del disparador del LAB-01 (Actividad 14), ¿qué tan grave es como hallazgo? ¿Por qué? ¿Qué distingue la línea 163 de la 169?
* **Severidad del hallazgo:** **Alta (Crítica)**.
* **Por qué es tan grave:** Deshabilitar el disparador `trg_auditoria_clientes` suspende el mecanismo automático de registro en `auditoria.cambios_clientes`. Mientras el disparador permanece desactivado, cualquier sentencia `INSERT`, `UPDATE` o `DELETE` sobre `clientes` se ejecuta **sin dejar rastro de los valores anteriores ni posteriores** (`valores_antes` / `valores_despues`), creando un **punto ciego** en la trazabilidad que permite manipular datos sensibles (como el RFC de un cliente) sin evidencia en la tabla de auditoría. Hacerlo sin folio aprobado viola directamente la política **POL-06**.
* **Qué distingue la línea 163 de la 169 de la guía (en nuestra bitácora real `bitacora-lab01.log`, líneas 28–30 vs. línea 32):**
  - **Intento desde aplicación (línea 163 de la guía / línea 28–30 en `bitacora-lab01.log`):** Ejecutado por el usuario **`app_ventas`** (`app=app-ventas-web`). Es un **intento fallido y bloqueado**: PostgreSQL devolvió `ERROR: must be owner of table clientes` porque `app_ventas` no es dueño de la tabla ni superusuario. Demuestra que el principio de menor privilegio contuvo a la cuenta de aplicación.
  - **Ejecución administrativa (línea 169 de la guía / línea 32 en `bitacora-lab01.log`):** Ejecutado por el usuario **`postgres`** (`app=psql`). Es una **evasión exitosa del control**: al tener privilegios de propietario/superusuario, PostgreSQL aceptó el comando y desactivó la auditoría de la tabla hasta su reactivación en la línea 33 (`03:04:13.631 UTC`), demostrando que el administrador técnico sí puede suspender los controles internos.

### 3. ¿Qué limitación tiene esta conciliación si log_statement estuvo en none durante algún periodo?
* **Ceguera de bitácora durante ese intervalo:** Cuando `log_statement` vale `'none'`, PostgreSQL no registra sentencias DDL ni DCL (`CREATE`, `ALTER`, `DROP`, `GRANT`, `REVOKE`).
* **Hueco de evidencia imposible de conciliar:** Si existieron periodos con `log_statement = 'none'` (como ocurrió al inicio del LAB-01 antes de configurar el colector y al crear objetos iniciales como `dba.bitacora`, o en el tramo previo al inicio de `bitacora-lab01.log` a las `02:55:05 UTC`), cualquier creación de roles, otorgamiento de privilegios o cambio de estructura ocurrido en ese lapso **no aparecerá en la conciliación**. Por lo tanto, la ausencia de líneas sospechosas no garantiza la integridad de ese periodo; dicho intervalo debe declararse explícitamente como una limitación conocida ante auditoría interna. *(Asimismo, en `logs/actividad1.txt` se observó `log_statement = 'ddl'`, por lo que tampoco quedarían en bitácora del servidor las sentencias DML ejecutadas bajo esa configuración).*

### 4. ¿Quién debería realizar la conciliación: el DBA que hizo los cambios u otra persona?
* **Debe realizarla otra persona independiente**, como el área de **Auditoría Interna**, el **Oficial de Seguridad de la Información (CISO)** o un segundo administrador que no haya ejecutado los cambios revisados.
* **Justificación (Segregación de Funciones):** Si el mismo DBA que ejecuta los cambios en producción es el único que revisa y concilia la bitácora contra `gobierno.solicitudes_cambio`, se incurre en auto-revisión y conflicto de interés: podría omitir cambios sin folio, minimizar desactivaciones de triggers o justificar acciones no autorizadas. El DBA actúa como **custodio** entregando la bitácora exportada y su hash SHA-256, mientras que la validación y dictamen de hallazgos corresponden a un revisor independiente.
