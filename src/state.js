export const storageKey = 'poe2-witchhunter-guia:v1';

export const defaults = {
  stage: 'acto-1',
  checked: [],
  names: 'es',
  combat: 'pack',
  fullCombo: false,
  spirit: 100,
};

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
    spirit: typeof saved.spirit === 'number' && Number.isFinite(saved.spirit)
      ? Math.min(250, Math.max(0, Math.round(saved.spirit / 5) * 5))
      : defaults.spirit,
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
