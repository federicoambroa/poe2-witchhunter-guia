import { escapeText, skillImage } from './equipment.js';

const shot = 'Crossbow_Shot';
const frost = 'Permafrost_Bolts';
const shatter = 'Fragmentation_Rounds';
const herald = 'Herald_of_Ice';
const scavenger = 'Shard_Scavenger';
const support = 'Supporting_Fire';

const recommendations = {
  'acto-1': {
    group: 'Carga escarcha al entrar y sigue disparando por el centro del grupo. Cambia a fragmentación si queda vivo un enemigo congelado.',
    boss: 'Espera a que el objetivo se congele y remata. Puedes abrir con Bomba de escarcha si el jefe se queda dentro de su área.',
    passive: 'Activa Heraldo de hielo cuando consigas Espíritu. Sus explosiones al despedazar enemigos se disparan solas.',
    setup: 'Si recién equipaste la ballesta, usa Disparo con ballesta mientras consigues las dos municiones. En la fila de gemas de tu captura, los iconos de izquierda a derecha son Fragmentación, Escarcha y Bomba de escarcha.',
  },
  'acto-2': {
    group: 'Usa escarcha como ataque principal. Si ya ascendiste a Estratega, la orden de Fuego de apoyo también sirve para abrir grupos grandes.',
    boss: 'Congela con ráfagas desde un ángulo seguro y dispara fragmentación durante la ventana. Usa la Bomba solo si te ayuda a prepararla.',
    passive: 'Mantén activo Heraldo de hielo. Fuego de supresión es una pasiva de ascendencia y no ocupa espacio en la barra.',
    setup: 'Si elegiste Estratega y desbloqueaste Fuego de apoyo, asigna a T su orden Muerte desde las alturas. Puedes usarla contra grupos difíciles o dejar T libre si prefieres solo la ballesta.',
  },
  'acto-3': {
    group: 'Escarcha y Heraldo de hielo se encargan de los grupos. Reserva fragmentación para raros que sobrevivan congelados.',
    boss: 'Si el primer congelamiento tarda, añade Señal congelante. Sigue acumulando congelamiento con escarcha y cambia a fragmentación cuando veas al jefe congelado.',
    passive: 'Mantén Heraldo de hielo para limpiar. Prueba Recolector de esquirlas cuando tengas la gema y te alcance el Espíritu.',
    setup: 'Pon Señal congelante en el mismo R donde tenías la Bomba. Si aún no la tallaste, puedes conservar la Bomba o dejar R libre.',
  },
  'acto-4': {
    sets: true,
    group: 'Limpia con escarcha en el Set I. Cambia a fragmentación en el Set II solo para rematar un raro congelado.',
    boss: 'Usa el Set I para congelar y el II para detonar. Señal congelante es tu tercer botón opcional. Conserva las mismas teclas aunque cambies de ascendencia.',
    passive: 'Usa Heraldo de hielo en el Set I y Recolector de esquirlas en el II si tienes la reserva. En campaña también puedes conservar el Heraldo en ambos.',
    setup: 'Mantén la distribución básica si aún estás ajustando el árbol. Cuando repartas pasivas por set, bloquea una sola ballesta para los dos y asigna las municiones según su función.',
  },
  'acto-5': {
    sets: true,
    group: 'Empieza con escarcha y deja que el Heraldo alcance a los enemigos cercanos. Añade fragmentación cuando un raro congelado lo justifique.',
    boss: 'Señal es opcional. Si tienes Recolector de esquirlas activo, consumir el congelamiento con fragmentación puede darte una ventana para seguir disparando. Vuelve a escarcha para preparar el siguiente.',
    passive: 'Mantén Heraldo de hielo en I y Recolector de esquirlas en II. Revisa la reserva después de conseguir el Espíritu de la Cripta.',
    setup: 'Q y E siguen siendo los botones de carga aunque pruebes los dos clics. R queda para Señal y T puede conservar la orden de Estratega si todavía usas esa ascendencia.',
  },
  'acto-6': {
    sets: true,
    group: 'Repite el patrón de escarcha. Usa fragmentación cuando el raro ya esté congelado y quede suficiente ventana para dispararle.',
    boss: 'Esquiva entre ráfagas. Si una fase no se puede congelar, usa daño sostenido y guarda la detonación para cuando puedas provocar el congelamiento.',
    passive: 'Comprueba Heraldo en I y Recolector en II antes de entrar al Atlas. Actívalos desde el panel de habilidades, según tu Espíritu.',
    setup: 'Confirma que ambas municiones siguen asignadas a su set después de cambiar la ballesta. Al pasar a Cazador de brujas, libera T si ahí solías usar la orden de Estratega.',
  },
  mapas: {
    sets: true,
    group: 'En grupos normales, abre con escarcha y sigue disparando. El Heraldo y las explosiones de Inquisición ferviente, si la elegiste, ayudan a limpiar con una sola habilidad.',
    boss: 'Congela y detona. Usa Señal solo cuando necesites acelerar el congelamiento, y vuelve a escarcha cuando termine la ventana.',
    passive: 'Activa Heraldo en I y Recolector en II. Si te alcanza el Espíritu, puedes sumar Furia eterna desde el panel de habilidades.',
    setup: 'Deja a mano las dos cargas. Si al equipar otra ballesta notas que los dos clics disparan la misma munición, vuelve a prepararla en cada set.',
  },
  barrera: {
    sets: true,
    group: 'Sigue limpiando con escarcha y remata los raros congelados con fragmentación. Mantén libre el botón que usas para moverte.',
    boss: 'Mantén el mismo combo. Si prefieres Tormenta atronadora para una pelea, puedes ponerla en R en lugar de la Señal. Elige una sola como apoyo.',
    passive: 'Barrera mágica es defensiva y queda fuera del combo. Revisa la reserva de Heraldo, Recolector y Bailarín del viento en cada set.',
    setup: 'Al configurar la variante defensiva, prueba primero que ambas municiones y las habilidades persistentes sigan activas en el set correspondiente.',
  },
};

