# Evidencia 08 — Conservación: exportar antes de perder

## Evidencia de ejecución

```
comercializadora> db.getProfilingStatus()
{ was: 0, slowms: 100, sampleRate: 1, ok: 1 }

comercializadora> db.system.profile.countDocuments()
2
```

### Exportación y cálculo de integridad (SHA-256)

```powershell
PS C:\Users\HP\Documents\lab02-dba\unidad-03\lab-02> Get-FileHash evidencias\system-profile.json, evidencias\bitacora-mongod.log | Format-Table -AutoSize

Algorithm Hash                                                             Path
--------- ----                                                             ----
SHA256    8A92B97D8D64C3CB43CFD1EC250AF944ED3374FFA7F595800843AC2D229484AF C:\Users\HP\Documents\lab02-dba\unidad-03\lab-02\evidencias\system-profile.json
SHA256    2F65CE42473BDCA17CE92261D06230E3510869295E9692F1B7F85A8AE841F4EA C:\Users\HP\Documents\lab02-dba\unidad-03\lab-02\evidencias\bitacora-mongod.log
```

## Preguntas y Respuestas

### 1. Menciona tres formas en que la evidencia del perfilador o de la bitácora puede perderse sin que nadie la borre deliberadamente.
1. **Reinicio del servicio mongod.**
2. **Ciclo de sobrescritura de la capped collection.**
3. **Falta de persistencia en disco de la bitácora.**

### 2. ¿Por qué el tamaño de 1 MB de system.profile es un problema de conservación y no solo de espacio?
Porque funciona bajo una estructura de búfer circular. Porque en una base de datos transaccional, 1 MB puede llenarse en cuestión de segundos. Si esto ocurre, la evidencia desaparece de forma automática y silenciosa sin generar advertencias ni errores, rompiendo la cadena de custodia y la disponibilidad de los registros para auditoría.

### 3. ¿Por qué getLog sirve para interpretar pero no para conservar?
Porque es únicamente un comando de diagnóstico que consulta un búfer volátil en memoria RAM restringido estrictamente a los ultimos eventos. No ofrece persistencia histórica, no sobrevive a reinicios o fallas del proceso, y los eventos antiguos son rápidamente expulsados a medida que el motor genera nuevas líneas de log.