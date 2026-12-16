// build the Elastic Beanstalk bundle for the API:
//
//   npm run bundle -w backend            (GIT_COMMIT=<sha> to record the commit)
//
// esbuild packs the server, its dependencies and the expiry-utils library
// into one file, so Elastic Beanstalk doesn't need to install anything.
// if the front-end has been built (frontend/dist), it's copied into public/ so the API serves it too.
// output: backend/build/api/{server.js, package.json, Procfile, build_info.json, public/}
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'build', 'api');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

await build({
  entryPoints: [path.join(root, 'src', 'server.js')],
  outfile: path.join(out, 'server.js'),
  bundle: true,
  platform: 'node',
  target: 'node20',
  legalComments: 'none',
  logLevel: 'warning',
});

const write = (name, content) => fs.writeFileSync(path.join(out, name), content);
write(
  'package.json',
  `${JSON.stringify(
    {
      name: 'expiration-check-api',
      version: pkg.version,
      private: true,
      main: 'server.js',
      scripts: { start: 'node server.js' },
      engines: { node: '>=20' },
    },
    null,
    2,
  )}\n`,
);
write('Procfile', 'web: node server.js\n');
write(
  'build_info.json',
  `${JSON.stringify({ commit: process.env.GIT_COMMIT || 'local', builtAt: new Date().toISOString() }, null, 2)}\n`,
);

const web = path.resolve(root, '..', 'frontend', 'dist');
if (fs.existsSync(path.join(web, 'index.html'))) {
  fs.cpSync(web, path.join(out, 'public'), { recursive: true });
  console.log('Included the front-end build in public/');
}

const size = fs.statSync(path.join(out, 'server.js')).size;
console.log(`Bundled API into ${path.relative(process.cwd(), out)} (server.js ${(size / 1024).toFixed(0)} KB)`);
