// LAB-02 — Trazabilidad en MongoDB Community
// Scripts y comandos auxiliares para mongosh

// Función auxiliar para leer y parsear la bitácora del servidor desde memoria (getLog)
function bitacora() {
  return db.adminCommand({ getLog: "global" }).log.map(l => JSON.parse(l));
}

// Actividad 1: Verificación de versión, módulos y configuración de arranque
// use admin
db.version();
db.adminCommand({ buildInfo: 1 }).modules;
db.serverCmdLineOpts().parsed;

// Actividad 2: Consulta del estado del perfilador e inspección de bitácora
db.getProfilingStatus();
db.system.profile.countDocuments();
bitacora().filter(e => JSON.stringify(e).includes("app-ventas-web")).map(e => ({ t: e.t, c: e.c, ctx: e.ctx, msg: e.msg }));

// Actividad 3: Activación del perfilador en nivel 2 y consulta de operaciones CRUD
// use comercializadora
db.setProfilingLevel(2);
db.getProfilingStatus();
db.system.profile.find(
  { ns: "comercializadora.clientes" },
  { op: 1, ns: 1, command: 1, user: 1, client: 1, appName: 1, ts: 1, millis: 1, nreturned: 1, docsExamined: 1, nModified: 1, ndeleted: 1 }
).sort({ ts: 1 });

// Actividad 4: Perfilado con filtro de operaciones de modificación (insert, update, remove)
db.setProfilingLevel(0);
db.system.profile.drop();
db.setProfilingLevel(1, { filter: { op: { $in: ["insert", "update", "remove"] } } });
db.getProfilingStatus();
db.system.profile.find({}, { op: 1, ns: 1, user: 1, appName: 1, "command.q": 1, "command.u": 1, ts: 1 });

// Actividad 5: Filtrado de eventos de acceso en bitácora (exitosos y fallidos)
bitacora()
  .filter(e => e.c === "ACCESS" && e.msg === "Failed to authenticate")
  .map(e => ({ t: e.t, id: e.id, ctx: e.ctx, user: e.attr.user, client: e.attr.client, error: e.attr.error, result: e.attr.result, app: e.attr.doc?.application?.name }));

bitacora()
  .filter(e => e.msg === "Successfully authenticated" && e.attr.user === "app_ventas")
  .slice(-1)
  .map(e => ({ t: e.t, id: e.id, ctx: e.ctx, client: e.attr.client, result: e.attr.result, app: e.attr.doc?.application?.name }));

// Actividad 6: Correlación de cambios de configuración del perfilador con su autor
bitacora()
  .filter(e => e.msg === "Profiler settings changed")
  .map(e => ({ t: e.t, ctx: e.ctx, msg: e.msg, attr: e.attr }));

// Sustituir conn9 por el identificador de conexión observado
bitacora()
  .filter(e => e.ctx === "conn9" && e.msg === "Successfully authenticated")
  .map(e => ({ t: e.t, ctx: e.ctx, user: e.attr.user, db: e.attr.db, client: e.attr.client }));

// Actividad 7: Control compensatorio — Instantáneas de privilegios
db.getSiblingDB("auditoria").instantaneas_privilegios.insertOne({
  momento: new Date(),
  tomada_por: db.runCommand({ connectionStatus: 1 }).authInfo.authenticatedUsers,
  usuarios: db.getUsers().users.map(u => ({ user: u.user, db: u.db, roles: u.roles }))
});

// Prueba de asignación y verificación de ausencia en bitácora/perfilador
db.grantRolesToUser("app_ventas", [{ role: "dbAdmin", db: "comercializadora" }]);
db.system.profile.countDocuments({ "command.grantRolesToUser": { $exists: true } });
bitacora().filter(e => JSON.stringify(e).includes("grantRoles")).length;

// Comparación de instantáneas
db.getSiblingDB("auditoria").instantaneas_privilegios.find({}, { _id: 0 }).sort({ momento: 1 });

// Reversión
db.revokeRolesFromUser("app_ventas", [{ role: "dbAdmin", db: "comercializadora" }]);
db.setProfilingLevel(1, { filter: { op: { $in: ["insert", "update", "remove"] } } });
