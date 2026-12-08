# Cómo contribuir

Trail es pequeño y sin dependencias: todo se hace con Node 20 o superior y Git.

## Entorno

```bash
git clone https://github.com/jibsanwhite/trail.git
cd trail
npm run check     # sintaxis
npm test          # pruebas del análisis
npm run validate  # tableros de boards/ contra trail/1
node server.mjs   # servidor MCP por stdio
```

No hace falta `npm install`: el proyecto no tiene dependencias.

## Ramas y commits

- Parte siempre de `main` actualizado y trabaja en una rama corta:
  `feat/…`, `fix/…`, `docs/…`, `chore/…`.
- Un commit = un cambio con sentido. Mensajes en
  [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):
  `feat(analisis): detectar ciclos por arista`, `fix(web): conservar zoom al recargar`.
- Los cambios llegan a `main` con un Pull Request, aunque seas el único autor:
  así el CI corre antes de mezclar.

## `main` está protegida

La rama `main` tiene una regla activa en GitHub que **no admite excepciones**, ni
para el propietario del repositorio:

- no se puede borrar;
- no se puede reescribir con `force-push`;
- todo cambio entra por Pull Request;
- para mezclar, las tres comprobaciones del CI tienen que estar en verde:
  `Pruebas (Node 20)`, `Pruebas (Node 22)` y `Validar tableros`.

Si el push directo falla con «push declined due to repository rule violations»,
es esto funcionando: crea la rama y abre el PR.


## Qué debe cumplir un cambio

1. **Sin dependencias nuevas.** El servidor MCP y el análisis son Node puro a propósito.
2. **Determinismo.** `analyze.js` no puede mirar la fecha, el azar ni la red: el mismo mapa da siempre el mismo resultado.
3. **Pruebas.** Si tocas una regla del análisis, añade o ajusta su prueba en `tests/analyze.test.mjs`. Si añades una regla, documéntala en la cabecera de `analyze.js` y en `AI.md`.
4. **Compatibilidad del formato.** Cambiar `trail/1` rompe tableros existentes: propón un formato nuevo (`trail/2`) en lugar de alterar el actual.
5. **Datos privados fuera.** Nada de tableros personales, rutas locales, IPs, credenciales ni cifras de negocio en el repo; el tablero de ejemplo debe ser genérico.

## Pull Requests

El PR debe explicar qué cambia, por qué y cómo se comprobó. La plantilla pide lo mínimo.
Los PR que cambian el formato o el análisis deben indicar qué tableros existentes se ven afectados.

## Licencia

Al contribuir aceptas que tu aporte se publique bajo la licencia MIT del proyecto (ver `LICENSE`).
