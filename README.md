# Rubik's Cube solver

A dependency-free Node.js entry for make.fun's 29 November 2026 Rubik's
Cube solver competition, by Luecria. MIT licensed; see NOTICE for upstream
make.fun two-phase 1.0.0 and cubejs 1.3.2 attribution.

The solver builds Kociemba two-phase move and pruning tables once. For each
cube it first finds a solution of at most 22 moves, then makes up to three
improvement passes, each limited to 12,000,000 search nodes and a maximum
length one move below the current best. A pass that finds no improvement
ends the search for that cube. Work is budgeted by node count, never the
clock, so results are deterministic. Inputs are validated for physical
solvability, instance IDs are sorted, and each answer is replayed before
writing.

Run with Node 22.18 or later, with `practice/input` pointing to the kit's
practice input directory:

```sh
MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

The default directories are `/input` and `/output`; answers are written to
`<output>/<id>/solution.txt`. There are no dependencies or installation steps.

## Practice results

Verified on the kit's `practice/input` set (10 cubes) with Node 24.22.1
on this machine and scored with the kit's scorer: **653,831 / 1,000,000**,
**10/10 answered, passed**. The house baseline, make.fun two-phase 1.0.0
(first solution of at most 22 moves), scores 564,967 on the same set:
this entry beats it by **88,864 points**.

| Cube | Par | Moves | Points (×1,000) |
|---|---:|---:|---:|
| i001 | 14 | 16 | 812500 |
| i002 | 15 | 21 | 608163 |
| i003 | 14 | 20 | 592000 |
| i004 | 14 | 21 | 555556 |
| i005 | 16 | 19 | 767313 |
| i006 | 14 | 20 | 592000 |
| i007 | 14 | 20 | 592000 |
| i008 | 15 | 19 | 698615 |
| i009 | 16 | 20 | 712000 |
| i010 | 15 | 21 | 608163 |

Moves use the half-turn metric. Each cube earns
`200 + 800*min(1, par/moves)^2` points; the total score is 1,000 times
the mean over all 10 cubes, rounded to an integer. The table shows each
cube's points multiplied by 1,000 and rounded.

The full practice run took about **18 seconds** on this machine, including
about **1.8 seconds** for table initialization, well inside the 60-second
limit. Two consecutive full runs produced byte-identical `solution.txt`
files for all 10 cubes.

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Luecria/rubiks-cube-solver-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Luecria/rubiks-cube-solver-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

[Discover make.fun](https://make.fun/r/t2m0zqpw).
