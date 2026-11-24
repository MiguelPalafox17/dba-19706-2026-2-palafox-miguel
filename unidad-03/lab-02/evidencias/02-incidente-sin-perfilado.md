# Evidencia 02 — El incidente sin perfilado

## Evidencia de ejecución

```
admin> db.getProfilingStatus()
{ was: 0, slowms: 100, sampleRate: 1, ok: 1 }


PS C:\Users\HP> docker exec laboratorio_02 mongosh "mongodb://app_ventas:Ventas_Practica_2026@127.0.0.1:27017/comercializadora?appName=app-ventas-web" --quiet --eval "db.clientes.updateOne({ _id: 3 }, { `$set: { rfc: 'GAMA780912XXX' } })"
{
  acknowledged: true,
  insertedId: null,
  matchedCount: 1,
  modifiedCount: 1,
  upsertedCount: 0
}


admin> db.system.profile.countDocuments()
0
admin> bitacora().filter(e => JSON.stringify(e).includes("GAMA780912XXX")).length
1
admin> bitacora().filter(e => JSON.stringify(e).includes("app-ventas-web")).map(e => ({ t: e.t, c: e.c, ctx: e.ctx, msg: e.msg }))
[
  {
    t: { '$date': '2026-11-22T16:14:53.591+00:00' },
    c: 'NETWORK',
    ctx: 'conn19',
    msg: 'client metadata'
  },
  {
    t: { '$date': '2026-11-22T16:14:53.591+00:00' },
    c: 'ACCESS',
    ctx: 'conn19',
    msg: 'Connection not authenticating'
  },
  {
    t: { '$date': '2026-11-22T16:20:44.912+00:00' },
    c: 'NETWORK',
    ctx: 'conn31',
    msg: 'client metadata'
  },
  {
    t: { '$date': '2026-11-22T16:20:44.912+00:00' },
    c: 'ACCESS',
    ctx: 'conn31',
    msg: 'Connection not authenticating'
  },
  {
    t: { '$date': '2026-11-22T16:20:44.924+00:00' },
    c: 'NETWORK',
    ctx: 'conn32',
    msg: 'client metadata'
  },
  {
    t: { '$date': '2026-11-22T16:20:44.949+00:00' },
    c: 'ACCESS',
    ctx: 'conn32',
    msg: 'Successfully authenticated'
  },
  {
    t: { '$date': '2026-11-22T16:26:31.789+00:00' },
    c: 'NETWORK',
    ctx: 'conn36',
    msg: 'client metadata'
  },
  {
    t: { '$date': '2026-11-22T16:26:31.789+00:00' },
    c: 'ACCESS',
    ctx: 'conn36',
    msg: 'Connection not authenticating'
  },
  {
    t: { '$date': '2026-11-22T16:26:31.799+00:00' },
    c: 'NETWORK',
    ctx: 'conn37',
    msg: 'client metadata'
  },
  {
    t: { '$date': '2026-11-22T16:26:31.821+00:00' },
    c: 'ACCESS',
    ctx: 'conn37',
    msg: 'Successfully authenticated'
  }
]
```

## Preguntas y Respuestas

### 1. ¿Puedes demostrar qué cambió? ¿Y quién se conectó a esa hora?
* No ya que en el momento de la modificación el perfilador estaba apagado (was: 0), por lo que db.system.profile.countDocuments() nos devolvió 0.
* Sí ya que en la bitácora del servidor, el componente NETWORK y ACCESS registra que la aplicación con app-ventas-web estableció conexión y se autenticó exitosamente, mediante el usuario app_ventas.

### 2. ¿Por qué mongosh abre varias conexiones (conn8, conn9, …) para una sola instrucción? ¿Cuál es la que se autentica?
* Porque el cliente mongosh implementa un Connection Pool y siguen la especificación SDAM (Server Discovery and Monitoring)
* Se autentican solamente las conexiones dedicadas a la sesión y al envío de comandos, mientras que las otras son únicamente de enlace inicial de metadatos no autenticadas.
