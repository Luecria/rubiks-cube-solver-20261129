// Deterministic two-phase solver: secure a fallback, then spend bounded work
// looking for improvements. Search budgets are node counts, never elapsed time.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const improvementNodes = 12_000_000;
const improvementPasses = 3;

// Parse the whole set first so malformed input fails before table construction.
const instances = readdirSync(inputDir).sort().map((id) => {
  const text = readFileSync(join(inputDir, id, 'cube.txt'), 'utf8').trim();
  const cube = Cube.fromFacelets(text);
  if (cube === null) throw new Error(`${id}/cube.txt is not a valid, solvable cube`);
  return { id, cube };
});

initTables();
for (const { id, cube } of instances) {
  let best = solve(cube, { maxLength: 22, first: true }).moves;
  if (best === null) throw new Error(`No fallback solution for ${id}`);
  for (let pass = 0; pass < improvementPasses && best.length > 0; pass++) {
    const candidate = solve(cube, {
      maxLength: best.length - 1,
      nodes: improvementNodes,
    }).moves;
    if (candidate === null) break;
    if (candidate.length >= best.length) throw new Error(`Invalid improvement for ${id}`);
    best = candidate;
  }

  // Replay before writing: a search bug must fail loudly, never emit a bad answer.
  if (!cube.clone().apply(best).isSolved()) throw new Error(`Solution verification failed for ${id}`);
  const answer = best.map(moveName).join(' ') + '\n';
  if (Buffer.byteLength(answer, 'utf8') > 1024) throw new Error(`Oversized answer for ${id}`);
  const directory = join(outputDir, id);
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, 'solution.txt'), answer, 'utf8');
}
