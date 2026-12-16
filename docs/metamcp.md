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

6. Registra Trail como servidor MCP de tipo **STDIO**, dos veces:

   | Nombre | Comando | Argumentos | Variables |
   |---|---|---|---|
   | `trail` | `node` | `/trail/server.mjs` | `RUTA_BOARDS_DIR=/trail-datos`, `TRAIL_AGENT=metamcp` |
   | `trail-lectura` | `node` | `/trail/server.mjs` | `RUTA_BOARDS_DIR=/trail-datos`, `TRAIL_AGENT=metamcp-lectura`, `TRAIL_MCP_READONLY=1` |

   Los tableros que se usan en el día a día están en `/trail-datos` (la carpeta de datos
   privados, montada por el compose). `/trail/boards` es el repo público y solo tiene los
   de ejemplo: si apuntas ahí, el panel sale vacío y parece que MetaMCP no funciona.

   El segundo es el mismo servidor en modo solo lectura: rechaza
   `crear_mapa`, `crear_actualizar_casilla`, `cambiar_estado` y
   `gestionar_dependencia`, y deja consultar y proyectar.

7. Crea un **namespace** con los dos servidores y dos **endpoints**:

   - `trail` → solo el servidor `trail` (lectura y escritura).
   - `trail-lectura` → solo el servidor `trail-lectura`.

   Activa la autenticación por clave de API en ambos endpoints y genera una
   clave por cliente. La clave se muestra una sola vez; guárdala en el gestor
   de contraseñas.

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
