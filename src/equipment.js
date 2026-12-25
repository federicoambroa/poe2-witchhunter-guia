import data from './data/equipment.json' with { type: 'json' };

const stageVariants = {
  'acto-1': 'Act 1',
  'acto-2': 'Act 2',
  'acto-3': 'Act 3',
  'acto-4': 'Act 4 + Tree Respec',
  'acto-5': 'Later Acts',
  'acto-6': 'Later Acts',
  mapas: 'Early/Mid Mapping',
  barrera: 'Sorc Ward Swap',
};

const labels = {
  weapon: 'Ballesta',
  helm: 'Casco',
  body: 'Peto',
  amulet: 'Amuleto',
  gloves: 'Guantes',
  belt: 'Cinturón',
  boots: 'Botas',
  ring1: 'Anillo I',
  ring2: 'Anillo II',
  flask0: 'Frasco I',
  flask1: 'Frasco II',
  charm0: 'Talismán I',
  charm1: 'Talismán II',
  charm2: 'Talismán III',
};

const replacement = {
  weapon: ['Daño físico o de frío alto para el nivel de la zona.', 'Una saeta adicional reduce la frecuencia de recarga. Compara la base y el implícito con lo que tienes.'],
  helm: ['Vida y resistencias para cubrir los huecos del resto del equipo.', 'Si las gemas piden otros atributos, el casco es una opción para completarlos.'],
  body: ['Vida y resistencias para campaña. Prioriza Espíritu si una gema persistente todavía no cabe.'],
  amulet: ['Espíritu si necesitas activar habilidades persistentes. Atributos o resistencias si tienes una gema desactivada.'],
  gloves: ['Vida y resistencias. El daño físico o de frío añadido a ataques también mejora la ballesta.'],
  belt: ['Vida y resistencias faltantes. Revisa cuántos talismanes puedes equipar y cómo recuperan cargas.'],
  boots: ['Velocidad de movimiento primero. Luego vida y las resistencias que falten.'],
  ring1: ['Cubre resistencias, vida y atributos. Si ya estás cómodo, añade daño a ataques.'],
  ring2: ['Usa el segundo anillo para compensar lo que falte en el primero.'],
  lifeFlask: ['Elige un frasco de vida adecuado a tu nivel. Prioriza recuperación rápida para reaccionar a golpes fuertes.'],
  manaFlask: ['Si te quedas sin maná contra jefes, busca un frasco con más recuperación o mejor gestión de cargas.'],
  charm0: ['Elige protección contra el estado alterado que más te complica en la zona.'],
  charm1: ['Usa un segundo efecto si el cinturón tiene otra ranura disponible.'],
  charm2: ['Completa la tercera ranura según el mapa y los estados alterados que más te cuestan.'],
};

const strongReplacements = {
  weapon: [
    'Prioriza una grabada, lóbrega o barnizada con una saeta adicional en el implícito.',
    'El daño físico base y el frío añadido ayudan a congelar. Los niveles de proyectiles y la velocidad de ataque son mejoras posteriores.',
  ],
  amulet: ['Equilibra Espíritu, atributos y resistencias. Los niveles de proyectiles ganan valor cuando ya puedes activar tus persistentes.'],
  body: ['Para activar Barrera mágica, busca un peto con evasión base y aumentos de evasión. Conserva vida y resistencias en el resto del equipo.'],
};

const mainSlots = ['weapon', 'helm', 'amulet', 'gloves', 'body', 'ring1', 'boots', 'belt', 'ring2'];
const consumableSlots = ['flask0', 'flask1', 'charm0', 'charm1', 'charm2'];

export function escapeText(value) {
  return String(value).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[c]);
}

export function equipmentFor(stage) {
  return data.variants[stageVariants[stage.id]];
}

export function skillImage(id, className = '') {
  const index = data.skillIcons[id];
  return sprite(index, className, id ? id[0] : '·');
}

export function itemImage(item, className) {
  return sprite(item.icon, className);
}

function sprite(index, className = '', fallback = '◇') {
  if (!Number.isInteger(index)) {
    return '<span class="item-fallback ' + className + '" aria-hidden="true">' + escapeText(fallback) + '</span>';
  }
  const { columns, rows } = data.atlas;
  const x = (index % columns) / Math.max(1, columns - 1) * 100;
  const y = Math.floor(index / columns) / Math.max(1, rows - 1) * 100;
  return '<span class="item-sprite ' + className + '" aria-hidden="true" style="--atlas-w:' + (columns * 100) +
    '%;--atlas-h:' + (rows * 100) + '%;--atlas-x:' + x + '%;--atlas-y:' + y + '%"></span>';
}

function title(item, names) {
  return names === 'en' ? item.en : item.name;
}

function labelFor(item, slot, names, set) {
  if (slot === 'weapon' && set === 2) return 'Set II · misma ballesta';
  if (!item) return 'Ranura libre';
  return title(item, names);
}

