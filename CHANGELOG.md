# Cambios

## 0.32.4 — 2026-12-16

- MetaMCP corre como root dentro del contenedor (`user: "0:0"`): con el usuario de
  la imagen, los servidores STDIO no podían atravesar una carpeta de datos bajo
  `/root` y morían con Permission denied al leer `/trail-datos`.
- Documentado el síntoma y la comprobación (`docker exec trail-metamcp ls /trail-datos`).

## 0.32.3 — 2026-12-16

- MetaMCP: los pasos del documento tenían un error — hace falta **dos namespaces**
  (uno por servidor), porque un endpoint solo puede apuntar a un namespace. Se añade
  `mcp/trail-servers.json` para importar los dos servidores STDIO con Import JSON.
- `tests/privacidad.test.mjs` ignora `mcp/.env`: está en `.gitignore` y otra prueba
  comprueba esa regla; si no, las pruebas fallaban en cualquier copia que hubiera
  arrancado MetaMCP.

## 0.32.2 — 2026-12-15

- MetaMCP: el compose monta también la carpeta de datos privados en `/trail-datos`
  y los servidores STDIO usan `RUTA_BOARDS_DIR=/trail-datos`; `/trail/boards` es el
  repo público y solo trae los tableros de ejemplo.
- `docs/metamcp.md`: el panel se puede abrir desde el móvil por Tailscale Serve
  (puerto 8443) cuando no hay túnel SSH; si Better Auth rechaza el origen, `APP_URL`
  con la URL https y reiniciar.

## 0.32.1 — 2026-12-15

- La guía describe `--drive` como lo que es: sube con la integración de Drive del
  equipo (cuenta de servicio o token OAuth con escritura), comprueba tamaño y md5
  del archivo subido y deja la copia en el servidor si no hay integración.

## 0.32.0 — 2026-12-13

- **Incubadora**: las ideas aparcadas salen de la memoria del agente y pasan a un
  tablero propio, con `next`, `keywords`, `origen` y `rev`. Se abre con un botón
  junto a la papelera y no se lista como un tablero más.
- Campos nuevos validados en `analyze.js` y aceptados por el núcleo MCP; la tarjeta
  enseña el próximo paso y las palabras clave.
- La **Guía** deja de estar en el menú de vistas: botón propio en la cabecera, con
  estado activo. Deja de mezclar documentación con vistas del tablero.
- La guía se renumera de 1 a 25 y una prueba exige numeración correlativa.
- `tests/bindings.test.mjs`: cada `$('id')` del guion debe existir en el HTML.

## 0.31.1 — 2026-12-12

- La vista de curso no depende de poder leer el tablero: si la copia del sitio no
  lo tiene (los cursos viven en la carpeta privada) o no hay sesión, su estructura
  se reconstruye desde el manifiesto y se abre en **solo lectura**.
- Si se pide un tablero y lo cargado es otro, la vista lo dice en lugar de mostrar
  el catálogo como si fuera el curso.

## 0.31.0 — 2026-12-12

- **Visor de curso compartido** (`curso.js` + `curso.css`): la vista de curso se
  saca de `board.js` y la usan igual la web de Trail y la pestaña del panel. Si
  una página vieja no trae el visor, se pide su copia publicada en el panel y la
  vista sigue funcionando en vez de quedarse en blanco.
- **Catálogo con rutas de reserva**: si el manifiesto `cursos.json` no está al
  lado de la página, se prueba su copia en la raíz del panel, después la API de
  cursos y por último la lista de tableros. La vista dice siempre de dónde salió.
- **Materias y tipo** (`materia`, `tipo`): clasificación en dos ejes separados,
  validada en `analyze.js`, editables desde el botón de la barra lateral y
  filtrables en el catálogo del panel.

## 0.25.0 — 2026-12-08

