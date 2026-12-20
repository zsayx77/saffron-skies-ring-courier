// main.ts — hand-in for Saffron Skies, best-flight-game-20261220-1200.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier with the kit's buildDossier. Node standard library only.

import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ beside main.ts`);
  cpSync(from, join(outDir, name), { recursive: true, dereference: false });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(here, CAPS);
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`saffron-skies: game + screenshots copied, dossier ${dossier.length} bytes -> ${outDir}`);
