// The three places. Each one is a finished project in parts/, dressed in the shared look (dress.js), under its own address.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { sharing } from './address.js';
import { LIBRARIES, dress, look, once } from './dress.js';

export const PLACES = {
  shop: { folder: 'parts/build', files: ['index.html', 'app.js', 'games.js', 'models.js', 'style.css'] },
  kitchen: { folder: 'parts/inside', files: ['index.html'] },
  town: { folder: 'parts/rush', files: ['index.html'] },
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

/** One file of a part, as this site shows it. */
export const source = (root, place, file) => dress(place, file, readFileSync(join(root, PLACES[place].folder, file), 'utf8'));

export function parts(root) {
  /** What stands at an address, or nothing. */
  const at = (path) => {
    const [, folder, name] = /^\/(\w+)\/([\w.-]*)$/.exec(path) ?? [], file = name || 'index.html';
    if (PLACES[folder]?.files.includes(file)) return [file, source(root, folder, file)];
    if (folder === 'look' && PLACES[file.replace('.css', '')]) return [file, look(root, file.replace('.css', ''))];
    if (folder === 'lib' && LIBRARIES[file]) return [file, readFileSync(join(root, 'node_modules', LIBRARIES[file]))];
    return null;
  };
  return {
    name: 'parts',
    transformIndexHtml: (html) => once(html, '<!-- sharing -->', () => sharing('', /<title>([^<]*)/.exec(html)[1], /name="description" content="([^"]*)/.exec(html)[1])),
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = request.url.replace(/[?#].*/, '');
        if (/^\/(shop|kitchen|town)$/.test(path)) return response.writeHead(302, { location: `${path}/` }).end();
        const found = at(path);
        if (!found) return next();
        response.setHeader('content-type', TYPES[extname(found[0])]);
        response.end(found[1]);
      });
    },
    writeBundle({ dir }) {
      const put = (path) => { const [file, body] = at(path); mkdirSync(join(dir, path, '..'), { recursive: true }); writeFileSync(join(dir, path.endsWith('/') ? `${path}${file}` : path), body); };
      for (const [place, { files }] of Object.entries(PLACES)) {
        for (const file of files) put(`/${place}/${file}`);
        put(`/look/${place}.css`);
      }
      for (const file of Object.keys(LIBRARIES)) put(`/lib/${file}`);
      for (const [from, to] of [['three-0147/LICENSE', 'three-LICENSE.txt'], ['sql.js/LICENSE', 'sql-LICENSE.txt']]) cpSync(join(root, 'node_modules', from), join(dir, 'lib', to));
    },
  };
}
