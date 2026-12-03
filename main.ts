// Wordbrew's hand-in program (Node 22, standard library only). It takes the
// finished game — the static files under game/ and the screenshots/ its maker
// took of it — lays them out in the output directory the grader reads, and
// writes the dossier.json the judge reads, using the make.fun library vendored
// under vendor/.
//
// To run it outside the grader, point MAKEFUN_OUTPUT_DIR at a scratch folder:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// To play the game itself instead: `node serve.ts`, then open http://localhost:8080.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as url from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = path.dirname(url.fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier house's own caps for a game entry: the text budget, the
// screenshot count and size, and the game tree's file count, bytes and path
// lengths. buildDossier enforces them; findProblems below only explains them.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: 1000,
};

fs.mkdirSync(outDir, { recursive: true });
fs.cpSync(path.join(repoRoot, 'game'), path.join(outDir, 'game'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'screenshots'), { recursive: true });
if (fs.existsSync(path.join(repoRoot, 'screenshots'))) {
  fs.cpSync(path.join(repoRoot, 'screenshots'), path.join(outDir, 'screenshots'), { recursive: true });
}

try {
  fs.writeFileSync(path.join(outDir, 'dossier.json'), buildDossier(outDir, dossierCaps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at the first thing it refuses; list everything wrong
  // first, so one local run names every fix instead of one at a time.
  for (const problem of findProblems(outDir)) console.error(`  ${problem}`);
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}

// A walk of the output directory that names each way it breaks the dossier
// caps, in plain words. It reads directory listings, file sizes and the first
// bytes of each screenshot, nothing more.
function findProblems(dir: string): string[] {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const gameDir = path.join(dir, 'game');
  let gameStat: fs.Stats | null = null;
  try {
    gameStat = fs.lstatSync(gameDir);
  } catch {
    gameStat = null;
  }
  if (!gameStat || !gameStat.isDirectory()) {
    problems.push('game/ is missing from the output, or is not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes: number | null = null;
    const queue: string[] = [''];
    while (queue.length > 0) {
      const rel = queue.pop()!;
      let listing: fs.Dirent[];
      try {
        listing = fs.readdirSync(rel === '' ? gameDir : path.join(gameDir, rel), { withFileTypes: true });
      } catch {
        problems.push(`game/${rel === '' ? '' : `${rel}/`} cannot be listed`);
        continue;
      }
      for (const entry of listing) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPath) > 1000) {
          problems.push(`game/${relPath}: path is ${fmt(Buffer.byteLength(relPath))} bytes, over the 1,000-byte limit`);
        }
        entries += 1;
        const full = path.join(gameDir, relPath);
        const st = fs.lstatSync(full);
        if (st.isDirectory()) queue.push(relPath);
        else if (st.isFile()) {
          bytes += st.size;
          if (relPath === 'index.html') indexBytes = st.size;
        } else problems.push(`game/${relPath}: not a plain file or directory`);
      }
    }
    if (entries > 993) problems.push(`game/ holds ${fmt(entries)} files and directories, over the 993 limit`);
    if (bytes > 50331648) problems.push(`game/ comes to ${fmt(bytes)} bytes, over the 48 MiB limit`);
    if (indexBytes === null) problems.push('game/index.html is missing');
    else if (indexBytes > 1048576) problems.push(`game/index.html is ${fmt(indexBytes)} bytes, over the 1 MiB limit`);
  }

  const shotsDir = path.join(dir, 'screenshots');
  let shotsStat: fs.Stats | null = null;
  try {
    shotsStat = fs.lstatSync(shotsDir);
  } catch {
    shotsStat = null;
  }
  if (!shotsStat || !shotsStat.isDirectory()) {
    problems.push('screenshots/ is missing from the output, or is not a directory');
  } else {
    const names = fs.readdirSync(shotsDir).filter((name) => {
      try {
        return fs.lstatSync(path.join(shotsDir, name)).isFile() && !name.startsWith('.');
      } catch {
        return false;
      }
    }).sort();
    if (names.length === 0) problems.push('screenshots/ holds no image');
    if (names.length > 4) problems.push(`screenshots/ holds ${names.length} images, over the 4 limit`);
    const pngHead = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const shotPath = path.join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name}: the name must be letters, digits and . _ -, 1 to 128 characters`);
      }
      const size = fs.lstatSync(shotPath).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${fmt(size)} bytes, over the 256 KiB limit`);
      const head = Buffer.alloc(8);
      const fd = fs.openSync(shotPath, 'r');
      try {
        fs.readSync(fd, head, 0, 8, 0);
      } finally {
        fs.closeSync(fd);
      }
      const isPng = head.equals(pngHead);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}