- **Servidor MCP por HTTP** (`http.mjs`): las mismas diez herramientas que por stdio, con `Authorization: Bearer` obligatorio y `GET /healthz` para saber si está vivo. Pensado para clientes que no lanzan procesos locales.
- **Núcleo compartido** (`mcp-core.mjs`): stdio y HTTP usan la misma validación, la misma auditoría y el mismo modo solo lectura. `server.mjs` queda como adaptador de treinta líneas.
- **Tablero en contenedor propio**: `Dockerfile`, `nginx.conf`, `docker-compose.yml` y `.dockerignore` sirven la web desde un contenedor aparte, con los tableros montados en solo lectura. Se publica con su propia URL privada, sin depender del panel.

## 0.24.0 — 2026-12-08

- **Vista Hoy** (por defecto): en curso, puedes empezar y bloqueado con su motivo.
- **Captura rápida** en una línea y atajos de teclado (`n`, `/`, `1`–`6`, `Mayús+P`, `?`).
- **Kanban** con cuatro columnas fijas y movimiento entre columnas.
- **Papelera** con recuperación, y **historial por casilla** con restauración.
- `vistas.js`: la lógica de Hoy, kanban, papelera e historial queda en un módulo puro, con pruebas.

## 0.23.0 — 2026-12-08

- Las comprobaciones de calidad viven en el paso (`check`) y se validan; al cerrar una casilla con alguna pendiente se avisa, sin bloquear.
- **40 procesos reales de 40 sectores** en `tests/fixtures/procesos-mundo.json`: panadería, clínica, taller, logística, obra, escuela, ONG, software… todos validados y aplicables a una casilla.
- `docs/comparacion.md`: herramientas parecidas de GitHub con estrellas y licencia, y FODA de Trail.

## 0.22.0 — 2026-12-08

- Procesos con **fases**, **entrada**, **salida** y **requisitos**; los pasos de control de calidad se distinguen de los de acción.
- La casilla guarda el **vínculo** a su proceso y ofrece **Actualizar desde el proceso**, que añade los pasos nuevos sin tocar los marcados.
- Nuevo proceso de ejemplo: **Instalación de controladores (Windows)**, con cuatro fases y tres comprobaciones de calidad.

## 0.21.0 — 2026-12-08

- El **análisis de la casilla** detecta cuándo el trabajo se repite (palabras como «cada», «cierre», «semanal» o tener tres subpasos o más) y ofrece **Guardar como proceso**.
- **El prompt para la IA** añade en ese caso la instrucción de proponer el proceso: pasos numerados, frecuencia y responsable.
- Los procesos nacidos de una casilla quedan en el navegador, marcados como «Creado aquí», con **Descargar JSON** y **Quitar**.

## 0.20.0 — 2026-12-08

- `docs/respaldo-cifrado.md`: receta completa de respaldo cifrado con **restic**, incluido restic + rclone + Drive, cron semanal, recuperación y limpieza.
- La guía dice cuándo hace falta cifrar y advierte de que la contraseña del repositorio no se guarda en Trail.

## 0.19.0 — 2026-12-08

- Pestaña **Procesos**: el negocio documenta sus rutinas (cierre de caja, respaldo, apertura) con frecuencia, responsable y pasos numerados, en `processes/`.
- **Aplicar a una casilla** convierte los pasos del proceso en subpasos de esa casilla, sin duplicar los que ya tenga.

## 0.18.0 — 2026-12-08

- **Verificar en GitHub** en el menú de las casillas de repositorio: existencia, último cambio, avisos abiertos y estado del último CI, con aviso explícito si el CI está en rojo.
- `npm run verificar` hace la misma comprobación desde el servidor, con `gh api`: alcanza repositorios privados y no consume el límite de la API pública.
- **Respaldo de tableros**: `npm run respaldo` reúne todos los mapas en un paquete con fecha, manifiesto y hash por tablero, y rota las copias.
- El paquete se puede llevar a cualquier servicio con **rclone** (`--rclone <remoto:carpeta>`), sin que Trail guarde credenciales; si rclone no está, avisa y deja la copia local.

