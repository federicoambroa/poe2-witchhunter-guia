import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { equipmentFor } from '../src/equipment.js';
import { attributeTargets } from '../src/attributes.js';
import { hotbarPlan } from '../src/hotbar.js';
import { cleanState, normalizeSearch, stageProgress } from '../src/state.js';
import { buildAttributePlans } from '../src/tree/attribute-plan.js';
import { adjacency, buildPlans, characterProgress, progressionSettings, questPoints, variantIndex } from '../src/tree/plans.js';

const stages = JSON.parse(await readFile(new URL('../src/data/stages.json', import.meta.url), 'utf8'));
const skills = JSON.parse(await readFile(new URL('../src/data/skills.json', import.meta.url), 'utf8'));
const player = JSON.parse(await readFile(new URL('../src/tree/player.json', import.meta.url), 'utf8'));
const playerText = JSON.parse(await readFile(new URL('../src/tree/player-text.json', import.meta.url), 'utf8'));
const atlas = JSON.parse(await readFile(new URL('../src/tree/atlas.json', import.meta.url), 'utf8'));

test('los atributos siguen el nivel de las gemas y respetan los mínimos del equipo', () => {
  const at = (stage, level) => {
    const { gemLevel, strength, dexterity, intelligence } = attributeTargets(stage, level);
    return [gemLevel, strength, dexterity, intelligence];
  };
  assert.deepEqual(at('acto-1', 9), [3, 9, 9, null]);
  assert.deepEqual(at('acto-1', 10), [4, 13, 13, 13]);
  assert.deepEqual(at('acto-1'), [5, 19, 19, 17]);
  assert.deepEqual(at('acto-3', 34), [9, 32, 32, 32]);
  assert.deepEqual(at('mapas'), [18, 79, 79, 75]);
  assert.deepEqual(at('barrera', 100), [20, 86, 121, 86]);
});

test('la ruta asigna cada +5 y calcula los atributos de cada set por separado', () => {
  const plans = buildPlans(player);
  const choices = buildAttributePlans(player.nodes, playerText, plans);
  const isFlexible = new Set(player.nodes.filter(node => playerText[node[4]] === 'Attribute').map(node => node[0]));
  const first = choices[0];
  assert.deepEqual([...first.common.values()], ['intelligence', 'intelligence', 'dexterity']);
  assert.deepEqual(first.totals(plans[0].common, [[], []], [], 'boss')[0], {
    strength: 26, dexterity: 21, intelligence: 17,
  });
  assert.deepEqual(first.totals([], [[], []], [], 'boss')[0], {
    strength: 11, dexterity: 11, intelligence: 7,
  });
  for (const [index, plan] of plans.entries()) {
    const picks = choices[index];
    for (const id of plan.common.filter(id => isFlexible.has(id))) assert.ok(picks.common.has(id));
    plan.sets.forEach((set, i) => {
      for (const id of set.filter(id => isFlexible.has(id))) assert.ok(picks.sets[i].has(id));
    });
    for (const [goal, route] of Object.entries(plan.late)) {
      for (const id of route.filter(id => isFlexible.has(id))) assert.ok(picks.late.get(goal).has(id));
    }
  }
  const split = choices[2].totals(plans[2].common, plans[2].sets, [], 'boss');
  assert.equal(split[1].intelligence - split[0].intelligence, 5);
});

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

