# AI.md — Contrato para inteligencias artificiales

Este repositorio es un tablero de proyectos en formato **trail/1**. Cualquier
IA con acceso al repo puede leer el panorama completo de proyectos sin
preguntar. El nombre del producto vive en `config.json` (`name`); el valor
actual es **Trail**.

## Dónde vive cada cosa

- `boards/index.json` — manifiesto: claves de tablero, título, fecha y nº de casillas.
- `boards/<clave>.json` — un mapa por archivo. Es la fuente de verdad.
- `proyectos.md` — visión general en texto, generada desde los JSON. Para
  regenerarla: `node tools/generar_md.mjs`. Las notas de cada casilla llevan
  la etapa, lo que falta y el próximo paso, así que la visión regenerada no
  pierde información.
- `analyze.js` — análisis determinista y proyección del camino (reglas en el archivo y abajo).
- `server.mjs` — servidor MCP con 10 herramientas (stdio, sin red).
- `index.html` + `board.js` + `style.css` — web estática para editar a mano.
- `focus.html` + `focus.js` — ventana de dependientes y camino al futuro de una casilla.
- `mcp/` + `docs/metamcp.md` — puerta de entrada MetaMCP para varias IA, con claves por cliente.
- `guide.md` — guía de uso que la web muestra en su pestaña **Guía**. Si cambias
  una herramienta o una vista, actualiza la guía: `tests/guia.test.mjs` falla
  cuando algo existe en el código y no está documentado.
- `tools/automejora.mjs` — diagnóstico de limitaciones y preparación de
  publicaciones (`--diagnostico`, `--aplicar`, `--push`).

## Formato trail/1

Un mapa es un JSON con esta forma:

```json
{
  "format": "trail/1",
  "key": "ejemplo",
  "title": "Proyecto de ejemplo",
  "nodes": [
    {
      "id": "p01",
      "type": "repo",
      "status": "en-curso",
      "progress": 90,
      "title": "Sistema de gestión",
      "notes": "Qué es y cuál es el próximo paso.",
      "owner": "",
      "links": ["https://github.com/usuario/repo"],
      "x": 0,
      "y": 0
    }
  ],
  "edges": [
    { "id": "e01", "from": "p23", "to": "p01", "label": "lee datos de" }
  ]
}
```

Campos obligatorios: `format` (siempre `"trail/1"`), `key` (`a-z0-9-`, 2–64
caracteres), `title` (texto, hasta 120 caracteres), `nodes`, `edges`.

Casilla (`node`):

- `id`: único dentro del mapa.
- `type`: **qué ES** la casilla — `idea`, `task` o `repo`.
- `status`: **en qué punto ESTÁ** — `idea`, `en-curso`, `bloqueado` o `hecho`.
- `progress`: avance 0–100, o `null` cuando no hay dato.
- `title`, `notes`, `owner`: texto (pueden ser vacíos salvo `title`).
- `links`: lista de URLs (puede ser vacía).
- `x`, `y`: posición en el tablero, en píxeles.
- `w`, `h`: opcionales, tamaño de la casilla en píxeles (por defecto 232×134).

Dependencia (`edge`): `from` **depende de** `to`. La etiqueta describe la
relación desde la casilla que depende (`from`). `from` y `to` deben ser ids
de casillas del mapa. Una casilla no puede depender de sí misma.

Límites: 800 casillas y 2000 dependencias por mapa; 400 KB por archivo.

## Análisis determinista

`analyze.js` expone `analyzeRoute(mapa)` (y `validateRoute(mapa)`). Dado un
mapa, calcula siempre lo mismo, sin IA y sin red:

1. **Avance**: media de los `progress` numéricos; aparte, % de casillas en `hecho`.
2. **Bloqueado**: status `bloqueado`, o depender (directa o transitivamente)
   de una casilla `bloqueado`.
3. **En espera**: sin terminar, sin bloqueos, con al menos una dependencia
   que no está en `hecho`.