## 0.17.0 — 2026-12-08

- **Borrar tablero** desde el panel lateral, con confirmación y aviso de lo que se pierde.
- Si el tablero también está en `boards/`, se explica que volverá a cargarse desde el repositorio.
- Al borrarlo, se abre otro tablero disponible.

## 0.16.0 — 2026-12-08

- Cada publicación crea una **etiqueta de Git** con la versión (`v0.16.0`) y la sube junto con el commit del lote.
- La versión anterior quedó etiquetada como `v0.15.0`, así que ya se puede volver a cualquier punto con `git checkout v0.15.0` en vez de buscar el commit a mano.

## 0.15.0 — 2026-12-07

- Elegir otra casilla en el subárbol, en **Antes** o en **Después** re-ancla la ventana entera: editor, mapa, camino al futuro y URL. Antes solo cambiaba el editor y la vista previa se quedaba en la casilla anterior.
- **← Volver** regresa a la casilla anterior, apoyado en el historial del navegador.
- **+ Casilla** crea una casilla ya conectada (título, tipo y dirección) y **+ Conexión** une con otra existente, sin salir de la ventana.

## 0.14.0 — 2026-12-07

- **Tipo de interacción** al editar una conexión: un selector con las relaciones habituales (depende de, bloquea, siguiente ciclo, prerrequisito, deriva de, completa) rellena el texto de la flecha, que sigue siendo editable a mano.
- Abrir una flecha ya etiquetada marca su tipo en el selector; con *(Personalizado / Sin etiqueta)* no se toca el texto.
- El catálogo es solo texto: `trail/1` sigue guardando `{from, to, label}` y el análisis no interpreta la etiqueta, así que una relación nueva no cambia los cálculos.

## 0.13.0 — 2026-12-07

- **Buscar casillas**: lupa a la izquierda de las vistas. Filtra por título, notas y responsable, sin acentos ni mayúsculas y con varias palabras.
- Elegir un resultado lleva la pizarra a esa casilla, la marca con un destello y abre su editor. `Enter` abre el primero, `Esc` cierra.
- El recuento dice cuántas coinciden del total del tablero.

## 0.12.0 — 2026-12-07

- Importar un tablero pide **confirmación siempre**: con el tablero vacío, con casillas y también cuando la clave ya existe. Nada se escribe hasta pulsar el botón.
- El diálogo dice qué entra (título, casillas, conexiones) y qué se pierde; si va a reemplazar el tablero abierto, el botón pasa a **Reemplazar tablero** y se listan las casillas y conexiones que se descartan.
- El pie del diálogo queda fijo: ya no hay que desplazarse para encontrar los botones.

## 0.11.0 — 2026-12-07

- **Nuevo tablero** en el panel lateral: nombre y clave, con la clave generada desde el nombre y comprobación de que no exista.
- **Importar JSON**: valida el mapa trail/1 completo y avisa antes de reemplazar un tablero con la misma clave.
- Los tableros creados o importados salen en la lista marcados como «· local» y se guardan en el navegador, como el resto de la edición.

## 0.9.0 — 2026-12-07

- **Analizar casilla** en la ventana de cada casilla: panel flotante con madurez 0-100, hallazgos (notas o responsable vacíos, repositorio sin enlace, estado y avance incoherentes, huérfanas, requisitos bloqueados, ciclos y títulos repetidos) y propuestas concretas. Se calcula en el navegador, sin red.
- **Copiar pregunta para la IA**: arma la pregunta con el contexto real de la casilla (estado, notas, enlaces, prerrequisitos, desbloqueos y siguiente paso del grafo) para pegarla en el chat. Trail no llama a ninguna IA ni guarda claves.
- **Duplicar** y **Eliminar** desde la barra de la ventana de la casilla, con aviso de cuántas conexiones se van y salto a otra casilla si se borra la raíz. Se deshacen con Deshacer en la pizarra.
- La lógica de diagnóstico vive en `assist.js` y se prueba en Node: `tests/assist.test.mjs` cubre hallazgos, madurez, prompt y ausencia de red.
- La cabecera de la ventana envuelve los botones en vez de aplastar el título.

