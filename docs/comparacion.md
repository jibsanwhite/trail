# Trail frente a lo que ya existe

Comparación con las herramientas de GitHub que más se le parecen, consultadas
contra la API de GitHub el 7 de diciembre de 2026. Las estrellas cambian; sirven
para situar el tamaño de cada comunidad, no para decidir.

## Qué se parece a Trail y por qué

| Herramienta | Estrellas | Licencia | En qué se parece | En qué se diferencia |
|---|---|---|---|---|
| **TaskJuggler** | 827 | GPL-2.0 | Modela tareas **con dependencias** y calcula la ruta crítica | Se define por texto, sin interfaz de tarjetas; pensado para proyectos grandes, no para el día a día |
| **Logseq** | 45.8k | AGPL-3.0 | Notas locales con **grafo** y vínculos entre nodos | Los vínculos no son dependencias: no calcula qué está bloqueado ni cuál es el próximo paso |
| **SiYuan** | 47.6k | AGPL-3.0 | Local-first, datos en archivos propios, sin nube obligatoria | Es un espacio de conocimiento, no un tablero de ejecución con estados |
| **AppFlowy** | 80.1k | AGPL-3.0 | Alternativa local a Notion con tableros y bases de datos | Todo-en-uno complejo; los datos viven en su formato, no en JSON legible por cualquiera |
| **AFFiNE** | 82.6k | MIT (NOASSERTION) | Documentos y lienzo infinito en el mismo sitio | Colaboración y nube primero; sin dependencias ni análisis determinista |
| **Plane** | 63.9k | AGPL-3.0 | Gestión de proyectos con estados, ciclos e issues | Requiere servidor y base de datos; pensado para equipos, no para una persona en local |
| **Huly** | 28.3k | EPL-2.0 | Todo-en-uno: proyectos, chat, documentos | Plataforma pesada; el proyecto vive en su base de datos |
| **Wekan / Kanboard** | 21.2k / 10k | MIT | Tableros kanban simples y autoalojables | Columnas, no grafo: no hay dependencias ni camino crítico |
| **Leantime** | 12.2k | AGPL-3.0 | Objetivos y proyectos para quien no es gestor | Conecta objetivos a tareas, pero sin análisis de bloqueos ni formato abierto |
| **Vikunja** | 6.3k | AGPL-3.0 | Lista de tareas que tú controlas | Sin grafo ni dependencias; listas y etiquetas |
| **Excalidraw / tldraw** | 137k / 51.8k | MIT | Lienzo libre para dibujar el mapa | Dibujo puro: las cajas no tienen estado, avance ni análisis |
| **Outline / Wiki.js** | 41.5k / 29.5k | — / AGPL | Documentación en equipo, autoalojable | Documentos, no ejecución: no hay «qué falta para terminar» |

El más cercano **conceptualmente** no es el más popular: **TaskJuggler** es el
único de la lista que trata las dependencias como algo que se calcula. El más
cercano **en experiencia** es Logseq: grafo navegable y datos locales, pero sin
estados ni bloqueos.

## FODA de Trail

### Fortalezas

- **El formato es el producto.** JSON legible, 400 KB de tope, sin base de datos.
  Cualquiera puede abrir un tablero con un editor de texto o procesarlo con un
  script.
- **Análisis determinista.** El mismo mapa da siempre el mismo resultado: qué
  está bloqueado, qué está listo, cuál es el próximo paso. Sin IA, sin azar, sin
  cuenta que pagar.
- **Local-first de verdad.** Nada sale del equipo salvo que el usuario lo saque.
  Sin cuentas, sin telemetría, sin permisos.
- **Cero dependencias.** Ni en el servidor MCP ni en la web. `node server.mjs` y
  ya está.
- **IA como invitada, no como dueña.** El servidor MCP y el prompt copiable
  permiten consultar a un modelo, pero la decisión y el dato siguen siendo
  locales.

### Oportunidades

- **Nicho desatendido**: quien quiere dependencias y estados sin montar un Jira
  ni pagar Notion. Los usuarios de Logseq/SiYuan que necesitan ejecutar, no solo
  escribir.
- **Procesos del negocio** (SOP) al lado del proyecto: casi nadie lo tiene junto
  en la misma herramienta libre.
- **MCP**: cada vez más clientes de IA aceptan servidores MCP; Trail ya trae el
  suyo sin dependencias.
- **Auditoría legible**: al ser texto y Git, el «quién cambió qué» está en el
  historial sin contratar nada.

