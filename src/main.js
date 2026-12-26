import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource-variable/dm-sans';
import './styles.css';
import './build.css';
import { equipmentView, escapeText, skillImage } from './equipment.js';
import stages from './data/stages.json';
import skills from './data/skills.json';
import { normalizeSearch, readState, saveState, stageProgress } from './state.js';
import { mountPlanner, plannerPlaceholder } from './tree/planner.js';
import { buildPlans, maxCharacterLevel } from './tree/plans.js';
import { craftingPage, craftingPhase, craftingRecipe } from './crafting.js';
import { prioritiesPanel, refreshPassive, refreshReward } from './priorities.js';
import { hotbarContent, hotbarPanel } from './hotbar.js';
import { lootFiltersPage } from './loot-filters.js';
import { attributeGuide } from './attributes.js';
import './hotbar.css';
import './attributes.css';
import './wide.css';

const primarySource = 'https://mobalytics.gg/poe-2/builds/pohx-shatter-tactician';
const glossarySource = 'https://poe2db.tw/sp';
const patchSource = 'https://pathofexile2.com/community/post/24252';
const languageSource = 'https://store.steampowered.com/app/2694490/Path_of_Exile_2/?l=latam';
const skillsById = new Map(skills.map(skill => [skill.id, skill]));
const stagesById = new Map(stages.map(stage => [stage.id, stage]));
const app = document.querySelector('#app');

const helpTopics = [
  ['Mis disparos de fragmentación casi no hacen daño', 'Mira si el enemigo está congelado antes de disparar. El proyectil y la explosión tienen funciones distintas. Si el objetivo todavía se mueve con normalidad, vuelve al disparo de escarcha y prueba otra ráfaga.'],
  ['El jefe tarda demasiado en congelarse', 'Revisa el daño de la ballesta y qué soportes están en escarcha. Evita Concentración elemental en tu munición de congelamiento. En la configuración completa puedes preparar al jefe con Señal congelante. La primera fase de Bodach no admite congelamiento.'],
  ['Tengo que recargar a cada rato', 'Confirma el implícito de tu ballesta dentro del juego. Busca una base adecuada con una saeta adicional. En mapas, comprueba que Recolector de esquirlas esté habilitado en el set de fragmentación y que efectivamente estés consumiendo congelamiento.'],
  ['Mi Heraldo se desactiva al cambiar de set', 'Abre el panel de habilidades y comprueba el set de cada persistente. En campaña puedes usar Heraldo de hielo en ambos sets mientras te alcance el Espíritu. En la configuración dividida, el Heraldo pertenece al I y Recolector de esquirlas al II.'],
  ['No puedo usar una gema o me falta Espíritu', 'Revisa primero los atributos al cambiar de equipo. Después, en Herramientas, compara el Espíritu con el presupuesto de tu variante. Comprueba los valores que muestra el cliente con cada set y con tus soportes actuales.'],
  ['¿Cuándo paso a Cazador de brujas?', 'Usa Estratega durante la campaña. Más adelante, Cazador de brujas da acceso a explosiones y opciones contra jefes. Puedes reorganizar el árbol en el Acto 4 y cambiar de ascendencia cuando tengas el equipo preparado.'],
  ['Ya cambié a Cazador de brujas. ¿Activo Barrera mágica?', 'Deja que tu equipo decida el momento. Reúne un peto de evasión y verifica resistencias, atributos y Espíritu. Prueba la versión defensiva en mapas que ya conozcas para comparar qué tal sobrevive.'],
];

let state = readState(stages);
let catalogFilter = 'Todas';
let catalogQuery = '';
let weaponSet = 1;
let selectedGear = 'weapon';
let lastFocus = null;
let disposePlanner;
let selectedCraftPhase = null;
let characterData;

