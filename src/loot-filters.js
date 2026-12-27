import './loot-filters.css';

const version = '1.0.3b';
const localDirectory = import.meta.env.BASE_URL + 'filtros/';
const upstream = 'https://github.com/NeverSinkDev/NeverSink-Filter-for-PoE2/tree/1060872099223f442448b5769f0685e58861c1e3';
const presets = [
  {
    level: 1,
    name: 'Regular',
    stage: 'Campaña',
    description: 'Muestra más equipo para que puedas revisar ballestas, armaduras y otras mejoras a medida que subes de nivel.',
  },
  {
    level: 2,
    name: 'Semi-Strict',
    stage: 'Primeros mapas',
    description: 'Reduce el equipo común que ves en el suelo y deja más margen para buscar bases de crafteo y reemplazos.',
  },
  {
    level: 3,
    name: 'Strict',
    stage: 'Mapas con buen equipo',
    equipment: 'Equipo-Magico-O-Mejor',
    description: 'Equipo azul, amarillo o único. Oculta todo el equipo blanco, incluso las bases con calidad o ranuras.',
  },
  {
    level: 4,
    name: 'Very Strict',
    stage: 'Farmeo avanzado',
    equipment: 'Equipo-Raro-O-Mejor',
    description: 'Equipo amarillo o único. Oculta todo el equipo blanco y azul para despejar la pantalla.',
  },
];

function filterFilename(name, equipment) {
  return `NeverSink-${name.replaceAll(' ', '-')}-Dark-${version}${equipment ? '-' + equipment : ''}.filter`;
}

function presetCard({ level, name, stage, description, equipment }) {
  const filename = filterFilename(name, equipment);
  return `<article class="panel loot-filter-card">
    <div class="loot-filter-level">Nivel ${level} · ${stage}</div>
    <h2>${name}</h2>
    <p class="tool-copy">${description}</p>
    <a class="button button-primary" href="${localDirectory}${filename}" download="${filename}">Descargar ${name}</a>
  </article>`;
}

export function lootFiltersPage(sourceLink) {
  return `<main id="contenido" class="secondary-page" tabindex="-1">
    <div class="page-intro">
      <div class="stage-path">NeverSink · Dark Mode · v${version}</div>
      <h1>Filtro de ítems</h1>
      <p>Filtros de NeverSink para Path of Exile 2. Strict y Very Strict están adaptados para ocultar equipo por rareza. La moneda, las gemas y las piedras de ruta conservan las reglas de NeverSink.</p>
    </div>
    <div class="loot-filter-grid">${presets.map(presetCard).join('')}</div>
    <section class="panel loot-filter-install" aria-labelledby="loot-filter-install-title">
      <h2 id="loot-filter-install-title">Cómo instalarlo en PC</h2>
      <ol class="tool-copy">
        <li>En el juego, abre <strong>Opciones → Juego → Filtro de objetos</strong> y pulsa el icono de carpeta.</li>
        <li>Copia el archivo <code>.filter</code> descargado en esa carpeta.</li>
        <li>Elige el archivo por su nombre en el menú y guarda el cambio. El chat confirma cuando el filtro se carga.</li>
      </ol>
      <div class="external-links">
        ${sourceLink(upstream, 'Repositorio original de NeverSink', 'text-link')}
        <a class="text-link" href="${localDirectory}LICENSE-NeverSink.txt">Licencia MIT</a>
      </div>
      <details class="loot-filter-originals">
        <summary>Descargas originales de Strict y Very Strict</summary>
        <div class="external-links">${presets.filter(preset => preset.equipment).map(({ name }) => {
          const filename = filterFilename(name);
          return `<a class="text-link" href="${localDirectory}${filename}" download="${filename}">${name} original</a>`;
        }).join('')}</div>
      </details>
    </section>
  </main>`;
}
