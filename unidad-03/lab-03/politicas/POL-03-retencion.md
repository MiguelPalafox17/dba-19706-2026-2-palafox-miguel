# POL-03 — Retención y disposición de datos

**Objetivo:** Reducir el riesgo de conservar datos más tiempo del necesario (con el costo de almacenamiento y la exposición de privacidad que ello implica), y el riesgo contrario de eliminarlos antes de cumplir las obligaciones legales, fiscales o de auditoría interna.

**Alcance:** Aplica a todos los datos personales y registros de auditoría almacenados en `comercializadora` (PostgreSQL 16) y `comercializadora` (MongoDB 7), incluyendo la tabla `auditoria.cambios_clientes`, los archivos de bitácora exportados, las colecciones de auditoría de MongoDB y los respaldos históricos en cualquier soporte.

**Regla:**
1. Los plazos de retención de cada conjunto de datos se definen en el criterio aprobado (Actividad 5 de este laboratorio) y no pueden modificarse sin la aprobación del Propietario del dato y del área jurídica.
2. Al vencer el plazo de un conjunto de datos con información personal, el DBA **no ejecuta la eliminación por cuenta propia**: notifica al Propietario del dato, quien autoriza formalmente la disposición y elige entre las acciones definidas (anonimización, eliminación lógica, purga física o depuración criptográfica de respaldos).
3. La disposición de datos en la tabla de auditoría (`auditoria.cambios_clientes`) se realizará mediante **anonimización irreversible de los campos personales** (nombre, correo, teléfono, RFC) al cumplirse el plazo legal, preservando los metadatos del evento (momento, usuario, operación). Esto resuelve el conflicto entre la obligación de conservar la auditoría (valor probatorio) y el derecho de supresión (ARCO / LFPDPPP).
4. Los plazos de retención de datos con obligaciones normativas específicas (CFF, SAT) se etiquetan como "Plazo a confirmar con el área jurídica" hasta que el área legal emita resolución escrita.

**Responsable:**
- *Decide el plazo y la acción al vencer:* Propietario del dato + área jurídica.
- *Notifica el vencimiento y ejecuta la disposición autorizada:* DBA.
- *Acepta formalmente la disposición:* Propietario del dato (firma el acta).

**Excepciones:** Si existe un proceso legal, una investigación interna activa o un requerimiento de autoridad sobre los datos al momento de vencer el plazo, la disposición se suspende hasta la resolución del proceso. La suspensión debe quedar documentada con referencia al caso.

**Evidencia:**
- Criterio de conservación aprobado: `evidencias/05-conservacion.md`.
- Autorización escrita del Propietario del dato para cada evento de disposición.
- Registro de la disposición ejecutada (fecha, conjunto de datos, acción aplicada, nombre del DBA que ejecutó y firma del Propietario).
- Hoy **no existe** un proceso formal de disposición implementado en el entorno; los plazos de retención están definidos pero la operación de purga queda pendiente de implementación.

**Revisión:** Anual, o cuando el área jurídica emita nuevas resoluciones sobre plazos normativos aplicables.
