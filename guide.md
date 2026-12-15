# Guía de Trail

Trail es un tablero de proyecto en un solo archivo: casillas conectadas por flechas, estados, avance y un análisis determinista. No hay cuentas ni servidor propio; el mapa es un JSON (`trail/1`) y todo cambio se guarda en este navegador.

> Esta guía vive dentro de la herramienta (botón **Guía** de la cabecera), se lee de `guide.md` y se actualiza con cada versión. Si una función nueva no aparece aquí, la prueba `tests/guia.test.mjs` falla: esa es la garantía de que la guía no se queda atrás.

## 1. Abrir un mapa

- El selector **Tablero** de la barra lateral cambia de mapa.
- Al abrir, Trail usa primero lo último guardado en este navegador y, si no hay nada, el archivo `boards/<clave>.json` del repositorio.
- **Restablecer desde el repo** (menú Exportar) descarta los cambios locales de este navegador y vuelve a cargar el archivo del repositorio.

## 2. Buscar casillas

La lupa y los botones de **Guía** e **Incubadora** están a la derecha de la cabecera, junto al de tema y la papelera.

- Busca en **título, notas y responsable** del tablero abierto, sin importar mayúsculas ni acentos, y con varias palabras a la vez.
- Cada resultado muestra el tipo, el título y el estado. Al elegirlo, la pizarra va a esa casilla y abre su editor.
- `Enter` abre el primer resultado; `Esc` o la ✕ cierran la búsqueda; tocar fuera también.
- Es búsqueda local: no sale del navegador ni consulta ningún servidor.

## 3. El panel lateral plegable

En la computadora el panel de herramientas ocupa una franja fija del borde izquierdo. Cuando el mapa necesita más sitio, el botón de panel de la cabecera lo **pliega** y deja el ancho completo al lienzo.

- El botón de panel de la cabecera pliega y despliega la barra lateral; cambia de color mientras está plegada para que sepas que la ocultaste tú.
- La elección se recuerda en este navegador: al volver a abrir Trail, el panel sigue como lo dejaste.
- Atajo: la tecla `]` hace lo mismo, sin soltar el teclado.
- En el teléfono el panel no ocupa sitio: se abre encima del lienzo con el botón de la esquina y se cierra tocando fuera o con su ✕. El plegado de escritorio no cambia ese comportamiento.
- Con el panel plegado siguen funcionando igual las vistas, el zoom, los atajos y el menú de cada casilla; solo se gana espacio de trabajo.

## 4. Crear un tablero nuevo o importar uno

En el panel lateral, bajo **Tablero**:

- **Nuevo tablero** pide un nombre y una clave. La clave se genera sola desde el nombre (minúsculas, números y guiones) y no puede repetirse. Nace vacío, listo para la primera casilla.
- **Importar JSON** acepta un archivo `trail/1` exportado antes y **siempre pide confirmación** antes de tocar nada. El aviso dice qué entra (título, casillas y conexiones) y qué se pierde:
  - si el archivo trae la clave del tablero abierto, avisa de que se reemplaza entero y de cuántas casillas y conexiones se pierden;
  - si trae otra clave, deja claro que entra como tablero aparte y que el abierto no se toca;
  - si ya había un tablero guardado con esa clave, lo dice antes de sustituirlo.
  Hasta que no se pulsa **Importar** (o **Reemplazar tablero**, cuando corresponde) no se escribe nada. El archivo se valida antes: si el esquema `trail/1` tiene problemas, dice cuál y no llega a preguntar.

Los tableros creados o importados viven en **este navegador** y aparecen en la lista marcados como «· local». La web no puede escribir en el repositorio: para dejarlos en `boards/`, exporta el JSON y súbelo.

## 5. Borrar un tablero

En el panel lateral, bajo **Tablero**, el botón **Borrar tablero** elimina el tablero abierto **de este navegador**.

- Antes de borrar pide confirmación y dice qué se va: título, casillas y conexiones.
- Si el tablero también existe como archivo en `boards/`, avisa de que volverá a cargarse desde el repositorio tal como esté allí. La web no puede borrar archivos del repo.
- Si solo vivía en el navegador (creado o importado aquí), desaparece del todo. No hay vuelta atrás desde la herramienta: si lo quieres conservar, expórtalo antes.
- Al borrarlo, la herramienta abre otro tablero disponible.

## 6. Borrar sin perder

