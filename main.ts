// Entry point for the make.fun handoff (Node 22, standard library only).
// The deliverable is the static site in ./app: a browser opens app/index.html directly, its pages are plain ES modules
// and CSS with no build step, and nothing it renders depends on a network fetch. This program packages that folder and
// the browser captures in ./screenshots into the output directory and writes dossier.json, the canonical summary the
// judge reads. The dossier must be produced by the untouched vendored library so its bytes match the scorer's own copy.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const sourceDir = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(destination, { recursive: true });
cpSync(join(sourceDir, 'app'), join(destination, 'app'), { recursive: true });

const shotsDir = join(destination, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(sourceDir, 'screenshots'))) {
  cpSync(join(sourceDir, 'screenshots'), shotsDir, { recursive: true });
}

// The scorer's gate keeps text under 163840 bytes and refuses more than four images, any image over 256 KiB, more than
// 993 entries in app/, or more than 16 MiB of app files. Passing the same caps here makes this handoff fail in the same
// circumstances as the real one.
const dossier = buildDossier(destination, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(destination, 'dossier.json'), dossier);
console.log(`Handoff ready in ${destination}: ${join(destination, 'dossier.json')} (${dossier.byteLength} bytes)`);
