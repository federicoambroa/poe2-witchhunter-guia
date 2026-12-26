import { attributeColors, createBoard, nodeName, nodeText } from './board.js';
import { buildAttributePlans } from './attribute-plan.js';
import { buildPlans, characterProgress, lateGameLevel, lateGoals, maxCharacterLevel, progressionSettings, variantIndex, variants } from './plans.js';
import { escapeText as esc } from '../equipment.js';
import { attributeChoice, attributeGuide, attributeLabels, attributeTargets } from '../attributes.js';
import { normalizeSearch } from '../state.js';
import ring from './art/class-ring.webp';
import merc from './art/mercenary.webp';
import atlasBg from './art/atlasmaintreebg.webp';
import ritualBg from './art/ritualsubtreebg.webp';
import breachBg from './art/breachsubtreebg.webp';
import deliriumBg from './art/deliriumsubtreebg.webp';
import abyssBg from './art/abysssubtreebg.webp';
import templeBg from './art/incursionsubtreebg.webp';
import expeditionBg from './art/expeditionsubtreebg.webp';
import './planner.css';

const art = {
  player: {
    icons: new URL('./art/player-skills.webp', import.meta.url).href,
    frames: new URL('./art/player-frame.webp', import.meta.url).href,
    ring, merc,
  },
  atlas: {
    icons: new URL('./art/atlas-skills.webp', import.meta.url).href,
    frames: new URL('./art/atlas-frame.webp', import.meta.url).href,
    ...Object.fromEntries([atlasBg, ritualBg, breachBg, deliriumBg, abyssBg, templeBg, expeditionBg]
      .map((src, index) => ['background' + index, src])),
  },
};
const atlasCounts = [75, 8, 8, 8, 8, 8, 8];
const atlasIntro = [
  'Prioridad de esta guía para conseguir esencias en SSF. Consecuencias del edicto abre la ruta y Eones de escalada ayuda a sostener las piedras de ruta.',
  'Desde la entrada de Ritual puedes orientar tu ruta según los favores que estés buscando.',
  'Consulta bonificaciones de la Fisura. La ruta principal de esta guía se concentra en esencias y Abismo.',
  'Explora la rama de Delirio. Los puntos que consigas aquí se gastan en su propio árbol.',
  'Prioriza Ruptura expansiva y los nodos de profundidad. La ruta pone primero las mejoras de Abismo y deja las opciones de facción para después.',
  'Explora las bonificaciones del Templo. Los puntos que consigas aquí se gastan en su propio árbol.',
  'Explora las opciones de Expedición. Esta mecánica tiene su propia reserva de puntos.',
];
const kindLabels = {
  start: 'Punto de partida', key: 'Piedra angular', major: 'Notable', jewel: 'Ranura de joya',
  mastery: 'Maestría', small: 'Pasiva', ascSmall: 'Pasiva de ascendencia', ascMajor: 'Notable de ascendencia',
};
const statuses = {
  done: 'Incluido a este punto', next: 'Nodo de la progresión', future: 'Más adelante en la variante',
  one: 'Set I · congelar', two: 'Set II · detonar', refund: 'Para devolver en esta variante',
};

const button = (label, action, extra = '') => '<button type="button" data-tree-action="' + action + '" ' + extra + '>' + label + '</button>';
const press = value => 'aria-pressed="' + value + '"';
const option = (value, label, selected) => '<option value="' + value + '"' + (selected ? ' selected' : '') + '>' + label + '</option>';
const attributeNames = new Map(attributeLabels);

function attributeTag(key) {
  return key ? '<span class="tree-attribute-pick" style="--attribute-color:' + attributeColors[key] + '">+5 ' +
    attributeNames.get(key) + '</span>' : '';
}