Nada se borra de verdad. Lo que quitas de un tablero va a **su papelera**, que vive
dentro del propio archivo del tablero: viaja con él y se respalda con él. Las
conexiones de la casilla se guardan en su entrada y vuelven si la recuperas.

- **Punto rojo en la papelera**: si hay algo sin revisar desde la última vez que
  la abriste, el icono muestra un contador rojo. Al abrirla se apaga.
- **Recuperar**: devuelve la casilla al tablero con sus conexiones.
- **Como variante**: la saca de la papelera y la guarda como **camino aparcado**.
  No cuenta para el avance ni aparece en la pizarra, pero conserva sus conexiones
  y se puede devolver al tablero cuando convenga. Sirven para no perder una vía
  descartada y poder replantearla más adelante.
- **Borrar del todo**: lo único que elimina de verdad, y siempre a mano.

La regla vale también para las conexiones MCP: `borrar_casilla` manda a la
papelera y quitar una dependencia archiva la conexión. Ninguna herramienta del
servidor borra de forma definitiva.

## 7. Verificar una casilla de repositorio en GitHub

Las casillas de tipo **Repositorio** con un enlace de `github.com` se pueden contrastar con la realidad.

- En el menú de la casilla aparece **Verificar en GitHub**: consulta la API pública y devuelve si el repositorio existe, si es público o privado, cuándo fue el último cambio, cuántos avisos hay abiertos y **cómo quedó la última ejecución del CI**.
- Si el CI está en verde, la ventana propone dar la casilla por terminada; si está en rojo, avisa de que no debería cerrarse.
- Desde el servidor alcanza también los repositorios **privados** y no gasta el límite de la API pública: `npm run verificar` (o `node tools/verificar-github.mjs`). Recorre todas las casillas `repo` de la carpeta de datos y dice qué casilla apunta a cada repositorio.
- Todo es **solo lectura**: no escribe en GitHub ni cambia el tablero. Lo que se envía es el nombre del repositorio, nada más.

## 8. Respaldo de los tableros

Los tableros viven en archivos; conviene copiarlos de vez en cuando.

- `npm run respaldo` junta todos los mapas de la carpeta de datos en un paquete con fecha (`trail-AAAA-MM-DD_HHMM.json`), con el resumen y el **hash de cada tablero** para comprobar que no se corrompió.
- Las copias se guardan en `respaldos/` y se **rotan**: por defecto se conservan las 10 últimas (`--conservar N` para cambiarlo).
- `npm run respaldo -- --listar` muestra las copias que hay.
- **Para sacarlo del equipo** hay dos caminos, y Trail no guarda ninguna credencial en ninguno:
  - **rclone** (`--rclone <remoto:carpeta>`): transporta el paquete a más de 70 servicios —Google Drive, OneDrive, Dropbox, S3, Backblaze B2, WebDAV, SFTP, tu propio Nextcloud— usando la configuración que ya tengas en `rclone config`. Si rclone no está instalado, el comando lo dice y deja la copia en el servidor.
  - **Google Drive directo** (`--drive --carpeta-drive <ID>`): sube el paquete a la carpeta indicada con la integración de Drive que tenga el equipo —cuenta de servicio o token OAuth con permiso de escritura—, y comprueba tamaño y md5 del archivo ya subido. Trail sigue sin guardar credenciales; si no hay integración, lo dice y deja la copia en el servidor.
