// The two ammunition gems and Herald of Ice share this requirement curve.
// Herald starts at gem level 4 and uses Dexterity and Intelligence.
const gemMilestones = [
  [1, 4], [3, 7], [6, 9], [10, 13], [14, 17], [18, 20], [22, 24], [26, 28], [31, 32], [36, 37],
  [41, 41], [46, 46], [52, 51], [58, 57], [64, 62], [66, 64], [72, 70], [78, 75], [84, 80], [90, 86],
];

const varnished = { name: 'Ballesta barnizada', level: 16, strength: 19, dexterity: 19, url: 'https://poe2db.tw/sp/Varnished_Crossbow' };
const alloy = { name: 'Ballesta de aleación', level: 26, strength: 28, dexterity: 28, url: 'https://poe2db.tw/sp/Alloy_Crossbow' };
const construct = { name: 'Ballesta de construcción', level: 38, strength: 39, dexterity: 39, url: 'https://poe2db.tw/sp/Construct_Crossbow' };
const cannonade = { name: 'Ballesta de cañoneo', level: 59, strength: 58, dexterity: 58, url: 'https://poe2db.tw/sp/Cannonade_Crossbow' };
const engraved = { name: 'Ballesta grabada', level: 70, strength: 79, dexterity: 79, url: 'https://poe2db.tw/sp/Engraved_Crossbow' };
const slipstrike = { name: 'Jubón de impacto rápido', level: 70, dexterity: 121, url: 'https://poe2db.tw/sp/Slipstrike_Vest' };

const stageTargets = {
  'acto-1': { level: 16, items: [varnished] },
  'acto-2': { level: 31, items: [alloy] },
  'acto-3': { level: 41, items: [construct] },
  'acto-4': { level: 52, items: [construct] },
  'acto-5': { level: 59, items: [cannonade] },
  'acto-6': { level: 66, items: [cannonade] },
  mapas: { level: 78, items: [engraved] },
  barrera: { level: 90, items: [engraved, slipstrike] },
};

export const attributeLabels = [
  ['strength', 'Fuerza'],
  ['dexterity', 'Destreza'],
  ['intelligence', 'Inteligencia'],
];

export const attributeChoice = 'Elige +5 al atributo que te falte para tu arma, gemas o equipo. Si ya cumples los requisitos, Fuerza te da vida y Destreza te da precisión.';

export function attributeTargets(stage, level = stageTargets[stage].level) {
  const { items } = stageTargets[stage];
  const gemIndex = gemMilestones.findLastIndex(([requiredLevel]) => requiredLevel <= level);
  const [, gemRequirement] = gemMilestones[gemIndex];
  const gemLevel = gemIndex + 1;
  const heraldUnlockedByLevel = gemLevel >= 4;
  const availableItems = items.filter(item => item.level <= level);
  return {
    level, gemLevel, gemRequirement, heraldUnlockedByLevel, items,
    strength: Math.max(gemRequirement, ...availableItems.map(item => item.strength ?? 0)),
    dexterity: Math.max(gemRequirement, ...availableItems.map(item => item.dexterity ?? 0)),
    intelligence: heraldUnlockedByLevel ? gemRequirement : null,
  };
}

function itemTarget(item, level) {
  const requirements = attributeLabels.filter(([key]) => item[key])
    .map(([key, label]) => `${item[key]} de ${label}`).join(' y ');
  return `<li><a class="text-link" href="${item.url}" target="_blank" rel="noopener noreferrer">${item.name}</a> (nivel ${item.level}${item.level > level ? ', próxima meta' : ''}) pide ${requirements}.</li>`;
}

export function attributeGuide(stage, level, projection) {
  const targets = attributeTargets(stage, level);
  const { gemLevel, gemRequirement, heraldUnlockedByLevel, items } = targets;
  const totals = attributeLabels.map(([key, label]) =>
    `<div><dt>${label}</dt><dd>${targets[key] ?? '—'}</dd></div>`).join('');
  return `<div class="attribute-guide">
    <p class="muted">${level === undefined ? 'Referencia al nivel' : 'Personaje nivel'} <strong>${targets.level}</strong> · gemas principales de nivel ${gemLevel}${items.some(item => item.level <= targets.level) ? ' y equipo de ejemplo' : ''}.</p>
    <dl class="attribute-totals" aria-label="Atributos de referencia">${totals}</dl>
    ${projection ?? `<p>${attributeChoice}</p>`}
    <details>
      <summary>Qué pide cada parte de la build</summary>
      <ul>
        <li><strong>Munición de escarcha y fragmentación.</strong> Cada una pide ${gemRequirement} de Fuerza y ${gemRequirement} de Destreza al nivel ${gemLevel}.</li>
        <li><strong>Heraldo de hielo.</strong> ${heraldUnlockedByLevel ? `Pide ${gemRequirement} de Destreza y ${gemRequirement} de Inteligencia al nivel ${gemLevel}.` : 'Su primera versión pide 13 de Destreza y 13 de Inteligencia al nivel 10 de personaje.'} Reserva 30 de Espíritu.</li>
        ${items.map(item => itemTarget(item, targets.level)).join('')}
        ${stage === 'acto-1' || stage === 'acto-2' ? '<li><strong>Bomba de escarcha</strong> es opcional. La gema nivel 1 pide 4 de Inteligencia y la nivel 4 pide 21.</li>' : ''}
        ${stage === 'mapas' || stage === 'barrera' ? '<li><strong>Extras de endgame.</strong> Furia eterna y Barbarie piden 103 de Fuerza al nivel 14 de gema y 157 al nivel 20. Bailarín del viento pide 157 de Destreza al nivel 20. Si usas alguno, revisa su nivel antes de invertir.</li>' : ''}
      </ul>
      <p>Cuenta los atributos totales del personaje, incluidos los del equipo. Usa el mayor requisito de cada atributo. Las asistencias tienen un mínimo acumulado por color (normalmente 5 por gema) que también debes cumplir.</p>
      <p>Si cambias una pieza, comprueba el arma y las gemas en los dos sets. Puedes mantener una gema al nivel que ya puedes usar mientras reúnes atributos.</p>
      <div class="external-links"><a class="text-link" href="https://poe2db.tw/sp/Permafrost_Bolts" target="_blank" rel="noopener noreferrer">Requisitos de la munición</a><a class="text-link" href="https://poe2db.tw/sp/Herald_of_Ice" target="_blank" rel="noopener noreferrer">Requisitos del Heraldo</a></div>
    </details>
  </div>`;
}
