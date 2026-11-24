# Evidencia 04 — Reducir el volumen con un filtro

## Evidencia de ejecución

```
comercializadora> db.setProfilingLevel(0)
{ was: 2, slowms: 100, sampleRate: 1, ok: 1 }
comercializadora> db.system.profile.drop()
true
comercializadora> db.setProfilingLevel(1, { filter: { op: { $in: ["insert", "update", "remove"] } } })
{
  was: 0,
  slowms: 100,
  sampleRate: 1,
  note: 'When a filter expression is set, slowms and sampleRate are not used for profiling and slow-query log lines.',
  ok: 1
}
comercializadora> db.getProfilingStatus()
{
  was: 1,
  slowms: 100,
  sampleRate: 1,
  filter: { op: { '$in': [ 'insert', 'remove', 'update' ] } },
  note: 'When a filter expression is set, slowms and sampleRate are not used for profiling and slow-query log lines.',
  ok: 1
}


PS C:\Users\HP> docker exec -it laboratorio_02 mongosh "mongodb://app_ventas:Ventas_Practica_2026@127.0.0.1:27017/comercializadora?appName=app-ventas-web" --quiet --eval 'db.clientes.find({ _id: 1 }).toArray(); db.clientes.updateOne({ _id: 1 }, { $set: { telefono: "6670000000" } })'
{
  acknowledged: true,
  insertedId: null,
  matchedCount: 1,
  modifiedCount: 1,
  upsertedCount: 0
}


comercializadora> db.system.profile.find({}, { op: 1, ns: 1, user: 1, appName: 1, "command.q": 1, "command.u": 1, ts: 1 })
[
  {
    op: 'update',
    ns: 'comercializadora.clientes',
    command: { q: { _id: 1 }, u: { '$set': { telefono: 6670000000 } } },
    ts: ISODate('2026-11-23T01:49:49.278Z'),
    appName: 'app-ventas-web',
    user: 'app_ventas@comercializadora'
  }
]
```

## Preguntas y Respuestas

### 1. ¿Qué perdiste de evidencia al aplicar el filtro? ¿Qué ganaste?
* Se perdió el registro de todas las operaciones de solo lectura, y tambien comandos administrativos.
* **Qué se ganó:** Se redujo por mucho el volumen de operaciones escritas en la colección limitada de system.profile, disminuyendo el uso innecesario de recursos. Asi evitando que la colección se llene rápidamente y permita conservar la evidencia de modificaciones durante un periodo de tiempo mucho más prolongado.

### 2. ¿Qué filtro usarías si solo interesaran operaciones sobre la colección clientes?
Para restringir el perfilado exclusivamente a las operaciones sobre la colección `clientes`, se agrega el campo de espacio de nombres `ns`:
```javascript
db.setProfilingLevel(1, { 
  filter: { 
    ns: "comercializadora.clientes", 
    op: { $in: ["insert", "update", "remove"] } 
  } 
})
```
O si se desea registrar cualquier operación (incluyendo consultas) pero únicamente en esa colección:
```javascript
db.setProfilingLevel(1, { 
  filter: { 
    ns: "comercializadora.clientes" 
  } 
})
```