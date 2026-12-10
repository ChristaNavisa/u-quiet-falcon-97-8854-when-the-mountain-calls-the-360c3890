// When the Mountain Calls — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json with the kit's game library, unchanged. It runs twice in the
// grader's sandbox, and both runs must write the same bytes, so it does nothing
// but copy files and build the dossier: no dates, no randomness, no network.
//
// Serve the game locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail early with a clear message if the hand-in is incomplete, so a broken
// output is never shipped to the grader.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing — the hand-in is incomplete');
  process.exit(1);
}
const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir) ? readdirSync(shotsDir).filter((f) => /\.(png|jpe?g)$/i.test(f)) : [];
if (shots.length < 3 || shots.length > 4) {
  console.error(`main.ts: expected 3-4 screenshots, found ${shots.length}`);
  process.exit(1);
}
for (const s of shots) {
  if (statSync(join(shotsDir, s)).size > 262144) {
    console.error(`main.ts: screenshot ${s} is over 256 KiB`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps for this bounty: the dossier text cap, at most 4 screenshots
// of 256 KiB each, at most 993 files and 48 MiB under game/, paths under 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