export const hotbarModes = {
  standard: 'Disparo fijo',
  dual: 'Dos clics',
};

export function hotbarPlan(stage, requested) {
  const guide = recommendations[stage.id];
  const dual = Boolean(guide.sets && requested === 'dual');
  const prep = stage.boss.find(([, , optional]) => optional)?.[0];
  const order = stage.route === 'Estratega' || stage.route === 'Transición';
  return {
    guide, mode: dual ? 'dual' : 'standard',
    mouse: [
      dual ? ['Izquierdo', shot, 'Escarcha · Set I'] : ['Izquierdo', null, 'Solo moverse'],
      ['Central', null, 'Libre'],
      ['Derecho', shot, dual ? 'Fragmentación · Set II' : 'Dispara la munición cargada'],
    ],
    keys: [
      ['Q', frost, guide.sets ? 'Cargar · Set I' : 'Cargar · congelar'],
      ['E', shatter, guide.sets ? 'Cargar · Set II' : 'Cargar · detonar'],
      ['R', prep, 'Apoyo opcional'],
      ['T', order ? support : null, order ? 'Orden · si eres Estratega' : 'Libre'],
      ['F', null, dual ? 'Solo moverse · como respaldo' : 'Libre'],
    ],
  };
}

function boardSlot([key, skillId, role], input, skills, names) {
  const skill = skillId && skills.get(skillId);
  const movement = role.startsWith('Solo moverse');
  const name = skill ? skill[names] : movement ? 'Moverse' : 'Libre';
  const icon = skill ? skillImage(skillId, 'hotbar-icon') :
    '<span class="hotbar-icon hotbar-empty-icon' + (movement ? ' hotbar-move-icon' : '') +
    '" aria-hidden="true">' + (movement ? '' : '·') + '</span>';
  return '<li class="hotbar-slot' + (skill ? '' : ' hotbar-slot--free') + '"><kbd>' + key + '</kbd>' +
    (skill ? '<button type="button" data-skill="' + skillId + '" aria-label="' +
      escapeText((input === 'mouse' ? 'Clic ' + key.toLowerCase() : key) + ', ' + name + ', ' + role) + '">' :
      '<div class="hotbar-slot-label">') + icon + '<strong>' + escapeText(name) + '</strong>' +
    (role === 'Libre' ? '' : '<small>' + escapeText(role) + '</small>') + (skill ? '</button>' : '</div>') + '</li>';
}

