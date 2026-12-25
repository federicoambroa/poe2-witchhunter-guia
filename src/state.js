import { lateGoals, maxCharacterLevel } from './tree/plans.js';

export const storageKey = 'poe2-witchhunter-guia:v1';

export const defaults = {
  stage: 'acto-1',
  checked: [],
  names: 'es',
  combat: 'pack',
  fullCombo: false,
  hotbar: 'standard',
  spirit: 100,
};

function treeState(value) {
  const saved = value && typeof value === 'object' ? value : {};
  const integer = (n, min, max, fallback) =>
    Number.isInteger(n) ? Math.max(min, Math.min(max, n)) : fallback;
  return {
    level: integer(saved.level, 1, maxCharacterLevel, 1),
    lateGoal: Object.hasOwn(lateGoals, saved.lateGoal) ? saved.lateGoal : 'boss',
    variant: ['acto-1', 'acto-2', 'acto-3', 'acto-4', 'acto-5', 'mapas', 'barrera'].includes(saved.variant) ? saved.variant : 'auto',
    view: ['one', 'two', 'asc'].includes(saved.view) ? saved.view : 'all',
    target: saved.target === true,
    estimate: saved.estimate !== false,
    refunds: saved.refunds === true,
    extra: integer(saved.extra, -1, 28, -1),
    asc: ['1', '2'].includes(saved.asc) ? saved.asc : 'auto',
    ascPoints: [0, 2, 4, 6, 8].includes(saved.ascPoints) ? saved.ascPoints : 0,
    atlasGroup: integer(saved.atlasGroup, 0, 6, 0),
    atlasPoints: Array.from({ length: 7 }, (_, i) => integer(saved.atlasPoints?.[i], 0, i ? 8 : 75, 0)),
  };
}

export function cleanState(value, stages) {
  const saved = value && typeof value === 'object' ? value : {};
  const validTasks = new Set(stages.flatMap(stage =>
    [...stage.tasks, ...stage.rewards].map(([id]) => stage.id + ':' + id),
  ));

  return {
    stage: stages.some(stage => stage.id === saved.stage) ? saved.stage : defaults.stage,
    checked: Array.isArray(saved.checked)
      ? [...new Set(saved.checked.filter(id => validTasks.has(id)))]
      : [],
    names: saved.names === 'en' ? 'en' : 'es',
    combat: saved.combat === 'boss' ? 'boss' : 'pack',
    fullCombo: saved.fullCombo === true,
    hotbar: saved.hotbar === 'dual' ? 'dual' : defaults.hotbar,
    spirit: typeof saved.spirit === 'number' && Number.isFinite(saved.spirit)
      ? Math.min(250, Math.max(0, Math.round(saved.spirit / 5) * 5))
      : defaults.spirit,
    tree: treeState(saved.tree),
  };
}

export function readState(stages) {
  try {
    return cleanState(JSON.parse(localStorage.getItem(storageKey)), stages);
  } catch {
    return cleanState(null, stages);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function stageProgress(stage, checked) {
  const items = [...stage.tasks, ...stage.rewards];
  return {
    completed: items.filter(([id]) => checked.includes(stage.id + ':' + id)).length,
    total: items.length,
  };
}

export function normalizeSearch(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
}
