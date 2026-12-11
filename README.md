# Trail

[![CI](https://github.com/jibsanwhite/trail/actions/workflows/ci.yml/badge.svg)](https://github.com/jibsanwhite/trail/actions/workflows/ci.yml)

**Mapas de proyecto en un JSON legible.** Cada casilla es una tarea, una idea o
un repositorio; cada flecha, una dependencia real. Trail responde una sola
pregunta y la responde rápido: *¿qué puedo hacer ahora y qué me está frenando?*

Sin cuentas, sin servidor obligatorio, sin base de datos y sin instalar nada.
Los datos son archivos que puedes abrir con un editor de texto hoy y dentro de
diez años. Local-first, offline-first, HTML y JavaScript sin marco.

- **Seis vistas:** Hoy, Pizarra, Tabla, Kanban, Guía y Procesos.
- **Análisis determinista:** el mismo mapa da siempre el mismo resultado, sin IA.
- **Procesos del negocio** (SOP) junto al proyecto, con fases y comprobaciones de calidad.
- **Servidor MCP** incluido: cualquier IA puede leer y escribir el tablero, con auditoría.
- **Papelera e historial por casilla**, para deshacer sin depender de Git.

Sitio de demostración: **https://trail-liart-three.vercel.app** (abre el tablero
de ejemplo, sin instalar nada).

## En 30 segundos

```bash
node server.mjs               # servidor MCP por stdio (lo lanza el cliente)
npm test                      # 145 pruebas, sin dependencias
# o abre index.html en el navegador: no necesita servidor
```

No hace falta `npm install`: el proyecto no tiene dependencias.

## Para quién es

Para quien **ejecuta**, no para quien planifica: quien lleva un negocio pequeño,
coordina un equipo de tres personas o sostiene veinte frentes abiertos a la vez.
Se abre por la mañana, se mira qué está listo y qué está bloqueado, y se cierra.

No es un clon de Notion ni un Jira. No hay usuarios, permisos, roles ni
sincronización en tiempo real. Si necesitas eso, hay herramientas mejores; Trail
hace lo contrario a propósito.

## Las vistas

| Vista | Para qué sirve |
|---|---|
| **Hoy** | La vista por defecto: en curso, puedes empezar y bloqueado —con el nombre de la casilla que lo frena—, más captura rápida de una línea. |
| **Pizarra** | El mapa completo: mover, redimensionar, conectar, zoom. |
| **Tabla** | Todas las casillas en filas, para revisar de un vistazo. |
| **Kanban** | Cuatro columnas fijas (idea, en curso, bloqueado, hecho) con botones para mover una casilla sin abrirla. |
| **Guía** | Esta documentación, dentro de la propia herramienta. |
| **Procesos** | Los procedimientos del negocio, con fases y criterios de calidad. |

Atajos (cuando no estás escribiendo en un campo): `n` nueva casilla, `/` buscar,
`1`–`6` cambiar de vista, `Mayús+P` papelera, `?` recordar la lista.

## Formato `trail/1`

Cada tablero es un archivo `boards/<clave>.json`:

```json
{
  "format": "trail/1",
  "key": "ejemplo",
  "title": "Proyecto de ejemplo",
  "nodes": [
    { "id": "p01", "type": "task", "status": "en-curso", "progress": 40,
      "title": "Preparar la bodega", "notes": "...", "owner": "",
      "links": [], "x": 0, "y": 0,
      "steps": [{ "text": "Contar existencias", "done": false }] }
  ],
  "edges": [
    { "id": "e01", "from": "p23", "to": "p01", "label": "depende de" }
  ]
}
```

- `type` dice **qué es**: `idea`, `task` o `repo`.
- `status` dice **en qué punto está**: `idea`, `en-curso`, `bloqueado` o `hecho`.
- `progress` es 0–100, o `null` cuando no hay dato.
- `steps` son los subpasos de esa casilla; `check: true` marca una **comprobación
  de calidad** (si queda pendiente al cerrar, la herramienta avisa, no bloquea).
- `proc` enlaza la casilla con el **proceso** del que sale su ejecución
  (`{"key": "publicar-version", "updated": "2026-12-08"}`). La casilla sigue siendo
  la ejecución; el proceso, el estándar.
- `trash` guarda lo borrado con su fecha, para poder recuperarlo.
- `w` y `h` (opcionales) son el tamaño en la pizarra; por defecto, 232×134.
- Una arista `from` → `to` significa **«`from` depende de `to`»**.

Límites: 800 casillas y 2000 dependencias por mapa; 400 KB por archivo. El
esquema completo y las reglas de validación están en [`AI.md`](AI.md).

## Procesos del negocio

Un proceso es un procedimiento que se repite —recepción de un pedido, revisión
de un equipo, publicación de una versión— y vive aparte de las tareas, en
`processes/<clave>.json`:

```json
{
  "format": "trail/proceso/2",
  "key": "publicar-version",
  "title": "Publicar una versión",
  "input": "Cambios revisados y pruebas en verde",
  "output": "Versión etiquetada y desplegada",
  "every": "semanal",
  "requires": ["Repositorio con permisos de publicación"],
  "phases": [
    { "name": "Verificación", "steps": [{ "text": "Ejecutar las pruebas", "check": true }] },
    { "name": "Publicación", "steps": [{ "text": "Etiquetar y desplegar", "check": true }] }
  ]
}
```

Los procesos **no tienen estado propio**: no se «completan», no tienen avance.
Al aplicarlos a una casilla se copian sus pasos en orden y se guarda el vínculo;
marcar un subpaso mueve la casilla, nunca el proceso. La ventana de la casilla
ofrece **Actualizar desde el proceso**, que trae los pasos nuevos sin duplicar
ni tocar los marcados.

El formato no está hecho a la medida de un negocio: `tests/procesos-mundo.test.mjs`
valida **40 procedimientos reales de 40 sectores** (hostelería, salud,
transporte, logística, obra, educación, software…) y falla si alguno deja de
encajar.

## La web

Abrir `index.html` directamente (funciona desde `file://`) o publicarla en
cualquier hosting estático. Permite crear, editar, duplicar y eliminar casillas,
arrastrar, redimensionar, conectar, deshacer/rehacer y cambiar de vista.

- **Hoy** abre la herramienta: tres bloques calculados con las conexiones del
  propio tablero, y una barra para anotar una casilla en una línea.
- **Menú de casilla.** Pulsación larga, los tres puntos de la cabecera o clic
  derecho: estado rápido, editar, conectar, abrir dependientes, duplicar y
  eliminar.
- **Papelera.** Borrar no destruye: la casilla se guarda con sus conexiones y su
  fecha. Una conexión solo vuelve si sus dos extremos existen.
- **Historial por casilla.** Cada edición guarda cómo estaba antes; se restaura
  desde el bloque Historial de su ventana. Papelera e historial viven en el
  navegador, así que el JSON del tablero sigue siendo pequeño y portable.
- **Flechas firmes.** La geometría usa el tamaño real de cada casilla y ancla la
  línea a su borde: al mover, al redimensionar y al cambiar el tamaño de la
  ventana, las conexiones siguen pegadas.
- **Ventana de dependientes.** `focus.html?board=<clave>&node=<id>` dibuja la
  casilla, lo que depende de ella y el **camino al futuro** (prerrequisitos en
  orden, desbloqueos, ruta crítica y siguiente paso).

Los cambios se guardan en el navegador (localStorage). Para devolverlos al
repositorio: **Exportar → Descargar JSON del tablero** y reemplazar el
`boards/<clave>.json` correspondiente.

## La guía

La pestaña **Guía** muestra `guide.md` dentro de la propia herramienta, con
índice y las novedades de la versión que declara `config.json`. Las pruebas
`tests/guia.test.mjs` comprueban que toda herramienta MCP y toda vista estén
documentadas: si se añade una función sin explicarla, `npm test` falla. Así la
guía no se queda atrás.

## Análisis determinista

`analyze.js` es un módulo puro (UMD: navegador y Node) que, dado un mapa,
calcula siempre lo mismo, sin IA:

- **Avance** del mapa y porcentaje de casillas hechas.
- **Bloqueadas**: marcadas como bloqueadas o que dependen de una bloqueada.
- **En espera**: con dependencias sin terminar.
- **Listas**: sin bloqueos y con todas sus dependencias hechas.
- **Próximo paso**: la casilla lista de la que más dependen las demás.
- **Huérfanas**, **ciclos** de dependencia y **problemas** (ids duplicados,
  dependencias rotas, valores inválidos).

La web lo muestra en la barra lateral; el servidor MCP lo expone como herramienta.

## Servidor MCP

La lógica vive en `mcp-core.mjs`: herramientas, validación, auditoría y modo de
solo lectura. Encima hay **dos transportes** con las mismas diez herramientas, así
que no existen dos versiones de las reglas.

**Por stdio** (`server.mjs`, el caso normal). El cliente lo lanza en local; no abre
puertos y no hay autenticación porque no hay red:

```json
{ "mcpServers": { "trail": { "command": "node", "args": ["/ruta/al/repo/server.mjs"] } } }
```

**Por HTTP** (`http.mjs`), para clientes que no pueden lanzar un proceso local.
Exige token desde el primer arranque y escucha solo en loopback:

```bash
TRAIL_MCP_TOKEN="un-token-largo-y-único" TRAIL_MCP_PORT=8792 node http.mjs
# GET /healthz sin token → {ok, readonly, version}
# POST /mcp con Authorization: Bearer <token>
```

Sin token de al menos 16 caracteres no abre el puerto. `TRAIL_MCP_READONLY=1`
funciona en los dos transportes.

### Perfiles: pagar menos contexto

Cada definición de herramienta viaja al modelo en **cada turno**, así que una
lista larga encarece toda la conversación. Con las diez, el listado ocupa unos
1 000 tokens; recortado a consulta, unos 450.

| Variable | Efecto |
|---|---|
| `TRAIL_MCP_PROFILE=readonly` | Publica solo lectura: `listar_mapas`, `leer_mapa`, `analizar_mapa`, `proyectar_camino`, `historial_auditoria`, `exportar_mapa`. Las demás se rechazan al llamarlas. |
| `TRAIL_MCP_TOOLS=leer_mapa,analizar_mapa` | Lista exacta, separada por comas. |
| `TRAIL_MCP_READONLY=1` | Bloquea escrituras en tiempo de llamada, pero sigue publicando todas. Úsalo con `PROFILE=readonly`, no en su lugar. |

```json
{ "mcpServers": { "trail-lectura": {
  "command": "node", "args": ["/ruta/al/repo/server.mjs"],
  "env": { "TRAIL_MCP_PROFILE": "readonly" } } } }
```

| Herramienta | Qué hace |
|---|---|
| `listar_mapas` | Lista los tableros en `boards/`. |
| `leer_mapa` | Lee un mapa completo por su clave. |
| `crear_mapa` | Crea un mapa vacío. |
| `crear_actualizar_casilla` | Crea o actualiza una casilla (por `id`). |
| `cambiar_estado` | Cambia el estado de una casilla. |
| `gestionar_dependencia` | Añade o quita una dependencia. |
| `analizar_mapa` | Análisis determinista del mapa. |
| `proyectar_camino` | Requisitos, camino crítico, desbloqueos y siguiente paso. |
| `historial_auditoria` | Últimas escrituras MCP con cliente y antes/después. |
| `exportar_mapa` | Exporta el mapa como Markdown o JSON. |

Ejemplo de configuración (Claude Code):

```json
{ "mcpServers": { "trail": { "command": "node", "args": ["/ruta/al/repo/server.mjs"] } } }
```

Toda escritura valida el mapa contra el esquema `trail/1`. El manifiesto
`boards/index.json` se actualiza solo y cada escritura queda además en
`boards/.audit.log` (JSON por línea) con el cliente, la casilla y el
antes/después; `TRAIL_MCP_READONLY=1` arranca el servidor en solo lectura.

Para que varias IA compartan el mismo Trail con claves y permisos distintos se
pone delante **MetaMCP** (Docker, puerto `12008` solo en loopback y publicado por
Tailscale). Configuración en `mcp/` y pasos en [`docs/metamcp.md`](docs/metamcp.md).

## Respaldos

```bash
npm run respaldo                              # paquete local con fecha, manifiesto y hash
npm run respaldo -- --listar                  # ver las copias
npm run respaldo -- --rclone remoto:carpeta   # llevarlo a 70+ servicios
```

Por defecto lee la carpeta hermana `../trail-datos` (los tableros fuera de Git);
cámbiala con `--dir <carpeta>` o con `TRAIL_BOARDS_DIR`. La subida a Drive usa un
script externo opcional (`TRAIL_DRIVE_HELPER`); si no está, el paquete se queda
en local.

Trail no guarda credenciales: usa la configuración de `rclone` que ya tengas.
Para cifrar antes de subir, [`docs/respaldo-cifrado.md`](docs/respaldo-cifrado.md)
explica la receta con `restic` + `rclone`, incluida la recuperación.

## Automejora y publicación

El tablero `trail-evolution` modela lo que falta de la propia herramienta.
`tools/automejora.mjs` cierra el bucle:

```bash
node tools/automejora.mjs --diagnostico   # propone casillas para lo que falta
node tools/automejora.mjs --aplicar       # (con --diagnostico) las escribe
node tools/automejora.mjs                 # cuenta mejoras y prepara versión
node tools/automejora.mjs --push          # además publica en GitHub
```

Cuando hay 5 casillas hechas desde la última publicación (umbral configurable
con `--umbral`), el script ejecuta `check`, `test` y `validate`, sube la versión,
escribe `CHANGELOG.md`, crea el commit y deja el push para `--push`. Sin `--push`
no sale nada del equipo.

## Comparación con otras herramientas

[`docs/comparacion.md`](docs/comparacion.md) compara Trail con Logseq, AppFlowy,
AFFiNE, Plane, TaskJuggler, Wekan y compañía —con estrellas y licencia
consultadas por API— y trae un FODA honesto, debilidades incluidas.

## Flujo de trabajo con Git

1. Editar en la web o con el MCP.
2. Exportar el JSON del tablero y reemplazar `boards/<clave>.json`.
3. Regenerar la visión: `node tools/generar_md.mjs` (escribe `proyectos.md`).
4. Commit del JSON y de `proyectos.md` juntos.

## Renombrar el producto

El nombre vive en `config.json` (`name`): la web y el servidor MCP lo leen al
arrancar. Para renombrar, cambia ese valor y actualiza también el título en
`index.html`, `package.json`, `README.md` y `AI.md`. El formato de datos se llama
`trail/1` y no depende del nombre del producto.

## Decisiones

- **Transporte MCP por stdio, no HTTP.** El concepto pedía HTTP sin
  autenticación; stdio es más simple y más seguro: no hay ningún puerto abierto,
  el proceso solo existe mientras el cliente lo usa.
- **Sin autenticación ni secretos.** No hay cuentas ni claves en el repo: el
  servidor MCP solo lee y escribe JSON locales.
- **Crear/actualizar casilla es una sola herramienta** (upsert por `id`), para que
  una IA no tenga que decidir entre dos operaciones.
- **Añadir/quitar dependencia es una sola herramienta** (`accion`), por el mismo
  motivo.
- **La dirección de una dependencia es `from` depende de `to`**, de modo que el
  análisis de bloqueos sigue las aristas en su sentido natural.
- **El proceso no tiene estado.** La ejecución vive en la casilla; el estándar, en
  `processes/`. Se pueden mejorar los procesos sin tocar lo ya ejecutado.

## Desarrollo

```bash
npm run check     # sintaxis
npm test          # 145 pruebas: análisis, vistas, procesos, tableros y guía
npm run validate  # tableros de boards/ contra trail/1
npm run doctor    # diagnóstico de la propia herramienta
npm run release   # prepara una publicación cuando toca
```

No hay dependencias: no hace falta `npm install`. Los cambios llegan a `main` con
un Pull Request y el CI debe estar en verde. Las reglas están en
[`CONTRIBUTING.md`](CONTRIBUTING.md).

## Tableros privados

El repo público solo lleva el tablero de ejemplo. Los tableros personales se
quedan fuera de Git (`.gitignore` cubre `boards/proyectos-*.json` y
`proyectos.md`): contienen cifras, direcciones y estados internos que no deben
publicarse. Para trabajar en local basta con tenerlos en esa carpeta; para
compartirlos, exportar el JSON desde la web.

## Licencia

MIT — ver [`LICENSE`](LICENSE). La licencia definitiva del proyecto sigue en
discusión; este archivo describe el estado actual, no una decisión cerrada.