### Debilidades

- **Sin colaboración en tiempo real.** Dos personas no pueden editar el mismo
  tablero a la vez sin pisarse; no hay bloqueo de archivos.
- **La web no escribe en el repositorio.** Crear e importar tableros vive en el
  navegador hasta que se exporta a `boards/`.
- **Sin historial por casilla.** El historial es el de Git, no uno propio con
  deshacer entre sesiones.
- **Interfaz joven**: menos pulida que Excalidraw o AppFlowy, y sin aplicación
  móvil nativa.
- **Sin cifrado propio.** Para respaldar con garantías hay que delegar en restic
  o similar (documentado, pero es un paso más).

### Amenazas

- **Los todo-en-uno imitan rápido.** AppFlowy, AFFiNE y Plane añaden vistas de
  grafo o de dependencias con mucha más gente detrás.
- **La nube gratis es el rival real.** Notion y Trello son gratuitos para una
  persona y no piden instalar nada.
- **Git como barrera**: para el usuario que nunca ha usado Git, «tu fuente de
  verdad es un repositorio» puede sonar a deberes.
- **Fragmentación del formato**: si aparecen variantes de `trail/1` sin
  disciplina, el valor de «archivo legible para cualquiera» se pierde.

## Conclusión

Trail no compite por funciones con los todo-en-uno: compite por **propiedad y
previsibilidad**. Su hueco es el de la persona o el negocio pequeño que quiere
saber qué puede hacer hoy y qué está bloqueado, con sus datos en archivos que
puede leer dentro de diez años, y que no quiere ni cuentas ni servidores.

Lo que le falta para ser serio en ese hueco: colaboración sin pisarse, historial
por casilla y una salida a móvil. Nada de eso rompe el formato; es trabajo, no
diseño.

## Lo que enseña el roadmap público de Logseq

Consultado el 7 de diciembre de 2026 en <https://logseq.io/p/NX4mc_ggEV>.
Lo que tienen entre manos dice más que su lista de funciones.

**Donde Trail ya va por delante**

- **Tareas repetidas**: sigue en su lista de pendientes; Trail ya tiene `every` y procesos con la misma idea.
- **MCP**: ellos tienen una propuesta abierta; Trail ya trae servidor con modo de solo lectura y auditoría.
- **Plantillas**: ellos quieren recuperar «text template»; Trail tiene procesos con fases, entrada y salida, que es más que un texto modelo.
- **Lienzo**: ellos lo tienen en investigación; Trail ya tiene pizarra con casillas y conexiones.

**Donde Trail va por detrás**

- **Historial por casilla**: ellos quieren historial de páginas y de bloques con restauración. Trail solo tiene el historial de Git.
- **Vista kanban**: tienen lista, tabla, galería y kanban planteadas. Trail tiene pizarra y tabla.
- **Móvil**: ellos tienen apps nativas en alfa; Trail se usa desde el navegador del teléfono.
- **Papelera**: quieren una página de descartes con restauración. Trail borra y ya.

**Lo que no hay que copiar aunque lo hagan**

- **Sincronización en tiempo real con cifrado extremo a extremo, claves y almacenamiento seguro**: es la parte más cara de su roadmap y la que más años les está costando. Trail evita el problema entero porque no hay servidor: los datos son archivos.
- **API de plugins y soporte en web**: multiplican la superficie y obligan a mantener compatibilidad durante años. Trail tiene cuatro conceptos y cero extensiones.
- **Grafos de 50.000 páginas y un millón de bloques**: es un problema de escala que Trail no quiere tener; su tope de 400 KB es una decisión, no una limitación pendiente.

**La advertencia real**

Su roadmap arrastra puntos con fecha de diciembre de 2025 todavía sin cerrar, con
casi un año de retraso. No es falta de talento: es lo que pasa cuando una
herramienta intenta ser a la vez editor, base de datos, red social de
conocimiento y plataforma de plugins. Trail gana si **no** entra ahí.

**Conclusión de esta comparación**

De todo su roadmap, tres cosas merecen copiarse y ninguna rompe el formato:

1. **Historial por casilla** con restauración — el hueco más honesto de Trail.
2. **Vista kanban** de los tableros — es lo que la gente espera de un tablero.
3. **Papelera** para lo borrado, con opción de recuperar.

Y una que no es una función sino una postura: **abrir siempre en «qué puedo hacer
hoy»**, como Logseq abre en su diario y no en el grafo.
