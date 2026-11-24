# Evidencia 03 — Activar el perfilador y registrar operaciones

## Evidencia de ejecución

```
admin> use comercializadora
switched to db comercializadora
comercializadora> db.setProfilingLevel(2)
{ was: 0, slowms: 100, sampleRate: 1, ok: 1 }
comercializadora> db.getProfilingStatus()
{ was: 2, slowms: 100, sampleRate: 1, ok: 1 }


PS C:\Users\HP> docker exec -it laboratorio_02 mongosh "mongodb://app_ventas:Ventas_Practica_2026@127.0.0.1:27017/comercializadora?appName=app-ventas-web" --quiet --eval "db.clientes.find({ ciudad: 'Culiacán' }, { nombre: 1, ciudad: 1 }).toArray(); db.clientes.updateOne({ _id: 3 }, { `$set: { rfc: 'GAMA780912XYZ' } }); db.clientes.deleteOne({ _id: 2 });"
{ acknowledged: true, deletedCount: 1 }


comercializadora> db.system.profile.find( { ns: "comercializadora.clientes" }, { op: 1, ns: 1, command: 1, user: 1, client: 1, appName: 1, ts: 1, millis: 1, nreturned: 1, docsExamined: 1, nModified: 1, ndeleted: 1 } ).sort({ ts: 1 })
[
  {
    op: 'query',
    ns: 'comercializadora.clientes',
    command: {
      find: 'clientes',
      filter: { ciudad: 'Culiacán' },
      projection: { nombre: 1, ciudad: 1 },
      lsid: { id: UUID('c0c9a775-ec3a-4636-b600-3e17a8a2864f') },
      '$db': 'comercializadora'
    },
    docsExamined: 5,
    nreturned: 3,
    millis: 1,
    ts: ISODate('2026-11-22T16:30:56.357Z'),
    client: '127.0.0.1',
    appName: 'app-ventas-web',
    user: 'app_ventas@comercializadora'
  },
  {
    op: 'update',
    ns: 'comercializadora.clientes',
    command: {
      q: { _id: 3 },
      u: { '$set': { rfc: 'GAMA780912XYZ' } },
      multi: false,
      upsert: false
    },
    docsExamined: 1,
    nModified: 1,
    millis: 0,
    ts: ISODate('2026-11-22T16:30:56.364Z'),
    client: '127.0.0.1',
    appName: 'app-ventas-web',
    user: 'app_ventas@comercializadora'
  },
  {
    op: 'remove',
    ns: 'comercializadora.clientes',
    command: { q: { _id: 2 }, limit: 1 },
    docsExamined: 1,
    ndeleted: 1,
    millis: 0,
    ts: ISODate('2026-11-22T16:30:56.377Z'),
    client: '127.0.0.1',
    appName: 'app-ventas-web',
    user: 'app_ventas@comercializadora'
  }
]
```

## 9.1 Interpretar los documentos

| # | op | Usuario | Cliente | Aplicación | Momento | Qué hizo | Documentos afectados |
|---|---|---|---|---|---|---|---|
| **1** | `query` | `app_ventas@comercializadora` | `127.0.0.1` | `app-ventas-web` | `2026-11-22T16:30:56.357Z` | Consultó clientes con filtro `{ ciudad: 'Culiacán' }`, proyectando `nombre` y `ciudad`. | Devueltos: 3 (`nreturned: 3`), examinados: 5 (`docsExamined: 5`) |
| **2** | `update` | `app_ventas@comercializadora` | `127.0.0.1` | `app-ventas-web` | `2026-11-22T16:30:56.364Z` | Actualizó el RFC de María García (`_id: 3`) aplicando `$set: { rfc: 'GAMA780912XYZ' }`. | Modificados: 1 (`nModified: 1`), examinados: 1 (`docsExamined: 1`) |
| **3** | `remove` | `app_ventas@comercializadora` | `127.0.0.1` | `app-ventas-web` | `2026-11-22T16:30:56.377Z` | Eliminó el cliente con `_id: 2` (Carlos Pérez). | Eliminados: 1 (`ndeleted: 1`), examinados: 1 (`docsExamined: 1`) |


## Preguntas y Respuestas

### 1. ¿Puedes saber cuál era el RFC antes del cambio con la información de system.profile?
No ya que system.profile registra únicamente la operación enviada por el cliente, pero no almacena una registro previo del documento. Solo se conoce el nuevo valor asignado y el identificador afectado, pero no el dato previo.

### 2. ¿Puedes saber qué datos tenía el documento eliminado?
No ya que el perfilador almacena la operación remove y los filtros de busqueda utilizados, mostrando que se eliminó 1 documento, pero no registra los datos ni los valores de los campos que contenía el documento antes de ser borrado.

### 3. A diferencia de log_statement = 'mod' en PostgreSQL, el nivel 2 sí registró la consulta. ¿Qué ventaja y qué riesgo tiene eso?
* **Ventaja:** Permite trazabilidad sobre el acceso y lectura de información confidencia. Haciendo posible saber qué usuarios o aplicaciones consultaron información sensible y bajo qué criterios de búsqueda.
* **Riesgos:** 
  1. *Exposición de datos sensibles en el log:* Los filtros de consultas pueden incluir datos personales o confidenciales que quedan grabados en texto claro en system.profile.
  2. *Impacto severo en desempeño y almacenamiento:* Al registrar cada operación de lectura, la colección limitada de 1 MB se llena y sobrescribe en cuestión de segundos en un ambiente transaccional.

### 4. ¿Por qué el campo user incluye @comercial?
Porque en MongoDB los usuarios no son entidades globales, sino que están definidos dentro de una base de datos de autenticación específica.
