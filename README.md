# Guía de Wraeclast · Cazador de brujas

Guía interactiva de ballesta fría para jugar solo en **Path of Exile 2 1.0.1**, escrita en español latino. Sigue la ruta de Pohx desde Mercenario y Estratega en campaña hasta Cazador de brujas, con un ajuste opcional de evasión y Barrera mágica en endgame.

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
- Inventario por etapa con los ejemplos de Pohx. Selecciona una pieza para ver sus afijos, las prioridades para reemplazarla y sus enlaces de consulta y comercio. Las gemas y sus asistencias se pueden inspeccionar desde la misma etapa.
- Rotaciones para grupos y jefes. En las peleas con un tercer botón opcional puedes desplegarlo desde el panel de rotación.
- Herramientas para configurar una ballesta con dos sets, estimar el presupuesto de Espíritu y resolver problemas de daño, recarga o reserva.
- Glosario que busca por nombres localizados o ingleses. GGG lista español de España para el cliente y las fichas de PoE2DB recogen sus nombres. La interfaz y las explicaciones están en español latino.
- El progreso, la etapa y tus preferencias se guardan en este navegador mediante almacenamiento local.

Los datos editables están en `src/data/stages.json`, `src/data/skills.json` y `src/data/equipment.json`. Los enlaces directos en el glosario permiten comprobar la ficha de cada habilidad. Para la posición exacta de cada nodo del árbol, selecciona la variante correspondiente en la guía original.

## Compilación y Pages

GitHub Actions genera un ZIP con la salida de Vite en cada cambio a `main`. Puedes descargarlo desde la pestaña **Actions**. Para verlo localmente, sirve el contenido con un servidor HTTP estático o usa `npm run preview` en el proyecto.

El flujo de trabajo también admite un despliegue manual. Para usarlo, configura **Settings → Pages → Source → GitHub Actions** en un repo y plan compatibles, y ejecuta **Compilar y publicar** en Actions con **Publicar en Pages** activado. Comprueba antes la visibilidad del sitio en Pages: un repositorio privado no implica que su página también lo sea.

## Fuentes

- [Build de Pohx](https://mobalytics.gg/poe-2/builds/pohx-shatter-tactician)
- [PoE2DB en español](https://poe2db.tw/sp)
- [Notas de la 1.0.1](https://pathofexile2.com/community/post/24252)
- [Idiomas del cliente en Steam](https://store.steampowered.com/app/2694490/Path_of_Exile_2/?l=latam)

Sitio de fans. El texto y la ilustración de portada de esta adaptación son originales. Los iconos de objetos, habilidades y asistencias pertenecen a Grinding Gear Games y provienen de la guía de Pohx en Mobalytics.
