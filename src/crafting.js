import { equipmentFor, itemImage } from './equipment.js';
import bleakImage from './bleak-crossbow.webp';

const bases = [
  ['Ballesta barnizada', 'Varnished Crossbow', 'Actos iniciales', 'acto-1', 'Varnished_Crossbow'],
  ['Ballesta lóbrega', 'Bleak Crossbow', 'Transición a mapas', null, 'Bleak_Crossbow'],
  ['Ballesta grabada', 'Engraved Crossbow', 'Mapas y endgame', 'barrera', 'Engraved_Crossbow'],
];

export const craftPhases = {
  campaign: {
    label: 'Campaña',
    purpose: 'Haz una mejora barata para mantener el daño a medida que avanzas de zona.',
    steps: [
      ['Elige una base que puedas equipar', 'Revisa vendedores y objetos del suelo. Guarda una ballesta barnizada con el implícito «Carga una saeta adicional». Si otra base te da un salto grande de daño, pruébala con ambas municiones.'],
      ['Busca un primer afijo aprovechable', 'En una base normal usa un Orbe de transmutación. Si sale daño físico añadido, daño físico aumentado o frío añadido, puedes usar un Orbe de aumento para agregar otro afijo al objeto mágico.'],
      ['Decide si vale un orbe más', 'Un Orbe regio agrega un afijo al convertir la ballesta mágica en rara. Úsalo si la pieza ya mejora tu arma actual y esperas llevarla varios niveles. Una ballesta mágica con buenos afijos te puede servir mientras encuentras otra base.'],
    ],
    spend: 'Guarda las esencias superiores y los orbes más escasos para una base que puedas usar en mapas.',
  },
  maps: {
    label: 'Primeros mapas',
    purpose: 'Busca una base con saeta adicional y dos afijos de daño que se apoyen entre sí.',
    steps: [
      ['Guarda dos bases', 'Busca una ballesta lóbrega o grabada. Guarda también tu arma actual como respaldo. Mantén visibles el daño físico de la base, el nivel de objeto y los requisitos para equiparla.'],
      ['Combina daño porcentual y plano', 'Empieza con un buen aumento de daño físico en una base mágica. Una Esencia de abrasión normal o superior puede convertirla en rara agregando un prefijo de daño físico plano. Comprueba qué grado admite el objeto antes de aplicar la esencia.'],
      ['Evalúa antes de exaltar', 'Si el arma ya tiene dos afijos fuertes o cumple en mapas, puedes usar una Piedra de afilar para subir su calidad y probarla. Un Orbe exaltado agrega un afijo aleatorio a una pieza rara con espacio, así que reserva ese gasto para una base que ya te sirva.'],
    ],
    spend: 'Antes de gastar más, compara cuántas ráfagas tardas en congelar y cuánto tarda en caer un jefe parecido con cada arma.',
  },
  endgame: {
    label: 'Endgame',
    purpose: 'Separa tu ballesta equipada de los proyectos de crafteo. Una buena base de repuesto te deja probar sin perder la que ya sostiene la build.',
    steps: [
      ['Sube la calidad de los prefijos', 'Busca alto daño físico aumentado y daño físico plano. Frío añadido puede ser una alternativa para mejorar el congelamiento. La saeta adicional del implícito sigue importando para el ritmo de disparo.'],
      ['Elige sufijos que respondan a tu problema', 'Niveles de habilidades de proyectil o ataque si necesitas más daño. Velocidad de ataque para encadenar ráfagas. Precisión si pierdes impactos y lo notas al congelar.'],
      ['Reserva la esencia perfecta para un repuesto', 'La Esencia de batalla perfecta garantiza +3 a las habilidades de ataque en una ballesta rara y elimina un modificador al azar. Valora cuánto perderías si borra un prefijo de daño. Haz la prueba con una base de repuesto que puedas permitirte perder como mejora.'],
    ],
    spend: 'Si ya congelas y detonas con regularidad, dedica recursos primero a la pieza que más te limita, como una ballesta mejor o un peto de evasión para Barrera mágica.',
  },
};

export function craftingPhase(stage) {
  if (stage === 'barrera') return 'endgame';
  if (stage === 'mapas') return 'maps';
  return 'campaign';
}

export function craftingRecipe(phase) {
  const recipe = craftPhases[phase];
  return '<div class="craft-recipe-heading"><h2>' + recipe.label + '</h2><p>' + recipe.purpose + '</p></div>' +
    '<ol class="craft-steps">' + recipe.steps.map(([label, detail]) =>
      '<li><strong>' + label + '</strong><p>' + detail + '</p></li>',
    ).join('') + '</ol><p class="craft-spend"><strong>Cuándo parar</strong> ' + recipe.spend + '</p>';
}

export function craftingPage(phase, names, sourceLink) {
  const rows = bases.map(([es, en, stageLabel, stage, slug]) => {
    const example = stage && equipmentFor({ id: stage }).find(item => item.slot === 'weapon');
    const icon = example ? itemImage(example, 'craft-base-icon') :
      '<img class="craft-base-icon" src="' + bleakImage + '" alt="" width="62" height="62">';
    return '<article class="panel craft-base">' + icon +
      '<div><p class="category-label">' + stageLabel + '</p><h3>' + (names === 'en' ? en : es) + '</h3>' +
      '<small>' + (names === 'en' ? es : en) + '</small><p>Carga una saeta adicional</p>' +
      sourceLink('https://poe2db.tw/sp/' + slug, 'Ver base', 'text-link') + '</div></article>';
  }).join('');
  return '<main class="secondary-page crafting-page" id="contenido" tabindex="-1"><div class="page-intro">' +
    '<a class="text-link" href="#herramientas">← Herramientas</a><h1>Crafteo de ballestas SSF</h1>' +
    '<p>Qué bases guardar, cómo buscar daño y cuándo te conviene invertir la moneda que hayas conseguido jugando solo.</p></div>' +
    '<section class="craft-bases" aria-labelledby="craft-bases-title"><h2 id="craft-bases-title">Bases para guardar</h2>' +
    '<p>Confirma el implícito en la ballesta que encontraste, sobre todo si viene de un parche anterior.</p>' +
    '<div class="craft-base-grid">' + rows + '</div></section>' +
    '<section class="panel craft-recipe" aria-label="Recetas por etapa"><div class="segmented craft-phases" aria-label="Etapa de crafteo">' +
    Object.entries(craftPhases).map(([id, entry]) => '<button type="button" data-craft-phase="' + id +
      '" aria-pressed="' + (phase === id) + '">' + entry.label + '</button>').join('') + '</div>' +
    '<div id="craft-recipe">' + craftingRecipe(phase) + '</div></section>' +
    '<section class="panel craft-mods"><h2>Qué mirar al comparar dos ballestas</h2>' +
    '<dl><div><dt>Daño por ráfaga</dt><dd>Compara el físico y el frío añadidos, los niveles de habilidad y cuántas saetas conectan. Para fragmentación también importa cuántos disparos consigues durante el congelamiento.</dd></div>' +
    '<div><dt>Ritmo de recarga</dt><dd>La saeta adicional y la recarga pueden darte más oportunidades de congelar y detonar durante la pelea.</dd></div>' +
    '<div><dt>Coste y requisitos</dt><dd>Comprueba que puedes equiparla, mantener tus gemas activas y sostener su coste de maná al usar ambos sets.</dd></div></dl></section></main>';
}
