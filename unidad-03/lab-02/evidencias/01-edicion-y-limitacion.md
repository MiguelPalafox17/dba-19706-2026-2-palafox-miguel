# Evidencia 01 — Edición y limitación de MongoDB

## Evidencia de ejecución

```
comercializadora> use admin
switched to db admin
admin> db.version()
7.0.43
admin> db.adminCommand({ buildInfo: 1 }).modules
[]
admin> db.serverCmdLineOpts().parsed
{ net: { bindIp: '*' }, security: { authorization: 'enabled' } }
admin>
```

## Preguntas y Respuestas

### 1. ¿Qué edición de MongoDB estás usando? ¿Qué evidencia lo demuestra?
* La Edición de MongoDB Community Edition versión 7.0.43.
* Evidencia: 
  - La ejecución de db.adminCommand({ buildInfo: 1 }).modules, regresa un arreglo vacío []. En la edición Enterprise este arreglo incluye la cadena "enterprise".
  - El comando db.version() confirma la versión exacta: 7.0.43.

### 2. ¿A dónde escribe tu servidor su bitácora? ¿Cómo lo sabes?
* **Destino:** Escribe a la salida estándar (`stdout` / `stderr`) del proceso del contenedor de Docker.
* **Cómo se sabe:** Al consultar con db.serverCmdLineOpts().parsed, la configuración de arranque nos muestra únicamente:
  ```json
  { "net": { "bindIp": "*" }, "security": { "authorization": "enabled" } }
  ```
  No existe la directiva `systemLog.destination: file` ni se especificó `systemLog.path` (ni la opción de arranque `--logpath`). De acuerdo con la documentación de MongoDB (REF-U3-21) y el estándar de contenedores Docker (`mongo:7`), ante la ausencia de un archivo de bitácora configurado, los mensajes del servidor se emiten a la salida estándar del proceso.

### 3. Según REF-U3-04, ¿qué cuatro categorías de eventos registraría la auditoría nativa?
De acuerdo con la documentación oficial de MongoDB (REF-U3-04), la auditoría nativa disponible en MongoDB Enterprise y Atlas registra:
1. Los cambios de esquema (DDL): Creación, modificación y eliminación de bases de datos, colecciones e índices.
2. Los eventos de administración de clúster: Acciones y cambios en conjuntos de réplicas y clústeres fragmentados.
3. La autenticación y autorización: Intentos de inicio de sesión (exitosos y fallidos), cierres de sesión y administración de usuarios y roles.
4. Las operaciones CRUD: Operaciones de lectura y modificación de datos (`insert`, `update`, `delete`, `find`).

### 4. ¿Qué tendría que evaluar una organización antes de licenciar Enterprise o migrar a Atlas solo para obtener auditoría?
Una organización debe considerar los siguientes aspectos:
* Cumplimiento legal y normativo: Verificar si las normativas obligatorias exigen pistas de auditoría nativas e inmutables con valor probatorio legal.
* Costo económico: Comparar el costo de licencias Enterprise o la suscripción a MongoDB frente al presupuesto disponible y el valor de los activos de información.
* Viabilidad de controles compensatorios: Analizar si los mecanismos alternativos mitigan el riesgo de manera aceptable.
* Impacto en infraestructura y rendimiento: Analizar si la organización puede migrar a la nube (Atlas) o si debe mantener centros de datos locales.