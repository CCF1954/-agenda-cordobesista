# La Agenda Cordobesista – datos automáticos sin servidor permanente

Este repositorio solo contiene código de actualización e información de competiciones y resultados públicos. No contiene archivos internos, credenciales, fotografías ni fuentes tipográficas del club. El diseño ya está instalado en LALIGA Maker.

## Preparación

1. Crear un repositorio público con la cuenta corporativa del club (por ejemplo `agenda-cordobesista-datos`), con rama principal `main`.
2. Descomprimir el ZIP y cargar todo el contenido, incluida la carpeta `.github`, manteniendo su estructura.
3. En Actions, abrir **Actualizar Agenda Cordobesista** y ejecutar **Run workflow** sin marcar `publicar`. Esta primera ejecución consulta las fuentes solo para comprobarlas; no modifica el JSON que se sirve al público. Antes de consultar automáticamente, confirmar la autorización y condiciones de uso de las tres fuentes.
4. Revisar el resumen de Actions y descargar el artefacto `auditoria-agenda-...`, que contiene `auditoria.json` y la instantánea propuesta. **No publicar si no se han verificado las 19 competiciones con las páginas oficiales.**
5. Tras validar las fuentes, ejecutar el workflow manualmente con `publicar` activado. El archivo `data/snapshot.json` conservará los últimos datos válidos: no inventa marcadores ni mezcla competiciones. La publicación inicial no admite cobertura incompleta.
6. Activar luego la actualización automática mediante Settings → Secrets and variables → Actions → Variables → New repository variable: nombre `AGENDA_AUTOMATICA`, valor `1`. Por defecto no se ejecutan consultas programadas.
7. Facilitar al responsable de la integración la URL pública del JSON para incorporar al script de Maker. La URL recomendada sigue este esquema (ejemplo, no una URL existente): `https://raw.githubusercontent.com/USUARIO/agenda-cordobesista-datos/main/data/snapshot.json`. Verificar desde la vista previa de Maker que devuelve JSON y permite CORS. No utilizar credenciales de GitHub en el código público.

## Actualización

El horario programado es en los minutos 17 y 47 de cada hora UTC. GitHub puede retrasar o descartar ejecuciones programadas por disponibilidad del servicio. No equivale a una actualización en directo.

El archivo de datos contiene la fecha de consulta de cada equipo y componente. Si falla una consulta, el servicio conserva la versión previa e indica el error. El frontend muestra el estado de cobertura y datos no actualizados. La programación exige una primera instantánea completa antes de permitir su publicación.

## Limitaciones y pruebas

El registro de identificadores se ha comprobado frente a las fuentes oficiales de la temporada 2026/27. El primer equipo tiene una instantánea real del 18/12/2026. **La conexión automatizada de RFEF y RFAF sigue pendiente de prueba con Chromium en el entorno de GitHub**. No se deben tratar las 19 conexiones como verificadas hasta que funcione el workflow y se comparen resultados/calendarios/clasificaciones reales con las fuentes. Se debe revisar la temporada cada campaña, respetar condiciones de uso y autorización de reutilización y no intentar sortear restricciones de acceso.

GitHub Actions utiliza runners estándar en repositorios públicos; comprobar las condiciones aplicables a la cuenta/organización. La cuenta y el repositorio deben ser aprobados por el club. No almacenar tokens ni datos confidenciales.

Referencias oficiales:
- https://docs.github.com/en/actions/concepts/billing-and-usage
- https://docs.github.com/en/actions/how-tos/troubleshoot-workflows
