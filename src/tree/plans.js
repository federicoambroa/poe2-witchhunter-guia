export const variants = [
  { id: 'acto-1', name: 'Acto 1', level: 1, purpose: 'Abre la ruta hacia Sin remordimientos y Rebote para disparar desde más lejos.' },
  { id: 'acto-2', name: 'Acto 2', level: 17, purpose: 'Extiende la base de proyectiles y toma tus dos primeras pasivas de ascendencia al completar la prueba.' },
  { id: 'acto-3', name: 'Acto 3', level: 32, purpose: 'Empieza a separar el congelamiento de la fragmentación con los puntos de sets.' },
  { id: 'acto-4', name: 'Acto 4 · reasignación', level: 45, purpose: 'Reorganiza el camino hacia armadura, evasión y los dos sets. Revisa los atributos antes de gastar oro.' },
  { id: 'acto-5', name: 'Actos 5 y 6', level: 55, purpose: 'Completa las ramas de daño, congelamiento y los puntos de misión antes de entrar al Atlas.' },
  { id: 'mapas', name: 'Mapas', level: 68, purpose: 'Prioriza la ruta de daño compartido. Mantén la separación entre congelar y detonar cuando tengas puntos de sets.' },
  { id: 'barrera', name: 'Barrera mágica', level: 82, purpose: 'Variante opcional con evasión. Haz el cambio cuando ya tengas el equipo y las pruebas de ascendencia para sostenerla.' },
];

const quests = [
  [9, 'acto-1:crowbell'], [13, 'acto-1:una'], [20, 'acto-2:kabala'], [27, 'acto-2:deshar'],
  [33, 'acto-3:silverfist'], [42, 'acto-3:aggorat'], [47, 'acto-4:hartlin'], [52, 'acto-4:yama'],
  [57, 'acto-5:theater'], [63, 'acto-5:thrax'], [66, 'acto-6:oriana'],
];

export function variantIndex(level, mode) {
  if (mode === 'auto') return variants.findLastIndex((entry, index) => index < 6 && entry.level <= level);
  return Math.max(0, variants.findIndex(entry => entry.id === mode));
}

export function questPoints(level, checked, estimate) {
  const earned = new Set(checked);
  return quests.filter(([min, key]) => estimate ? min <= level : earned.has(key)).length * 2;
}

export function adjacency(edges) {
  const links = new Map();
  for (const [a, b] of edges) {
    if (!links.has(a)) links.set(a, new Set());
    if (!links.has(b)) links.set(b, new Set());
    links.get(a).add(b);
    links.get(b).add(a);
  }
  return links;
}

export function connectedOrder(links, roots, planned, preferred = []) {
  const taken = new Set(roots);
  const remaining = new Set(planned.filter(id => !taken.has(id)));
  const candidates = [...new Set([...preferred.filter(id => remaining.has(id)), ...remaining])];
  const route = [];
  while (remaining.size) {
    const next = candidates.find(id => remaining.has(id) && [...(links.get(id) ?? [])].some(link => taken.has(link)));
    if (next === undefined) break;
    remaining.delete(next);
    taken.add(next);
    route.push(next);
  }
  return route;
}

export function buildPlans(data) {
  const links = adjacency(data.edges);
  const rows = [];
  for (const [common, first, second, witchhunter] of data.variants) {
    const previous = rows.at(-1);
    const shared = connectedOrder(links, [data.start], common, previous?.common);
    const sets = [first, second].map(set => connectedOrder(links, [data.start, ...shared], set));
    const asc = connectedOrder(links, [data.ascendancy[2].root], witchhunter);
    rows.push({ common: shared, sets, asc });
  }
  return rows;
}

export function characterProgress(plan, level, extra, cap, showTarget) {
  const budget = level - 1 + extra;
  const common = showTarget ? plan.common : plan.common.slice(0, budget);
  const available = budget - common.length;
  const currentSets = plan.sets.map(set => showTarget ? set : set.slice(0, Math.max(0, Math.min(available, cap))));
  return {
    budget, common, sets: currentSets,
    current: showTarget || level === 1 ? null : common[budget - 1],
    next: plan.common[common.length],
    nextSets: plan.sets.map((set, index) => set[currentSets[index].length]),
  };
}
