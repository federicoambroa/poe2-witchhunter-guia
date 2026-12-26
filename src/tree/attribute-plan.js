import { attributeLabels, attributeTargets } from '../attributes.js';
import { maxCharacterLevel, questPoints, variants } from './plans.js';

const keys = attributeLabels.map(([key]) => key);
const base = { strength: 11, dexterity: 11, intelligence: 7 };
const step = 5;

function fixedBonuses(lines) {
  const bonuses = [];
  for (const line of lines) {
    const flat = line.match(/^\+(\d+) to (all Attributes|(?:Strength|Dexterity|Intelligence)(?: and (?:Strength|Dexterity|Intelligence))*)$/i);
    const percentage = line.match(/^(\d+)% increased (Strength|Dexterity|Intelligence|Attributes)$/i);
    if (flat) {
      const types = flat[2].toLowerCase();
      bonuses.push([types === 'all attributes' ? keys : types.split(' and '), Number(flat[1]), false]);
    }
    if (percentage) {
      const type = percentage[2].toLowerCase();
      bonuses.push([type === 'attributes' ? keys : [type], Number(percentage[1]), true]);
    }
  }
  return bonuses;
}

function totals(ids, choices, fixed) {
  const flat = { ...base };
  const percent = { strength: 0, dexterity: 0, intelligence: 0 };
  for (const id of new Set(ids)) {
    const choice = choices.get(id);
    if (choice) flat[choice] += step;
    for (const [types, amount, percentage] of fixed.get(id) ?? []) {
      for (const key of types) (percentage ? percent : flat)[key] += amount;
    }
  }
  return Object.fromEntries(keys.map(key => [key, Math.floor(flat[key] * (100 + percent[key]) / 100)]));
}

function allocate(route, startingChoices, flexible, fixed, checkpoints, spare) {
  const choices = new Map(startingChoices);
  for (const [index, id] of route.entries()) {
    if (!flexible.has(id) || choices.has(id)) continue;
    const reachable = checkpoints.filter(goal => goal.count > index);
    let choice;
    for (const goal of reachable) {
      const available = totals(goal.ids, choices, fixed);
      const gaps = keys.map(key => [key, (goal.target[key] ?? 0) - available[key]]);
      gaps.sort((a, b) => b[1] - a[1]);
      if (gaps[0][1] <= 0) continue;
      choice = gaps[0][0];
      break;
    }
    choices.set(id, choice ?? spare);
  }
  return choices;
}

export function buildAttributePlans(nodes, strings, plans) {
  const flexible = new Set();
  const fixed = new Map();
  for (const node of nodes) {
    const id = node[0];
    if (strings[node[4]] === 'Attribute' && node[10]?.[1]?.length === 3) {
      flexible.add(id);
    } else {
      const bonuses = fixedBonuses(node[9].map(index => strings[index]));
      if (bonuses.length) fixed.set(id, bonuses);
    }
  }
  const result = [];
  for (const [index, plan] of plans.entries()) {
    const stage = variants[index];
    const reset = ['acto-4', 'barrera'].includes(stage.id);
    const previous = reset ? new Map() : result.at(-1)?.common ?? new Map();
    const preserved = plan.common.filter(id => previous.has(id)).map(id => [id, previous.get(id)]);
    const lastLevel = index >= 5 ? maxCharacterLevel : variants[index + 1].level - 1;
    const spare = stage.id === 'barrera' ? 'dexterity' : 'strength';
    const checkpoints = Array.from({ length: lastLevel - stage.level + 1 }, (_, offset) => {
      const level = stage.level + offset;
      const count = Math.min(plan.common.length, level - 1 + questPoints(level, [], true));
      return { count, target: attributeTargets(stage.id, level), ids: plan.common.slice(0, count) };
    });
    const target = checkpoints.at(-1).target;
    // Include any nodes reachable with extra campaign points earlier than the estimate.
    checkpoints.push({ count: plan.common.length, target, ids: plan.common });
    const common = allocate(plan.common, preserved, flexible, fixed, checkpoints, spare);
    const branchChoices = route =>
      allocate(route, common, flexible, fixed, [{ count: route.length, target, ids: [...plan.common, ...route] }], spare);
    const sets = plan.sets.map(branch => branchChoices(branch));
    const late = new Map(Object.entries(plan.late).map(([goal, branch]) => [goal, branchChoices(branch)]));
    result.push({
      common, sets, late,
      totals(commonIds, setIds, lateIds, goal) {
        return setIds.map((ids, index) =>
          totals([...commonIds, ...ids, ...lateIds], new Map([...sets[index], ...(late.get(goal) ?? [])]), fixed));
      },
    });
  }
  return result;
}
