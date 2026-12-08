// Módulo de proyección de rutas y camino al futuro por grafos en Trail
export function proyectarCamino(casillas, idObjetivo) {
  const mapaCasillas = new Map(casillas.map(c => [c.id, c]));
  if (!mapaCasillas.has(idObjetivo)) {
    throw new Error(`La casilla objetivo ${idObjetivo} no existe`);
  }

  // Cierre hacia atrás (prerrequisitos / dependencias inversas)
  const prerrequisitos = new Set();
  const cola = [idObjetivo];
  
  while (cola.length > 0) {
    const actualId = cola.shift();
    const actual = mapaCasillas.get(actualId);
    if (actual && actual.depende_de) {
      for (const depId of actual.depende_de) {
        if (!prerrequisitos.has(depId) && mapaCasillas.has(depId)) {
          prerrequisitos.add(depId);
          cola.push(depId);
        }
      }
    }
  }

  // Ordenar prerrequisitos topológicamente (los que no dependen de nada primero)
  const ordenados = [];
  const visitados = new Set();
  
  function visitar(id) {
    if (visitados.has(id)) return;
    visitados.add(id);
    const item = mapaCasillas.get(id);
    if (item && item.depende_de) {
      for (const dep of item.depende_de) {
        if (prerrequisitos.has(dep) || dep === idObjetivo) {
          visitar(dep);
        }
      }
    }
    ordenados.push(mapaCasillas.get(id));
  }

  for (const id of prerrequisitos) {
    visitar(id);
  }
  visitar(idObjetivo);

  return {
    objetivo: mapaCasillas.get(idObjetivo),
    camino_previo: ordenados,
    total_pasos: ordenados.length
  };
}