- **Respaldo entre tus propios equipos**: apunta [Syncthing](https://syncthing.net) a la carpeta `boards/` y los tableros se replican cifrados de máquina a máquina, sin nube de terceros.
- **Respaldo versionado**: guarda la carpeta de datos en un repositorio **privado** de Git y tendrás todo el historial, con la posibilidad de volver a cualquier día.
- **Respaldo cifrado**: si los tableros llevan cifras o datos de clientes, el respaldo conviene cifrarlo antes de sacarlo. La receta completa está en `docs/respaldo-cifrado.md`: restic cifra en el equipo y sube a Drive (o a S3, B2, SFTP) usando rclone como transporte, así el servicio solo guarda bloques ilegibles. Conserva la contraseña del repositorio: sin ella no hay recuperación. Trail no incluye ese motor ni guarda la contraseña, a propósito.
- El respaldo es un archivo JSON normal: si algún día quieres volver atrás, se abre y se copia el tablero que interese a `boards/`.

## 9. Las vistas: Hoy, Pizarra, Tabla, Kanban y Procesos (y la Guía aparte)

Trail abre siempre en **Hoy**, porque esa es la pregunta que se hace al empezar
el día: *¿qué puedo hacer ahora y qué me está frenando?*

- **Hoy** reparte el tablero en tres bloques: lo que está **en curso**, lo que
  **puedes empezar** (nada lo frena) y lo que está **bloqueado**, con el nombre
  de la casilla que lo frena. Arriba hay una barra de **captura rápida**: escribes
  el título, pulsas Enter y la casilla ya existe. Todo se calcula con las
  conexiones del propio tablero; no consulta nada por internet.
- **Pizarra** es el mapa completo, donde se mueven y conectan las casillas.
- **Tabla** lista las casillas en filas, útil para revisar de un vistazo.
- **Kanban** reparte las casillas en cuatro columnas fijas —idea, en curso,
  bloqueado y hecho— con botones para mover una casilla de columna sin abrirla.
- **Curso** convierte el tablero en una ruta de aprendizaje: los módulos llevan
  sus prácticas colgando, con el estado, el avance y **cómo se comprueba cada
  final**. Un tablero es curso cuando su JSON lleva `"mode": "course"`; desde la
  propia vista se puede activar en un tablero normal.
  La comprobación se declara por casilla en el campo `verify`:
  `file:ruta` (existe el archivo o la evidencia), `ai:regla` (lo evalúa una IA),
  `quiz:id` (cuestionario) o `manual` (lo marcas tú). Sirve para cualquier
  materia: el mismo motor vale para ciberseguridad, electricidad o idiomas.
- **Materias y tipo** clasifican el curso sin tocar el JSON: el botón de la barra
  lateral guarda `materia` (de qué va: seguridad, web, redes…) y `tipo` (ruta
  completa, una destreza, desde cero, buenas prácticas). El catálogo del panel
  filtra por los dos ejes y por estado, y ordena por avance, tamaño o nombre.
  La materia se normaliza sola: mayúsculas, tildes y espacios se convierten en
  etiquetas en minúscula con guiones.
- **Guía** tampoco es una vista del tablero: se abre con su botón en la cabecera,
  junto al buscador, y explica lo que existe y lo que se acaba de añadir.
- **Incubadora** no es un tablero más: se abre con su propio botón, junto a la
  papelera. Guarda las ideas que tienen cuerpo y no se están trabajando, con
  fecha, **próximo paso** y **palabras clave** para encontrarlas. Se revisa cada
  semana; lo que crece se promueve a tablero y lo que ya no interesa va a la
  papelera con su motivo. No aparece en la lista de tableros a propósito.
- **Roadmap** es una **línea del tiempo serpenteante**: cada etapa es un punto
  numerado con su recuento y su avance, unidos por un trazo recto que, al llegar al
  borde, da la vuelta y sigue en sentido contrario. Al tocar un punto, debajo se
  abre la lista de sus casillas. El último punto es el **Destino**.
- **Árbol** enseña el tablero como un tronco con ramas: cada tablero hijo se abre
  dentro de su casilla, con sus progresos y sus bloqueos, sin cambiar de pantalla.
- **Zonas** muestra cada conjunto como una planta y su **etapa de crecimiento**
  sale del avance real: **Semilla** (0–10 %), **Brote** (11–30), **Planta** (31–60),
  **Árbol** (61–90) y **Con fruto** (91–100). Con subtableros, cada zona lleva
  **Abrir →**; sin subtableros, las zonas son los grupos del propio tablero y sus
  chips abren la casilla.
- **Mapa** dibuja los tableros como nodos unidos por curvas: el tamaño no engaña,
  el color de la izquierda indica la etapa de crecimiento y el borde violeta marca
  el tablero abierto. Un clic entra en ese tablero. Sustituye a la antigua vista
  Ramas, que era un índice disfrazado de mapa.
- **Guía** muestra la documentación de la herramienta dentro de la propia
  herramienta.

Las vistas **Tabla, Kanban, Roadmap, Árbol, Zonas, Ramas, Guía y Procesos** viven
en el desplegable **Vistas** de la cabecera, para no llenar la barra. Al lado del
buscador está el interruptor de **modo claro / oscuro**, que se recuerda en este
navegador.
- **Procesos** reúne los procedimientos del negocio (ver el apartado siguiente).

**Atajos de teclado** (funcionan cuando no estás escribiendo en un campo):
`n` crea una casilla, `/` abre la búsqueda, `1` a `6` cambian de vista en ese
orden, `Mayús+P` abre la **Papelera** y `?` recuerda la lista.

**Papelera.** Borrar una casilla no la destruye: se guarda con sus conexiones y
su fecha, y desde la Papelera se puede **recuperar** o **borrar del todo**. Una
conexión solo vuelve si sus dos extremos existen.

**Historial por casilla.** Cada vez que editas una casilla, la herramienta guarda
cómo estaba antes. En su ventana, el bloque **Historial** muestra esas copias con
su fecha y un botón **Restaurar**. Vive en este navegador, así que el archivo del
tablero sigue siendo pequeño y portable; para llevarlo a otro equipo, exporta el
tablero.

## 10. Procesos del negocio

Muchos negocios tienen un objetivo claro y, además, rutinas que se repiten cada día o cada semana. La pestaña **Procesos** guarda esos procedimientos para que no vivan en la cabeza de nadie.

- Cada proceso tiene título, descripción, cada cuánto se repite, quién es su responsable y una lista de pasos numerados.
- Botón **Aplicar a una casilla**: eliges la casilla y los pasos del proceso entran como **subpasos** de esa casilla. Los que ya tuviera no se duplican.
- Así el proceso es el estándar y la casilla es la ejecución concreta de este mes: si el proceso cambia, se cambia una vez y se vuelve a aplicar.
- **Desde una casilla**: si el análisis detecta que se repite —porque sus notas dicen «cada», «cierre», «semanal»… o porque ya tiene tres subpasos o más— aparece el botón **Guardar como proceso**. Se pone nombre, frecuencia y pasos, y queda en esta pestaña sin volver a escribir nada.
- **El prompt para la IA también lo pide**: cuando la casilla parece repetitiva, la pregunta copiada incluye la instrucción de proponer el proceso con sus pasos, su frecuencia y su responsable.
- Un proceso puede tener **fases** (admisión, preparación, ejecución, control de calidad), **qué entra** y **qué sale**, y **qué requiere** para poder ejecutarse. Eso es lo que distingue un estándar de una lista de tareas suelta.
- Los pasos marcados como **comprobación de calidad** se ven resaltados: si falla uno, el servicio no está terminado aunque todo lo demás esté hecho.
- **La casilla sigue siendo la ejecución y el proceso sigue siendo el estándar.** Al aplicar un proceso, la casilla guarda su vínculo (`proc`) y sus propios subpasos: marcar un subpaso avanza **la casilla**, nunca el proceso.
- Por eso, en la ventana de la casilla aparece el bloque **Proceso** con su nombre y un botón **Actualizar desde el proceso**: añade los pasos que el estándar haya ganado y respeta los ya marcados, sin duplicar ninguno.
- Los procesos del repositorio viven en `processes/` como archivos JSON; los creados desde una casilla viven en este navegador y se marcan como «Creado aquí», con **Descargar JSON** para llevarlos a `processes/` y **Quitar** para borrarlos.

## 11. Crear casillas

Cada casilla es una Idea, una Tarea o un Repositorio.

1. En la barra lateral, elige el tipo en **Añadir casilla**.
2. Escribe el título, el texto de instrucciones, el responsable y los enlaces.
3. El **Estado** es idea, en curso, bloqueado o hecho; el **Avance** es un número de 0 a 100 (o vacío si no aplica).

También puedes hacer doble clic en una zona vacía de la pizarra para crear una casilla ahí mismo.

Una casilla puede llevar su propia lista de **subpasos** cuando el trabajo es uno solo pero tiene partes: se editan en la ventana de la casilla y no hace falta convertirlos en casillas nuevas.

## 12. Mover, redimensionar y conectar

- **Mover:** arrastra la casilla. Las flechas se recalculan en cada movimiento y siempre se apoyan en el borde real de la casilla: nunca quedan sueltas.
- **Redimensionar:** arrastra el triángulo de la esquina inferior derecha. El tamaño se guarda en el mapa (`w` y `h`) y las conexiones siguen pegadas al borde.
- **Conectar:** pulsa el punto lateral de una casilla y luego la casilla de destino. Con el botón **Conectar** de la barra inferior eliges primero el origen.
- Una flecha `A → B` significa **A depende de B**. El sentido importa para el análisis.

## 13. El menú de la casilla

Mantén pulsada una casilla (o toca los tres puntos de su cabecera, o haz clic derecho) para abrir sus opciones:

- Cambiar el **estado** con un toque.
- **Editar** la casilla completa.
- **Conectar desde esta casilla**.
- **Abrir en ventana nueva** sus dependientes.
- **Duplicar** o **eliminar** la casilla.

## 14. Organizar el espacio

El botón **Organizar** de la barra inferior ordena la pizarra sola, sin mover nada a mano:

- Agrupa las casillas en **columnas de dependencias**: la primera columna son las que no dependen de nada y cada columna siguiente reúne a quienes dependen de la anterior. El recorrido del proyecto se lee de izquierda a derecha.
- Igual el tamaño de todas las casillas y las separa siempre lo mismo, así que nunca se solapan y ninguna flecha queda tapada.
- Dentro de cada columna respeta el orden vertical que ya tenía: repetir la acción no descoloca lo que ya estaba a gusto.
- Si el mapa es muy grande como para leerlo encuadrado, deja el zoom en un tamaño legible sobre el inicio del recorrido; **Encuadrar** sigue mostrando todo el mapa de golpe.
- Es un cambio como cualquier otro: se guarda solo y se deshace con Deshacer.

## 15. Editar una casilla en su ventana

Cada casilla lleva un botón de **expandir** en su cabecera, junto a los tres puntos. La opción **abrir en ventana nueva** del menú hace lo mismo: abre `focus.html` con la casilla elegida y todas las que dependen de ella, directa o indirectamente, ordenadas por niveles y con sus flechas.

- La ventana tiene el **editor a la izquierda**: título, notas, tipo, estado, avance, responsable y enlaces. Es el mismo sitio para escribir sin pelear con el lienzo.
- En la cabecera del editor, junto al título **Editar casilla** y a la ✕, el botón de **expandir** abre esa casilla en la ventana nueva: guarda antes lo que tengas escrito y salta al mismo sitio, sin volver a la pizarra.
- A la derecha queda el **subárbol de dependencias**. Tocar cualquier casilla del subárbol **re-ancla la ventana** en esa casilla: cambian a la vez el editor de la izquierda, el mapa de la derecha, el camino al futuro y la dirección de la barra. Lo mismo vale para las filas de **Antes** y **Después** del camino al futuro.
- **← Volver** regresa a la casilla anterior, como el botón atrás del navegador. La dirección de la ventana se actualiza en cada salto, así que copiarla y abrirla lleva a la misma casilla.
- **+ Casilla** crea una casilla nueva ya conectada, sin pasar por la pizarra: título, tipo y si depende de esta o esta depende de la nueva. Al crearla, la ventana se re-ancla en ella para seguir escribiendo.
- **+ Conexión** une la casilla actual con otra que ya existe, en la dirección que elijas; avisa si esa conexión ya estaba.
- Si el proceso tiene **comprobaciones de calidad** y marcas la casilla como hecha con alguna pendiente, la herramienta **avisa** —cuántas quedan— pero no lo impide: hay servicios en los que una comprobación no aplica y quien decide es quien ejecuta.

- Todo lo que se crea desde la ventana se guarda en el mismo almacenamiento que la pizarra, que se redibuja al instante.
- **Guardar cambios** (o `Ctrl+S`) escribe en el mismo almacenamiento que la pizarra y avisa a la pestaña abierta, que se redibuja al instante.
- El estado de arriba dice si hay cambios sin guardar; **Descartar** vuelve a lo que está guardado.
- Las notas y el responsable aceptan texto libre; el avance va de 0 a 100 y puede quedar vacío.
- **Subpasos**: dentro de la casilla se pueden anotar los micropasos que la llevan a estar terminada. Se escribe uno y se pulsa `Enter` (o **Añadir**); cada uno lleva su casilla de marcar y una `×` para quitarlo. La barra de arriba muestra cuántos van hechos y el porcentaje, y **Usar los subpasos como avance** copia ese porcentaje al campo Avance para no escribirlo a mano. Los subpasos viven dentro de la casilla, no son casillas del mapa: no aparecen en el grafo ni en el análisis de dependencias.
- Los enlaces se pegan uno por línea y se validan: lo que no sea `http`/`https` se rechaza al guardar.
- El subárbol se encaja completo en su panel: si es más ancho que la ventana, reduce la escala y se reajusta al cambiar el tamaño.
- Debajo del subárbol, el panel **Camino al futuro** proyecta el recorrido de la casilla sobre el grafo: los requisitos en orden (de la base hacia arriba), el siguiente paso concreto, lo que queda desbloqueado después y el **camino crítico**, la cadena de dependencias más larga. Es cálculo puro sobre las flechas: no hay IA ni predicción, así que dos consultas dan siempre el mismo resultado.
- En ese panel, la fila resaltada pertenece al camino crítico y el punto de color indica el estado. Tocar un requisito lo carga en el editor para corregirlo sin salir de la ventana.
- **Cerrar ventana** cierra solo esa ventana; la pestaña de la pizarra continúa donde estaba.
- **Abrir en la pizarra** lleva la pizarra a esa casilla (`index.html?board=<clave>&node=<id>`).
- La barra superior de la ventana trae además **Duplicar** y **Eliminar**: trabajan sobre la casilla cargada en el editor. La copia se crea con el sufijo `(copia)`, desplazada 30 px, y pasa a ser la casilla en edición. Al eliminar se avisa cuántas conexiones se van con ella; si se borra la casilla raíz, la ventana salta a otra del mapa. Ambas se deshacen con **Deshacer** en la pizarra.
- **Analizar casilla** abre un panel flotante con el diagnóstico de la casilla, calculado en el navegador con reglas fijas y sin enviar nada a ningún servidor:
  - **Madurez 0-100**, suma de criterios cumplidos: notas (25), responsable (10), avance anotado (15), al menos una conexión (25), enlaces (10) y estado distinto de «idea» (15).
  - **Hallazgos**: notas vacías, sin responsable, repositorio sin enlace, incoherencias entre estado y avance, subpasos que no cuadran con el estado de la casilla, casilla huérfana, requisitos bloqueados por debajo, ciclos y títulos casi idénticos.
  - **Qué haría a continuación**: propuestas derivadas de esos mismos huecos, por ejemplo partir una idea en subtareas, registrar un bloqueo como casilla o desbloquear primero el paso que más arrastra.
  - **Copiar pregunta para la IA** arma un texto con el contexto completo de la casilla (estado, notas, enlaces, prerrequisitos, lo que desbloquea y el siguiente paso del grafo) para pegarlo en el chat de cualquier IA. Trail no llama a ninguna IA por su cuenta ni guarda claves: el análisis local es para decidir, el prompt es para consultar fuera.

## 16. Proyectar el futuro de una casilla

En el menú de la casilla, **Proyectar futuro** apaga el resto del mapa y deja a la vista solo el camino de esa casilla:

- **Antes**: lo que hay que terminar primero, en orden. Si una depende de otra, aparece después.
- **Después**: todo lo que queda desbloqueado cuando esta se complete, por cercanía.
- **Camino crítico**: la cadena más larga de dependencias, marcada encima de las demás. No se puede acelerar sin cambiar el orden.
- La barra inferior resume cuántas faltan antes, cuántas se desbloquean después y cuál es el siguiente paso.
- **Ver camino completo** abre la ventana de la casilla, con la lista entera y el detalle de cada una.
- `Esc` o la ✕ cierran la proyección sin tocar el mapa.

La proyección no cambia nada: es una lectura del grafo. El cálculo es determinista, igual que el análisis.

**Cuando la casilla llega a su estado final**, la barra ofrece **Crear siguiente fase**: crea una casilla nueva conectada hacia atrás con la etiqueta «siguiente ciclo», la coloca debajo y pasa a proyectar esa fase nueva. Un final es el principio de la siguiente etapa, no un punto muerto.

## 17. Editar una conexión

Toca una flecha para abrir **Editar conexión**:

- **Tipo de interacción**: un selector con las relaciones habituales (depende de, bloquea, siguiente ciclo, prerrequisito, deriva de, completa). Al elegir una, el texto de la flecha se rellena solo; después puedes editarlo a mano. Con *(Personalizado / Sin etiqueta)* no se toca el texto.
- Cambia el **texto** de la relación.
- Cambia la **casilla de origen** y la de **destino**.
- **Invertir el sentido** intercambia origen y destino sin borrar la flecha.
- La papelera elimina la conexión.

El selector solo sugiere etiquetas: el formato `trail/1` sigue guardando la flecha como `{from, to, label}` y el análisis no interpreta el texto, así que una etiqueta nueva no cambia los cálculos.

No se permiten conexiones duplicadas ni una casilla conectada consigo misma.

## 18. La tabla

La pestaña **Tabla** muestra todas las casillas en filas: tipo, estado, avance, responsable, enlaces y conexiones de salida. Tocar el título abre el editor; tocar una conexión abre el editor de esa flecha. A la derecha del título, el botón de **expandir** abre esa casilla en la ventana nueva, igual que en la pizarra.

## 19. El análisis del mapa

El panel **Análisis** de la barra lateral calcula, sin IA y sin red:

- avance medio y porcentaje de casillas hechas;
- casillas **bloqueadas** (o que dependen de una bloqueada);
- casillas **en espera** y **listas** para trabajar ya;
- el **próximo paso** recomendado (la casilla lista de la que más casillas dependen);
- casillas **sin conexiones** y **ciclos** de dependencia.

Las reglas completas están en `analyze.js` y en `AI.md`.

## 20. Exportar y compartir

En **Exportar**:

- **JSON del tablero:** el archivo que va al repositorio en `boards/<clave>.json`.
- **Guía Markdown:** el mapa en texto, listo para pegar en una IA.
- **HTML editable:** una copia autónoma de la pizarra con el mapa incrustado.

## 21. Trabajar con IA (servidor MCP)

El servidor `server.mjs` expone el mapa a un agente por MCP, con estas herramientas:

- `listar_mapas` — qué tableros hay y cuántas casillas tiene cada uno.
- `leer_mapa` — el mapa completo en formato `trail/1`.
- `crear_mapa` — un mapa vacío nuevo.
- `crear_actualizar_casilla` — crea o actualiza una casilla por id (incluye `steps`: la lista de subpasos como `{text, done}`).
- `cambiar_estado` — cambia el estado de una casilla.
- `gestionar_dependencia` — añade o quita una dependencia.
- `analizar_mapa` — el mismo análisis determinista, en JSON.
- `proyectar_camino` — el camino al futuro de una casilla: requisitos en orden, camino crítico, desbloqueos y siguiente paso.
- `historial_auditoria` — las últimas escrituras hechas por clientes MCP, con cliente, casilla y antes/después.
- `promover_idea` — convierte una casilla en su propio tablero: crea el mapa hijo, pasa sus subpasos a casillas y deja la original enlazada con `subboard`.
- `borrar_casilla` — envía una casilla a la papelera del tablero; **ninguna conexión MCP borra de verdad**, ni casillas ni conexiones.
- `exportar_mapa` — el mapa como Markdown o JSON.

Cada escritura por MCP queda en `boards/.audit.log` (una línea JSON por cambio) con el cliente que la hizo, la casilla y el antes/después. `RUTA_AUDIT_LOG` cambia el destino del registro. Con `TRAIL_MCP_READONLY=1` el servidor arranca en **solo lectura**: rechaza crear o modificar y deja consultar, que es lo que conviene dar a una IA que solo debe mirar.

### Servidor MCP por HTTP con token obligatorio

`http.mjs` expone el **mismo** juego de herramientas por HTTP, para clientes que no pueden lanzar un proceso local. Toda la lógica vive en `mcp-core.mjs`, compartida con el servidor por stdio: no hay dos versiones de las reglas.

```bash
TRAIL_MCP_TOKEN="un-token-largo-y-único" TRAIL_MCP_PORT=8792 node http.mjs
```

- `POST /mcp` — JSON-RPC 2.0. Exige la cabecera `Authorization: Bearer <token>`; sin ella responde `401`.
- `GET /healthz` — responde sin token si el servidor está vivo y si está en solo lectura.
- Variables: `TRAIL_MCP_TOKEN` (obligatoria, mínimo 16 caracteres: sin ella el proceso no abre el puerto), `TRAIL_MCP_HOST` (por defecto `127.0.0.1`), `TRAIL_MCP_PORT` (por defecto `8792`), `TRAIL_MCP_MAX_BODY` (1 MiB por defecto).
- Escucha **solo en el loopback** salvo que cambies `TRAIL_MCP_HOST`. Para acceso remoto se publica con Tailscale Serve, nunca abriendo el puerto a Internet.
- `TRAIL_MCP_READONLY=1` sigue valiendo y bloquea las mismas cuatro herramientas de escritura.

La configuración de un cliente remoto es la URL del proxy privado y el mismo token:

```json
{ "mcpServers": { "trail": { "url": "https://tu-equipo.ts.net/trail-mcp", "headers": { "Authorization": "Bearer <token>" } } } }
```

## 22. Varias IA conectadas a la vez (MetaMCP)

El servidor de Trail habla MCP por stdio y no abre puertos: cada cliente lo lanza en local. Para que Claude, Codex, Gemini u otra IA usen el mismo Trail a la vez y con permisos distintos, se pone delante **MetaMCP**, un agregador de MCP con autenticación.

- MetaMCP escucha en el puerto `12008` y se publica **solo en el loopback del host**; el acceso de fuera va por Tailscale Serve, nunca por un puerto abierto a Internet.
- Cada cliente entra con su propia clave (`sk_mt_…`) en la cabecera `Authorization: Bearer`. Se pueden crear endpoints separados: uno de **solo lectura** para consultar y otro de escritura para el agente de confianza.
- La configuración lista para copiar al VPS está en `mcp/`: `docker-compose.yml`, `example.env` y `trail-client.json`. Los pasos y las advertencias están en `docs/metamcp.md`.
- El registro de auditoría de Trail sigue siendo la última palabra: aunque MetaMCP autentique, cada cambio queda en `boards/.audit.log` con el nombre del cliente, y se consulta con `historial_auditoria`.

## 23. Atajos y detalles

- `Ctrl`/`⌘` + rueda: zoom. Rueda o arrastre con la mano: desplazar.
- Botón **Encuadrar** de la barra inferior: encuadra todas las casillas.
- Botón **Ver subpasos** de la barra inferior: muestra u oculta la lista de subpasos dentro de las casillas de la pizarra (dos pasos y el recuento). La ventana de la casilla los muestra siempre. La elección se recuerda por tablero en este navegador.
- `]`: pliega o despliega el panel lateral en la computadora.
- `Ctrl`/`⌘` + `Z` deshace; `Ctrl`/`⌘` + `Y` rehace. `Esc` cancela la conexión y cierra menús.
- Los cambios se guardan solos en este navegador; usa **Exportar → JSON** para fijarlos en el repositorio.

## 24. Automejora y versiones

Esta guía no es un documento aparte: es una parte del producto y se autogestiona.

- Vive en `guide.md` y la pestaña **Guía** la pinta dentro de la herramienta, con índice lateral y, al final, las **novedades de la versión** que salen de `config.json`.
- `tests/guia.test.mjs` falla si una herramienta MCP, una vista de la interfaz o una capacidad declarada existe en el código y no aparece explicada aquí. Por eso cada mejora que Trail se añade a sí misma obliga a ampliar esta guía en el mismo cambio.
- La versión que ves en la cabecera de la guía y el bloque de novedades se generan solos al publicar: no hay que editarlos a mano.

Trail también se modela a sí misma en el tablero `trail-evolution`: cada limitación o capacidad pendiente es una casilla. Cuando se completa un lote de mejoras, `node tools/automejora.mjs` ejecuta las comprobaciones, sube la versión, añade las novedades a `CHANGELOG.md` y deja el commit listo para publicar en GitHub.

- `node tools/automejora.mjs --diagnostico` revisa el repositorio y propone casillas nuevas para lo que falta.
- `node tools/automejora.mjs` cuenta las casillas hechas desde la última publicación; con el umbral alcanzado prepara la versión.
- `npm test` comprueba el análisis, los mapas y que esta guía documente lo que existe.

Cada publicación deja también una **etiqueta de Git** con la versión (`v0.15.0`, `v0.16.0`…) sobre el commit del lote, y la sube junto con él. La etiqueta es lo que permite volver atrás sin adivinar: `git checkout v0.15.0` te deja el repositorio exactamente como estaba en esa versión, y en GitHub aparece en **Tags** y en **Releases**. Sin etiqueta, una versión del `CHANGELOG` es solo un texto.

## 25. Bitácora de la evolución

Dentro de la pestaña **Guía**, debajo del texto, la herramienta pinta sola dos bloques que no se escriben a mano:

- **Funcionalidades de esta versión:** sale de la lista `features` de `config.json`. Cada función lleva su id, su nombre y la versión en la que entró, así que al añadir una capacidad basta declararla allí para que aparezca en la guía.
- **Novedades de esta versión:** sale de `changelog` en `config.json`, que escribe el propio `tools/automejora.mjs` al publicar.

Esa es la bitácora: la guía crece con la herramienta. Si una funcionalidad declarada no está explicada en el texto de `guide.md`, la prueba falla y el diagnóstico propone una casilla en el tablero de evolución para corregirlo.
