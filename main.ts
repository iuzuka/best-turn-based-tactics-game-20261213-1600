// Laskar Senja — make.fun entry program (Node 22, standard library only).
// Hands in this repository's game/ and screenshots/ and writes dossier.json
// with the vendored make.fun library. Run it twice: both runs must write
// byte-identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (too many/large screenshots, too many or
// too large game files, a game path over 1000 bytes).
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
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${refusalSummary(out, caps, err)}`);
  process.exitCode = 1;
}

// A short, human-readable summary of why buildDossier refused: count the
// game files and their bytes, list the screenshots and their sizes, so the
// reason is visible without re-running the grader.
function refusalSummary(dir, caps, err) {
  const lines = [];
  try {
    let files = 0;
    let bytes = 0;
    const walk = (d) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) { files += 1; bytes += lstatSync(p).size; }
      }
    };
    walk(join(dir, 'game'));
    lines.push(`game/: ${files} files, ${bytes} bytes (max ${caps.game_max_files} files, ${caps.game_max_bytes} bytes)`);
  } catch { lines.push('game/: could not be read'); }
  try {
    const shots = readdirSync(join(dir, 'screenshots'))
      .filter((n) => !n.startsWith('.'))
      .map((n) => `${n} ${lstatSync(join(dir, 'screenshots', n)).size} bytes`);
    lines.push(`screenshots/: ${shots.join(', ')} (max ${caps.screenshots.max} files, ${caps.screenshots.max_bytes} bytes each)`);
  } catch { lines.push('screenshots/: could not be read'); }
  try {
    const indexBytes = readFileSync(join(dir, 'game', 'index.html')).length;
    lines.push(`game/index.html: ${indexBytes} bytes (max 1048576)`);
  } catch { lines.push('game/index.html: missing'); }
  lines.push(`buildDossier stopped at: ${err.message}`);
  return lines.join('\n  ');
}
