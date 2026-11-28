import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const revision = 'v4 · editorial density pass';
const sourceDir = fileURLToPath(new URL('.', import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const dossierPath = join(destination, 'dossier.json');
const screenshotSource = join(sourceDir, 'screenshots');
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

mkdirSync(destination, { recursive: true });
cpSync(join(sourceDir, 'app'), join(destination, 'app'), { recursive: true });

const shotsDir = join(destination, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(screenshotSource)) {
  cpSync(screenshotSource, shotsDir, { recursive: true });
}

const dossier = buildDossier(destination, dossierCaps);
writeFileSync(dossierPath, dossier);
console.log(`Handoff ready in ${destination}: ${dossierPath} (${dossier.byteLength} bytes, ${revision})`);