## 0.8.0 — 2026-12-07

- **Proyectar futuro** desde el menú de la casilla: el mapa se atenúa y quedan a la vista lo que hay que terminar antes, lo que se desbloquea después y el camino crítico.
- Barra de proyección con el resumen: pendientes antes, desbloqueos después y siguiente paso. **Ver camino completo** abre la ventana de la casilla.
- **Crear siguiente fase** cuando la casilla ya está hecha: nace una casilla conectada con «siguiente ciclo» y la proyección pasa a esa etapa.
- `Esc` o la ✕ cierran la proyección; nada del mapa cambia.

## 0.7.0 — 2026-12-07

- **Camino al futuro** en la ventana de cada casilla: requisitos en orden, siguiente paso, desbloqueos y camino crítico, calculados sobre el grafo sin IA.
- Herramienta MCP `proyectar_camino`: el mismo recorrido en JSON para que una IA planifique sin inventar el orden.
- Auditoría de escrituras MCP en `boards/.audit.log` y herramienta `historial_auditoria`; `TRAIL_MCP_READONLY=1` arranca en solo lectura.
- Configuración y guía para conectar varias IA con MetaMCP detrás de Tailscale, con claves por cliente y endpoints separados.

## 0.6.0 — 2026-12-06

- El **panel lateral** se pliega con el botón de panel de la cabecera o con `]`: en la computadora deja todo el ancho al lienzo.
- El estado plegado se recuerda en el navegador; en el teléfono sigue abriéndose encima del lienzo como antes.
- La guía documenta el plegado y `tests/guia.test.mjs` vigila que el botón exista y siga explicado.

## 0.5.0 — 2026-12-06

- La **ventana de una casilla** deja de ser de solo lectura: editor a la izquierda (título, notas, tipo, estado, avance, responsable y enlaces) y el subárbol de dependencias a la derecha.
- Tocar otra casilla del subárbol la carga en el editor: se corrige la rama entera sin volver a la pizarra.
- `Ctrl+S` guarda, **Descartar** vuelve a lo guardado y el estado de arriba avisa de cambios pendientes.
- Al guardar, la pestaña de la pizarra se redibuja sola por `BroadcastChannel`; las dos ventanas comparten el mismo tablero.

## 0.3.0 — 2026-12-06

- La guía lista sola las **funcionalidades** declaradas en `config.json`, con la versión en que entraron: una función nueva aparece sin editar la guía a mano.
- `npm test` y `node tools/automejora.mjs --diagnostico` fallan o proponen casilla si una funcionalidad declarada no está explicada en `guide.md`.
- La ventana de dependientes encaja el subárbol completo en su ancho y se reajusta al redimensionar.
- **Organizar** reparte las casillas por columnas de dependencias y parte cada nivel en sub-columnas del mismo alto según la forma de la pantalla: bloque uniforme, sin solapes y sin torres de veinte pisos.
- Al abrir un tablero grande, si verlo entero obligaría a alejarse hasta que el texto no se lea, la pizarra arranca a escala legible centrada en el próximo paso del análisis.
- Corregido: **Organizar** avisaba «Falta analyze.js» en el navegador porque `layoutLevels` solo se exportaba para Node.

## 0.2.0 — 2026-12-06

- Pestaña **Guía** dentro de la herramienta, leída de `guide.md` y con las novedades de esta versión al final.
- Conexiones ancladas al borde real de cada casilla: se mantienen al mover y al redimensionar.
- Casillas redimensionables arrastrando el tirador de la esquina inferior derecha.
- Menú de casilla con pulsación larga, tres puntos o clic derecho: estado, editar, conectar, duplicar, eliminar.
- Ventana aparte con los dependientes de una casilla, que se cierra sin tocar la pizarra.
- Editor de conexiones con origen y destino intercambiables.
