# Evidencia 06 — Correlacionar un cambio de configuración con su autor

## Evidencia de ejecución

```
comercializadora> bitacora()
|   .filter(e => e.msg === "Profiler settings changed")
|   .map(e => ({ t: e.t, ctx: e.ctx, msg: e.msg, attr: e.attr }))
|
[
  {
    t: { '$date': '2026-11-23T01:41:19.284+00:00' },
    ctx: 'conn9',
    msg: 'Profiler settings changed',
    attr: {
      from: { level: 0, slowms: 100, sampleRate: 1 },
      to: { level: 2, slowms: 100, sampleRate: 1 },
      db: 'comercializadora'
    }
  },
  {
    t: { '$date': '2026-11-23T01:47:37.595+00:00' },
    ctx: 'conn9',
    msg: 'Profiler settings changed',
    attr: {
      from: { level: 2, slowms: 100, sampleRate: 1 },
      to: { level: 0, slowms: 100, sampleRate: 1 },
      db: 'comercializadora'
    }
  },
  {
    t: { '$date': '2026-11-23T01:47:58.653+00:00' },
    ctx: 'conn9',
    msg: 'Profiler settings changed',
    attr: {
      from: { level: 0, slowms: 100, sampleRate: 1 },
      to: {
        level: 1,
        slowms: 100,
        sampleRate: 1,
        filter: { op: { '$in': [ 'insert', 'remove', 'update' ] } }
      },
      db: 'comercializadora'
    }
  }
]


comercializadora> bitacora()
|   .filter(e => e.ctx === "conn9" && e.msg === "Successfully authenticated")
|   .map(e => ({ t: e.t, ctx: e.ctx, user: e.attr.user, db: e.attr.db, client: e.attr.client }))
|
[
  {
    t: { '$date': '2026-11-23T01:36:38.241+00:00' },
    ctx: 'conn9',
    user: 'admin',
    db: 'admin',
    client: '127.0.0.1:58092'
  }
]
```

## Preguntas y Respuestas

### 1. ¿Qué usuario cambió la configuración del perfilador? ¿Qué dos eventos lo demuestran?
* El usuario `admin`.
* Los dos eventos que lo demuestran:
  1. El evento del cambio de configuración del perfilador: Registrado con mensaje `msg: 'Profiler settings changed'`, donde se detalla el cambio (`from: { level: 0 }` a `to: { level: 2 }` a las `2026-11-23T01:41:19.284Z`, y posteriormente el filtro a las `01:47:58.653Z`), el cual reporta el contexto de conexión `ctx: 'conn9'`.
  2. El evento de autenticación exitosa de esa misma conexión: La búsqueda en la bitácora para `ctx: 'conn9'` y `msg: 'Successfully authenticated'` muestra que a las `2026-11-23T01:36:38.241Z` la conexión `conn9` fue autenticada por el usuario `admin` en `db: 'admin'` desde la dirección de cliente `127.0.0.1:58092`.

### 2. ¿Qué condición debe cumplirse para que esta correlación sea válida? (Piensa en qué pasa si el servidor se reinicia y los números de conexión vuelven a empezar.)
Debe cumplirse indispensablemente que ambos eventos pertenezcan a la misma ejecución ininterrumpida del servidor, sin reinicios del servicio entre ellos. Los números de conexión  son secuenciales y se reinician en 1 cada vez que arranca el proceso del servidor. Si el servidor se hubiese reiniciado entre la autenticación y el cambio de perfilador, el identificador `conn9` habría sido reasignado a una conexión completamente distinta, generando una falsa atribución.

### 3. ¿Por qué es relevante que quede registrado un cambio de configuración del propio mecanismo de registro?
Porque garantiza el principio de integridad y no repudio contra manipulación malicios.
