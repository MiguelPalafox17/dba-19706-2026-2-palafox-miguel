# Informe Técnico — LAB-02: Trazabilidad en MongoDB Community

**Materia:** Gestión de Seguridad y Desempeño de Bases de Datos  
**Unidad:** III — Auditoría, trazabilidad y gobierno práctico de datos  
**Organización Evaluada:** Comercializadora Norte S.A. de C.V.  
**Motor:** MongoDB 7 Community Edition (`7.0.43`)  
**Despliegue:** Contenedor Docker `laboratorio_02` (`mongo:7 --auth`)  
**Autor:** Estudiante / DBA  

---

## 1. Despliegue, Edición y Limitación Técnica

El entorno de base de datos fue desplegado utilizando un contenedor Docker con la imagen oficial de MongoDB (`mongo:7`), iniciado con la bandera `--auth` para habilitar el control de acceso y autenticación obligatoria:
```powershell
docker run --name laboratorio_02 -p 27017:27017 -d mongo:7 --auth
```

Para verificar formalmente la edición del motor y las características habilitadas, se ejecutaron los siguientes diagnósticos administrativos en la sesión del DBA (`admin`):
- `db.version()`: Reportó la versión exacta `7.0.43`.
- `db.adminCommand({ buildInfo: 1 }).modules`: Devolvió un arreglo vacío `[]`. En distribuciones licenciadas de **MongoDB Enterprise**, este comando devuelve obligatoriamente `["enterprise"]`. La ausencia de este módulo confirma irrefutablemente que se está ejecutando **MongoDB Community Edition**.
- `db.serverCmdLineOpts().parsed`: Confirmó el estado de arranque:
  ```json
  { "net": { "bindIp": "*" }, "security": { "authorization": "enabled" } }
  ```

### Limitación Técnica Fundamental
**MongoDB Community Edition no incluye auditoría nativa de seguridad (*Native Auditing*).**
De acuerdo con la documentación oficial (REF-U3-04), la auditoría nativa de MongoDB Enterprise y Atlas permite registrar de forma estructurada e inmutable:
1. Cambios de esquema y metadatos (DDL: creación/borrado de colecciones e índices).
2. Eventos de administración de clústeres y réplicas.
3. Eventos de autenticación y autorización (asignación de roles y usuarios).
4. Operaciones CRUD a nivel de documento (`auditAuthorizationSuccess`).

En Community Edition, estos mecanismos están completamente ausentes. La plataforma únicamente ofrece el **Database Profiler** (diseñado originalmente para optimización de desempeño) y la **bitácora del servidor** (`mongod.log` / `getLog`).

---

## 2. Perfilador de Base de Datos (Database Profiler)

### Configuración
El perfilador se configuró sobre la base de datos de trabajo `comercializadora`:
- **Nivel 0:** Apagado (estado inicial verificado en la Actividad 2, donde el cambio de RFC no dejó registro alguno).
- **Nivel 2:** Registra todas las operaciones ejecutadas (`db.setProfilingLevel(2)`), capturado en la Actividad 3.
- **Nivel 1 con Filtro:** Registra selectivamente operaciones según una expresión de consulta (`db.setProfilingLevel(1, { filter: { op: { $in: ["insert", "update", "remove"] } } })`), capturado en la Actividad 4.

### Interpretación de Evidencias
Al activarse el nivel 2, el perfilador registró en la colección limitada `system.profile` las operaciones DML ejecutadas por la aplicación web (`appName: 'app-ventas-web'`, usuario `app_ventas@comercializadora`):
1. **Consulta (`query`):** Filtro `{ ciudad: 'Culiacán' }`, examinando 5 documentos y devolviendo 3 (`nreturned: 3`).
2. **Actualización (`update`):** Filtro `{ _id: 3 }` aplicando `$set: { rfc: 'GAMA780912XYZ' }`, modificando 1 documento (`nModified: 1`).
3. **Eliminación (`remove`):** Filtro `{ _id: 2 }`, eliminando 1 documento (`ndeleted: 1`).

### Costo y Brechas Forenses
- **Ausencia de Pre-imagen (*Before-Image*):** El perfilador registra la instrucción que el cliente envió, pero **no** registra el valor previo del dato modificado ni los campos del documento eliminado.
- **Sobrecarga y Saturación:** El nivel 2 registra todas las lecturas (`query`), lo cual genera degradación en rendimiento de CPU e I/O, y satura velozmente el búfer circular de 1 MB de `system.profile`, sobrescribiendo la evidencia.
- **Beneficio del Filtro:** El filtro aplicado en la Actividad 4 eliminó el registro de lecturas masivas, preservando por más tiempo las inserciones, modificaciones y borrados críticos.

## 3. Bitácora del Servidor (`mongod`)

### Destino de Registro
La configuración del contenedor no define `systemLog.destination: file` ni ruta en disco (`systemLog.path`). Por ende, el proceso escribe su bitácora estructurada en formato JSON a la **salida estándar (`stdout`/`stderr`)**, administrada por el demonio de Docker.

