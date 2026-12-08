// assist.js — Diagnóstico de una casilla, sin red y con reglas fijas.
//
// No hay modelo entrenado ni llamada a ningún servicio: se miran los datos de
// la casilla y el grafo, y cada hallazgo sale de una regla que se puede leer
// aquí abajo. Sirve en el navegador (global TrailAssist) y en Node (require).
//
// Reglas de madurez (suma 0-100):
//   notas escritas 25 · responsable 10 · avance anotado 15
//   al menos una conexión 25 · enlaces 10 · estado distinto de "idea" 15
(function (global, factory) {
  var api = factory(
    (typeof module === 'object' && module.exports) ? require('./analyze.js') : {
      projectPath: global ? global.projectPath : null,
      analyzeRoute: global ? global.analyzeRoute : null
    }
  );
  if (typeof module === 'object' && module.exports) module.exports = api;
  else if (global) global.TrailAssist = api;
})(typeof self !== 'undefined' ? self : this, function (analysis) {
  'use strict';

  var TYPES = { idea: 'Idea', task: 'Tarea', repo: 'Repositorio' };
  var STATUSES = { idea: 'Idea', 'en-curso': 'En curso', bloqueado: 'Bloqueado', hecho: 'Hecho' };

  function normTitle(t) {
    return String(t == null ? '' : t)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function findNode(model, id) {
    if (!model || !Array.isArray(model.nodes)) return null;
    for (var i = 0; i < model.nodes.length; i++) if (model.nodes[i].id === id) return model.nodes[i];
    return null;
  }

  function inspectNode(model, id) {
    var n = findNode(model, id);
    if (!n) return null;

    var edges = (model && Array.isArray(model.edges)) ? model.edges : [];
    var depsIn = 0, depsOut = 0;
    edges.forEach(function (e) {
      if (!e) return;
      if (e.to === n.id) depsIn++;
      if (e.from === n.id) depsOut++;
    });

    var projection = null;
    if (analysis && typeof analysis.projectPath === 'function') {
      try { projection = analysis.projectPath(model, n.id); } catch (e) { projection = null; }
    }
    var stats = (projection && projection.ok) ? projection.stats : null;
    var findings = [], suggestions = [];

    // 1. Datos que faltan
    if (!n.notes || !String(n.notes).trim()) findings.push({ tone: 'warn', text: 'Sin notas: no hay criterio de terminado escrito, así que nadie puede decir si está hecha.' });
    if (!n.owner) findings.push({ tone: 'warn', text: 'Sin responsable asignado.' });
    if (n.type === 'repo' && (!Array.isArray(n.links) || !n.links.length)) findings.push({ tone: 'warn', text: 'Es un repositorio y no tiene enlace.' });

    // 2. Coherencia entre estado y avance
    var hasProgress = typeof n.progress === 'number' && isFinite(n.progress);
    if (n.status === 'hecho' && hasProgress && n.progress < 100) findings.push({ tone: 'warn', text: 'Marcada como hecha pero el avance es ' + n.progress + '%.' });
    if (n.status === 'hecho' && !hasProgress) findings.push({ tone: 'info', text: 'Está hecha sin porcentaje de avance registrado.' });
    if (n.status === 'en-curso' && (!hasProgress || n.progress === 0)) findings.push({ tone: 'info', text: 'En curso pero sin avance anotado.' });
    if (n.status === 'bloqueado') findings.push({ tone: 'warn', text: 'Bloqueada: escribe en las notas qué la bloquea y qué haría falta para desbloquearla.' });

    // Subpasos: coherencia entre la lista interna y el estado de la casilla.
    var steps = Array.isArray(n.steps) ? n.steps.filter(function (s) { return s && typeof s.text === 'string' && s.text.trim(); }) : [];
    var stepsDone = steps.filter(function (s) { return s.done === true; }).length;
    if (steps.length) {
      if (stepsDone === steps.length && n.status !== 'hecho') findings.push({ tone: 'ok', text: 'Los ' + steps.length + ' subpasos están marcados: la casilla puede pasar a «Hecho».' });
      if (stepsDone < steps.length && n.status === 'hecho') findings.push({ tone: 'warn', text: 'Marcada como hecha pero quedan ' + (steps.length - stepsDone) + ' subpaso(s) sin marcar.' });
      if (stepsDone === 0 && n.status === 'en-curso') findings.push({ tone: 'info', text: 'En curso con ' + steps.length + ' subpasos y ninguno marcado todavía.' });
      if (stepsDone > 0 && stepsDone < steps.length && n.status === 'idea') findings.push({ tone: 'info', text: 'Tiene subpasos empezados: el estado «idea» ya no describe la casilla.' });
    }

    // 3. Posición en el grafo
    if (depsIn === 0 && depsOut === 0) findings.push({ tone: 'warn', text: 'Casilla huérfana: no depende de nada ni nadie depende de ella. Probablemente le falta una conexión.' });
    if (stats) {
      if (stats.blocked > 0) findings.push({ tone: 'warn', text: stats.blocked + ' requisito(s) por debajo están bloqueados: la casilla no puede avanzar hasta resolverlos.' });
      if (stats.pending === 0 && stats.prerequisites > 0 && n.status !== 'hecho') findings.push({ tone: 'ok', text: 'Todos sus requisitos están terminados: nada la frena salvo el trabajo en sí.' });
      if (stats.prerequisites === 0) findings.push({ tone: 'info', text: 'No tiene prerrequisitos: se puede empezar hoy mismo.' });
      if (stats.unlocks === 0) findings.push({ tone: 'info', text: 'No desbloquea nada: probablemente es una hoja del mapa.' });
    }

    // 4. Duplicados y ciclos
    var wanted = normTitle(n.title);
    var dupes = model.nodes.filter(function (o) { return o && o.id !== n.id && normTitle(o.title) === wanted; });
    if (dupes.length) findings.push({ tone: 'warn', text: 'Hay ' + dupes.length + ' casilla(s) con un título casi idéntico: ' + dupes.map(function (d) { return '«' + d.title + '»'; }).join(', ') + '.' });
    if (analysis && typeof analysis.analyzeRoute === 'function') {
      var report = analysis.analyzeRoute(model);
      var inCycle = (report.cycles || []).some(function (cycle) {
        if (!Array.isArray(cycle)) return false;
        return cycle.indexOf(n.id) >= 0 || cycle.indexOf(n.title) >= 0;
      });
      if (inCycle) findings.push({ tone: 'warn', text: 'Esta casilla está dentro de un ciclo de dependencias: el camino no puede ordenarse hasta romperlo.' });
    }

    // 5. ¿Se repite? Entonces lo que pide es un proceso, no más casillas.
    var repetitive = looksRepetitive(n, steps);

    // 6. Propuestas, derivadas de los huecos anteriores
    if (n.status === 'idea') {
      suggestions.push('Definir en las notas qué significa «terminado» para esta casilla, en una frase comprobable.');
      if (depsIn === 0) suggestions.push('Partirla en 2 o 3 subtareas y conectarlas como prerrequisitos de esta.');
      if (n.type === 'repo' && (!Array.isArray(n.links) || !n.links.length)) suggestions.push('Añadir el enlace del repositorio y su licencia.');
    }
    if (n.status === 'en-curso' && depsIn === 0 && depsOut === 0) suggestions.push('Conectar esta casilla con lo que la antecede y con lo que desbloquea; sola en el mapa no aporta ruta.');
    if (projection && projection.ok && projection.nextAction && projection.nextAction.id !== n.id) suggestions.push('Desbloquear «' + projection.nextAction.title + '» primero: es el paso listo que más cosas arrastra.');
    if (n.status === 'bloqueado') suggestions.push('Registrar el bloqueo como una casilla nueva de tipo tarea y hacer que esta dependa de ella.');
    if (!steps.length && n.status === 'en-curso') suggestions.push('Partir el trabajo en 3 o 4 subpasos dentro de la casilla: se marcan uno a uno sin llenar la pizarra de casillas.');
    if (steps.length && stepsDone === steps.length && n.status !== 'hecho') suggestions.push('Marcar la casilla como «Hecho»: los subpasos ya están completos.');
    if (repetitive.si) {
      suggestions.push('Guardar como proceso: se repite (' + repetitive.motivos.join('; ') + '). Así los mismos pasos se aplican a las próximas ejecuciones sin reescribirlos, y los cambios se hacen una vez.');
      findings.push({ tone: 'info', text: 'Esta casilla parece un procedimiento que se repite: conviene tenerlo como proceso en la pestaña Procesos y aplicar sus pasos a cada ejecución.' });
    }
    if (!suggestions.length) suggestions.push('Sin huecos detectados por reglas: los siguientes pasos dependen de criterio, no de datos. Usa el prompt copiado para pedirlos a una IA.');

    var score = 0;
    if (n.notes && String(n.notes).trim()) score += 25;
    if (n.owner) score += 10;
    if (hasProgress) score += 15;
    if (depsIn + depsOut > 0) score += 25;
    if (Array.isArray(n.links) && n.links.length) score += 10;
    if (n.status && n.status !== 'idea') score += 15;

    return {
      ok: true,
      node: n,
      findings: findings,
      suggestions: suggestions,
      score: Math.max(0, Math.min(100, score)),
      repetitive: repetitive,
      depsIn: depsIn,
      depsOut: depsOut,
      stats: stats,
      prompt: promptForNode(model, n.id, projection)
    };
  }

  // ¿Parece un proceso que se repite? Solo palabras y forma de la casilla: sin IA.
  var REPEAT = /(cada|diario|diaria|semanal|mensual|anual|rutina|protocolo|procedimiento|cierre|apertura|mantenimiento|revisi[oó]n|limpieza|respaldo|siempre que)/i;

  function looksRepetitive(n, steps) {
    var text = [n.title, n.notes].join(' ');
    var hit = REPEAT.exec(text);
    var motivos = [];
    if (hit) motivos.push('menciona «' + hit[0].toLowerCase() + '»');
    if (steps.length >= 3) motivos.push('tiene ' + steps.length + ' subpasos, que ya son un procedimiento');
    return { si: motivos.length > 0, motivos: motivos };
  }

  function promptForNode(model, id, projection) {
    var n = findNode(model, id);
    if (!n) return '';
    if (!projection && analysis && typeof analysis.projectPath === 'function') projection = analysis.projectPath(model, id);
    var L = [];
    L.push('Analiza esta casilla de mi tablero Trail (' + ((model && model.title) || 'mapa') + ') y propón el siguiente paso concreto.');
    L.push('');
    L.push('- Título: ' + n.title);
    L.push('- Tipo: ' + (TYPES[n.type] || n.type) + ' · Estado: ' + (STATUSES[n.status] || n.status));
    L.push('- Avance: ' + ((typeof n.progress === 'number' && isFinite(n.progress)) ? n.progress + '%' : 'sin dato'));
    L.push('- Responsable: ' + (n.owner || 'sin asignar'));
    if (n.notes) L.push('- Notas: ' + String(n.notes).replace(/\n/g, ' / '));
    var promptSteps = Array.isArray(n.steps) ? n.steps.filter(function (s) { return s && typeof s.text === 'string' && s.text.trim(); }) : [];
    if (promptSteps.length) L.push('- Subpasos: ' + promptSteps.map(function (s) { return (s.done === true ? '[x] ' : '[ ] ') + s.text; }).join('; '));
    if (Array.isArray(n.links) && n.links.length) L.push('- Enlaces: ' + n.links.join(', '));
    var reqs = (projection && projection.ok) ? projection.prerequisites.map(function (x) { return x.title + ' (' + (STATUSES[x.status] || x.status) + ')'; }) : [];
    var unl = (projection && projection.ok) ? projection.unlocks.map(function (x) { return x.title; }) : [];
    L.push('- Prerrequisitos: ' + (reqs.length ? reqs.join('; ') : 'ninguno'));
    L.push('- Desbloquea: ' + (unl.length ? unl.join('; ') : 'nada'));
    if (projection && projection.ok && projection.nextAction) L.push('- Siguiente paso según el grafo: ' + projection.nextAction.title);
    var pasos = Array.isArray(n.steps) ? n.steps.filter(function (s) { return s && typeof s.text === 'string' && s.text.trim(); }) : [];
    var rep = looksRepetitive(n, pasos);
    if (rep.si) {
      L.push('');
      L.push('- Se repite: sí (' + rep.motivos.join('; ') + ').');
      L.push('  Propón también el **proceso** reutilizable: pasos numerados en orden, cada cuánto se repite (diario, semanal, mensual…) y quién debería ser el responsable. Cada paso, en una frase accionable.');
    }
    L.push('');
    L.push('Dame: 1) si la casilla está bien definida, 2) los subpasos que faltan en orden, 3) qué dependencias habría que añadir o quitar' + (rep.si ? ', 4) el proceso reutilizable con sus pasos y su frecuencia' : '') + '. Sin inventar datos: si falta algo, dilo.');
    return L.join('\n');
  }

  return { inspectNode: inspectNode, promptForNode: promptForNode, normTitle: normTitle };
});
