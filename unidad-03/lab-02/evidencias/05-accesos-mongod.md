# Evidencia 05 — Accesos en la bitácora de mongod

## Evidencia de ejecución

```
PS C:\Users\HP> docker exec -it laboratorio_02 mongosh "mongodb://app_ventas:incorrecta@127.0.0.1:27017/comercializadora" --quiet --eval 'db.clientes.countDocuments()'
MongoServerError: Authentication failed.

PS C:\Users\HP> docker exec -it laboratorio_02 mongosh "mongodb://usuario_inexistente:x@127.0.0.1:27017/comercial" --quiet --eval 'db.clientes.countDocuments()'
MongoServerError: Authentication failed.


comercializadora> bitacora()
|   .filter(e => e.c === "ACCESS" && e.msg === "Failed to authenticate")
|   .map(e => ({ t: e.t, id: e.id, ctx: e.ctx, user: e.attr.user, client: e.attr.client, error: e.attr.error, result: e.attr.result, app: e.attr.doc.application.name }))
|
[
  {
    t: { '$date': '2026-11-23T01:53:05.864+00:00' },
    id: 5286307,
    ctx: 'conn44',
    user: 'app_ventas',
    client: '127.0.0.1:55274',
    error: 'AuthenticationFailed: SCRAM authentication failed, storedKey mismatch',
    result: 18,
    app: 'mongosh 2.10.0'
  },
  {
    t: { '$date': '2026-11-23T01:54:04.832+00:00' },
    id: 5286307,
    ctx: 'conn46',
    user: 'usuario_inexistente',
    client: '127.0.0.1:55248',
    error: 'UserNotFound: Could not find user "usuario_inexistente" for db "comercial"',
    result: 11,
    app: 'mongosh 2.10.0'
  }
]
```

## Preguntas y Respuestas

### 1. ¿Qué campo distingue un acceso fallido de uno exitoso?
* **El mensaje principal (`msg`):**
  - Acceso fallido: `msg: "Failed to authenticate"`.
  - Acceso exitoso: `msg: "Successfully authenticated"`.
* **El identificador numérico de mensaje (`id`):**
  - Fallido: `id: 5286307`.
  - Exitoso: `id: 5286306`.
* **El código de resultado (`attr.result`):**
  - Fallido: código distinto de cero (`result: 18` para fallo de contraseña SCRAM o `result: 11` para usuario no encontrado).
  - Exitoso: `result: 0`.

### 2. ¿Qué diferencia hay entre el error de contraseña incorrecta y el de usuario inexistente? ¿Por qué el cliente recibe el mismo mensaje en ambos casos?
* **Diferencia técnica interna en la bitácora:**
  - *Contraseña incorrecta:* Se registra `attr.error: 'AuthenticationFailed: SCRAM authentication failed, storedKey mismatch'` con `result: 18`. El servidor encuentra al usuario en el catálogo pero detecta una discrepancia en las claves criptográficas derivadas de la contraseña.
  - *Usuario inexistente:* Se registra `attr.error: 'UserNotFound: Could not find user "usuario_inexistente" for db "comercial"'` con `result: 11`. El servidor no localiza la cuenta en la colección de usuarios de la base dada.
* **Por qué el cliente recibe el mismo mensaje (`MongoServerError: Authentication failed`):**
  Es una práctica fundamental de seguridad defensiva para evitar la **enumeración de usuarios** (*User Enumeration*). Si el motor devolviera al cliente mensajes diferenciados ("usuario no existe" vs "contraseña incorrecta"), un atacante podría enviar peticiones para descubrir qué nombres de usuario existen válidamente en el sistema y concentrar ataques de fuerza bruta solo contra cuentas reales.

### 3. ¿Por qué el nombre de la aplicación del intento fallido es mongosh 2.10.0 y no app-ventas-web?
Porque en los comandos de prueba de fallo ejecutados:
```powershell
docker exec -it laboratorio_02 mongosh "mongodb://app_ventas:incorrecta@127.0.0.1:27017/comercializadora" --quiet --eval 'db.clientes.countDocuments()'
```
no se incluyó el parámetro opcional `?appName=app-ventas-web` en la cadena de conexión. Al no definir un nombre explícito de aplicación en el URI de conexión, el cliente y su driver asignan automáticamente por omisión el identificador y versión del binario en ejecución: `mongosh 2.10.0`.
