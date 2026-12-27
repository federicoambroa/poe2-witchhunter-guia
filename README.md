# Guía de Wraeclast · Cazador de brujas

Guía interactiva de ballesta fría para jugar solo en **Path of Exile 2 1.0.1**, escrita en español latino. Sigue la ruta desde Mercenario y Estratega en campaña hasta Cazador de brujas, con un ajuste opcional de evasión y Barrera mágica en endgame.

[Abrir la guía en GitHub Pages](https://federicoambroa.github.io/poe2-witchhunter-guia/)

## Abrir en tu PC

Necesitas Node.js 22.12 o posterior dentro de la serie 22, o una versión LTS más reciente compatible con Vite.

    npm ci
    npm run dev

Abre la dirección que imprime Vite. Para revisar la versión compilada, ejecuta:

    npm test
    npm run build
    npm run preview

## Qué incluye

- Actos 1 a 6, mapas y Barrera mágica. Cada etapa incluye la prioridad de gemas, equipo, pasivas y un checklist de progreso y recompensas.
- Inventario con ejemplos por etapa. Selecciona una pieza para ver sus afijos, las prioridades para reemplazarla y sus enlaces de consulta y comercio. Las gemas y sus asistencias se pueden inspeccionar desde la misma etapa.
- Árbol de pasivas navegable con siete variantes, los dos sets de armas y las ascendencias. Guarda el nivel del 1 al 100 y añade rutas de daño a jefes y supervivencia para los últimos niveles. El orden intermedio sigue conexiones válidas del árbol y toma en cuenta los puntos de campaña estimados o marcados en tu checklist.
- Atlas 1.0 con una vista general, siete ramas, descripciones en español e inglés y contadores independientes. Incluye rutas prioritarias de esencias y Abismo para SSF.
- Tarjeta de prioridades con el siguiente punto de pasiva, un objetivo de equipo y una recompensa pendiente.
- Crafteo de ballestas SSF con bases, afijos y pasos de inversión para campaña, primeros mapas y endgame.
- Rotaciones para grupos y jefes. En las peleas con un tercer botón opcional puedes desplegarlo desde el panel de rotación.
- Barra de habilidades recomendada para cada acto y el endgame. Incluye los botones de carga y disparo, un apoyo opcional para jefes y una configuración de dos clics cuando uses los sets de armas.
- Herramientas para configurar una ballesta con dos sets, estimar el presupuesto de Espíritu y resolver problemas de daño, recarga o reserva.
- Glosario que busca por nombres localizados o ingleses. GGG lista español de España para el cliente y las fichas de PoE2DB recogen sus nombres. La interfaz y las explicaciones están en español latino.
- El progreso, la etapa y tus preferencias se guardan en este navegador mediante almacenamiento local.
- La sección **Filtros** permite descargar cuatro niveles de NeverSink en Dark Mode. Las descargas principales de Strict y Very Strict se adaptan para ocultar equipo de rareza normal y mágica según el nivel. Los originales, las adaptaciones y la licencia MIT se incluyen en `public/filtros/`.

Los datos de campaña, habilidades y equipo están en `src/data/`. La geometría, las pasivas y sus traducciones están en `src/tree/`. Los niveles sugeridos y el orden de conexión de los nodos se calculan en `src/tree/plans.js`.

## Compilación y Pages

Cada push a `main` ejecuta las pruebas y compila la guía con Vite. Cuando ambas tareas pasan, GitHub Actions publica el sitio en GitHub Pages. Las solicitudes de incorporación ejecutan las mismas comprobaciones. Puedes descargar el ZIP de la compilación desde **Actions**.

Para volver a publicar manualmente, ejecuta **Compilar y publicar** en **Actions**, selecciona `main` y activa **Publicar en Pages**. El origen del sitio se configura en **Settings → Pages → Source → GitHub Actions**.

## Fuentes

- [PoE2DB en español](https://poe2db.tw/sp)
- [Árbol de pasivas de Grinding Gear Games](https://github.com/grindinggear/poe2-skilltree-export)
- [Fondos originales del Atlas, distribuidos por Exile Compass](https://github.com/juddisjudd/atlas.exilecompass.com/tree/main/static/assets)
- [Notas de la 1.0.1](https://pathofexile2.com/community/post/24252)
- [Idiomas del cliente en Steam](https://store.steampowered.com/app/2694490/Path_of_Exile_2/?l=latam)

Sitio de fans. El texto y la ilustración de portada de esta adaptación son originales. Los iconos de objetos, habilidades y asistencias pertenecen a Grinding Gear Games.