const treePages = ['arbol', 'atlas'];
const loadTree = {
  arbol: () => characterData ??= (async () => {
    const [{ default: tree }, { default: strings }] = await Promise.all([
      import('./tree/player.json'), import('./tree/player-text.json'),
    ]);
    return { default: { ...tree, strings, plans: buildPlans(tree), nodesById: new Map(tree.nodes.map(node => [node[0], node])) } };
  })().catch(error => { characterData = undefined; throw error; }),
  atlas: () => import('./tree/atlas.json'),
};

function stageTaskId(stage, id) {
  return stage.id + ':' + id;
}

function currentPage() {
  const hash = location.hash.slice(1);
  if (treePages.includes(hash) || ['herramientas', 'glosario', 'crafteo', 'filtros'].includes(hash)) return { page: hash };
  return { page: 'ruta', stage: stagesById.get(hash) ?? stagesById.get(state.stage) };
}

function displayName(skill) {
  return state.names === 'en' ? skill.en : skill.es;
}

function secondName(skill) {
  return state.names === 'en' ? skill.es : skill.en;
}

function sourceLink(url, label, className = '') {
  return '<a class="' + className + '" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
    label + ' <span class="external-icon" aria-hidden="true"></span></a>';
}

function controls() {
  return '<div class="name-toggle segmented" aria-label="Idioma de los nombres de la guía">' +
    ['es', 'en'].map(name => '<button type="button" data-names="' + name + '" aria-pressed="' +
      (state.names === name) + '">' + name.toUpperCase() + '</button>').join('') + '</div>';
}

function track(stage) {
  const { completed, total } = stageProgress(stage, state.checked);
  return '<span class="progress-caption"><strong>' + completed + '</strong> / ' + total + ' completados</span>' +
    '<progress value="' + completed + '" max="' + total + '" aria-label="Progreso de ' + stage.label + '"></progress>';
}

