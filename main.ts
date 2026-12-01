// FIREFLY HARVEST — the entrypoint for best-arcade-game-20261201-2000.
// Node 22, standard library only. It hands the game in: copy game/ and
// screenshots/ from beside this file into /output (or MAKEFUN_OUTPUT_DIR),
// then write /output/dossier.json with the vendored make.fun library.
// The grader runs this with cwd / — so every path is resolved from this
// file's own location (import.meta.url), never from the working directory.
// The dossier bytes go straight to disk (buildDossier returns a Uint8Array;
// stringifying it would corrupt it), and the file is chmodded 0644 right
// after the write, because writeFileSync's mode is still masked by umask.
import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(shotsDir)) cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (too many screenshots, one too big, game/
// too big or too many files, a path too long).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierPath = join(out, 'dossier.json');
try {
  writeFileSync(dossierPath, buildDossier(out, CAPS));
  chmodSync(dossierPath, 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalLines(out, CAPS, err).join('\n'));
  process.exitCode = 1;
}

// When buildDossier refuses, it stops at the first problem. This walks the
// same trees and lists every one, so a local run shows the whole story.
function refusalLines(dir: string, caps: DossierCaps, err: Error): string[] {
  const lines: string[] = [`main.ts: no dossier.json written: ${err.message}`];
  const countEntries = (root: string): number => {
    let n = 0;
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        n++;
        if (e.isDirectory()) walk(join(d, e.name));
      }
    };
    try { walk(root); } catch { lines.push(`dossier: ${root} cannot be read`); }
    return n;
  };
  const sumBytes = (root: string): number => {
    let total = 0;
    const walk = (d: string) => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) total += lstatSync(p).size;
      }
    };
    try { walk(root); } catch { /* already reported above */ }
    return total;
  };
  const gameRoot = join(dir, 'game');
  const entries = countEntries(gameRoot);
  if (entries > caps.game_max_files) lines.push(`dossier cap: game/ has ${entries} entries (max ${caps.game_max_files})`);
  const bytes = sumBytes(gameRoot);
  if (bytes > caps.game_max_bytes) lines.push(`dossier cap: game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
  const shotsRoot = join(dir, 'screenshots');
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsRoot, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
  } catch { lines.push('dossier: screenshots/ cannot be read'); }
  if (shots.length === 0) lines.push('dossier: screenshots/ holds no image');
  if (shots.length > (caps.screenshots?.max ?? 4)) lines.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots?.max ?? 4})`);
  for (const name of shots) {
    const size = lstatSync(join(shotsRoot, name)).size;
    if (size > (caps.screenshots?.max_bytes ?? 262144)) lines.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${caps.screenshots?.max_bytes ?? 262144})`);
  }
  return lines;
}
