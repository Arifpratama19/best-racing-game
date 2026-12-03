// Coral Coast Grand Prix — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside it to the output directory, then
// writes dossier.json with buildDossier from ./vendor/makefun-game.ts.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function main() {
  mkdirSync(outDir, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    const src = join(root, name);
    const dest = join(outDir, name);
    if (!existsSync(src)) throw new Error(`missing ${name}/ in repository`);
    rmSync(dest, { recursive: true, force: true });
    cpSync(src, dest, { recursive: true });
  }
  let dossier;
  try {
    dossier = buildDossier(outDir, caps);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`DossierError: ${err.message}`);
      if (err.limit) console.error(`limit: ${err.limit}`);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log(`dossier.json written (${dossier.length} bytes) to ${outDir}`);
}

main();