4. **Listo**: sin terminar, sin bloqueos y con todas las dependencias en
   `hecho` (o sin dependencias). Son las casillas sobre las que se puede
   actuar ya.
5. **Próximo paso**: de las listas, la que más casillas dependen de ella;
   en empate, la primera en el orden del tablero.
6. **Huérfano**: casilla sin ninguna arista (ni entra ni sale).
7. **Ciclo**: cadena de dependencias que vuelve a su inicio.
8. **Problemas**: ids duplicados, aristas a casillas inexistentes, `status`,
   `type` o `progress` inválidos, formato distinto de `trail/1`.

La web muestra este análisis en la barra lateral y lo recalcula en cada cambio.

## Proyección del camino (`projectPath`)

`projectPath(mapa, id)` responde “¿qué hay que hacer para llegar a esta casilla
y qué se abre después?”, sin IA y sin azar:

1. **Requisitos**: cierre transitivo de `deps`, ordenado de la base hacia
   arriba (cada casilla después de sus propias dependencias).
2. **Camino crítico**: la cadena de dependencias más larga que termina en la
   casilla; marca la parte que no se puede acelerar.
3. **Desbloqueos**: cierre transitivo de `dependents`, por cercanía.
4. **Siguiente paso**: primer requisito pendiente cuyas dependencias ya están
   en `hecho` (y que no esté bloqueado).
5. **Ciclos**: si aparecen, el cálculo se corta y se devuelve un aviso; no
   cuelga ni inventa un orden.

El resultado trae `stats` (requisitos, hechas, pendientes, bloqueadas,
desbloqueos y longitud del camino crítico) para que una IA lo use como plan
auditable. La web lo pinta en el panel **Camino al futuro** de `focus.html`.

## Cómo actualizar el panorama

1. Lee `boards/index.json` y el tablero que toque (`boards/<clave>.json`).
2. Edita el JSON directamente, o usa las herramientas MCP de `server.mjs`.
3. Valida el mapa: `node -e "const {validateRoute}=require('./analyze.js');const b=require('./boards/<clave>.json');console.log(validateRoute(b))"`.
4. Regenera la visión: `node tools/generar_md.mjs`.
5. Haz commit del JSON y de `proyectos.md` juntos.

No inventes dependencias ni datos: una dependencia solo existe si hay una
relación real entre los dos proyectos. No añadas claves, tokens ni
credenciales: el repo es solo archivos estáticos y JSON.

## Servidor MCP (`server.mjs`)

Transporte stdio (el cliente lanza `node server.mjs` en local; no abre
puertos, no hay autenticación porque no hay red). 10 herramientas:

| Herramienta | Qué hace |
|---|---|
| `listar_mapas` | Lista los tableros en `boards/`. |
| `leer_mapa` | Lee un mapa completo por su clave. |
| `crear_mapa` | Crea un mapa vacío nuevo. |
| `crear_actualizar_casilla` | Crea o actualiza una casilla (por `id`). |
| `cambiar_estado` | Cambia el `status` de una casilla. |
| `gestionar_dependencia` | Añade o quita una dependencia (`accion`: `anadir` \| `quitar`). |
| `analizar_mapa` | Análisis determinista del mapa. |
| `proyectar_camino` | Requisitos, camino crítico, desbloqueos y siguiente paso de una casilla. |
| `historial_auditoria` | Últimas escrituras MCP con cliente y antes/después. |
| `exportar_mapa` | Exporta el mapa como guía Markdown o JSON. |

Toda escritura valida el mapa contra el esquema trail/1 y rechaza lo
inválido. El manifiesto `boards/index.json` se actualiza solo.

Cada escritura se anota en `boards/.audit.log` (JSON por línea): cliente MCP,
herramienta, casilla y antes/después. Con `TRAIL_MCP_READONLY=1` el servidor
arranca en solo lectura y rechaza las cuatro herramientas de escritura. Para
varios clientes con claves distintas, ver `docs/metamcp.md`.