function header(page) {
  const { completed, total } = stages.reduce((all, stage) => {
    const part = stageProgress(stage, state.checked);
    return { completed: all.completed + part.completed, total: all.total + part.total };
  }, { completed: 0, total: 0 });
  return '<header class="masthead"><div class="header-inner">' +
    '<a class="brand" href="#' + state.stage + '"><span class="brand-icon" aria-hidden="true">✦</span>' +
    '<span>Guía de Wraeclast<small>PATH OF EXILE 2</small></span></a>' +
    '<nav class="primary-nav" aria-label="Secciones">' +
    [[state.stage, 'ruta', 'Ruta'], ['arbol', 'arbol', 'Árbol'], ['atlas', 'atlas', 'Atlas'],
      ['filtros', 'filtros', 'Filtros'], ['herramientas', 'herramientas', 'Herramientas'], ['glosario', 'glosario', 'Glosario']]
      .map(([hash, id, label]) => '<a href="#' + hash + '"' + (page === id || (page === 'crafteo' && id === 'herramientas') ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') +
    '</nav><div class="header-side"><span class="journey-total" title="Progreso total"><span class="status-dot"></span>' +
    '<span id="journey-count">' + completed + ' / ' + total + '</span></span>' + controls() + '</div></div></header>';
}

function hero() {
  return '<section class="hero" aria-labelledby="hero-title"><div class="hero-inner">' +
    '<div class="hero-label"><span class="status-dot"></span> PARCHE 1.0.1 <span aria-hidden="true">·</span> MERCENARIO</div>' +
    '<h1 id="hero-title">Cazador de <em>brujas</em></h1>' +
    '<p>Guia para el chick, hecha con el claudito. Sape 😎🤘</p>' +
    '<div class="hero-actions"><button type="button" class="button button-primary" data-scroll="contenido">Seguir mi ruta <span aria-hidden="true">↓</span></button>' +
    sourceLink(primarySource, 'Guía original de Pohx', 'button button-ghost') + '</div></div></section>';
}

function stageNav(currentStage) {
  const links = stages.map((stage, index) => {
    const progress = stageProgress(stage, state.checked);
    const selected = stage.id === currentStage.id;
    return '<a href="#' + stage.id + '" class="stage-link" data-stage-link="' + stage.id + '"' +
      (selected ? ' aria-current="step"' : '') + '><span class="stage-number">' + (index < 6 ? index + 1 : index === 6 ? '◆' : '✦') +
      '</span><span><strong>' + stage.label + '</strong><small>' + stage.short + '</small></span>' +
      '<span class="stage-complete"' + (progress.completed === progress.total ? '' : ' hidden') + ' aria-label="Completado">✓</span></a>';
  });
  return '<aside class="route-sidebar"><div class="side-label">Progresión</div><nav aria-label="Actos y endgame">' +
    links.slice(0, 6).join('') + '<div class="side-label side-label-spaced">Endgame</div>' + links.slice(6).join('') +
    '</nav></aside>';
}

function skillButton(id, className = 'skill-inline') {
  const skill = skillsById.get(id);
  return '<button type="button" class="' + className + '" data-skill="' + skill.id + '">' + displayName(skill) + '</button>';
}

function rotation(stage) {
  const combat = state.combat;
  const hasAddon = stage.boss.some(([, , optional]) => optional);
  const steps = stage[combat].filter(([, , optional]) =>
    combat !== 'boss' || state.fullCombo || !optional,
  );

  return '<div class="rotation-head"><div class="segmented combat-toggle" aria-label="Tipo de combate">' +
    [['pack', 'Grupos'], ['boss', 'Jefes']].map(([id, label]) => '<button type="button" data-combat="' + id +
      '" aria-pressed="' + (combat === id) + '">' + label + '</button>').join('') +
    '</div><span class="cycle-size">' + steps.length + ' habilidades</span></div>' +
    (combat === 'boss' && hasAddon ? '<label class="addition"><input type="checkbox" data-full-combo' +
      (state.fullCombo ? ' checked' : '') + '> Mostrar el tercer botón opcional</label>' : '') +
    '<ol class="rotation-steps">' + steps.map(([id, detail], index) => {
      const skill = skillsById.get(id);
      return '<li><span class="step-visual">' + skillImage(id, 'rotation-icon') + '<span class="step-index">' + (index + 1) + '</span></span><span>' +
        skillButton(id) + '<small>' + secondName(skill) + '</small><span class="step-copy">' + detail + '</span></span></li>';
    }).join('') + '</ol>';
}

function checklist(stage, items, reward = false) {
  return '<div class="checks">' + items.map(([id, title, detail]) => {
    const key = stageTaskId(stage, id);
    return '<label class="check-row"><input type="checkbox" data-task="' + key + '"' +
      (state.checked.includes(key) ? ' checked' : '') + '><span>' + title +
      (reward ? '<small>' + detail + '</small>' : '') + '</span></label>';
  }).join('') + '</div>';
}

function section(title, contents, attributes = '') {
  return '<section class="panel" ' + attributes + '><h3>' + title + '</h3>' + contents + '</section>';
}

function details(title, contents, isOpen = false) {
  return '<details' + (isOpen ? ' open' : '') + '><summary>' + title + '</summary><div class="details-body">' +
    contents + '</div></details>';
}

function bulletList(items) {
  return '<ul class="guide-list">' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>';
}

function gearLinks(stage) {
  if (!stage.gearLinks.length) return '';
  return '<div class="external-links">' + stage.gearLinks.map(([label, id]) =>
    sourceLink(glossarySource + '/' + id, label, 'text-link'),
  ).join('') + '</div>';
}

const gemGroups = [
  ['habilidad', 'Gemas de habilidad', 'Talla estas municiones y habilidades activas con una gema de habilidad sin tallar.'],
  ['espiritu', 'Gemas de espíritu', 'Usa una gema de espíritu sin tallar. Activa el efecto persistente desde el panel de habilidades para que reserve Espíritu.'],
  ['ascendencia', 'Habilidades de ascendencia', 'Desbloquéalas en el árbol de ascendencia.'],
  ['arma', 'Habilidades del arma', 'Disparo con ballesta está disponible al equipar una ballesta.'],
];

function gemGroup(skill) {
  if (skill.id === 'Crossbow_Shot') return 'arma';
  if (skill.kind === 'Espíritu') return 'espiritu';
  if (skill.kind === 'Ascendencia') return 'ascendencia';
  return 'habilidad';
}

function gemTable(stage) {
  const row = ([id, role, supports]) => {
    const skill = skillsById.get(id);
    const gems = supports.length ? supports.map(support => {
      const gem = skillsById.get(support);
      return '<button type="button" class="support-tile" data-skill="' + support + '">' +
        skillImage(support, 'support-icon') + '<span>' + escapeText(displayName(gem)) + '</span></button>';
    }).join('') : '<span class="muted">Sin asistencias en esta referencia</span>';
    const herald = id === 'Herald_of_Ice'
      ? '<span class="gem-cut-note">Gema sin tallar de nivel 4 o superior · Reserva 30 de Espíritu</span>' +
        (stage.id === 'acto-1' ? '<span class="gem-role">En Freythorn, el Rey en las Brumas te da la gema de nivel 4. Usa también la calavera que deja para obtener +30 de Espíritu.</span>' : '')
      : '';
    return '<article class="gem-row"><div class="gem-primary">' + skillImage(id, 'gem-main-icon') + '<div>' +
      skillButton(id) + '<small>' + escapeText(secondName(skill)) + '</small><span class="gem-role">' +
      escapeText(role) + '</span>' + herald + '</div></div><div class="gem-chips">' + gems + '</div></article>';
  };
  return '<div class="gem-list">' + gemGroups.map(([kind, title, hint]) => {
    const entries = stage.skills.filter(([id]) => gemGroup(skillsById.get(id)) === kind);
    if (!entries.length) return '';
    const headingId = 'gemas-tipo-' + kind;
    return '<section class="gem-group" aria-labelledby="' + headingId + '"><h4 id="' + headingId + '">' + title +
      '</h4><p class="gem-group-hint">' + hint + '</p>' + entries.map(row).join('') + '</section>';
  }).join('') + '</div>';
}

function stagePager(stage) {
  const index = stages.indexOf(stage);
  const navLink = (target, text) => target
    ? '<a class="button button-ghost" href="#' + target.id + '">' + text + ' <strong>' + target.label + '</strong></a>'
    : '<span></span>';
  return '<nav class="stage-pager" aria-label="Navegar entre etapas">' +
    navLink(stages[index - 1], '← Anterior') + navLink(stages[index + 1], 'Siguiente →') + '</nav>';
}

function equipmentContent(stage) {
  return equipmentView(stage, state.names, weaponSet, selectedGear, sourceLink);
}

function route(stage) {
  const sectionNav = [
    ['prioridades-etapa', 'Prioridades'], ['controles-etapa', 'Controles'], ['equipo-actual', 'Equipo'],
    ['gemas-actuales', 'Gemas'], ['atributos-etapa', 'Atributos'], ['rotation-panel', 'Rotación'], ['progreso-actual', 'Progreso'],
  ].map(([id, label]) => '<button type="button" data-scroll="' + id + '">' + label + '</button>').join('') +
    '<a href="#arbol" class="stage-tree-link">Árbol</a>' + (['mapas', 'barrera'].includes(stage.id) ? '<a href="#atlas" class="stage-tree-link">Atlas</a>' : '');
  return hero() + '<main class="workbench" id="contenido" tabindex="-1">' + stageNav(stage) +
    '<div class="guide-content"><div class="stage-head"><div class="stage-path">' + stage.label + '<span aria-hidden="true">/</span>' + stage.route +
    '</div><h2>' + stage.title + '</h2><p>' + stage.intro + '</p></div>' +
    '<nav class="stage-sections" aria-label="Ir a una sección de la etapa">' + sectionNav + '</nav>' + prioritiesPanel(stages, stage, state) +
    hotbarPanel(stage, state.hotbar, skillsById, state.names) +
    '<section class="panel equipment-panel route-section" id="equipo-actual" tabindex="-1"><h3>Equipo de la etapa</h3>' +
    '<div id="equipment-content">' + equipmentContent(stage) + '</div>' +
    '<details class="gear-upgrades"><summary>Mejoras recomendadas para esta etapa</summary><div>' +
    bulletList(stage.gear) + gearLinks(stage) + '</div></details></section>' +
    '<section class="panel stage-gems route-section" id="gemas-actuales" tabindex="-1"><h3>Gemas y asistencias</h3>' +
    '<p class="muted">Las asistencias de cada fila se tallan con una gema de asistencia sin tallar y se engarzan en esa habilidad.</p>' +
    gemTable(stage) + '</section>' +
    '<section class="panel attribute-panel route-section" id="atributos-etapa" tabindex="-1">' +
    '<h3>¿Qué atributo subo?</h3>' + attributeGuide(stage.id) + '</section>' +
    '<div class="active-grid">' + section('Rotación', rotation(stage), 'id="rotation-panel" tabindex="-1"') +
    '<aside class="panel focus-panel route-section" id="progreso-actual" tabindex="-1"><h3>Tu progreso</h3><div id="stage-track">' + track(stage) + '</div>' +
    checklist(stage, stage.tasks) + '<div class="priority"><small>Prioridad de la etapa</small>' + skillButton(stage.immediate) + '</div></aside></div>' +
    '<div class="accordion" id="recompensas-etapa" tabindex="-1">' +
    (stage.rewards.length ? details('Recompensas permanentes y objetivos del acto', checklist(stage, stage.rewards, true), true) : '') +
    details('Árbol y ascendencia', bulletList(stage.passives) +
      '<div class="external-links"><a href="#arbol" class="text-link">Ver el árbol interactivo</a>' +
      (['mapas', 'barrera'].includes(stage.id) ? '<a href="#atlas" class="text-link">Abrir el Atlas</a>' : '') +
      '</div>', true) +
    '</div>' + stagePager(stage) + '</div></main>';
}

function weaponPanel() {
  const first = weaponSet === 1;
  const entries = first ? ['Permafrost_Bolts', 'Herald_of_Ice'] :
    ['Fragmentation_Rounds', 'Freezing_Mark', 'Shard_Scavenger'];
  return '<div class="set-switch">' + [1, 2].map(set => '<button type="button" data-set="' + set +
    '" aria-pressed="' + (weaponSet === set) + '"><span>' + (set === 1 ? 'I' : 'II') +
    '</span><strong>' + (set === 1 ? 'Congelar' : 'Detonar') + '</strong></button>').join('') + '</div>' +
    '<p class="tool-copy">Bloquea una ballesta para usarla en ambos sets. Elige cada habilidad en el panel del juego y asígnala al set correspondiente.</p>' +
    '<div class="set-skills">' + entries.map(id => skillButton(id, 'gem-chip')).join('') + '</div>' +
    '<p class="muted">' + (first ? 'En el árbol interactivo encontrarás este set en la rama roja.' :
      'La rama verde corresponde a este set. Conserva a mano la habilidad para cargar cada munición.') + '</p>';
}

const thresholds = [
  [100, 'Eternal_Rage', 'Presupuesto base de la variante avanzada.'],
  [130, 'Herald_of_Ice', 'Heraldo en I y Recolector de esquirlas en II.'],
  [160, 'Wind_Dancer', 'Considera el Bailarín si la reserva real y tus atributos lo permiten.'],
  [190, 'Berserk', 'Extra de endgame en el Set II si tienes Espíritu de sobra.'],
];

function spiritList() {
  return thresholds.map(([amount, skill, description]) =>
    '<div class="budget-row' + (state.spirit >= amount ? ' reached' : '') + '">' +
    '<span>' + amount + '</span><div><strong>' + displayName(skillsById.get(skill)) + '</strong><small>' +
    description + '</small></div></div>',
  ).join('');
}

function utilities() {
  const questions = helpTopics.map(([title, content]) => details(title, '<p>' + content + '</p>')).join('');
  return '<main id="contenido" class="secondary-page" tabindex="-1"><div class="page-intro">' +
    '<div class="stage-path">Referencia</div><h1>Herramientas de la build</h1>' +
    '<p>Configura las dos municiones, revisa el Espíritu y encuentra la causa si algo deja de funcionar.</p>' +
    '<a class="button button-ghost craft-entry" href="#crafteo">Crafteo de ballestas SSF →</a></div>' +
    '<div class="tools-grid">' + section('Sets de arma', '<div id="weapon-content">' + weaponPanel() + '</div>', 'id="sets"') +
    section('Presupuesto de Espíritu', '<label class="range-label" for="spirit">Espíritu disponible <output for="spirit" id="spirit-value">' +
      state.spirit + '</output></label><input type="range" id="spirit" min="0" max="250" step="5" value="' + state.spirit +
      '"><div id="spirit-bands">' + spiritList() + '</div><p class="muted">La reserva real depende de tus gemas, asistencias, equipo y set activo.</p>') +
    '</div><div class="section-intro"><h2>Si algo no funciona</h2></div><div class="accordion">' + questions + '</div></main>';
}

function skillResults() {
  const query = normalizeSearch(catalogQuery);
  const matches = skills.filter(skill =>
    (catalogFilter === 'Todas' || skill.kind === catalogFilter) &&
    normalizeSearch(skill.es + ' ' + skill.en + ' ' + skill.kind).includes(query),
  );
  return '<p class="result-count" role="status">' + matches.length + (matches.length === 1 ? ' resultado' : ' resultados') +
    '</p>' + (matches.length ? '<div class="catalog-grid">' + matches.map(skill =>
      '<article class="panel catalog-card">' + skillImage(skill.id, 'catalog-icon') + '<span class="category-label">' + skill.kind + '</span><h2>' +
      skillButton(skill.id) + '</h2><small>' + secondName(skill) + '</small><p>' + skill.detail + '</p></article>',
    ).join('') + '</div>' : '<p class="empty">Prueba con otro nombre en español o en inglés.</p>');
}

function glossary() {
  const filters = ['Todas', ...new Set(skills.map(skill => skill.kind))];
  return '<main id="contenido" class="secondary-page" tabindex="-1"><div class="page-intro">' +
    '<div class="stage-path">ES / EN</div><h1>Glosario de habilidades</h1>' +
    '<p>La guía está escrita en español latino. Las gemas conservan el nombre de la localización española disponible y su nombre en inglés.</p></div>' +
    '<div class="catalog-controls"><label for="skill-search">Buscar por nombre</label>' +
    '<input id="skill-search" type="search" autocomplete="off" placeholder="Ej. escarcha o Permafrost">' +
    '<div class="filter-list" aria-label="Filtrar habilidades">' + filters.map(filter =>
      '<button type="button" data-filter="' + filter + '" aria-pressed="' + (catalogFilter === filter) + '">' + filter + '</button>',
    ).join('') + '</div></div><div id="skill-results">' + skillResults() + '</div></main>';
}

function footer() {
  return '<footer><div class="footer-inner"><div><strong>Guía de Wraeclast</strong>' +
    '<p>Sitio de fans. Iconos y arte de Path of Exile 2 por Grinding Gear Games.</p>' +
    '<p id="save-status" aria-live="polite">El progreso se guarda en este navegador.</p></div><div class="footer-links">' +
    sourceLink(glossarySource, 'PoE2DB en español') +
    sourceLink(patchSource, 'Notas de GGG') + sourceLink(languageSource, 'Idiomas del cliente') + '</div></div></footer>';
}

function render(focusMain = false) {
  const { page, stage } = currentPage();
  disposePlanner?.();
  disposePlanner = undefined;
  const isTree = treePages.includes(page);
  const content = isTree ? plannerPlaceholder(page) : page === 'ruta' ? route(stage) : page === 'herramientas' ? utilities() :
    page === 'filtros' ? lootFiltersPage(sourceLink) :
    page === 'crafteo' ? craftingPage(selectedCraftPhase ?? craftingPhase(state.stage), state.names, sourceLink) : glossary();
  app.innerHTML = header(page) + content +
    footer() + '<dialog id="skill-dialog" aria-labelledby="skill-title"><div id="skill-detail"></div></dialog>';
  if (page === 'glosario') document.querySelector('#skill-search').value = catalogQuery;
  if (page === 'ruta') updatePriorities(stage);
  if (isTree) {
    const mount = document.querySelector('#tree-mount');
    loadTree[page]().then(({ default: tree }) => {
      if (mount.isConnected) disposePlanner = mountPlanner(mount, tree, page === 'atlas', state, persist);
    }).catch(() => {
      if (!mount.isConnected) return;
      mount.setAttribute('aria-busy', 'false');
      mount.innerHTML = '<p role="alert">El árbol no cargó. Actualiza la página para volver a intentarlo.</p>';
    });
  }
  if (focusMain) {
    const main = document.querySelector('main');
    main.focus({ preventScroll: true });
    main.scrollIntoView({ block: 'start' });
  }
}

function updatePriorities(stage) {
  const panel = document.querySelector('#prioridades-etapa');
  if (!panel) return;
  refreshReward(panel, stages, stage, state);
  loadTree.arbol().then(({ default: tree }) => {
    if (panel.isConnected) refreshPassive(panel, state, { plans: tree.plans, nodes: tree.nodesById, strings: tree.strings });
  }).catch(() => {
    if (panel.isConnected) refreshPassive(panel, state);
  });
}

function persist() {
  if (!saveState(state)) {
    const status = document.querySelector('#save-status');
    if (status) status.textContent = 'El navegador no habilitó el guardado. El avance dura mientras esta página esté abierta.';
  }
}

function updateProgress(stage) {
  const total = stages.reduce((sum, entry) => sum + entry.tasks.length + entry.rewards.length, 0);
  document.querySelector('#journey-count').textContent = state.checked.length + ' / ' + total;
  document.querySelector('#stage-track').innerHTML = track(stage);
  const progress = stageProgress(stage, state.checked);
  document.querySelector('[data-stage-link="' + stage.id + '"] .stage-complete').hidden =
    progress.completed !== progress.total;
}

function updateRotation(selector) {
  const panel = document.querySelector('#rotation-panel');
  panel.innerHTML = '<h3>Rotación</h3>' + rotation(currentPage().stage);
  panel.querySelector(selector)?.focus({ preventScroll: true });
}

function showSkill(id, trigger) {
  const skill = skillsById.get(id);
  const dialog = document.querySelector('#skill-dialog');
  lastFocus = trigger;
  document.querySelector('#skill-detail').innerHTML = '<form method="dialog"><button type="submit" class="close-button" aria-label="Cerrar detalle">×</button></form>' +
    skillImage(skill.id, 'dialog-gem-icon') + '<span class="category-label">' + skill.kind + '</span><h2 id="skill-title">' + displayName(skill) + '</h2><small>' +
    secondName(skill) + '</small><p>' + skill.detail + '</p>' + sourceLink(skill.url, 'Ver ficha en PoE2DB', 'text-link');
  dialog.addEventListener('close', () => lastFocus?.focus({ preventScroll: true }), { once: true });
  dialog.showModal();
}

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const data = button.dataset;
  if (data.skill) showSkill(data.skill, button);
  if (data.scroll) jumpTo(data.scroll);
  if (data.gearSet || data.gearSlot) {
    if (data.gearSet) weaponSet = Number(data.gearSet);
    if (data.gearSlot) selectedGear = data.gearSlot;
    const equipment = document.querySelector('#equipment-content');
    equipment.innerHTML = equipmentContent(currentPage().stage);
    const target = data.gearSet ? '[data-gear-set="' + weaponSet + '"]' : '[data-gear-slot="' + selectedGear + '"]';
    equipment.querySelector(target)?.focus({ preventScroll: true });
    if (data.gearSlot && matchMedia('(max-width: 850px)').matches) {
      const panel = document.querySelector('#gear-detail');
      if (panel.getBoundingClientRect().top > innerHeight - 140) {
        panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }
  if (data.names && state.names !== data.names) {
    state.names = data.names;
    render();
    persist();
    document.querySelector('[data-names="' + state.names + '"]').focus({ preventScroll: true });
  }
  if (data.combat && state.combat !== data.combat) {
    state.combat = data.combat;
    persist();
    updateRotation('[data-combat="' + state.combat + '"]');
  }
  if (data.hotbarMode && data.hotbarMode !== state.hotbar) {
    const content = document.querySelector('#hotbar-content');
    state.hotbar = data.hotbarMode;
    content.innerHTML = hotbarContent(currentPage().stage, state.hotbar, skillsById, state.names);
    content.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    persist();
  }
  if (data.set) {
    weaponSet = Number(data.set);
    document.querySelector('#weapon-content').innerHTML = weaponPanel();
    document.querySelector('[data-set="' + weaponSet + '"]').focus({ preventScroll: true });
  }
  if (data.craftPhase) {
    selectedCraftPhase = data.craftPhase;
    document.querySelector('#craft-recipe').innerHTML = craftingRecipe(selectedCraftPhase);
    app.querySelectorAll('[data-craft-phase]').forEach(entry =>
      entry.setAttribute('aria-pressed', String(entry === button)),
    );
  }
  if (data.filter) {
    catalogFilter = data.filter;
    app.querySelectorAll('[data-filter]').forEach(filter =>
      filter.setAttribute('aria-pressed', String(filter.dataset.filter === catalogFilter)),
    );
    document.querySelector('#skill-results').innerHTML = skillResults();
  }
});

app.addEventListener('change', event => {
  const input = event.target;
  if (input.dataset.task) {
    const tasks = new Set(state.checked);
    if (input.checked) tasks.add(input.dataset.task);
    else tasks.delete(input.dataset.task);
    state.checked = [...tasks];
    updateProgress(currentPage().stage);
    updatePriorities(currentPage().stage);
    persist();
  }
  if (input.id === 'priority-level') {
    if (input.value !== '') state.tree.level = Math.max(1, Math.min(maxCharacterLevel, Math.round(Number(input.value))));
    input.value = state.tree.level;
    updatePriorities(currentPage().stage);
    persist();
  }
  if ('fullCombo' in input.dataset) {
    state.fullCombo = input.checked;
    persist();
    updateRotation('[data-full-combo]');
  }
});

app.addEventListener('input', event => {
  if (event.target.id === 'skill-search') {
    catalogQuery = event.target.value;
    document.querySelector('#skill-results').innerHTML = skillResults();
  }
  if (event.target.id === 'spirit') {
    state.spirit = Number(event.target.value);
    document.querySelector('#spirit-value').value = state.spirit;
    document.querySelector('#spirit-bands').innerHTML = spiritList();
    persist();
  }
});

document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  const main = document.querySelector('main');
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: 'start' });
});

function jumpTo(id) {
  const anchor = document.getElementById(id);
  anchor?.focus({ preventScroll: true });
  anchor?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
}

function syncStage() {
  const { stage } = currentPage();
  if (stage && state.stage !== stage.id) {
    state.stage = stage.id;
    selectedGear = 'weapon';
    return true;
  }
  return false;
}

window.addEventListener('hashchange', () => {
  const changed = syncStage();
  render(true);
  if (changed) persist();
});

const changed = syncStage();
render();
if (changed) persist();
