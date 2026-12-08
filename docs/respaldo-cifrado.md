# Respaldo cifrado de los tableros (restic)

Trail guarda los tableros como archivos JSON legibles. Eso es una ventaja para
trabajar y una desventaja para respaldar: quien tenga el archivo, lee todo.

Si los tableros llevan datos de negocio —cifras, clientes, precios—, el respaldo
debería ir **cifrado**. Para eso están los motores de respaldo: cifran en el
equipo antes de enviar nada, así que el servicio de turno solo ve bloques
ilegibles.

Este documento explica la receta con **restic**, que es el estándar de facto, y
menciona las alternativas. Trail no incluye ninguno de estos motores: no son
dependencias del proyecto, son herramientas del usuario.

## Por qué restic

- **Cifrado de extremo a extremo** (AES-256 + Poly1305) y verificación de
  integridad: si un bloque se corrompe, lo detecta.
- **Deduplicación**: dos respaldos del mismo tablero solo guardan lo que cambió.
- **Un solo binario**, sin servicio que mantener. Licencia BSD-2.
- **Muchos destinos**: carpeta local, SFTP, S3, Backblaze B2, y **cualquier
  servicio de rclone** (Drive, OneDrive, Dropbox, WebDAV).
- 37.8k estrellas en GitHub: menos que rclone porque es herramienta de
  especialistas, no de uso diario. Es la que usa el mundo del servidor.

## La combinación que resuelve el caso más común: restic + rclone + Drive

Cifra en el equipo y sube a Google Drive, sin que Drive vea nada legible.

```bash
# 1. Instalar las dos piezas (una vez)
#    Debian/Ubuntu:
sudo apt install restic rclone
#    macOS:  brew install restic rclone

# 2. Configurar el acceso a Drive (una vez, interactivo)
rclone config
#    n → nuevo remoto → nombre: gdrive → tipo: drive
#    deja el resto por defecto y autoriza en el navegador

# 3. Contraseña del repositorio cifrado (una vez)
#    Guárdala en tu gestor de contraseñas. Si la pierdes, los respaldos no se
#    pueden abrir: no hay recuperación.
mkdir -p ~/.config/restic && chmod 700 ~/.config/restic
openssl rand -base64 32 > ~/.config/restic/trail.pass
chmod 600 ~/.config/restic/trail.pass

# 4. Crear el repositorio cifrado dentro de Drive
export RESTIC_REPOSITORY="rclone:gdrive:Trail/respaldo-cifrado"
export RESTIC_PASSWORD_FILE="$HOME/.config/restic/trail.pass"
restic init
```

## Respaldo periódico

```bash
export RESTIC_REPOSITORY="rclone:gdrive:Trail/respaldo-cifrado"
export RESTIC_PASSWORD_FILE="$HOME/.config/restic/trail.pass"

# Respaldo de los tableros, con etiqueta para encontrarlo después
restic backup ~/trail-datos/boards --tag trail

# Qué hay guardado
restic snapshots --tag trail

# Limpieza: conserva 7 diarios y 4 semanales, y borra lo demás
restic forget --tag trail --keep-daily 7 --keep-weekly 4 --prune
```

En un cron semanal (domingo a las 03:00) queda solo:

```cron
0 3 * * 0 RESTIC_REPOSITORY="rclone:gdrive:Trail/respaldo-cifrado" RESTIC_PASSWORD_FILE=/root/.config/restic/trail.pass restic backup ~/trail-datos/boards --tag trail && RESTIC_REPOSITORY="rclone:gdrive:Trail/respaldo-cifrado" RESTIC_PASSWORD_FILE=/root/.config/restic/trail.pass restic forget --tag trail --keep-daily 7 --keep-weekly 4 --prune
```

## Recuperar

```bash
# Todo el último respaldo a una carpeta temporal, para mirar antes de pisar nada
restic restore latest --target /tmp/restaurado

# Solo un tablero
restic restore latest --target /tmp/restaurado --include ~/trail-datos/boards/mi-tablero.json

# Cuando estés seguro, copia el archivo a boards/ y recarga la herramienta
```

Antes de restaurar sobre la carpeta buena, exporta lo que tengas: restaurar es
una sobrescritura.

## Alternativas al mismo problema

| Motor | Ventaja | Cuándo elegirlo | Estrellas |
|---|---|---|---|
| **restic** | Integridad verificable, `rclone:` de serie | Servidor, Drive/S3, uso serio | 37.8k |
| **kopia** | Interfaz gráfica, buena velocidad incremental | Si prefieres GUI a comandos | 15.1k |
| **BorgBackup** | Maduro, muy probado en Linux | Servidores antiguos con SSH | 13.9k |

Todos cifran en el origen y deduplican. La diferencia práctica es la interfaz y
el destino; el resultado, el mismo: respaldos que no se pueden leer sin la
contraseña.

## Lo que Trail no hace, a propósito

- **No guarda contraseñas ni claves.** La contraseña de restic vive en tu gestor
  de contraseñas o en un archivo con permisos 600, nunca en el repositorio.
- **No incluye restic como dependencia.** Son binarios externos; si mañana
  desaparecen, tus archivos JSON siguen ahí, legibles, sin pasar por ninguna
  herramienta.
- **No cifra los tableros en disco.** Si quieres eso, el cifrado va en el disco
  (LUKS, FileVault, BitLocker), no en la herramienta: un tablero cifrado dejaría
  de ser texto legible y rompería el formato `trail/1`.

## Resumen en una línea

`npm run respaldo` hace el paquete con integridad; **restic con backend rclone**
lo cifra y lo deja en tu Drive. Cada pieza hace una cosa y ninguna guarda tus
claves.