### Eventos de Acceso (Autenticación)
A través de `getLog: "global"` se verificaron los eventos de autenticación:
- **Acceso Exitoso:** Registrado con `msg: "Successfully authenticated"`, `id: 5286306` y `attr.result: 0`.
- **Acceso Fallido por Contraseña Incorrecta:** Registrado con `msg: "Failed to authenticate"`, `id: 5286307`, `attr.result: 18` y error `AuthenticationFailed: SCRAM authentication failed, storedKey mismatch`.
- **Acceso Fallido por Usuario Inexistente:** Registrado con `msg: "Failed to authenticate"`, `id: 5286307`, `attr.result: 11` y error `UserNotFound: Could not find user for db`.
- *Protección contra Enumeración:* Aunque internamente la bitácora registra la causa exacta, el cliente externo siempre recibe el error genérico `Authentication failed`, impidiendo que atacantes deduzcan nombres de usuario válidos.

### Correlación de Cambios de Configuración
En la Actividad 6, se registró el evento administrativo:
- `msg: "Profiler settings changed"` bajo el contexto de conexión `ctx: "conn9"`.
- Al buscar en la bitácora los eventos de dicha conexión, se localizó el evento previo `msg: "Successfully authenticated"` para `conn9`, demostrando que fue el usuario **`admin`** quien modificó la configuración del perfilador.
- **Condición de validez:** Esta correlación solo es válida dentro del **mismo ciclo de vida del proceso**, dado que los identificadores de conexión se reinician tras un reinicio de `mongod`.

## 4. Gestión de Privilegios: Control Compensatorio y sus Límites

### El Límite Crítico
Al ejecutar la instrucción administrativa:
```javascript
db.grantRolesToUser("app_ventas", [{ role: "dbAdmin", db: "comercializadora" }])
```
Se constató que:
- `db.system.profile.countDocuments({ "command.grantRolesToUser": { $exists: true } })` devolvió **0**.
- `bitacora().filter(e => JSON.stringify(e).includes("grantRoles")).length` devolvió **0**.

**Conclusión:** En MongoDB Community Edition, las modificaciones a privilegios y roles de usuarios no se registran en ninguna bitácora ni en el perfilador.

### Control Compensatorio Implementado
Se implementó un esquema de **instantáneas periódicas de privilegios** en la colección `auditoria.instantaneas_privilegios`.
Al comparar dos instantáneas consecutivas:
- **Responde:** Que los privilegios cambiaron y qué rol específico se otorgó (`dbAdmin`).
- **No responde:** **Quién** ejecutó la asignación de rol ni el **momento exacto** (solo se conoce el intervalo entre instantáneas).

> **Aviso de Cumplimiento:** Las instantáneas son un control compensatorio de detección de cambios de estado; bajo ninguna circunstancia equivalen a una bitácora forense de auditoría.

---

## 5. Conservación de Evidencias

Durante la práctica se evidenciaron riesgos graves para la integridad y persistencia de las pistas de trazabilidad:
1. **Volatilidad ante Reinicios:** Al reiniciar el servicio, el perfilador vuelve automáticamente a `level: 0` (apagado) y la memoria de `getLog` (limitada a los últimos 1024 eventos) se vacía por completo.
2. **Sobrescritura por Capped Collection:** `system.profile` posee por defecto 1 MB de capacidad fija. Al llenarse, descarta los registros antiguos de forma automática y silenciosa.
3. **Riesgo en Contenedores:** La falta de un volumen montado o configuración `systemLog.destination: file` con `logAppend: true` expone la bitácora a destrucción ante la recreación del contenedor.

