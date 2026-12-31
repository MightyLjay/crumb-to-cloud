// Where the site will live. Only links that other sites follow need this: the picture next to a shared link.
export const SITE = process.env.SITE_URL ?? 'https://mightyljay.github.io/crumb-to-cloud/';
const PICTURE = 'Crumb, a small 3D bakery on a sunny street corner, with the words: learn the web by growing a bakery';

// To a lesson and back, the pages fade into each other and the sign becomes the way back. It stands in the page itself: the browser decides before a style file has arrived.
const FADE = '<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto } }</style>';

/** The lines every page has in its head: the fade, and what a shared link shows, for a page at `path` ('' or 'shop/'). */
export const sharing = (path, title, words) => [
  ['property="og:type"', 'website'], ['property="og:site_name"', 'Crumb to Cloud'], ['property="og:title"', title], ['property="og:description"', words], ['property="og:url"', SITE + path],
  ['property="og:image"', `${SITE}share.jpg`], ['property="og:image:width"', '1200'], ['property="og:image:height"', '630'], ['property="og:image:alt"', PICTURE], ['name="twitter:card"', 'summary_large_image'],
].map(([name, content]) => `<meta ${name} content="${content}">`).concat(FADE).join('\n');
