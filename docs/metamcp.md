# Varias IA sobre el mismo Trail (MetaMCP)

Trail expone sus mapas por MCP **por stdio**: cada cliente lanza `server.mjs` en su
propia máquina. Eso está bien para un agente local, pero no permite que Claude,
Codex, Gemini y otro cliente compartan el mismo tablero a la vez ni que tengan
permisos distintos.

Para eso se pone delante [MetaMCP](https://github.com/metatool-ai/metamcp), un
agregador de servidores MCP con autenticación por clave de API, endpoints
separados y filtros de herramientas.

## Qué queda montado

```
cliente IA ──HTTPS (Tailscale)──> MetaMCP :12008 ──stdio──> node /trail/server.mjs
                                        │
                                        └── Postgres (solo red interna)
```

- MetaMCP escucha **solo en `127.0.0.1:12008`** del host. No se abre a Internet.
- El acceso de fuera va por **Tailscale Serve**, que ya usas para el panel de
  Hermes Privado, pero en un puerto propio (`8443`) para no pisar la ruta `/`.
- Trail sigue guardando los mapas y la auditoría en `boards/`; MetaMCP solo
  transporta y autentica.
- Cada cliente recibe su propia clave `sk_mt_…` y puede tener un endpoint de
  **solo lectura** distinto del de escritura.

## Requisitos

- Docker y Docker Compose en el VPS (se lanzan desde hPanel o por Tailscale SSH;
  la sesión de Hermes no llega al socket de Docker).
- El repo de Trail en el host, por ejemplo `/opt/trail`.
- Tailscale activo en el VPS con Serve habilitado.

## Pasos

1. Copia el repo de Trail al host y entra en él:

   ```bash
   cd /opt/trail
   cp mcp/example.env mcp/.env
   ```

2. Edita `mcp/.env`: cambia `POSTGRES_PASSWORD` y `BETTER_AUTH_SECRET`
   (`openssl rand -hex 32`). Si el repo no está en `/opt/trail`, ajusta
   `TRAIL_HOST_DIR` y `TRAIL_DATA_HOST_DIR` (por ejemplo `/srv/trail` y `/srv/trail-datos`).
   `mcp/.env` está ignorado por git; no lo subas.

3. Arranca los contenedores:

   ```bash
   docker compose -f mcp/docker-compose.yml --env-file mcp/.env up -d
   docker compose -f mcp/docker-compose.yml ps
   ```

4. Comprueba que el contenedor de MetaMCP puede ejecutar Node (Trail lo
   necesita para el stdio):

   ```bash
   docker exec trail-metamcp node -v
   ```

   Si no hubiera Node, monta un sidecar con `node:20-alpine` y `mcp-proxy` y
   conecta MetaMCP por HTTP a ese sidecar; no cambies el resto del diseño.

5. Abre el panel de MetaMCP **desde el host** (no lo expongas a Internet):

   ```bash
   ssh -L 12008:127.0.0.1:12008 usuario@tu-vps
   # y en el navegador: http://127.0.0.1:12008

   Desde el móvil no hay túnel: publica primero con Tailscale Serve (paso 8) y abre
   `https://<tu-vps>.tailXXXX.ts.net:8443` en el navegador del teléfono. Si Better Auth
   rechaza el alta por el origen, pon `APP_URL=https://<tu-vps>.tailXXXX.ts.net:8443` en
   `mcp/.env` y reinicia el contenedor.
   ```

   Crea la cuenta de administración (Better Auth). No compartas esa cuenta con
   los clientes de IA: ellos usan claves de API.

6. Registra Trail como servidor MCP de tipo **STDIO**, dos veces. Lo más rápido es el
   botón **Import JSON** de la pantalla *MCP Servers*: pega el contenido de
   `mcp/trail-servers.json` y pulsa Import (crea los dos de una vez). Si los haces a
   mano, estos son los campos:

   | Campo | `trail` | `trail-lectura` |
   |---|---|---|
   | Name | `trail` | `trail-lectura` |
   | Type | STDIO | STDIO |
   | Command | `node` | `node` |
   | Arguments | `/trail/server.mjs` | `/trail/server.mjs` |
   | Env (una por línea) | `RUTA_BOARDS_DIR=/trail-datos`<br>`TRAIL_AGENT=metamcp` | las dos anteriores y además<br>`TRAIL_MCP_READONLY=1` |
   | Ownership | Private | Private |

   Los tableros que se usan en el día a día están en `/trail-datos` (la carpeta de datos
   privados, montada por el compose). `/trail/boards` es el repo público y solo tiene los
   de ejemplo: si apuntas ahí, el panel sale vacío y parece que MetaMCP no funciona.

   Al guardar, abre cada servidor y comprueba que conecta y lista las 10 herramientas.

7. Crea **dos namespaces**, uno por servidor — no uno con los dos: un endpoint solo
   puede apuntar a un namespace, así que para tener un endpoint de solo lectura y otro
   de escritura hacen falta dos.

   - Namespace `trail` → marca solo el servidor `trail` (lectura y escritura).
   - Namespace `trail-lectura` → marca solo el servidor `trail-lectura`.

   Después, en *Endpoints*, crea uno por namespace con el mismo nombre (`trail` y
   `trail-lectura`), activa **API Key Authentication** en los dos y genera en
   *API Keys* una clave por cliente (`sk_mt_…`). La clave se muestra una sola vez.
   La clave identifica al cliente, pero **no está atada a un endpoint**: lo que limita
   las herramientas es la URL, así que a una IA de solo consulta se le da únicamente la
   URL `…/metamcp/trail-lectura/mcp`.

8. Publica MetaMCP por Tailscale Serve en un puerto propio:

   ```bash
   sudo tailscale serve --bg --https=8443 http://127.0.0.1:12008
   sudo tailscale serve status
   ```

   Queda en `https://<tu-vps>.tailXXXX.ts.net:8443`, solo dentro de tu tailnet.
   No uses `--set-path /metamcp`: MetaMCP es una aplicación Next.js y un prefijo
   de ruta rompe sus recursos estáticos.

9. Prueba el endpoint antes de dárselo a una IA:

   ```bash
   curl -s https://TU-VPS.tailXXXX.ts.net:8443/metamcp/trail/mcp \
     -H 'Authorization: Bearer sk_mt_TU_CLAVE' \
     -H 'Content-Type: application/json' \
     -H 'Accept: application/json, text/event-stream' \
     -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
   ```

   Debe devolver las 10 herramientas de Trail.

10. Copia `mcp/trail-client.json` en la configuración del cliente, sustituyendo
    host y claves. Para Claude Code, el bloque `mcpServers` va en `.mcp.json` del
    proyecto o en la configuración del usuario; en Gemini CLI y otros clientes,
    en su archivo equivalente.

## Permisos de la carpeta de datos

Los servidores STDIO leen los tableros de `/trail-datos`. Si esa carpeta vive en el host
bajo `/root` (cuando el repo vive en el home de root), el usuario de
la imagen de MetaMCP no puede atravesarla: `docker exec trail-metamcp ls /trail-datos`
responde *Permission denied* y todos los servidores acaban en error. Por eso el compose
arranca el contenedor con `user: "0:0"`. Comprobación rápida:

```bash
sudo docker exec trail-metamcp ls /trail-datos | head -3
```

## Seguridad y auditoría

- **Nunca** publiques el puerto `12008` en `0.0.0.0`. El compose ya lo fija a
  `127.0.0.1`.
- Una clave por cliente y por rol. Si una se filtra, se revoca en MetaMCP sin
  tocar las demás.
- La IA de consulta va siempre al endpoint `trail-lectura`.
- Cada escritura queda en `boards/.audit.log` con cliente, herramienta, casilla
  y antes/después. Se consulta con la herramienta `historial_auditoria` o con
  `tail -n 20 /opt/trail/boards/.audit.log`.
- Copia de seguridad de `boards/*.json`: son la fuente de verdad del tablero.
- `docker compose -f mcp/docker-compose.yml down` detiene MetaMCP sin tocar los
  mapas ni la configuración de Tailscale.

## Coste y mantenimiento

MetaMCP es software libre (MIT) y corre en el propio VPS: no hay cuota por
consulta. Consume alrededor de 2–4 GB de RAM con Postgres, así que conviene
vigilar la memoria del VPS si comparte espacio con Hermes y otros servicios.
Actualizar: `docker compose -f mcp/docker-compose.yml pull && ... up -d`.
