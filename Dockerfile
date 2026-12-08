# Trail — contenedor del tablero (solo lectura, red privada)
FROM nginx:1.27-alpine

LABEL org.opencontainers.image.title="trail-board" \
      org.opencontainers.image.description="Tablero Trail en formato trail/1, servido como estático" \
      org.opencontainers.image.source="https://github.com/jibsanwhite/trail"

COPY nginx.conf /etc/nginx/conf.d/default.conf

# Solo los archivos que el tablero necesita en tiempo de ejecución.
COPY index.html focus.html style.css focus.css analyze.js vistas.js board.js assist.js focus.js guide.md config.json /usr/share/nginx/html/
COPY boards /usr/share/nginx/html/boards
COPY processes /usr/share/nginx/html/processes

RUN chown -R nginx:nginx /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
