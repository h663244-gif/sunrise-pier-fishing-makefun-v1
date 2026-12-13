// Sunrise Pier — Golden Catch, handed in for make.fun's "Make the best
// fishing game" bounty. The game itself is the game/ folder beside this
// file: plain static files (index.html and ES modules, no library, no
// network request) that a desktop browser plays offline — cast at dawn,
// strike when the bobber plunges, fight the fish on a tension meter, sell
// the catch at the harbour shop before noon. This program copies game/ and
// screenshots/ to the output directory and writes dossier.json, the summary
// the judge reads, using the vendored make.fun library in
// vendor/makefun-game.ts. It then re-reads what it wrote and checks the
// entry against the bounty's caps itself, so a bad hand-in fails loudly
// here instead of silently at the grader.
//
// Run it the way the grader does, or locally with an output stand-in:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game locally with `node serve.ts`.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty. Only text_max_bytes shapes the dossier
// bytes; the rest make this program refuse exactly what the scorer would
// refuse (a fifth screenshot, one over 256 KiB, a game tree past its file
// or byte budget, an over-long path).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// ---- self-check: re-read the output and verify it against the caps ------
// buildDossier already refuses an over-cap entry; this second pass exists
// so the numbers are printed where a human can see them before submitting,
// and so a missing index.html or an empty screenshots/ can never slip by
// disguised as a successful run.

function treeStats(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = treeStats(path);
      files += sub.files;
      bytes += sub.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

if (process.exitCode !== 1) {
  const problems: string[] = [];
  const game = treeStats(join(out, 'game'));
  if (!existsSync(join(out, 'game', 'index.html'))) problems.push('game/index.html is missing');
  if (game.files > caps.game_max_files) {
    problems.push(`game/ holds ${game.files} files (max ${caps.game_max_files})`);
  }
  if (game.bytes > caps.game_max_bytes) {
    problems.push(`game/ weighs ${game.bytes} bytes (max ${caps.game_max_bytes})`);
  }
  const shots = readdirSync(join(out, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length === 0) problems.push('screenshots/ is empty');
  if (shots.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${shots.length} images (max ${caps.screenshots.max})`);
  }
  for (const name of shots) {
    const size = statSync(join(out, 'screenshots', name)).size;
    if (size > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
    }
  }
  if (problems.length > 0) {
    console.error('Sunrise Pier — Golden Catch: self-check failed:');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exitCode = 1;
  } else {
    console.log(
      `Sunrise Pier — Golden Catch: dossier.json written to ${out} `
      + `(game ${game.files} files / ${game.bytes} bytes, `
      + `${shots.length} screenshots: ${shots.join(', ')})`,
    );
  }
}
