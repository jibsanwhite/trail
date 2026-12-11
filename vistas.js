// vistas.js — Lógica pura de las vistas. Sin DOM, sin estado, sin dependencias.
//
// Vive aquí para poder probarla con Node y usarla en el navegador: las mismas
// funciones deciden qué se muestra en «Hoy», cómo se reparten las columnas del
// tablero y qué se guarda en la papelera o en el historial.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Vistas = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ESTADOS = ['idea', 'en-curso', 'bloqueado', 'hecho'];
  var ETIQUETAS = { idea: 'Idea', 'en-curso': 'En curso', bloqueado: 'Bloqueado', hecho: 'Hecho' };
  var MAX_HISTORIAL = 25;

  function lista(x) { return Array.isArray(x) ? x : []; }
  function texto(x) { return x === null || x === undefined ? '' : String(x); }

  // ── Kanban ────────────────────────────────────────────────────────────────
  // Cuatro columnas fijas: el orden no depende de los datos, así que dos
  // personas con el mismo tablero ven siempre las columnas en el mismo sitio.
  function agrupar(nodes) {
    var out = { idea: [], 'en-curso': [], bloqueado: [], hecho: [] };
    for (var i = 0; i < lista(nodes).length; i++) {
      var n = nodes[i];
      if (!n || !n.id) continue;
      var col = out[n.status] ? n.status : 'idea';
      out[col].push(n);
    }
    return out;
  }

  // ── «Qué puedo hacer hoy» ─────────────────────────────────────────────────
  // Una casilla está bloqueada si de ella sale una conexión hacia otra que no
  // está hecha (en Trail la flecha se lee: «origen depende de destino»).
  function bloqueos(model) {
    var nodes = lista(model && model.nodes);
    var porId = {};
    for (var i = 0; i < nodes.length; i++) if (nodes[i]) porId[nodes[i].id] = nodes[i];
    var motivo = {};
    for (var j = 0; j < lista(model && model.edges).length; j++) {
      var e = model.edges[j];
      if (!e || !porId[e.from] || !porId[e.to]) continue;
      if (porId[e.to].status === 'hecho') continue;
      (motivo[e.from] = motivo[e.from] || []).push(porId[e.to].title);
    }
    return motivo;
  }

  function hoy(model, ahora) {
    var nodes = lista(model && model.nodes).filter(function (n) { return n && n.id; });
    var motivo = bloqueos(model);
    var out = { enCurso: [], listas: [], bloqueadas: [], hechas: 0, total: nodes.length, fecha: texto(ahora) };
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.status === 'hecho') { out.hechas++; continue; }
      var razones = motivo[n.id] || [];
      if (razones.length) out.bloqueadas.push({ node: n, espera: razones });
      else if (n.status === 'en-curso') out.enCurso.push(n);
      else out.listas.push(n);
    }
    var porTitulo = function (a, b) { return texto(a.title).localeCompare(texto(b.title), 'es'); };
    out.enCurso.sort(porTitulo);
    out.listas.sort(porTitulo);
    out.bloqueadas.sort(function (a, b) { return porTitulo(a.node, b.node); });
    return out;
  }

  // ── Papelera ──────────────────────────────────────────────────────────────
  // Borrar no destruye: la casilla y sus conexiones se guardan con su fecha y
  // se pueden devolver. Las conexiones solo vuelven si sus dos extremos existen.
  function aPapelera(model, ids, fecha, autor) {
    var borrar = {};
    for (var i = 0; i < lista(ids).length; i++) borrar[ids[i]] = true;
    var quedan = [];
    var fuera = [];
    for (var j = 0; j < lista(model && model.nodes).length; j++) {
      var n = model.nodes[j];
      if (n && borrar[n.id]) fuera.push({ node: n, deletedAt: texto(fecha) });
      else quedan.push(n);
    }
    var aristasQuedan = [];
    var aristasFuera = [];
    for (var k = 0; k < lista(model && model.edges).length; k++) {
      var e = model.edges[k];
      if (e && borrar[e.from]) aristasFuera.push(e);
      else if (e && borrar[e.to]) aristasFuera.push(e);
      else aristasQuedan.push(e);
    }
    // Cada casilla borrada arrastra sus propias conexiones en su entrada.
    var entradas = fuera.map(function (f) {
      return {
        node: f.node,
        deletedAt: f.deletedAt,
        deletedBy: texto(autor) || 'interfaz',
        edges: aristasFuera.filter(function (e) { return e.from === f.node.id || e.to === f.node.id; }),
      };
    });
    return {
      nodes: quedan,
      edges: aristasQuedan,
      trash: lista(model && model.trash).concat(entradas),
    };
  }

  // Un elemento de la papelera puede quedarse como camino aparcado: no cuenta
  // para el avance, pero sus conexiones se conservan para proponer una ruta B.
  function aVariantes(model, id, fecha) {
    var trash = lista(model && model.trash);
    var encontrada = null, resto = [];
    for (var i = 0; i < trash.length; i++) {
      var t = trash[i];
      if (!encontrada && t && t.node && t.node.id === id) encontrada = t;
      else resto.push(t);
    }
    if (!encontrada) return null;
    return {
      trash: resto,
      variants: lista(model && model.variants).concat([{
        node: encontrada.node,
        edges: lista(encontrada.edges),
        archivedAt: texto(fecha),
        deletedAt: encontrada.deletedAt,
        deletedBy: encontrada.deletedBy,
      }]),
    };
  }

  function restaurarVariante(model, id) {
    var variants = lista(model && model.variants);
    var entrada = null, resto = [];
    for (var i = 0; i < variants.length; i++) {
      var v = variants[i];
      var n = v && v.node ? v.node : v;
      if (!entrada && n && n.id === id) entrada = v;
      else resto.push(v);
    }
    if (!entrada) return null;
    var node = entrada.node || entrada;
    var nodes = lista(model.nodes).concat([node]);
    var existentes = {};
    for (var j = 0; j < lista(model.edges).length; j++) existentes[model.edges[j].id] = true;
    var ids = {};
    for (var k = 0; k < nodes.length; k++) ids[nodes[k].id] = true;
    var nuevas = lista(entrada.edges).filter(function (e) {
      return e && !existentes[e.id] && ids[e.from] && ids[e.to];
    });
    return { nodes: nodes, edges: lista(model.edges).concat(nuevas), variants: resto, node: node, recuperadas: nuevas.length };
  }

  function restaurar(model, id) {
    var trash = lista(model && model.trash);
    var entrada = null;
    var resto = [];
    for (var i = 0; i < trash.length; i++) {
      if (!entrada && trash[i] && trash[i].node && trash[i].node.id === id) entrada = trash[i];
      else resto.push(trash[i]);
    }
    if (!entrada) return null;
    var nodes = lista(model.nodes).concat([entrada.node]);
    var existentes = {};
    for (var j = 0; j < lista(model.edges).length; j++) existentes[model.edges[j].id] = true;
    var idsNodos = {};
    for (var k = 0; k < nodes.length; k++) idsNodos[nodes[k].id] = true;
    var nuevas = lista(entrada.edges).filter(function (e) {
      return e && !existentes[e.id] && idsNodos[e.from] && idsNodos[e.to];
    });
    return { nodes: nodes, edges: lista(model.edges).concat(nuevas), trash: resto, node: entrada.node, recuperadas: nuevas.length };
  }

  // ── Historial por casilla ─────────────────────────────────────────────────
  // Cada cambio guarda una copia del estado anterior de esa casilla. Se limita
  // el número de copias para que un tablero muy editado no llene el navegador.
  function historialAñadir(historial, id, estado, fecha) {
    var h = {};
    var base = historial && typeof historial === 'object' ? historial : {};
    for (var k in base) if (Object.prototype.hasOwnProperty.call(base, k)) h[k] = lista(base[k]).slice();
    var copia = JSON.parse(JSON.stringify(estado));
    var previa = h[id] && h[id].length ? h[id][h[id].length - 1] : null;
    if (previa && JSON.stringify(previa.estado) === JSON.stringify(copia)) return h;
    h[id] = lista(h[id]).concat([{ ts: texto(fecha), estado: copia }]);
    if (h[id].length > MAX_HISTORIAL) h[id] = h[id].slice(h[id].length - MAX_HISTORIAL);
    return h;
  }

  function historialDe(historial, id) {
    var h = historial && historial[id];
    return lista(h).slice().reverse();
  }

  return {
    ESTADOS: ESTADOS,
    ETIQUETAS: ETIQUETAS,
    MAX_HISTORIAL: MAX_HISTORIAL,
    agrupar: agrupar,
    bloqueos: bloqueos,
    hoy: hoy,
    aPapelera: aPapelera,
    restaurar: restaurar,
    aVariantes: aVariantes,
    restaurarVariante: restaurarVariante,
    historialAñadir: historialAñadir,
    historialDe: historialDe,
  };
});
