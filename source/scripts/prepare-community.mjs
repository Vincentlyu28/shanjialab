import { cpSync, readdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Build a separate Next project. Pages never discovers API routes or the startup hook.
const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, '.community-build');
rmSync(output, { recursive: true, force: true });
function share(relative) {
  cpSync(resolve(root, relative), resolve(output, relative), { recursive: true });
}
for (const path of [
  'package.json', 'tsconfig.json', 'postcss.config.mjs', 'vendor',
  'app/layout.tsx', 'app/about/copy.ts', 'app/hospital', 'components', 'lib', 'content', 'data', 'hooks',
  'public/hospital/media',
]) share(path);
for (const name of readdirSync(resolve(root, 'app'))) {
  if (name.endsWith('.css')) share('app/' + name);
}
for (const name of readdirSync(resolve(root, 'public'))) {
  if (name.startsWith('favicon')) share('public/' + name);
}
for (const name of readdirSync(resolve(root, 'public/assets'))) {
  if (/^(shanjia-logo|pangolin-|vincent-wechat)/.test(name)) share('public/assets/' + name);
}
// Community routes and the interactive catalogue override their static equivalents.
cpSync(resolve(root, 'community'), output, { recursive: true });
