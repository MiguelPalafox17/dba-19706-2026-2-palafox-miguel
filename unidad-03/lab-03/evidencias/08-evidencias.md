# Evidencia 08 — Evidencias técnicas del expediente

### 1. Compara E2 con la matriz de roles de la Unidad II. ¿Coinciden? Si no, ¿es un hallazgo?
* **Qué muestra E2-privilegios.txt**
  - `app_ventas`: `SELECT, UPDATE` sobre toda la tabla `public.clientes`.
  - `soporte_ana`: `SELECT` sobre toda la tabla `public.clientes`.
* **Comparación con la Unidad II (matriz de gobierno de datos, Actividad 11):**
  - La matriz de la Unidad II definía protecciones diferenciadas por campo: `rfc` de uso **exclusivo para Facturación** (con cifrado de columna), `edad` **exclusivo para Analítica** en vista agregada, `telefono` con **enmascaramiento**, y `nombre` con **permisos por columna y vistas restringidas**.
  - **No coinciden plenamente:** aunque en `E2` se refleja el ajuste del LAB-01 que dejó a `soporte_ana` únicamente con `SELECT`, los privilegios otorgados aplican a **toda la tabla `public.clientes`** sin permisos por columna ni vistas restringidas o enmascaradas, y tampoco aparecen roles diferenciados de Facturación o Analítica.
* **¿Es un hallazgo?:** **Sí.** Otorgar `SELECT` o `UPDATE` a nivel de tabla completa permite que `soporte_ana` y `app_ventas` lean (o `app_ventas` modifique) columnas sensibles como `rfc` o `telefono` en claro, lo cual representa un exceso de privilegio respecto al principio de menor privilegio de la Unidad II y a `POL-05`.

### 2. ¿Por qué E4 muestra solo metadatos y no `valores_antes` ni `valores_despues`?
* En E4-muestra-auditoria.txt únicamente se exportaron `id_evento`, `momento`, `usuario_sesion`, `aplicacion`, `operacion` e `id_cliente`.
* **Razón (minimización de datos personales en el expediente):** El propósito de `E4` ante auditoría interna es demostrar que el mecanismo de auditoría de datos: `trg_auditoria_clientes` está activo y registrando trazabilidad (quién, cuándo, desde qué aplicación, qué operación y sobre qué `id_cliente`), **sin exponer ni duplicar datos personales completos** (`nombre`, `correo`, `telefono`, `rfc`) contenidos en los JSON `valores_antes` y `valores_despues` dentro de las evidencias del expediente.

### 3. ¿Qué evidencia demostraría que E1 estuvo vigente durante todo el periodo revisado y no solo hoy?
* E1-configuracion-registro.txt solo muestra una fotografía del estado actual de `pg_settings` (`source = configuration file`, `log_statement = ddl`, `log_connections = on`, `log_disconnections = on`, `logging_collector = on`).
* Para demostrar vigencia continua durante todo el periodo revisado se necesita:
  1. **Continuidad de bitácoras históricas de todo el periodo:** Todos los archivos de log rotados (`pg_ls_logdir()`, `bitacora-lab01.log`) y E5-bitacora-postgresql.log con sus hashes SHA-256, comprobando registro ininterrumpido en las mismas fechas que los eventos de `E4` (`2026-11-17`, `2026-11-19`, `2026-11-28`, `2026-12-01`).
  2. **Trazabilidad de cambios sobre la configuración (`postgresql.conf` / `postgresql.auto.conf`):** Historial de versiones o monitoreo de integridad de archivos (FIM/hashes), junto con líneas de bitácora de `ALTER SYSTEM`, reinicios o recargas (`SIGHUP`/`reload`), que demuestren que los parámetros no fueron desactivados y reactivados justo antes de la revisión.
  3. **Brecha observada:** En `E1`, `log_statement` vale `ddl` (no `mod`) y `E5` únicamente abarca desde `2026-12-01 03:03:18 UTC` (con registro de caída previa el `2026-11-29 02:08:14 UTC`), por lo que acreditar el periodo completo requiere adjuntar los logs históricos rotados previos.
