# Evidencia 10 — Respuesta a Dirección

Responde las cuatro preguntas de la sección 5 solo con la evidencia de este laboratorio:

### 1. ¿Quién cambió el RFC de María García en la Actividad 2? ¿Y en la Actividad 3?
* **En la Actividad 2:** **No hay evidencia con esta edición.**
  - *Motivo técnico:* El perfilador de base de datos se encontraba apagado (`was: 0`) y la colección `system.profile` no contenía documentos (`countDocuments() = 0`). MongoDB Community Edition no cuenta con auditoría nativa de operaciones CRUD ni registra sentencias de modificación de datos en la bitácora del servidor (`mongod.log`), por lo que no existe ningún registro técnico que permita atribuir la autoría de dicho cambio.
* **En la Actividad 3:** El usuario **`app_ventas`** (`app_ventas@comercializadora`):
```
{
    op: 'update',
    ns: 'comercializadora.clientes',
    command: {
      q: { _id: 3 },
      u: { '$set': { rfc: 'GAMA780912XYZ' } },
      multi: false,
      upsert: false
    }
}
```

### 2. ¿Cuándo y desde qué aplicación?
* **En la Actividad 2:** **No hay evidencia con esta edición.**
  - *Motivo técnico:* Al no registrarse la operación de modificación en ninguna bitácora, es imposible determinar el momento exacto en que ocurrió el cambio.
* **En la Actividad 3:** Ocurrió el **`2026-11-22T16:30:56.364Z`** (y registrado en la exportación de evidencias a las `2026-11-23T01:41:48.428Z`), ejecutado desde la aplicación identificada como **`app-ventas-web`**, originada desde la dirección IP de cliente `127.0.0.1`:
```
{
  docsExamined: 1,
  nModified: 1,
  millis: 0,
  ts: ISODate('2026-11-22T16:30:56.364Z'),
  client: '127.0.0.1',
  appName: 'app-ventas-web',
  user: 'app_ventas@comercializadora'
}
```

### 3. ¿Qué valor tenía antes?
* **Respuesta:** **No hay evidencia con esta edición.**
* **Explicación técnica:** El perfilador de MongoDB registra únicamente el comando entrante ejecutado por el cliente. MongoDB Community Edition no implementa disparadores en el motor ni cuenta con un mecanismo que capture y persista la imagen previa del documento.


### 4. ¿Cambió alguien los privilegios de app_ventas?
* **Respuesta:** **Sí cambiaron sus privilegios, pero no hay evidencia con esta edición sobre quién realizó el cambio ni el momento exacto.**
* **Explicación técnica:** A través del control compensatorio de instantáneas periódicas de privilegios, se constató que se añadió el rol `{ role: "dbAdmin", db: "comercializadora" }` al usuario `app_ventas`. Sin embargo, en MongoDB Community Edition ni el perfilador ni la bitácora del servidor registran la ejecución del comando administrativo, por lo que el autor material de la asignación y la marca de tiempo exacta de ejecución permanecen inatribuibles en esta edición.