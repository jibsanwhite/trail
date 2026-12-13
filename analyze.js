// analyze.js — Análisis determinista para mapas en formato trail/1.
//
// Sin IA, sin red, sin estado: dado un mapa, calcula siempre lo mismo.
// Funciona en el navegador (global) y en Node (module.exports).
//
// REGLAS (todas documentadas, ninguna depende de la fecha ni del azar):
// 1. Una arista from -> to significa "from DEPENDE DE to".
// 2. Avance del mapa: media de los `progress` numéricos (0-100). Las casillas
//    sin avance no cuentan. `hecho` es aparte: % de casillas con status hecho.
// 3. Bloqueado: status 'bloqueado', o depender (directa o transitivamente)
//    de una casilla con status 'bloqueado'.
// 4. En espera: no hecho, no bloqueado, con al menos una dependencia sin terminar.
// 5. Listo: no hecho, no bloqueado y todas sus dependencias en 'hecho'
//    (o sin dependencias). Son las casillas sobre las que se puede actuar ya.
// 6. Próximo paso: de las listas, la que más casillas dependen de ella;
//    en empate, la primera en el orden del tablero.
// 7. Huérfano: casilla sin ninguna arista (ni entra ni sale).
// 8. Ciclo: cadena de dependencias que vuelve a su inicio (A depende de B,
//    B depende de A, ...). Se detecta y se lista; un ciclo no bloquea el resto
//    del análisis.
// 9. Problemas: ids duplicados, aristas a casillas inexistentes, status o tipo
//    fuera de los valores válidos, progress fuera de 0-100, formato distinto
//    de trail/1. Los nodos y aristas con problemas se excluyen del análisis y
//    se listan para corregirlos.
(function (global, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (global) { global.analyzeRoute = api.analyzeRoute; global.validateRoute = api.validateRoute; global.layoutLevels = api.layoutLevels; global.projectPath = api.projectPath; global.TRAIL_FORMAT = api.VERSION; }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var VERSION = 'trail/1';
  var STATUSES = ['idea', 'en-curso', 'bloqueado', 'hecho'];
  var TYPES = ['idea', 'task', 'repo'];
  var STATUS_LABEL = { idea: 'Idea', 'en-curso': 'En curso', bloqueado: 'Bloqueado', hecho: 'Hecho' };

  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isStr(v) { return typeof v === 'string'; }
  function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }

  function validateRoute(model) {
    var problems = [];
    if (!isObj(model)) return { ok: false, problems: ['el mapa no es un objeto JSON'] };
    if (model.format !== VERSION) problems.push('format debe ser "trail/1" (viene: ' + JSON.stringify(model.format) + ')');
    if (!isStr(model.key) || !/^[a-z0-9-]{2,64}$/.test(model.key)) problems.push('key debe ser a-z0-9- entre 2 y 64 caracteres');
    if (model.mode !== undefined && ['board', 'course'].indexOf(model.mode) < 0) problems.push('mode debe ser "board" o "course"');
    // Materias y tipo son opcionales; si vienen, tienen que ser coherentes.
    var TIPOS = ['ruta', 'destreza', 'desde-cero', 'buenas-practicas'];
    if (model.materia !== undefined) {
      if (!Array.isArray(model.materia)) problems.push('materia debe ser una lista de etiquetas');
      else if (model.materia.length > 6) problems.push('materia admite como mucho 6 etiquetas');
      else for (var i = 0; i < model.materia.length; i++) {
        var t = model.materia[i];
        if (typeof t !== 'string' || !/^[a-z0-9-]{1,23}$/.test(t)) problems.push('materia no válida: ' + String(t));
      }
    }
    if (model.tipo !== undefined && model.tipo !== '' && TIPOS.indexOf(model.tipo) < 0) problems.push('tipo no válido: ' + String(model.tipo));
    // Campos de la incubadora: opcionales y con tope, para que un tablero no engorde.
    var FECHAS = /^\d{4}-\d{2}-\d{2}$/;
    (model.nodes || []).forEach(function (n) {
      if (!isObj(n)) return;
      if (n.keywords !== undefined) {
        if (!Array.isArray(n.keywords)) problems.push('nodo ' + n.id + ': keywords debe ser una lista');
        else if (n.keywords.length > 12) problems.push('nodo ' + n.id + ': keywords admite 12 como mucho');
        else n.keywords.forEach(function (k) {
          if (typeof k !== 'string' || !k.trim() || k.length > 32) problems.push('nodo ' + n.id + ': palabra clave no válida: ' + String(k));
        });
      }
      if (n.next !== undefined && (typeof n.next !== 'string' || n.next.length > 240)) problems.push('nodo ' + n.id + ': next debe ser texto de hasta 240 caracteres');
      if (n.origen !== undefined && (typeof n.origen !== 'string' || n.origen.length > 160)) problems.push('nodo ' + n.id + ': origen debe ser texto de hasta 160 caracteres');
      if (n.rev !== undefined && (typeof n.rev !== 'string' || !FECHAS.test(n.rev))) problems.push('nodo ' + n.id + ': rev debe ser AAAA-MM-DD');
      if (n.created !== undefined && (typeof n.created !== 'string' || !FECHAS.test(n.created))) problems.push('nodo ' + n.id + ': created debe ser AAAA-MM-DD');
    });
    if (!isStr(model.title) || !model.title.trim() || model.title.length > 120) problems.push('title debe ser texto no vacío de hasta 120 caracteres');
    if (!Array.isArray(model.nodes)) problems.push('nodes debe ser una lista');
    if (!Array.isArray(model.edges)) problems.push('edges debe ser una lista');
    // Papelera: casillas borradas con su fecha. Opcional, para no romper tableros antiguos.
    if (model.variants !== undefined) {
      if (!Array.isArray(model.variants)) problems.push('variants debe ser una lista');
      else model.variants.forEach(function (v, i) {
        var n = isObj(v) && isObj(v.node) ? v.node : v;
        if (!isObj(n) || !isStr(n.id) || !n.id) problems.push('variants[' + i + ']: falta la casilla aparcada');
        else if (isObj(v) && v.edges !== undefined && !Array.isArray(v.edges)) problems.push('variants[' + i + ']: edges debe ser una lista');
      });
    }
    if (model.trash !== undefined) {
      if (!Array.isArray(model.trash)) problems.push('trash debe ser una lista');
      else model.trash.forEach(function (t, i) {
        // La papelera guarda casillas o conexiones borradas, nunca las pierde.
        if (!isObj(t)) { problems.push('papelera[' + i + ']: entrada inválida'); return; }
        if (isObj(t.node)) {
          if (!isStr(t.node.id) || !t.node.id) problems.push('papelera[' + i + ']: falta la casilla borrada');
          else if (t.edges !== undefined && !Array.isArray(t.edges)) problems.push('papelera[' + i + ']: edges debe ser una lista');
        } else if (isObj(t.edge)) {
          if (!isStr(t.edge.from) || !isStr(t.edge.to)) problems.push('papelera[' + i + ']: la conexión borrada necesita from y to');
        } else {
          problems.push('papelera[' + i + ']: falta la casilla o la conexión borrada');
        }
      });
    }
    var nodes = Array.isArray(model.nodes) ? model.nodes : [];
    var edges = Array.isArray(model.edges) ? model.edges : [];
    if (nodes.length > 800) problems.push('el mapa supera 800 casillas');
    if (edges.length > 2000) problems.push('el mapa supera 2000 dependencias');
    var seen = {};
    nodes.forEach(function (n, i) {
      var at = 'nodo[' + i + ']';
      if (!isObj(n)) { problems.push(at + ' no es un objeto'); return; }
      if (!isStr(n.id) || !n.id) problems.push(at + ' sin id');
      else if (seen[n.id]) problems.push('id duplicado: ' + n.id);
      else seen[n.id] = true;
      if (TYPES.indexOf(n.type) < 0) problems.push('nodo ' + (n.id || i) + ': type inválido (' + JSON.stringify(n.type) + ')');
      if (STATUSES.indexOf(n.status) < 0) problems.push('nodo ' + (n.id || i) + ': status inválido (' + JSON.stringify(n.status) + ')');
      if (!isStr(n.title) || !n.title.trim()) problems.push('nodo ' + (n.id || i) + ' sin título');
      if (!isStr(n.notes)) problems.push('nodo ' + (n.id || i) + ': notes debe ser texto');
      if (!isStr(n.owner)) problems.push('nodo ' + (n.id || i) + ': owner debe ser texto');
      if (!Array.isArray(n.links) || n.links.some(function (l) { return !isStr(l); })) problems.push('nodo ' + (n.id || i) + ': links debe ser lista de textos');
      if (!isNum(n.x) || !isNum(n.y)) problems.push('nodo ' + (n.id || i) + ': x/y deben ser números');
      if (!(n.progress === null || n.progress === undefined || (isNum(n.progress) && n.progress >= 0 && n.progress <= 100))) problems.push('nodo ' + (n.id || i) + ': progress debe ser null o 0-100');
      // Subpasos: lista opcional de { text, done }. Sin ellos la casilla es como antes.
      // subboard: esta casilla es la puerta a otro tablero (árbol de tableros).
      if (n.subboard !== undefined) {
        if (!isStr(n.subboard) || !/^[a-z0-9-]{2,64}$/.test(n.subboard)) problems.push('nodo ' + (n.id || i) + ': subboard debe ser a-z0-9- entre 2 y 64 caracteres');
        else if (n.subboard === model.key) problems.push('nodo ' + (n.id || i) + ': subboard no puede apuntar al mismo tablero');
      }
      // proc: vínculo opcional a un proceso de processes/. No cambia el nodo:
      // solo dice de qué estándar sale su ejecución.
      if (n.proc !== undefined) {
        if (!isObj(n.proc)) problems.push('nodo ' + (n.id || i) + ': proc debe ser un objeto');
        else if (!isStr(n.proc.key) || !/^[a-z0-9-]{2,64}$/.test(n.proc.key)) problems.push('nodo ' + (n.id || i) + ': proc.key debe ser a-z0-9- entre 2 y 64 caracteres');
      }
      if (n.kind !== undefined && ['modulo', 'leccion'].indexOf(n.kind) < 0) problems.push('nodo ' + (n.id || i) + ': kind debe ser "modulo" o "leccion"');
      if (n.verify !== undefined && !isStr(n.verify)) problems.push('nodo ' + (n.id || i) + ': verify debe ser texto');
      if (n.created !== undefined) {
        if (!isStr(n.created) || !/^\d{4}-\d{2}-\d{2}$/.test(n.created)) problems.push('nodo ' + (n.id || i) + ': created debe tener formato YYYY-MM-DD');
      }
      if (n.steps !== undefined) {
        if (!Array.isArray(n.steps)) problems.push('nodo ' + (n.id || i) + ': steps debe ser una lista');
        else {
          if (n.steps.length > 100) problems.push('nodo ' + (n.id || i) + ': más de 100 subpasos');
          n.steps.forEach(function (s, j) {
            var at = 'nodo ' + (n.id || i) + ' paso[' + j + ']';
            if (!isObj(s)) { problems.push(at + ' no es un objeto'); return; }
            if (!isStr(s.text) || !s.text.trim()) problems.push(at + ' sin texto');
            else if (s.text.length > 300) problems.push(at + ' pasa de 300 caracteres');
            if (typeof s.done !== 'boolean') problems.push(at + ': done debe ser true o false');
            if (s.check !== undefined && typeof s.check !== 'boolean') problems.push(at + ': check debe ser true o false');
          });
        }
      }
    });
    edges.forEach(function (e, i) {
      var at = 'arista[' + i + ']';
      if (!isObj(e)) { problems.push(at + ' no es un objeto'); return; }
      if (!isStr(e.id) || !e.id) problems.push(at + ' sin id');
      if (!isStr(e.label)) problems.push('arista ' + (e.id || i) + ': label debe ser texto');
      if (!seen[e.from]) problems.push('arista ' + (e.id || i) + ': from apunta a casilla inexistente (' + JSON.stringify(e.from) + ')');
      if (!seen[e.to]) problems.push('arista ' + (e.id || i) + ': to apunta a casilla inexistente (' + JSON.stringify(e.to) + ')');
    });
    return { ok: problems.length === 0, problems: problems };
  }

  function analyzeRoute(model) {
    var validation = validateRoute(model);
    var nodes = (isObj(model) && Array.isArray(model.nodes) ? model.nodes : []).filter(function (n) {
      return isObj(n) && isStr(n.id) && n.id && STATUSES.indexOf(n.status) >= 0 && TYPES.indexOf(n.type) >= 0;
    });
    var byId = {};
    nodes.forEach(function (n) { if (!byId[n.id]) byId[n.id] = n; });
    nodes = nodes.filter(function (n) { return byId[n.id] === n; });
    var edges = (isObj(model) && Array.isArray(model.edges) ? model.edges : []).filter(function (e) {
      return isObj(e) && byId[e.from] && byId[e.to];
    });

    var byStatus = { idea: 0, 'en-curso': 0, bloqueado: 0, hecho: 0 };
    nodes.forEach(function (n) { byStatus[n.status]++; });
    var withProgress = nodes.filter(function (n) { return isNum(n.progress); });
    var meanProgress = withProgress.length
      ? Math.round(withProgress.reduce(function (a, n) { return a + n.progress; }, 0) / withProgress.length * 10) / 10
      : null;

    // Dependencias: deps[id] = ids de los que depende; dependents[id] = ids que dependen de él.
    var deps = {}, dependents = {};
    nodes.forEach(function (n) { deps[n.id] = []; dependents[n.id] = []; });
    edges.forEach(function (e) { deps[e.from].push(e.to); dependents[e.to].push(e.from); });

    function transitiveBlocked(id, visiting) {
      if (byId[id].status === 'bloqueado') return true;
      visiting = visiting || {};
      if (visiting[id]) return false;
      visiting[id] = true;
      for (var i = 0; i < deps[id].length; i++) {
        if (transitiveBlocked(deps[id][i], visiting)) return true;
      }
      return false;
    }
    function dependsOnUnfinished(id) {
      for (var i = 0; i < deps[id].length; i++) {
        if (byId[deps[id][i]].status !== 'hecho') return true;
      }
      return false;
    }
    function waitingOn(id) {
      return deps[id].filter(function (d) { return byId[d].status !== 'hecho'; }).map(function (d) { return byId[d].title; });
    }

    var blocked = [], waiting = [], ready = [], orphans = [];
    nodes.forEach(function (n) {
      var hasEdges = deps[n.id].length > 0 || dependents[n.id].length > 0;
      if (!hasEdges) orphans.push({ id: n.id, title: n.title });
      if (n.status === 'hecho') return;
      if (transitiveBlocked(n.id)) { blocked.push({ id: n.id, title: n.title, reason: n.status === 'bloqueado' ? 'marcada como bloqueada' : 'depende de una casilla bloqueada' }); return; }
      if (dependsOnUnfinished(n.id)) { waiting.push({ id: n.id, title: n.title, waitsOn: waitingOn(n.id) }); return; }
      ready.push({ id: n.id, title: n.title });
    });

    var nextStep = null;
    if (ready.length) {
      var ranked = ready.slice().sort(function (a, b) {
        var d = dependents[b.id].length - dependents[a.id].length;
        if (d !== 0) return d;
        return nodes.indexOf(byId[a.id]) - nodes.indexOf(byId[b.id]);
      });
      var top = ranked[0];
      nextStep = {
        id: top.id, title: top.title,
        reason: dependents[top.id].length
          ? dependents[top.id].length + (dependents[top.id].length === 1 ? ' casilla depende de ella' : ' casillas dependen de ella')
          : 'sin dependencias pendientes'
      };
    }

    // Ciclos en el grafo de dependencias (A depende de B, B depende de A, ...).
    var cycles = [];
    var color = {};
    var stack = [];
    function dfs(id) {
      color[id] = 1; stack.push(id);
      for (var i = 0; i < deps[id].length; i++) {
        var t = deps[id][i];
        if (color[t] === 1) {
          var at = stack.indexOf(t);
          var cyc = stack.slice(at).concat([t]).map(function (x) { return byId[x].title; });
          var key = cyc.slice(0, -1).slice().sort().join('|');
          if (!cycles.some(function (c) { return c.key === key; })) cycles.push({ key: key, nodes: cyc });
        } else if (!color[t]) dfs(t);
      }
      stack.pop(); color[id] = 2;
    }
    nodes.forEach(function (n) { if (!color[n.id]) dfs(n.id); });

    return {
      ok: validation.ok,
      problems: validation.problems,
      format: VERSION,
      title: isObj(model) ? model.title : null,
      key: isObj(model) ? model.key : null,
      nodes: nodes.length,
      edges: edges.length,
      progress: { mean: meanProgress, done: byStatus.hecho, total: nodes.length, pctDone: nodes.length ? Math.round(byStatus.hecho / nodes.length * 1000) / 10 : 0 },
      byStatus: byStatus,
      blocked: blocked,
      waiting: waiting,
      ready: ready,
      nextStep: nextStep,
      orphans: orphans,
      cycles: cycles.map(function (c) { return c.nodes; }),
      // Incubadora: sólo lo que ya arrastra trabajo propio. Las notas largas no
      // bastan (casi todas lo son); pesan las dependencias y los subpasos.
      incubadora: nodes.filter(function (n) {
        return n.status !== 'hecho' && !n.subboard && !n.proc;
      }).map(function (n) {
        var pasos = Array.isArray(n.steps) ? n.steps.length : 0;
        var deps = (dependents[n.id] || []).length;
        var motivos = [];
        if (deps >= 3) motivos.push(deps + ' casillas dependen de ella');
        if (pasos >= 5) motivos.push(pasos + ' subpasos propios');
        var candidata = deps >= 3 || (pasos >= 5 && deps >= 1);
        // Si tiene cuerpo pero nada cuelga de ella, lo que pide es un proceso.
        var destino = deps >= 3 ? 'tablero' : (candidata ? 'tablero' : (pasos >= 5 ? 'proceso' : ''));
        return { id: n.id, title: n.title, motivos: motivos, candidata: candidata, destino: destino };
      }).filter(function (x) { return x.candidata || x.destino === 'proceso'; })
        .sort(function (a, b) { return b.motivos.length - a.motivos.length || a.title.localeCompare(b.title); })
        .slice(0, 8),
      trash: (isObj(model) && Array.isArray(model.trash) ? model.trash.length : 0)
    };
  }

  // layoutLevels — capas para organizar la pizarra sin solapes.
  //
  // REGLA: nivel 0 son las casillas que no dependen de nada; una casilla cuyo
  // camino más largo de dependencias mide n queda en el nivel n. Las bases del
  // proyecto quedan a la izquierda y los dependientes crecen hacia la derecha,
  // igual que el sentido de las flechas (`from → to` = `from` depende de `to`).
  //
  // Un ciclo no rompe el cálculo: al volver a una casilla ya visitada se corta
  // ese camino. Devuelve `columns` en orden de nivel y `levels` por id.
  function layoutLevels(model) {
    var nodes = (isObj(model) && Array.isArray(model.nodes)) ? model.nodes : [];
    var edges = (isObj(model) && Array.isArray(model.edges)) ? model.edges : [];
    var byId = {}, deps = {}, level = {}, visiting = {}, cyclic = [];

    for (var i = 0; i < nodes.length; i++) {
      if (!isObj(nodes[i]) || typeof nodes[i].id !== 'string') continue;
      byId[nodes[i].id] = nodes[i];
      deps[nodes[i].id] = [];
    }
    for (var j = 0; j < edges.length; j++) {
      var e = edges[j];
      if (!isObj(e) || !deps[e.from] || !byId[e.to]) continue;
      deps[e.from].push(e.to);
    }

    function depth(id) {
      if (level[id] !== undefined) return level[id];
      if (visiting[id]) { cyclic.push(id); return 0; }
      visiting[id] = true;
      var d = 0, list = deps[id] || [];
      for (var k = 0; k < list.length; k++) d = Math.max(d, depth(list[k]) + 1);
      delete visiting[id];
      level[id] = d;
      return d;
    }

    var columns = [];
    for (var id in byId) {
      var d = depth(id);
      while (columns.length <= d) columns.push([]);
      columns[d].push(id);
    }
    // Sin huecos: un ciclo puede dejar niveles intermedios vacíos y una columna
    // fantasma descolocaría todo el mapa. Se compacta y se reasigna el nivel.
    columns = columns.filter(function (list) { return list.length; });
    for (var c = 0; c < columns.length; c++) {
      for (var n = 0; n < columns[c].length; n++) level[columns[c][n]] = c;
    }

    return {
      levels: level,
      columns: columns,
      depth: columns.length,
      // Orden estable: dentro de una columna se respeta el orden del mapa, que
      // el cliente sustituye por el orden visual (y) para no bailar al repetir.
      cyclic: cyclic.slice().sort()
    };
  }

  // projectPath — camino al futuro de una casilla.
  //
  // REGLAS (mismas aristas que el resto: `from` depende de `to`):
  //  - prerequisites: todo lo que hay que terminar antes, ordenado de la base
  //    hacia arriba (cada casilla aparece después de sus propias dependencias).
  //  - criticalPath: la cadena de dependencias más larga que termina en la
  //    casilla; es la parte que no se puede acelerar sin romper el orden.
  //  - unlocks: lo que queda desbloqueado después, por cercanía.
  //  - nextAction: primer requisito pendiente cuyas dependencias ya están hechas.
  // Un ciclo no rompe el cálculo: se corta al repetir una casilla y se avisa.
  function projectPath(model, nodeId) {
    var nodes = (isObj(model) && Array.isArray(model.nodes) ? model.nodes : []).filter(function (n) {
      return isObj(n) && isStr(n.id) && n.id && STATUSES.indexOf(n.status) >= 0;
    });
    var byId = {}, order = {};
    nodes.forEach(function (n, i) { if (!byId[n.id]) { byId[n.id] = n; order[n.id] = i; } });
    var edges = (isObj(model) && Array.isArray(model.edges) ? model.edges : []).filter(function (e) {
      return isObj(e) && byId[e.from] && byId[e.to] && e.from !== e.to;
    });
    var target = byId[nodeId];
    if (!target) return { ok: false, error: 'casilla no encontrada: ' + nodeId, key: isObj(model) ? model.key : null };

    var deps = {}, dependents = {};
    nodes.forEach(function (n) { deps[n.id] = []; dependents[n.id] = []; });
    edges.forEach(function (e) {
      if (deps[e.from].indexOf(e.to) < 0) deps[e.from].push(e.to);
      if (dependents[e.to].indexOf(e.from) < 0) dependents[e.to].push(e.from);
    });

    // Nivel = longitud del camino más largo desde una base. Es a la vez un orden
    // topológico y la medida de cuánto arrastra cada casilla.
    var levels = {}, cyclic = {};
    function levelOf(id, visiting) {
      if (levels[id] !== undefined) return levels[id];
      visiting = visiting || {};
      if (visiting[id]) { cyclic[id] = true; return 0; }
      visiting[id] = true;
      var d = 0;
      for (var i = 0; i < deps[id].length; i++) d = Math.max(d, levelOf(deps[id][i], visiting) + 1);
      delete visiting[id];
      levels[id] = d;
      return d;
    }
    nodes.forEach(function (n) { levelOf(n.id); });

    function reach(start, next) {
      var seen = {}, dist = {}, list = [], queue = [start];
      seen[start] = true; dist[start] = 0;
      while (queue.length) {
        var cur = queue.shift();
        for (var i = 0; i < (next[cur] || []).length; i++) {
          var x = next[cur][i];
          if (!seen[x]) { seen[x] = true; dist[x] = dist[cur] + 1; list.push(x); queue.push(x); }
        }
      }
      return { list: list, dist: dist };
    }

    var back = reach(target.id, deps);
    var before = back.list.slice().sort(function (a, b) {
      var d = levels[a] - levels[b];
      return d !== 0 ? d : order[a] - order[b];
    });
    var forward = reach(target.id, dependents);
    var after = forward.list.slice().sort(function (a, b) {
      var d = forward.dist[a] - forward.dist[b];
      return d !== 0 ? d : order[a] - order[b];
    });

    // Camino crítico: desde la casilla hacia atrás, siempre por la dependencia
    // de nivel más alto, hasta llegar a una base.
    var chain = [], seenChain = {}, cur = target.id;
    while (cur && !seenChain[cur]) {
      seenChain[cur] = true;
      chain.push(cur);
      var best = null;
      for (var i = 0; i < deps[cur].length; i++) {
        var cand = deps[cur][i];
        if (seenChain[cand]) continue;
        if (!best || levels[cand] > levels[best]) best = cand;
      }
      cur = best;
    }
    chain.reverse();
    var critical = {};
    chain.forEach(function (id) { critical[id] = true; });

    var nextAction = null;
    for (var k = 0; k < before.length; k++) {
      var n = byId[before[k]];
      if (n.status === 'hecho' || n.status === 'bloqueado') continue;
      var ready = deps[n.id].every(function (d) { return byId[d].status === 'hecho'; });
      if (ready) { nextAction = { id: n.id, title: n.title, status: n.status, depth: levels[n.id] }; break; }
    }

    var done = before.filter(function (id) { return byId[id].status === 'hecho'; }).length;
    var blocked = before.filter(function (id) { return byId[id].status === 'bloqueado'; }).length;
    var warnings = [];
    var cycleIds = Object.keys(cyclic).filter(function (id) {
      return id === target.id || before.indexOf(id) >= 0 || after.indexOf(id) >= 0;
    });
    if (cycleIds.length) {
      warnings.push('Ciclo de dependencias en: ' + cycleIds.map(function (id) { return byId[id].title; }).join(', '));
    }

    return {
      ok: true,
      format: VERSION,
      key: isObj(model) ? model.key : null,
      title: isObj(model) ? model.title : null,
      target: { id: target.id, title: target.title, status: target.status, progress: target.progress === undefined ? null : target.progress },
      prerequisites: before.map(function (id) {
        var node = byId[id];
        return { id: id, title: node.title, status: node.status, depth: levels[id], critical: !!critical[id] };
      }),
      criticalPath: chain.map(function (id) { return { id: id, title: byId[id].title, status: byId[id].status }; }),
      unlocks: after.map(function (id) {
        var node = byId[id];
        return { id: id, title: node.title, status: node.status, depth: forward.dist[id] };
      }),
      stats: {
        prerequisites: before.length,
        done: done,
        pending: before.length - done,
        blocked: blocked,
        unlocks: after.length,
        steps: chain.length - 1
      },
      nextAction: nextAction,
      warnings: warnings
    };
  }

  return { analyzeRoute: analyzeRoute, validateRoute: validateRoute, layoutLevels: layoutLevels, projectPath: projectPath, VERSION: VERSION, STATUSES: STATUSES, TYPES: TYPES, STATUS_LABEL: STATUS_LABEL };
});