### Preservación Efectuada
Se exportaron los archivos de evidencia y se sellaron mediante función hash criptográfica SHA-256 (almacenados en [hashes.sha256](file:///c:/Users/HP/Documents/lab02-dba/unidad-03/lab-02/evidencias/hashes.sha256)):
- `system-profile.json`: SHA-256 `8A92B97D8D64C3CB43CFD1EC250AF944ED3374FFA7F595800843AC2D229484AF`
- `bitacora-mongod.log`: SHA-256 `2F65CE42473BDCA17CE92261D06230E3510869295E9692F1B7F85A8AE841F4EA`

---

## 6. Comparación de Capacidades

| Evento Auditable | PostgreSQL (LAB-01) | MongoDB Community (LAB-02) | MongoDB Enterprise / Atlas |
|---|---|---|---|
| **Acceso exitoso** | Sí (`log_connections`) | Sí (en bitácora) | Documentado, no practicado |
| **Acceso fallido** | Sí (en bitácora) | Sí (en bitácora) | Documentado, no practicado |
| **Cambio de privilegios** | Sí (`log_statement='ddl'`) | **No** (Parcial vía instantáneas) | Documentado, no practicado |
| **Cambio de estructura** | Sí (`log_statement='ddl'`) | **No** | Documentado, no practicado |
| **Modificación de datos** | Sí (Triggers / pgaudit) | Sí (`system.profile`) | Documentado, no practicado |
| **Valor anterior del dato** | **Sí** (`OLD.*` en trigger) | **No** | **No** |
| **Lectura de datos sensibles**| Sí (`log_statement='all'`) | Sí (`system.profile` nivel 2) | Documentado, no practicado |
| **Cambio en config. registro**| Sí (recarga de parámetros) | Sí (`Profiler settings changed`)| Documentado, no practicado |

---

## 7. Recomendación Profesional para la Organización

Para **Comercializadora Norte S.A. de C.V.**, que requiere auditar con certeza legal cambios de privilegios y accesos a datos:

### Hechos Verificados
1. MongoDB Community Edition **no cuenta con auditoría nativa** y no registra en absoluto la ejecución de comandos de autorización como `grantRolesToUser`, `revokeRolesFromUser` ni cambios en usuarios.
2. El perfilador degrada el desempeño general del motor en nivel 2 y sobrescribe la evidencia en su capped collection de 1 MB.
3. Las instantáneas periódicas detectan discrepancias de roles pero son incapaces de atribuir autoría o dar certeza temporal exacta.

### Supuestos a Considerar
- Si la empresa está sujeta a normativas estrictas (p. ej., PCI-DSS por cobro con tarjetas en la tienda web, o regulaciones de datos personales como LFPDPPP/GDPR), la falta de atribución de cambios de privilegios constituye una no conformidad crítica.

### Recomendación Técnica
1. **Corto Plazo (Entorno Actual Community):** 
   - Automatizar un *job* desacoplado que capture instantáneas de `getUsers()` cada hora y las guarde en un almacenamiento externo de solo lectura, alertando inmediatamente ante cualquier desviación.
   - Retener y centralizar los logs del contenedor hacia un SIEM o syslog externo (p. ej. ElasticSearch/Loki) mediante un volumen montado con `logAppend: true`.
2. **Mediano / Largo Plazo (Producción Formal):**
   - Si la tienda en línea procesa información crítica y requiere no repudio en seguridad, **migrar a MongoDB Atlas (clúster M10+) o licenciar MongoDB Enterprise**. Esta es la única vía técnica soportada para contar con auditoría nativa certificable para cambios de privilegios y operaciones CRUD.

---

## 8. Preguntas de Reflexión

### 1. ¿Por qué el perfilador no debe presentarse como un mecanismo de auditoría de seguridad?
Porque fue concebido exclusivamente como una herramienta de diagnóstico y optimización de rendimiento. Ya que al estar implementado sobre una colección limitada de tamaño fijo, descarta y sobrescribe la evidencia histórica más antigua de forma silenciosa y automática en cuanto se llena. Adicionalmente, el perfilador no persiste su estado tras reinicios, no posee mecanismos criptográficos contra manipulación y puede ser vaciado (`drop()`) o deshabilitado por cualquier usuario con permisos sobre la base de datos.

### 2. ¿Por qué el perfilador sí aporta trazabilidad aunque no sea auditoría?
Porque en ventanas controladas de tiempo o con filtros operativos específicos, registra en formato estructurado información contextual indispensable para la reconstrucción de incidentes.

### 3. ¿Qué riesgo introduce el nivel 2 al registrar filtros de consultas que pueden contener datos personales?
Introduce una vulnerabilidad severa de exposición y filtración de datos personales y sensibles en texto claro. Ya que al perfilar indiscriminadamente todas las consultas, cualquier búsqueda que incluya contraseñas, tokens de autenticación, números telefónicos, direcciones, tarjetas o RFCs queda almacenada sin cifrar en `system.profile`, exponiendo dicha información a cualquier usuario con privilegios de lectura en la colección.

### 4. ¿Qué diferencia hay entre detectar un cambio y atribuirlo a alguien?
* **Detectar un cambio:** Implica constatar que el estado de los datos o de los permisos difiere entre dos instantes de tiempo (por ejemplo, comprobar mediante una instantánea que el usuario `app_ventas` ahora posee el rol `dbAdmin`, o que un RFC fue actualizado).
* **Atribuirlo a alguien:** Implica vincular de manera irrefutable, formal y no repudiable dicha acción a una identidad digital específica (usuario exacto, sesión, IP de origen y momento exacto de ejecución). En MongoDB Community, las instantáneas permiten detectar el cambio, pero es técnicamente imposible atribuir quién lo autorizó.

### 5. ¿Por qué reconocer una limitación técnica es parte del trabajo profesional del DBA?
Porque el trabajo del Administrador de Bases de Datos debe regirse por la honestidad técnica, el rigor forense y la mitigación real del riesgo institucional. Asumir falsamente que una edición posee capacidades de auditoría que no existen expone a la organización a fallos de cumplimiento legal catastróficos, multas regulatorias y desprotección ante incidentes de seguridad reales.