# Evidencia 07 — Cambios de privilegios: control compensatorio

## Evidencia de ejecución

```
admin> db.getSiblingDB("auditoria").instantaneas_privilegios.insertOne({
|   momento: new Date(),
|   tomada_por: db.runCommand({ connectionStatus: 1 }).authInfo.authenticatedUsers,
|   usuarios: db.getUsers().users.map(u => ({ user: u.user, db: u.db, roles: u.roles }))
| })
{
  acknowledged: true,
  insertedId: ObjectId('6b039ee3c9727ddaa647b18e')
}


comercializadora> db.grantRolesToUser("app_ventas", [{ role: "dbAdmin", db: "comercializadora" }])
{ ok: 1 }


admin> db.system.profile.countDocuments({ "command.grantRolesToUser": { $exists: true } })
0
admin> bitacora().filter(e => JSON.stringify(e).includes("grantRoles")).length
0


comercializadora> db.getSiblingDB("auditoria").instantaneas_privilegios.find({}, { _id: 0 }).sort({ momento: 1 })
[
  {
    momento: ISODate('2026-11-23T02:03:15.495Z'),
    tomada_por: [ { user: 'admin', db: 'admin' } ],
    usuarios: [
      { user: 'app_ventas', db: 'comercializadora', roles: [ { role: 'readWrite', db: 'comercializadora' } ] }
    ]
  },
  {
    momento: ISODate('2026-11-23T02:05:22.110Z'),
    tomada_por: [ { user: 'admin', db: 'admin' } ],
    usuarios: [
      { user: 'app_ventas', db: 'comercializadora', roles: [ { role: 'dbAdmin', db: 'comercializadora' }, { role: 'readWrite', db: 'comercializadora' } ] }
    ]
  }
]


comercializadora> db.revokeRolesFromUser("app_ventas", [{ role: "dbAdmin", db: "comercializadora" }])
{ ok: 1 }
```

## Análisis del Control Compensatorio

| Pregunta | ¿La instantánea responde? | Explicación |
|---|---|---|
| **¿Cambiaron los privilegios de app_ventas?** | Si | La comparación del arreglo de roles entre instantáneas consecutivas noos demuestra el cambio. |
| **¿Qué rol se agregó?** | Sí | Se muestra con claridad la generacion del rol `{ role: "dbAdmin", db: "comercializadora" }`. |
| **¿Quién lo agregó?** |No | Ya que las instantáneas solo muestran el estado de la base de datos |
| **¿Cuándo exactamente?** | No | Solo se puede saber que el cambio ocurrió en el intervalo temporal transcurrido entre las dos instantáneas. |

## Preguntas y Respuestas

### 1. ¿Por qué un cambio de privilegios es uno de los eventos auditables más importantes?
Porque representa una potencial escalación de privilegios. Ya que cuando a un usuario se le conceden roles adicionales, adquiere derechos para acceder a datos confidenciales, alterar esquemas, eliminar colecciones o desactivar controles de seguridad. Si no se audita, un usuario comprometido puede otorgarse permisos temporalmente para cometer un fraude y luego revocárselos sin dejar rastro en el motor.

### 2. ¿Con qué frecuencia tomarías instantáneas? ¿Qué factores influyen?
* Dependiendo del entorno, seria ejecutar instantáneas de forma automatizada cada 1 hora o al menos una vez al día cuando fueran horas pico, asi disparando alertas inmediatas ante cualquier diferencia detectada respecto a una línea base autorizada.
* **Factores que influyen:**
  - Frecuencia de cambios organizacionales.
  - Ventana de riesgo tolerable.
  - Costo computacional.

### 3. ¿Quién debería poder escribir en auditoria.instantaneas_privilegios?
Únicamente una cuenta de servicio automatizada de auditoría, con permisos estrictos de solo inserción, sin privilegios de actualización, eliminación ni lectura accesible para usuarios operativos o administradores cotidianos de la base comercial.

### 4. Redacta en tres líneas cómo comunicarías esta limitación a Dirección.
En MongoDB no existe una bitácora técnica de quién asigna roles ni la hora exacta del cambio. Asi que, implementamos instantáneas periódicas que detectan adiciones de permisos, pero no atribuyen al autor, esto para auditoría forense con valor legal se requiere MongoDB Enterprise o Atlas.