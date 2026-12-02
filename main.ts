// VOID SWARM — the hand-in program.
//
// Run by the grader as `node main.ts` (Node 22 runs this TypeScript file
// as-is, no build step). It copies the game and its screenshots into the
// output directory and writes dossier.json there with buildDossier from
// the kit's library, so the dossier is byte for byte what the scorer
// rebuilds from the same files. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output, so `mkdir -p out && MAKEFUN_OUTPUT_DIR=out
// node main.ts` produces the same directory locally.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The scorer's own caps for this bounty, from the kit's gate: the dossier
// text holds at most 160 KiB, at most 4 screenshots of 256 KiB each, the
// game at most 993 entries and 48 MiB. Passing them here makes this
// program fail exactly where the scorer would.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(src, dest) {
  if (!existsSync(src)) throw new Error(`missing input directory: ${src}`);
  cpSync(src, dest, { recursive: true });
}

function countEntries(dir) {
  let n = 0;
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      n += 1;
      if (e.isDirectory()) walk(join(d, e.name));
    }
  };
  walk(dir);
  return n;
}

// The entry point: wipe the output directory, copy the two input trees,
// then write the dossier the scorer will rebuild and compare.
function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  copyTree(join(HERE, 'game'), join(OUT, 'game'));
  copyTree(join(HERE, 'screenshots'), join(OUT, 'screenshots'));
  const dossier = buildDossier(OUT, DOSSIER_CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  const gameEntries = countEntries(join(OUT, 'game'));
  console.log(`VOID SWARM handed in: ${gameEntries} game entries, dossier ${dossier.length} bytes -> ${OUT}`);
}

main();
