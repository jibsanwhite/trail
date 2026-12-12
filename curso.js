/* curso.js — pinta un tablero en modo curso: módulos, prácticas y avance.
   Un solo renderizador para dos casas: la web de Trail y el panel.
   Depende de curso.css. Sin frameworks y sin red: recibe el tablero ya leído. */
(function () {
  'use strict';

  var ESTADOS = { idea: 'Idea', 'en-curso': 'En curso', bloqueado: 'Bloqueado', hecho: 'Hecho' };

  function el(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
  }

  // Cómo se comprueba cada práctica, a partir del campo verify.
  function verif(n) {
    var v = String((n && n.verify) || '').trim();
    if (!v) return null;
    if (v.indexOf('file:') === 0) return { tipo: 'archivo', etiqueta: 'Auto · archivo', detalle: v.slice(5) };
    if (v.indexOf('ai:') === 0) return { tipo: 'ia', etiqueta: 'Auto · IA', detalle: v.slice(3) };
    if (v.indexOf('quiz:') === 0) return { tipo: 'quiz', etiqueta: 'Auto · cuestionario', detalle: v.slice(5) };
    if (v === 'manual') return { tipo: 'manual', etiqueta: 'Manual', detalle: '' };
    return { tipo: 'otro', etiqueta: v, detalle: '' };
  }

  function esModulo(n) { return n && n.kind === 'modulo'; }

  // Cuentas de un curso: lo que se muestra en la cabecera y en el catálogo.
  function info(board) {
    var nodos = (board && board.nodes) || [];
    var practicas = nodos.filter(function (n) { return !esModulo(n); });
    var hechas = practicas.filter(function (n) { return n.status === 'hecho'; });
    var labs = practicas.filter(function (n) { return String(n.verify || '').indexOf('file:') === 0; });
    var autos = practicas.filter(function (n) { var v = verif(n); return v && v.tipo !== 'manual'; });
    return {
      modulos: nodos.filter(esModulo).length,
      practicas: practicas.length,
      hechas: hechas.length,
      laboratorios: labs.length,
      auto: autos.length,
      pct: practicas.length ? Math.round(100 * hechas.length / practicas.length) : 0
    };
  }

  // Cada práctica cuelga del primer módulo del que dependa (o de ninguno).
  function agrupar(board) {
    var nodos = (board && board.nodes) || [];
    var edges = (board && board.edges) || [];
    var porId = {};
    nodos.forEach(function (n) { porId[n.id] = n; });
    var deps = {};
    nodos.forEach(function (n) { deps[n.id] = []; });
    edges.forEach(function (e) { if (deps[e.from] && porId[e.to]) deps[e.from].push(e.to); });

    var moduloDe = function (n) {
      if (esModulo(n)) return null;
      var visto = {}, cola = (deps[n.id] || []).slice();
      while (cola.length) {
        var id = cola.shift();
        if (visto[id]) continue;
        visto[id] = 1;
        var x = porId[id];
        if (!x) continue;
        if (esModulo(x)) return x.id;
        cola = cola.concat(deps[x.id] || []);
      }
      return null;
    };

    var secciones = {}, sueltas = [], modulos = [];
    nodos.forEach(function (n) {
      if (esModulo(n)) { modulos.push(n); secciones[n.id] = []; }
    });
    nodos.forEach(function (n) {
      if (esModulo(n)) return;
      var m = moduloDe(n);
      if (m && secciones[m]) secciones[m].push(n);
      else sueltas.push(n);
    });
    return { modulos: modulos, secciones: secciones, sueltas: sueltas, deps: deps, porId: porId };
  }

  function pintar(cont, board, opts) {
    if (!cont) return;
    opts = opts || {};
    var c = info(board);
    var g = agrupar(board);

    var cab = el('header', 'cursoCab');
    var izq = el('div', 'cursoCabTxt');
    izq.appendChild(el('span', 'cursoChip', opts.etiqueta || 'Curso'));
    izq.appendChild(el('h1', null, board.title || board.key || 'Curso'));

    var partes = [];
    if (board.description) partes.push(board.description);
    partes.push(c.modulos + ' módulos');
    partes.push(c.practicas + ' prácticas');
    partes.push(c.laboratorios + ' laboratorios');
    partes.push(c.auto + ' con verificación automática');
    izq.appendChild(el('p', null, partes.join(' · ')));

    if (opts.onTodos) {
      var todos = el('button', 'btn', 'Todos los cursos');
      todos.type = 'button';
      todos.onclick = opts.onTodos;
      izq.appendChild(todos);
    }

    var der = el('div', 'cursoProg');
    var barra = el('div', 'cursoBar');
    var rell = el('span');
    rell.style.width = c.pct + '%';
    barra.appendChild(rell);
    der.appendChild(el('strong', null, c.pct + '%'));
    der.appendChild(barra);
    der.appendChild(el('small', null, c.hechas + ' de ' + c.practicas + ' prácticas hechas'));
    cab.appendChild(izq);
    cab.appendChild(der);

    var cuerpo = el('div', 'cursoCuerpo');

    function pintarLeccion(n) {
      var card = el('article', 'leccion' + (n.status === 'hecho' ? ' hecha' : '') + (n.status === 'bloqueado' ? ' bloq' : ''));
      var punto = el('span', 'leccionPunto');
      punto.dataset.estado = n.status || 'idea';
      var txt = el('div', 'leccionTxt');
      var linea = el('div', 'leccionLinea');
      linea.appendChild(el('strong', null, n.title));
      var v = verif(n);
      if (v) {
        var chip = el('span', 'verifChip ' + v.tipo, v.etiqueta);
        chip.title = v.detalle ? (v.tipo === 'archivo' ? 'Comprueba el archivo ' + v.detalle : 'Lo evalúa la IA con la regla ' + v.detalle) : 'Se marca a mano';
        linea.appendChild(chip);
      }
      txt.appendChild(linea);
      var meta = [ESTADOS[n.status] || n.status || 'Idea'];
      if (n.status !== 'hecho' && n.progress !== null && n.progress !== undefined) meta.push(n.progress + '%');
      if (n.status === 'bloqueado') {
        var pend = (g.deps[n.id] || []).filter(function (id) { return g.porId[id] && g.porId[id].status !== 'hecho'; });
        if (pend.length) meta.push('requiere ' + (g.porId[pend[0]] ? g.porId[pend[0]].title : pend[0]));
      }
      txt.appendChild(el('span', 'leccionMeta', meta.join(' · ')));
      card.appendChild(punto);
      card.appendChild(txt);
      if (opts.onEditar) {
        card.style.cursor = 'pointer';
        card.onclick = function () { opts.onEditar(n); };
      }
      return card;
    }

    g.modulos.forEach(function (mod) {
      var hijos = g.secciones[mod.id] || [];
      var hechasHijos = hijos.filter(function (h) { return h.status === 'hecho'; }).length;
      var pctMod = hijos.length ? Math.round(100 * hechasHijos / hijos.length) : (Number(mod.progress) || 0);
      var estadoMod = hijos.length ? (hechasHijos === hijos.length ? 'hecho' : (hechasHijos ? 'en-curso' : 'idea')) : (mod.status || 'idea');

      var sec = el('section', 'modulo');
      var cab2 = el('div', 'moduloCab');
      var m = el('div', 'moduloTit');
      m.appendChild(el('h2', null, mod.title));
      m.appendChild(el('span', 'moduloMeta', hechasHijos + '/' + hijos.length + ' prácticas · ' + pctMod + '%'));
      cab2.appendChild(m);
      cab2.appendChild(el('span', 'moduloEstado ' + estadoMod,
        estadoMod === 'hecho' ? 'completo' : (estadoMod === 'en-curso' ? 'en curso' : (estadoMod === 'bloqueado' ? 'bloqueado' : 'pendiente'))));
      sec.appendChild(cab2);
      var pbar = el('div', 'moduloBar');
      var span = el('span');
      span.style.width = pctMod + '%';
      pbar.appendChild(span);
      sec.appendChild(pbar);
      hijos.forEach(function (h) { sec.appendChild(pintarLeccion(h)); });
      if (!hijos.length) sec.appendChild(el('p', 'moduloVacio', 'Sin prácticas colgando todavía.'));
      cuerpo.appendChild(sec);
    });

    if (g.sueltas.length) {
      var sec2 = el('section', 'modulo sueltas');
      var cab3 = el('div', 'moduloCab');
      var t = el('div', 'moduloTit');
      t.appendChild(el('h2', null, g.modulos.length ? 'Otras etapas' : 'Etapas'));
      cab3.appendChild(t);
      sec2.appendChild(cab3);
      g.sueltas.forEach(function (n) { sec2.appendChild(pintarLeccion(n)); });
      cuerpo.appendChild(sec2);
    }

    cont.replaceChildren(cab, cuerpo);
  }

  window.Curso = { pintar: pintar, info: info };
})();