function combo(title, sequence, description) {
  return '<article class="hotbar-combo"><h4>' + title + '</h4><p class="hotbar-sequence">' +
    sequence.map((key, index) => (index ? '<span aria-hidden="true">→</span>' : '') + '<kbd>' + key + '</kbd>').join('') +
    '</p><p>' + description + '</p></article>';
}

function setup(plan) {
  const sets = plan.guide.sets ? [
    'En el inventario, bloquea la ballesta para compartirla entre los dos sets. En el panel de habilidades, deja Escarcha solo en I y Fragmentación solo en II.',
  ] : [];
  const dual = plan.mode === 'dual';
  const steps = dual ? [...sets,
    'Durante la configuración, coloca Escarcha en el clic izquierdo y úsala para cargar el Set I. Luego cambia ese botón a Disparo con ballesta.',
    'Haz lo mismo con Fragmentación en el clic derecho para el Set II. Conserva Q y E en sus versiones de carga. Prueba que el izquierdo congele y que el derecho remate en un grupo fácil antes de ir a un jefe.',
    'Si pierdes la carga al morir o al cambiar de arma, vuelve a prepararla con Q y E. Si ambos clics siguen usando la misma munición, vuelve a Disparo fijo.',
  ] : [
    'Asigna Disparo con ballesta al clic derecho. Q prepara escarcha y E prepara fragmentación. Después de elegir la carga, el derecho dispara esa munición.',
    'Al cambiar de munición, mira el indicador de recarga que aparece en el icono de la habilidad. Una munición puede seguir recargándose mientras disparas la otra.',
    ...sets,
  ];
  return '<details class="hotbar-setup"' + (dual ? ' open' : '') + '><summary>' +
    (dual ? 'Preparar el disparo con dos clics' : 'Cómo configurar la barra en el juego') + '</summary><div><ol>' +
    steps.map(step => '<li>' + step + '</li>').join('') + '</ol><p>' + plan.guide.setup + '</p></div></details>';
}

export function hotbarContent(stage, mode, skills, names) {
  const plan = hotbarPlan(stage, mode);
  const dual = plan.mode === 'dual';
  const mouse = plan.mouse.map(slot => boardSlot(slot, 'mouse', skills, names)).join('');
  const keys = plan.keys.map(slot => boardSlot(slot, 'keyboard', skills, names)).join('');
  const modes = plan.guide.sets ? '<div class="segmented hotbar-modes" role="group" aria-label="Distribución recomendada">' +
    Object.entries(hotbarModes).map(([id, title]) => '<button type="button" data-hotbar-mode="' + id +
      '" aria-pressed="' + (id === plan.mode) + '">' + title + '</button>').join('') + '</div>' : '';
  return '<div class="hotbar-heading"><p>' + (dual ? 'Escarcha en el izquierdo y fragmentación en el derecho, con cargas separadas por set.' :
    'Usa un clic para disparar y dos teclas para elegir la munición.') + '</p>' + modes + '</div>' +
    '<div class="hotbar-layout"><div class="hotbar-board">' +
    '<h4>Mouse</h4><ul class="hotbar-slots hotbar-slots--mouse">' + mouse + '</ul>' +
    '<h4>Teclado</h4><ul class="hotbar-slots hotbar-slots--keyboard">' + keys + '</ul></div>' +
    '<div class="hotbar-combos">' +
    combo('Grupos', dual ? ['Clic izq.'] : ['Q', 'Clic der.'], plan.guide.group) +
    combo('Jefes y raros', dual ? ['Clic izq.', 'Clic der.'] : ['Q', 'Clic der.', 'E', 'Clic der.'], plan.guide.boss) +
    '</div></div><p class="hotbar-passives"><strong>Desde el panel de habilidades</strong> ' + plan.guide.passive + '</p>' + setup(plan);
}

export function hotbarPanel(stage, mode, skills, names) {
  return '<section class="panel hotbar-panel route-section" id="controles-etapa" tabindex="-1"><h3>Barra de habilidades recomendada</h3>' +
    '<div id="hotbar-content">' + hotbarContent(stage, mode, skills, names) + '</div></section>';
}