test('cada acto conserva las teclas de carga y habilita los dos clics al llegar a los sets', () => {
  const available = new Set(skills.map(skill => skill.id));
  for (const [index, stage] of stages.entries()) {
    const standard = hotbarPlan(stage, 'standard');
    const advanced = hotbarPlan(stage, 'dual');
    assert.deepEqual(standard.keys.slice(0, 2).map(([key, skill]) => [key, skill]), [
      ['Q', 'Permafrost_Bolts'], ['E', 'Fragmentation_Rounds'],
    ]);
    assert.equal(standard.mouse[0][1], null);
    assert.equal(standard.mouse[2][1], 'Crossbow_Shot');
    assert.equal(standard.keys[2][1], stage.boss.find(([, , extra]) => extra)?.[0]);
    assert.equal(advanced.mode, index < 3 ? 'standard' : 'dual');
    if (advanced.mode === 'dual') {
      assert.equal(advanced.mouse[0][1], 'Crossbow_Shot');
      assert.equal(advanced.keys[4][2].startsWith('Solo moverse'), true);
    }
    assert.deepEqual(advanced.keys.slice(0, 3), standard.keys.slice(0, 3));
    for (const [, skill] of [...standard.mouse, ...standard.keys]) {
      if (skill) assert.ok(available.has(skill), stage.id + ': ' + skill);
    }
  }
  assert.equal(cleanState({ hotbar: 'dual' }, stages).hotbar, 'dual');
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

test('la ruta por nivel respeta los puntos y las conexiones del Mercenario', () => {
  const plans = buildPlans(player);
  const links = adjacency(player.edges);
  const follow = (roots, route) => {
    const taken = new Set(roots);
    for (const id of route) {
      assert.ok([...links.get(id)].some(parent => taken.has(parent)), 'nodo desconectado ' + id);
      taken.add(id);
    }
  };
  for (const [index, plan] of plans.entries()) {
    assert.deepEqual(new Set(plan.common), new Set(player.variants[index][0]));
    follow([player.start], plan.common);
    for (const [i, set] of plan.sets.entries()) {
      assert.deepEqual(new Set(set), new Set(player.variants[index][i + 1].filter(id => !plan.common.includes(id))));
      follow([player.start, ...plan.common], set);
    }
  }
  const level = 34;
  const index = variantIndex(level, 'auto');
  const extra = questPoints(level, [], true);
  const point = characterProgress(plans[index], level, extra, extra, false);
  assert.equal(index, 2);
  assert.equal(point.common.length, level - 1 + extra);
  assert.equal(point.current, point.common.at(-1));
  assert.ok(point.next);
  assert.equal(questPoints(level, ['acto-1:crowbell'], false), 2);
  assert.equal(questPoints(100, [], true), 24);
  assert.equal(questPoints(100, ['acto-6:doryani'], false), 2);
});

test('las rutas avanzadas caben en el presupuesto y conservan las conexiones de los dos sets', () => {
  const links = adjacency(player.edges);
  for (const index of [5, 6]) {
    const plan = buildPlans(player)[index];
    for (const goal of ['boss', 'survival']) {
      assert.ok(plan.late[goal].length > 0 && plan.late[goal].length <= 10);
      const common = new Set([player.start, ...plan.common]);
      const setNodes = new Set(plan.sets.flat());
      for (const id of plan.late[goal]) {
        assert.ok(!setNodes.has(id));
        assert.ok([...links.get(id)].some(parent => common.has(parent)), 'nodo avanzado desconectado ' + id);
        common.add(id);
      }
      for (let level = 90; level <= 100; level++) {
        const allocation = characterProgress(plan, level, 24, 24, false, goal);
        for (const set of allocation.sets) {
          assert.ok(allocation.common.length + allocation.applied.length + set.length <= allocation.budget);
          assert.ok(set.length <= 24);
        }
        if (level === 90) assert.equal(allocation.applied.length, 0);
        if (level === 100) assert.ok(allocation.applied.length > 0);
      }
    }
    assert.notDeepEqual(plan.late.boss, plan.late.survival);
  }
  assert.deepEqual(progressionSettings({ level: 100, estimate: false, extra: 26 }, []), { questBonus: 0, bonus: 26, cap: 24 });
});

test('el Atlas mantiene su ruta conectada y el nivel se guarda con sus límites', () => {
  const links = adjacency(atlas.edges);
  for (const [index, route] of atlas.routes.entries()) {
    const taken = new Set([atlas.roots[index]]);
    assert.ok(route.length <= (index ? 8 : 75));
    for (const id of route) {
      assert.ok([...links.get(id)].some(parent => taken.has(parent)), 'nodo desconectado ' + id);
      taken.add(id);
    }
  }
  const { tree } = cleanState({ tree: { level: 110, lateGoal: 'survival', atlasGroup: 4, atlasPoints: [8, 2, 0, 0, 8] } }, stages);
  assert.equal(tree.level, 100);
  assert.equal(tree.lateGoal, 'survival');
  assert.equal(tree.atlasGroup, 4);
  assert.deepEqual(tree.atlasPoints, [8, 2, 0, 0, 8, 0, 0]);
});