function attributeProjection(stage, level, attributes, selectedSet) {
  const targets = attributeTargets(stage, level);
  const display = attributeLabels.map(([key, label]) => attributes[key] + ' ' + label).join(' · ');
  const missing = attributeLabels.flatMap(([key, label]) =>
    targets[key] > attributes[key] ? ['+' + (targets[key] - attributes[key]) + ' ' + label] : []);
  const scope = selectedSet === null ? 'Mínimo en ambos sets' : 'Set ' + (selectedSet === 0 ? 'I' : 'II');
  return '<p><strong>Base y árbol a este nivel</strong><br>' + display + '<br><small class="muted">' + scope + '</small></p><p>' +
    (missing.length ? '<strong>Por cubrir con equipo</strong><br>' + missing.join(' · ') : 'El árbol cubre estos requisitos de referencia.') +
    '</p><p class="muted">Los nodos de Atributo muestran qué +5 elegir. Cambia esa elección si tu equipo te pide otros valores.</p>';
}

function controls(atlas, prefs, data) {
  const group = prefs.atlasGroup;
  const current = atlas ? prefs.atlasPoints[group] : prefs.level;
  const min = atlas ? 0 : 1;
  const max = atlas ? atlasCounts[group] : maxCharacterLevel;
  const label = atlas ? 'Puntos disponibles en este árbol' : 'Nivel de tu personaje';
  return '<div class="tree-controls-top"><div class="tree-picker">' +
    (atlas ?
      '<label for="tree-mode">Árbol del Atlas</label><select id="tree-mode">' +
      data.groups.map(([es], index) => option(index, es, group === index)).join('') :
      '<label for="tree-mode">Variante</label><select id="tree-mode">' +
      option('auto', 'Automática por nivel', prefs.variant === 'auto') +
      variants.map(entry => option(entry.id, entry.name, prefs.variant === entry.id)).join('')) +
    '</select></div><div class="tree-level"><label for="tree-range">' + label + '</label>' +
    '<div class="tree-range-row"><input type="range" id="tree-range" min="' + min + '" max="' + max + '" value="' + current +
    '"><input type="number" id="tree-number" aria-label="' + label + ' (número)" min="' + min + '" max="' + max +
    '" value="' + current + '"></div>' +
    '<div class="tree-range-ends"><span>' + (atlas ? '0 puntos' : 'Nivel 1') + '</span><span>' +
    (atlas ? max + ' puntos' : 'Nivel ' + max) + '</span></div></div></div>' +
    (atlas ? '' : '<div class="tree-control-options"><label><input type="checkbox" id="tree-quests"' +
      (prefs.estimate ? ' checked' : '') + '> Estimar los puntos de misión por nivel</label>' +
      '<label><input type="checkbox" id="tree-target"' + (prefs.target ? ' checked' : '') + '> Mostrar la plantilla completa</label>' +
      '<label><input type="checkbox" id="tree-refunds"' + (prefs.refunds ? ' checked' : '') + '> Comparar devoluciones</label></div>' +
      '<div class="tree-views" aria-label="Vista del árbol">' +
      [['all','Personaje'], ['one','Set I'], ['two','Set II'], ['asc','Ascendencia']].map(([id, title]) =>
        button(title, 'view-' + id, press(prefs.view === id)),
      ).join('') + '</div>');
}

function panel(title, content, attrs = '') {
  return '<section class="tree-card" ' + attrs + '><h4>' + title + '</h4>' + content + '</section>';
}

export function plannerPlaceholder(page) {
  const atlas = page === 'atlas';
  return '<main id="contenido" class="tree-page" tabindex="-1"><div class="tree-heading"><a href="#' +
    (atlas ? 'mapas' : 'acto-1') + '" class="text-link">← ' + (atlas ? 'Ruta de mapas' : 'Ruta de campaña') + '</a>' +
    '<h1>' + (atlas ? 'Árbol del Atlas' : 'Árbol de pasivas') + '</h1><p>' + (atlas ?
      'Explora las ramas del endgame y sigue una ruta de esencias y Abismo para SSF.' :
      'Sigue la ruta del Mercenario con la ballesta fría. El nivel y las pasivas de campaña determinan tu próximo punto.') +
    '</p></div><div id="tree-mount" aria-busy="true"><p role="status">Cargando el árbol del juego…</p></div></main>';
}

