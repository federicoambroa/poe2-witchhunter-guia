import { escapeText as esc } from './equipment.js';
import { characterProgress, maxCharacterLevel, progressionSettings, variantIndex, variants } from './tree/plans.js';

function pendingReward(stages, stage, checked) {
  const completed = new Set(checked);
  const byRecency = stages.slice(0, stages.indexOf(stage) + 1).reverse();
  for (const entry of byRecency) {
    const unclaimed = entry.rewards.filter(([key]) => !completed.has(entry.id + ':' + key));
    const reward = unclaimed.find(([, , detail]) => /puntos de pasivas/i.test(detail)) ?? unclaimed[0];
    if (reward) return { stageId: entry.id, title: reward[1], detail: reward[2] };
  }
  return null;
}

function card(title, contents, action = '') {
  return '<article class="priority-card"><h4>' + title + '</h4>' + contents + action + '</article>';
}
const link = (url, title) => '<a class="text-link" href="' + url + '">' + title + ' →</a>';

function rewardCard(stages, stage, state) {
  const reward = pendingReward(stages, stage, state.checked);
  if (!reward) return card('Recompensa pendiente', '<p>Ya marcaste todas las recompensas hasta esta etapa.</p>');
  const action = reward.stageId === stage.id ?
    '<button type="button" class="priority-link" data-scroll="recompensas-etapa">Ver la recompensa →</button>' :
    link('#' + reward.stageId, 'Ver en su acto');
  return card('Recompensa pendiente', '<p><strong>' + esc(reward.title) + '</strong><small>' + esc(reward.detail) + '</small></p>', action);
}

export function prioritiesPanel(stages, stage, state) {
  return '<section class="panel priorities-panel route-section" id="prioridades-etapa" tabindex="-1">' +
    '<div class="priorities-heading"><h3>¿Qué mejoro ahora?</h3><label for="priority-level">Mi nivel <input id="priority-level" ' +
    'type="number" min="1" max="' + maxCharacterLevel + '" value="' + state.tree.level + '"></label></div><div class="priorities-grid">' +
    '<div id="priority-passive">' + card('Siguiente pasiva', '<p>Cargando la ruta del árbol…</p>', link('#arbol', 'Abrir árbol')) + '</div>' +
    card('Equipo prioritario', '<p>' + esc(stage.gear[0]) + '</p>', link('#crafteo', 'Crafteo SSF de ballestas')) +
    '<div id="priority-reward">' + rewardCard(stages, stage, state) + '</div></div></section>';
}

export function refreshReward(panel, stages, stage, state) {
  panel.querySelector('#priority-reward').innerHTML = rewardCard(stages, stage, state);
}

export function refreshPassive(panel, state, tree) {
  const element = panel.querySelector('#priority-passive');
  if (!tree) {
    element.innerHTML = card('Siguiente pasiva', '<p>Consulta tu próximo punto en el árbol.</p>', link('#arbol', 'Abrir árbol'));
    return;
  }
  const { plans, nodes, strings } = tree;
  const prefs = state.tree;
  const index = variantIndex(prefs.level, prefs.variant);
  const { bonus, cap } = progressionSettings(prefs, state.checked);
  const step = characterProgress(plans[index], prefs.level, bonus, cap, false, prefs.lateGoal);
  const name = id => esc(strings[nodes.get(id)[state.names === 'en' ? 4 : 3]]);
  const isMax = prefs.level === maxCharacterLevel;
  const slots = isMax && !step.next && !step.nextSets.some(Boolean) ? step.previous : step.nextSets;
  const id = isMax ? (step.current ?? step.next ?? (step.lateReady ? step.nextLate : undefined)) :
    (step.next ?? (step.lateReady ? step.nextLate : undefined));
  const sets = slots.map((node, i) => node ? '<small>Set ' + (i === 0 ? 'I' : 'II') + ' · ' + name(node) + '</small>' : '').join('');
  const contents = id ? '<strong>' + name(id) + '</strong>' : sets || 'Ruta de esta variante completada.';
  const treeLink = '#arbol';
  element.innerHTML = card(isMax && step.current ? 'Pasiva de nivel 100' : 'Siguiente pasiva',
    '<p>' + contents + '<small>' + esc(variants[index].name) + ' · nivel ' + prefs.level + '</small></p>', link(treeLink, 'Abrir árbol'));
}
