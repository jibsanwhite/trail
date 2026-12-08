# Seguridad

## Qué hace Trail con los datos

- La web no envía nada a ningún servidor: los cambios se guardan en el
  `localStorage` del navegador y solo salen si tú exportas el JSON.
- El servidor MCP habla por **stdio** con el cliente local. No abre puertos
  ni tiene autenticación porque no hay red de por medio.
- El repo no contiene credenciales, tableros personales ni cifras de negocio.

## Qué no debe entrar en el repo

Tableros reales, tokens, claves, IPs de infraestructura, rutas locales,
capturas con datos de clientes. `.gitignore` cubre los tableros privados,
pero la comprobación final es humana.

## Reportar un problema

Abre un aviso privado en
[Security advisories](https://github.com/jibsanwhite/trail/security/advisories/new)
en lugar de un issue público. Incluye versión de Node, pasos y el impacto que
ves. No publiques datos de negocio en el aviso: reduce el caso a un mapa
mínimo.