export function mountPlanner(root, raw, atlas, state, persist) {
  const prefs = state.tree;
  const language = state.names;
  const plans = atlas ? null : raw.plans ?? buildPlans(raw);
  const attributePlans = atlas ? null : buildAttributePlans(raw.nodes, raw.strings, plans);
  const byId = raw.nodesById ?? new Map(raw.nodes.map(n => [n[0], n]));
  const nodeGroups = new Map();
  const edgeGroups = new Map();
  for (const n of raw.nodes) {
    if (!nodeGroups.has(n[7])) nodeGroups.set(n[7], []);
    nodeGroups.get(n[7]).push(n);
  }
  for (const edge of raw.edges) {
    const group = byId.get(edge[0])[7];
    if (!edgeGroups.has(group)) edgeGroups.set(group, []);
    edgeGroups.get(group).push(edge);
  }
  let picked = null;
  let current;
  let search = '';
  let overview = atlas;
  const underlays = atlas ? raw.groups.map(([es], index) => {
    const nodes = nodeGroups.get(index);
    const xs = nodes.map(n => n[1]), ys = nodes.map(n => n[2]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;
    const size = index === 0 ? 6750 : Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.3;
    return [index, x, y, size, es];
  }) : [];
  const el = id => root.querySelector('#' + id);
  root.setAttribute('aria-busy', 'false');
  root.innerHTML = '<div class="tree-controls" id="tree-controls">' + controls(atlas, prefs, raw) + '</div>' +
    '<div class="tree-layout"><div class="tree-main">' +
    '<div class="tree-map" id="tree-map"><div class="tree-map-top"><div id="tree-map-label"></div>' +
    '<div class="tree-zoom" aria-label="Controles del gráfico">' +
    button('−', 'minus', 'aria-label="Alejar"') + button('+', 'plus', 'aria-label="Acercar"') +
    button('Centrar', 'fit') + button(atlas ? 'Atlas completo' : 'Vista completa', 'whole', atlas ? press(overview) : '') +
    button('Ampliar', 'expand', 'aria-label="Ampliar o reducir el gráfico"') +
    '</div></div><div class="tree-stage" id="tree-stage"><canvas id="tree-canvas" tabindex="0" aria-label="Mapa de pasivas. Usa las flechas para desplazarlo y más o menos para acercar o alejar. Busca una pasiva para seleccionar con el teclado."></canvas>' +
    '<div id="tree-tooltip" class="tree-tooltip" role="tooltip" hidden></div></div>' +
    '<div class="tree-map-footer"><div class="tree-legend" id="tree-legend"></div>' +
    '<span>Arrastra para mover · rueda o pellizco para acercar · selecciona un nodo para fijarlo</span></div></div>' +
    '<div class="tree-search"><label for="tree-search">Buscar una pasiva en esta vista</label>' +
    '<input id="tree-search" type="search" placeholder="Nombre en español o inglés" autocomplete="off">' +
    '<div id="tree-results"></div></div></div>' +
    '<aside class="tree-side"><div id="tree-advice"></div>' + (atlas ? '' : '<div id="tree-attributes"></div>') +
    '<div id="tree-inspector"></div></aside></div>' +
    '<details class="tree-route" open><summary id="tree-route-title"></summary><div id="tree-route-list"></div></details>';

  const graph = createBoard({ canvas: el('tree-canvas'), stage: el('tree-stage'), tooltip: el('tree-tooltip') }, atlas ? art.atlas : art.player, id => {
    picked = id;
    if (overview) {
      selectAtlas(byId.get(id)[7], false);
      return;
    }
    update(false, false);
  });

  function nodeTitle(id) {
    return esc(nodeName(raw, byId.get(id), language));
  }

  function nodeButton(id, picks = current?.attributePicks) {
    return '<button type="button" class="tree-node-link" data-tree-node="' + id + '">' + nodeTitle(id) +
      attributeTag(picks?.get(id)) + '</button>';
  }

  function describe(n, tooltip = false) {
    const { stats, choices } = nodeText(raw, n, language);
    const status = statuses[current.states.get(n[0])];
    const opposite = nodeName(raw, n, language === 'en' ? 'es' : 'en');
    const choosesAttribute = !atlas && choices.length && nodeName(raw, n, 'en') === 'Attribute';
    const recommendedAttribute = current.attributePicks?.get(n[0]);
    const list = entries => '<ul>' + entries.map(text => '<li>' + esc(text) + '</li>').join('') + '</ul>';
    return '<span class="tree-kicker">' + kindLabels[n[6]] + (status ? ' · ' + status : '') + '</span>' +
      '<' + (tooltip ? 'strong' : 'h4') + ' class="tree-inspect-title">' + nodeTitle(n[0]) + '</' + (tooltip ? 'strong' : 'h4') + '>' +
      (opposite !== nodeName(raw, n, language) ? '<small>' + esc(opposite) + '</small>' : '') +
      (stats.length ? list(stats) : '<p>' + (n[6] === 'start' ? 'Conecta las primeras pasivas de esta rama.' :
        n[6] === 'jewel' ? 'Coloca una joya compatible para recibir sus efectos.' : 'Selecciona una opción para esta pasiva.') + '</p>') +
      (recommendedAttribute ? '<p>Elige ' + attributeTag(recommendedAttribute) + '</p>' :
        choosesAttribute ? '<p>' + attributeChoice + '</p>' : '') +
      (choices.length ? '<details' + (tooltip ? ' open' : '') + '><summary>Opciones de la pasiva</summary>' + list(tooltip ? choices.slice(0, 4) : choices) +
        (tooltip && choices.length > 4 ? '<p>Selecciona el nodo para ver las demás.</p>' : '') + '</details>' : '');
  }

  function formatNext(id, prefix, picks) {
    return id ? '<div class="tree-next"><span>' + prefix + '</span>' + nodeButton(id, picks) + '</div>' : '';
  }

  function getCharacter() {
    const index = variantIndex(prefs.level, prefs.variant);
    const shape = variants[index];
    const plan = plans[index];
    const { questBonus, bonus, cap } = progressionSettings(prefs, state.checked);
    const progress = characterProgress(plan, prefs.level, bonus, cap, prefs.target, prefs.lateGoal);
    let group = 0;
    let rootId = raw.start;
    let queue = plan.common;
    let tally = progress.common.length;
    let selectedSet = null;
    let previousRoute = plans[Math.max(0, index - 1)];
    let subtitle = shape.name + ' · nivel ' + prefs.level;
    const states = new Map();
    if (prefs.view === 'asc') {
      group = prefs.asc === 'auto' ? (index < 5 ? 1 : 2) : Number(prefs.asc);
      const asc = raw.ascendancy[group];
      queue = group === 1 ? asc.order : plan.asc.length ? plan.asc : plans[5].asc;
      rootId = asc.root;
      tally = Math.min(queue.length, prefs.ascPoints);
      subtitle = nodeName(raw, byId.get(rootId), language) + ' · ' + prefs.ascPoints + ' puntos de prueba';
      previousRoute = null;
    } else if (prefs.view !== 'all') {
      selectedSet = prefs.view === 'one' ? 0 : 1;
      queue = plan.sets[selectedSet];
      tally = progress.sets[selectedSet].length;
      subtitle += selectedSet === 0 ? ' · Set I' : ' · Set II';
    }
    const next = group ? queue[tally] : selectedSet === null ? (progress.next ?? (progress.lateReady ? progress.nextLate : undefined))
      : progress.nextSets[selectedSet];
    const atLevel = group || prefs.target ? null : selectedSet === null ? progress.current :
      progress.previous[selectedSet];
    if (prefs.refunds && previousRoute && index > 0) {
      const future = new Set([ ...plan.common, ...plan.sets.flat(), ...progress.late ]);
      for (const id of [ ...previousRoute.common, ...previousRoute.sets.flat() ]) if (!future.has(id)) states.set(id, 'refund');
    }
    if (!group) {
      const activeCommon = new Set(progress.common);
      for (const id of plan.common) states.set(id, activeCommon.has(id) ? 'done' : 'future');
      for (const id of progress.late) states.set(id, progress.applied.includes(id) ? 'done' : 'future');
      plan.sets.forEach((set, i) => {
        const active = new Set(progress.sets[i]);
        for (const id of set) {
          if (!plan.common.includes(id) && (selectedSet === null || i === selectedSet)) {
            states.set(id, active.has(id) ? i === 0 ? 'one' : 'two' : 'future');
          }
        }
      });
    } else queue.forEach((id, i) => states.set(id, i < tally ? 'done' : 'future'));
    states.set(rootId, 'done');
    if (atLevel) states.set(atLevel, 'next');
    if (next) states.set(next, 'next');
    const late = !group && prefs.view === 'all' && progress.late.length ? {
      queue: progress.late, tally: progress.applied.length, ready: progress.lateReady,
    } : null;
    const attributePlan = attributePlans[index];
    const attributePicks = group ? null : new Map([
      ...attributePlan.common,
      ...(selectedSet === null ? attributePlan.sets.flatMap(set => [...set]) : attributePlan.sets[selectedSet]),
      ...(late ? attributePlan.late.get(prefs.lateGoal) ?? [] : []),
    ]);
    const nextPoint = (id, prefix) => formatNext(id, prefix, attributePicks);
    const allocated = prefs.target ? characterProgress(plan, prefs.level, bonus, cap, false, prefs.lateGoal) : progress;
    const bySet = group ? [] : attributePlan.totals(allocated.common, allocated.sets, allocated.applied, prefs.lateGoal);
    const attributes = group ? null : selectedSet !== null ? bySet[selectedSet] :
      Object.fromEntries(attributeLabels.map(([key]) => [key, Math.min(bySet[0][key], bySet[1][key])]));
    const advice = group ?
      '<p>Los puntos de ascendencia salen de las pruebas. Usa Estratega durante la campaña y elige Cazador de brujas cuando quieras potenciar las explosiones o el daño a jefes.</p>' +
      '<label for="asc-class">Ascendencia</label><select id="asc-class">' + option('auto', 'Por etapa', prefs.asc === 'auto') +
      option('1', 'Estratega', prefs.asc === '1') + option('2', 'Cazador de brujas', prefs.asc === '2') +
      '</select><label for="asc-points">Puntos ganados en pruebas</label><select id="asc-points">' +
      [0, 2, 4, 6, 8].map(n => option(n, n, n === prefs.ascPoints)).join('') + '</select>' +
      nextPoint(next, 'Siguiente punto de ascendencia') :
      '<p>' + esc(shape.purpose) + '</p><p class="tree-budget"><strong>' + progress.budget + '</strong> puntos disponibles · <strong>' +
      bonus + '</strong> extra' + (prefs.extra >= 0 && !prefs.estimate ? ' ajustados' : prefs.estimate ? ' de campaña estimados' : ' de campaña marcados') + '</p>' +
      (prefs.estimate ? '' : '<label for="tree-extra">Ajustar puntos extra</label><input type="number" min="0" max="28" id="tree-extra" placeholder="' +
        questBonus + ' del checklist" value="' + (prefs.extra >= 0 ? prefs.extra : '') + '">' +
        '<small class="tree-note">Déjalo vacío para usar las recompensas marcadas en Ruta.</small>') +
      (late ? '<label for="late-goal">Prioridad del 91 al 100</label><select id="late-goal">' +
        Object.entries(lateGoals).map(([id, goal]) => option(id, goal.label, prefs.lateGoal === id)).join('') + '</select>' : '') +
      nextPoint(atLevel, selectedSet === null ? 'Punto al llegar a nivel ' + prefs.level : 'Último punto en este set') +
      nextPoint(next, selectedSet !== null ? 'Siguiente punto de este set' : progress.next ? 'Siguiente punto común' : 'Siguiente en la ruta avanzada') +
      (prefs.view === 'all' && !atLevel ? progress.previous.map((id, i) => nextPoint(id, 'Punto al nivel ' + prefs.level + ' · Set ' + (i === 0 ? 'I' : 'II'))).join('') : '') +
      (prefs.view === 'all' ? progress.nextSets.map((id, i) => nextPoint(id, 'Siguiente del Set ' + (i === 0 ? 'I' : 'II'))).join('') : '') +
      (progress.unspent && !prefs.target ? '<p class="tree-note">Puntos libres en esta ruta: ' + progress.unspent + '.</p>' : '') +
      '<details><summary>Cómo se calcula el orden</summary><p>La ruta usa conexiones válidas de cada variante. Se completan primero las pasivas comunes y los sets que permiten tus recompensas de campaña. Puedes fijar la variante si tu acto y tu nivel no coinciden.</p></details>';
    const guideIds = group ? [rootId, ...queue] : index === 0 ?
      [rootId, ...queue] : [rootId, ...(progress.common.length ? progress.common : plan.common.slice(0, 18)), ...progress.sets.flat(), ...progress.applied, ...[atLevel, next].filter(Boolean)];
    return { group, rootId, queue, tally, states, subtitle, advice, late, attributeStage: shape.id, attributePicks, attributes, selectedSet,
      bounds: guideIds.map(id => byId.get(id)), count: queue.length };
  }

  function getAtlas() {
    const group = prefs.atlasGroup;
    const rootId = raw.roots[group];
    const queue = raw.routes[group];
    const tally = Math.min(prefs.atlasPoints[group], queue.length);
    const next = queue[tally];
    const at = queue[tally - 1];
    const states = new Map([[rootId, 'done']]);
    queue.forEach((id, i) => states.set(id, i < tally ? 'done' : 'future'));
    if (next) states.set(next, 'next');
    const advice = '<p>' + atlasIntro[group] + '</p>' +
      (group === 0 ? '<p class="tree-note">Ganas puntos del árbol principal en mapas con icono de la fortaleza y en objetivos de misión.</p>' :
        '<p class="tree-note">Ajusta el contador con los puntos que aparecen en esta rama del juego.</p>') +
      formatNext(at, 'Último punto de la ruta a esta altura') + formatNext(next, 'Siguiente prioridad') +
      (queue.length && !next ? '<p>Ya cubriste esta ruta prioritaria. Usa el buscador para comparar opciones con los puntos que te queden.</p>' : '');
    return {
      group, rootId, queue, tally, states, subtitle: raw.groups[group][0] + ' · ' + prefs.atlasPoints[group] + ' puntos',
      advice, bounds: nodeGroups.get(group), count: queue.length,
    };
  }

  function searchResults() {
    if (!search) { el('tree-results').replaceChildren(); return; }
    const q = normalizeSearch(search);
    const nodes = overview ? raw.nodes : nodeGroups.get(current.group);
    const found = nodes.filter(n => [nodeName(raw, n, 'es'), nodeName(raw, n, 'en')].some(name => normalizeSearch(name).includes(q)));
    const preferred = found.filter(n => current.states.has(n[0]));
    const visible = [...preferred, ...found.filter(n => !current.states.has(n[0]))].slice(0, 18);
    el('tree-results').innerHTML = visible.length ? '<p>' + found.length + ' coincidencias' +
      (found.length > visible.length ? ' · refine la búsqueda para ver otras' : '') + '</p><ul>' +
      visible.map(n => '<li>' + nodeButton(n[0]) + '<small>' + kindLabels[n[6]] + ' · ' + n[0] + '</small></li>').join('') +
      '</ul>' : '<p>Sin coincidencias en esta vista.</p>';
  }

  function routeList() {
    el('tree-route-title').textContent = 'Orden de la ruta · ' + current.tally + ' / ' + current.count;
    if (!current.queue.length) {
      el('tree-route-list').innerHTML = '<p>Explora esta rama con el mapa o el buscador.</p>';
      return;
    }
    const order = (queue, tally, ready = true) => '<ol>' + queue.map((id, i) => '<li class="' +
      (i < tally ? 'taken' : ready && i === tally ? 'up-next' : '') + '"' +
      (ready && i === tally ? ' aria-current="step"' : '') + '>' + nodeButton(id) + '</li>').join('') + '</ol>';
    const late = current.late;
    el('tree-route-list').innerHTML = (late ?
      '<section class="late-plan"><div><h3>Pasivas del 91 al 100 · ' + esc(lateGoals[prefs.lateGoal].label) + '</h3><p>' +
      esc(lateGoals[prefs.lateGoal].purpose) + '</p></div>' +
      '<p class="tree-note">' + (late.ready ? 'Estos puntos se agregan a los dos sets cuando terminas la ruta base.' :
        'Termina primero las pasivas que faltan en la ruta base. Las ramas avanzadas quedan visibles para planear el cambio.') + '</p>' +
      order(late.queue, late.tally, late.ready) + '</section>' : '') + order(current.queue, current.tally);
  }

  function update(reset = false, rebuild = true) {
    current = atlas ? getAtlas() : getCharacter();
    const nodes = overview ? raw.nodes : nodeGroups.get(current.group);
    const node = picked && byId.get(picked);
    if (node && node[7] !== current.group) picked = null;
    const rootNode = byId.get(current.rootId);
    const rootArt = atlas ? null : [rootNode[1], rootNode[2], current.group];
    const radius = current.group ? 2250 : 5700;
    const haloY = rootNode[2] + (current.group ? -290 : 250);
    const active = new Map(current.states);
    if (overview) raw.roots.forEach((id, i) => {
      if (i === current.group) return;
      active.set(id, 'done');
      raw.routes[i].forEach((nodeId, at) => active.set(nodeId, at < prefs.atlasPoints[i] ? 'done' : 'future'));
    });
    graph.update({
      data: raw, byId, nodes, edges: overview ? raw.edges : edgeGroups.get(current.group) ?? [],
      bounds: overview ? raw.nodes : current.bounds, rootArt, overview,
      backdrops: overview ? underlays : atlas ? [underlays[current.group]] : [],
      halos: atlas ? [] : [[rootNode[1], haloY, radius, '#66483031']],
      focus: picked,
      attribute: id => current.attributePicks?.get(id),
      describe: node => describe(node, true),
      nodeState: id => active.get(id) ?? 'off',
      edgeState(a, b) {
        const sa = active.get(a), sb = active.get(b);
        if (!sa || !sb) return 'off';
        for (const status of ['refund', 'one', 'two', 'future', 'next']) if (sa === status || sb === status) return status;
        return 'done';
      },
    }, reset);
    el('tree-map-label').textContent = current.subtitle;
    if (atlas) root.querySelector('[data-tree-action="whole"]').setAttribute('aria-pressed', String(overview));
    el('tree-inspector').innerHTML = picked ? '<section class="tree-card tree-inspect" aria-live="polite">' + describe(byId.get(picked)) + '</section>' :
      panel('Inspeccionar pasivas', '<p>Pasa el mouse sobre un nodo para leer sus efectos. Toca o haz clic para fijar la ficha.</p>');
    if (!rebuild) return;
    el('tree-advice').innerHTML = panel(atlas ? 'Qué subir en el Atlas' : 'Qué subir ahora', current.advice);
    if (!atlas) {
      const attributes = el('tree-attributes');
      const wasOpen = Boolean(attributes.querySelector('details[open]'));
      attributes.innerHTML = current.group ? '' : panel('¿Qué atributo subo?', attributeGuide(current.attributeStage, prefs.level,
        attributeProjection(current.attributeStage, prefs.level, current.attributes, current.selectedSet)));
      const requirements = attributes.querySelector('details');
      if (requirements) requirements.open = wasOpen;
    }
    el('tree-legend').innerHTML = [['done','Tomado'],['next','Enfoque'],['future','Más adelante'],
      ...(!atlas && !current.group ? [['one','Set I'],['two','Set II']] : []),
      ...(!atlas && prefs.refunds && !current.group ? [['refund','Devolución']] : [])].map(([id, label]) =>
      '<span><i class="legend-' + id + '" aria-hidden="true"></i>' + label + '</span>',
    ).join('') + (current.attributePicks?.size ? attributeLabels.map(([key, label]) =>
      '<span><i style="background:' + attributeColors[key] + '" aria-hidden="true"></i>+5 ' + label + '</span>').join('') : '');
    routeList();
    searchResults();
  }

  function setValue(rawValue) {
    const min = atlas ? 0 : 1;
    const max = atlas ? atlasCounts[prefs.atlasGroup] : maxCharacterLevel;
    const value = Math.min(max, Math.max(min, Math.round(Number(rawValue))));
    if (!Number.isFinite(value)) return;
    const before = variantIndex(prefs.level, prefs.variant);
    const wasLate = prefs.level >= lateGameLevel;
    if (atlas) prefs.atlasPoints[prefs.atlasGroup] = value;
    else prefs.level = value;
    el('tree-range').value = value;
    el('tree-number').value = value;
    update(!atlas && (before !== variantIndex(prefs.level, prefs.variant) || wasLate !== (prefs.level >= lateGameLevel)));
    persist();
  }

  function selectAtlas(group, focusSelect) {
    prefs.atlasGroup = group;
    overview = false;
    el('tree-controls').innerHTML = controls(atlas, prefs, raw);
    if (focusSelect) el('tree-mode').focus();
    update(true);
    persist();
  }

  function change(e) {
    const field = e.target;
    if (field.id === 'tree-mode') {
      if (atlas) {
        selectAtlas(Number(field.value), true);
        return;
      }
      prefs.variant = field.value;
      el('tree-controls').innerHTML = controls(atlas, prefs, raw);
      el('tree-mode').focus();
      update(true);
    } else if (field.id === 'tree-number') {
      setValue(field.value || el('tree-range').value);
    } else if (field.id === 'tree-range') {
      if (!atlas) graph.fit(false);
    } else if (field.id === 'late-goal') {
      prefs.lateGoal = field.value;
      update(true);
      el(field.id)?.focus({ preventScroll: true });
    } else if (field.id === 'tree-extra') {
      prefs.extra = field.value === '' ? -1 : Math.min(28, Math.max(0, Math.round(Number(field.value))));
      update();
      el('tree-extra')?.focus({ preventScroll: true });
    } else if (field.id === 'asc-class' || field.id === 'asc-points') {
      if (field.id === 'asc-class') prefs.asc = field.value;
      else prefs.ascPoints = Number(field.value);
      update(field.id === 'asc-class');
      el(field.id)?.focus({ preventScroll: true });
    } else {
      const key = { 'tree-quests': 'estimate', 'tree-target': 'target', 'tree-refunds': 'refunds' }[field.id];
      if (!key) return;
      prefs[key] = field.checked;
      update();
    }
    persist();
  }

  function input(e) {
    if (e.target.id === 'tree-range') setValue(e.target.value);
    if (e.target.id === 'tree-search') {
      search = e.target.value;
      searchResults();
    }
  }

  function click(e) {
    const target = e.target.closest('button');
    if (!target) return;
    if (target.dataset.treeNode) {
      picked = Number(target.dataset.treeNode);
      if (overview && byId.get(picked)[7] !== current.group) selectAtlas(byId.get(picked)[7], false);
      else update(false, false);
      graph.center(picked);
      if (matchMedia('(max-width: 860px)').matches) el('tree-map').scrollIntoView({ block: 'nearest' });
    }
    const action = target.dataset.treeAction;
    if (!action) return;
    if (action === 'plus' || action === 'minus') graph.zoom(action === 'plus' ? 1.3 : 1 / 1.3);
    if (action === 'fit' && atlas && overview) selectAtlas(current.group, false);
    else if (action === 'whole' && atlas) {
      overview = true;
      update(true);
    } else if (action === 'fit' || action === 'whole') graph.fit(action === 'whole');
    if (action === 'expand') {
      const map = el('tree-map');
      if (document.fullscreenElement === map) document.exitFullscreen().catch(() => {});
      else if (map.requestFullscreen) map.requestFullscreen().catch(() => map.classList.toggle('tree-expanded'));
      else map.classList.toggle('tree-expanded');
    }
    if (action.startsWith('view-')) {
      prefs.view = action.slice(5);
      root.querySelectorAll('.tree-views button').forEach(b => b.setAttribute('aria-pressed', String(b === target)));
      update(true);
      persist();
    }
  }

  root.addEventListener('change', change);
  root.addEventListener('input', input);
  root.addEventListener('click', click);
  update(true);
  return () => {
    graph.destroy();
    root.removeEventListener('change', change);
    root.removeEventListener('input', input);
    root.removeEventListener('click', click);
  };
}
