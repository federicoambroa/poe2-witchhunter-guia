import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { equipmentFor } from '../src/equipment.js';
import { cleanState, normalizeSearch, stageProgress } from '../src/state.js';

const stages = JSON.parse(await readFile(new URL('../src/data/stages.json', import.meta.url), 'utf8'));
const skills = JSON.parse(await readFile(new URL('../src/data/skills.json', import.meta.url), 'utf8'));

test('cada etapa y habilidad tiene un ID único y referencias completas', () => {
  const byId = new Set(skills.map(skill => skill.id));
  assert.equal(byId.size, skills.length);
  assert.equal(new Set(stages.map(stage => stage.id)).size, stages.length);
  assert.deepEqual(stages.slice(0, 6).map(stage => stage.id), ['acto-1', 'acto-2', 'acto-3', 'acto-4', 'acto-5', 'acto-6']);

  for (const stage of stages) {
    const ids = [...stage.tasks, ...stage.rewards].map(([id]) => id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(byId.has(stage.immediate));
    for (const [id] of [...stage.pack, ...stage.boss]) assert.ok(byId.has(id), stage.id + ': ' + id);
    for (const [id, , supports] of stage.skills) {
      assert.ok(byId.has(id), stage.id + ': ' + id);
      for (const support of supports) assert.ok(byId.has(support), stage.id + ': ' + support);
    }
  }
});

test('las rotaciones de jefes tienen dos habilidades principales y hasta una opcional', () => {
  for (const stage of stages) {
    assert.equal(stage.boss.filter(([, , optional]) => !optional).length, 2);
    assert.ok(stage.boss.length <= 3, stage.id);
  }
});

test('cada etapa tiene un inventario válido con iconos y afijos localizados', () => {
  for (const stage of stages) {
    const items = equipmentFor(stage);
    const slots = new Set(items.map(item => item.slot));
    assert.equal(slots.size, items.length, stage.id);
    assert.ok(slots.has('weapon'), stage.id);
    for (const item of items) {
      assert.ok(Number.isInteger(item.icon), item.name);
      assert.equal(item.mods.length, item.modsEn.length, item.name);
      if (item.unique) assert.ok(item.mods.length && item.wiki, item.name);
    }
  }
  const mapping = equipmentFor(stages.find(stage => stage.id === 'barrera'));
  const weapon = mapping.find(item => item.slot === 'weapon');
  assert.ok(weapon.mods.some(mod => mod.includes('daño físico')));
  assert.ok(weapon.mods.some(mod => mod.includes('habilidades de proyectiles')));
});

test('se conserva solo el progreso válido y los nombres se buscan sin tildes', () => {
  const key = 'acto-1:ammo';
  const state = cleanState({ stage: 'no-existe', checked: [key, key, 'no-existe'], spirit: 151, names: 'en' }, stages);
  assert.equal(state.stage, 'acto-1');
  assert.deepEqual(state.checked, [key]);
  assert.equal(state.spirit, 150);
  assert.equal(state.names, 'en');
  assert.equal(stageProgress(stages[0], state.checked).completed, 1);
  assert.equal(normalizeSearch('  FRAGMENTACIÓN  '), 'fragmentacion');
});
