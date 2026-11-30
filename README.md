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

Practice result: **653,831 / 1,000,000**, all 10 cubes passed by the kit's
scorer, versus the house baseline's 564,967. Move counts for i001 through
i010: **16, 21, 20, 21, 19, 20, 20, 19, 20, 21**.

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Luecria/rubiks-cube-solver-20261129/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/Luecria/rubiks-cube-solver-20261129/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

[Discover make.fun](https://make.fun/r/t2m0zqpw).
