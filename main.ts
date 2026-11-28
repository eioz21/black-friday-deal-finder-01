// Bargain Atlas hand-in program (Node 22, standard library only).
// Copies this repository's app/ and screenshots/ beside it into the output
// directory and writes /output/dossier.json with buildDossier from the
// vendored make.fun library, so the entry can be graded exactly as handed in.
// vendor/makefun-frontend.ts is the kit's copy, unchanged; the scorer rebuilds
// the dossier with its own copy and requires the two to match byte for byte.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.
// The program is deterministic: two runs write identical dossier.json bytes.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The gate's caps: text_max_bytes shapes the dossier bytes; the rest refuse
// an entry the scorer would refuse (over 4 screenshots, one over 256 KiB,
// over 993 app entries or 16 MiB of app files).
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
