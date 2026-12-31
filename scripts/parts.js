// The three places. Each one is a finished project in parts/, served as it is, under its own address.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

export const PLACES = {
  shop: { folder: 'parts/build', files: ['index.html', 'app.js', 'games.js', 'models.js', 'style.css'] },
  kitchen: { folder: 'parts/inside', files: ['index.html'] },
  town: { folder: 'parts/rush', files: ['index.html'] },
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

// The only thing added to a part: a way back to the front door. The part's own files stay untouched.
const withWayBack = (html) => html.replace(/<\/body>(?![\s\S]*<\/body>)/i, '<script src="../way-back.js" defer></script>\n</body>');
const read = (root, place, file) => {
  const text = readFileSync(join(root, PLACES[place].folder, file), 'utf8');
  return file === 'index.html' ? withWayBack(text) : text;
};

export function parts(root) {
  return {
    name: 'parts',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const [, place, file = ''] = /^\/(shop|kitchen|town)(?:\/([^?#]*))?(?:[?#]|$)/.exec(request.url) ?? [];
        if (!place) return next();
        if (!/^\/\w+\//.test(request.url)) { response.writeHead(302, { location: `/${place}/` }); return response.end(); }
        const name = file || 'index.html';
        if (!PLACES[place].files.includes(name)) return next();
        response.setHeader('content-type', TYPES[extname(name)]);
        response.end(read(root, place, name));
      });
    },
    writeBundle({ dir }) {
      for (const [place, { folder, files }] of Object.entries(PLACES)) {
        mkdirSync(join(dir, place), { recursive: true });
        for (const file of files) {
          if (file === 'index.html') writeFileSync(join(dir, place, file), read(root, place, file));
          else cpSync(join(root, folder, file), join(dir, place, file));
        }
      }
    },
  };
}