function slotBox(item, slot, selected, names, set) {
  const label = labelFor(item, slot, names, set);
  const content = '<span class="slot-name">' + labels[slot] + '</span>' +
    (item ? itemImage(item, 'gear-piece-icon') : sprite(undefined, 'gear-piece-icon', labels[slot][0])) +
    '<span class="slot-item">' + escapeText(label) + '</span>';
  const className = 'gear-slot gear-slot--' + slot + (item?.unique ? ' gear-slot--unique' : '');
  if (!item) return '<div class="' + className + ' gear-slot--empty">' + content + '</div>';
  return '<button type="button" class="' + className + '" data-gear-slot="' + slot +
    '" aria-pressed="' + (slot === selected) + '" aria-label="Ver ' + labels[slot] + ', ' + escapeText(label) + '">' +
    content + '</button>';
}

function priority(stage, item) {
  const { slot } = item;
  if (slot.startsWith('flask')) return replacement[/mana|lavianga/i.test(item.en) ? 'manaFlask' : 'lifeFlask'];
  const late = ['mapas', 'barrera'].includes(stage.id);
  if (late && ['weapon', 'amulet'].includes(slot)) return strongReplacements[slot];
  if (stage.id === 'barrera' && slot === 'body') return strongReplacements.body;
  return replacement[slot];
}

function itemDetail(stage, item, names, set, source) {
  const name = title(item, names);
  const other = names === 'en' ? item.name : item.en;
  const base = names === 'en' ? item.baseEn : item.base;
  const modifiers = names === 'en' ? item.modsEn : item.mods;
  const alternate = name !== other ? '<small class="gear-alt-name">' + escapeText(other) + '</small>' : '';
  const list = entries => '<ul>' + entries.map(entry => '<li>' + escapeText(entry) + '</li>').join('') + '</ul>';
  const early = ['acto-1', 'acto-2', 'acto-3'].includes(stage.id);
  const setNote = item.slot === 'weapon' && set === 2
    ? '<p class="gear-note">Esta variante comparte la ballesta. ' +
      (early ? 'Durante esta etapa puedes alternar las dos municiones con tu única arma.' :
        'Bloquéala en ambos sets y asigna Saetas de fragmentación al II.') + '</p>'
    : '';
  return '<article class="gear-detail" id="gear-detail" aria-live="polite">' +
    '<div class="gear-item-head' + (item.unique ? ' gear-item-head--unique' : '') + '">' + sprite(item.icon, 'gear-detail-icon') +
    '<div><span class="category-label">' + labels[item.slot] + ' · ' + (item.unique ? 'Único' : 'Pieza de ejemplo') + '</span>' +
    '<h4>' + escapeText(name) + '</h4>' + alternate +
    (base ? '<span class="gear-level">' + escapeText(base) + '</span>' : '') +
    (item.requirement ? '<span class="gear-level">Requiere nivel ' + item.requirement + '</span>' : '') +
    (item.level ? '<span class="gear-level">Nivel ' + item.level + ' en el planificador</span>' : '') + '</div></div>' +
    setNote + '<div class="gear-detail-columns"><section><h5>' +
    (item.unique ? 'Efectos del único' : 'Modificadores del ejemplo') + '</h5>' +
    (modifiers.length ? list(modifiers) : '<p class="muted">' +
      (item.unique ? 'Consulta la ficha para ver las propiedades del único.' : 'Esta base de ejemplo no lleva afijos adicionales.') + '</p>') +
    (item.note ? '<p class="gear-note">' + escapeText(item.note) + '</p>' : '') +
    '</section><section><h5>Qué buscar si lo reemplazas</h5>' + list(priority(stage, item)) + '</section></div>' +
    '<div class="gear-links">' +
    (item.wiki ? source(item.wiki, 'Ficha en PoE2DB', 'text-link') : '') +
    (item.trade ? source(item.trade, 'Buscar en comercio oficial', 'text-link') : '') +
    '</div></article>';
}

export function equipmentView(stage, names, set, selected, source) {
  const items = equipmentFor(stage);
  const itemBySlot = new Map(items.map(item => [item.slot, item]));
  const active = itemBySlot.get(selected) ?? itemBySlot.get('weapon');
  const grid = (slots, className) => '<div class="' + className + '">' +
    slots.map(slot => slotBox(itemBySlot.get(slot), slot, active.slot, names, set)).join('') + '</div>';

  return '<div class="equipment-header"><p>Selecciona una pieza para inspeccionarla.</p>' +
    '<div class="segmented gear-switch" aria-label="Sets del equipo">' +
    [1, 2].map(n => '<button type="button" data-gear-set="' + n + '" aria-pressed="' + (n === set) +
      '">Set ' + (n === 1 ? 'I' : 'II') + '</button>').join('') + '</div></div>' +
    '<div class="equipment-layout"><div class="equipment-inventory">' +
    grid(mainSlots, 'equipment-slots') + grid(consumableSlots, 'equipment-consumables') +
    '</div>' + itemDetail(stage, active, names, set, source) + '</div>';
}
