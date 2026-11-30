// Kociemba two-phase search, derived from make.fun two-phase 1.0.0 and
// cubejs 1.3.2 (MIT; see NOTICE). Coordinates and traversal order follow
// the baseline so a fixed node allowance always produces the same result.
import { BASIC, Cube } from './cube.mjs';

// Coordinate codecs ---------------------------------------------------------
// Subset coordinates combine a binomial position rank with a permutation rank.
const choose = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let value = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) {
    value *= i;
    value /= j;
  }
  return value;
};
const factorial = (n) => {
  let value = 1;
  for (let i = 2; i <= n; i++) value *= i;
  return value;
};
function rotateLeft(a, left, right) {
  const saved = a[left];
  for (let i = left; i < right; i++) a[i] = a[i + 1];
  a[right] = saved;
}
function rotateRight(a, left, right) {
  const saved = a[right];
  for (let i = right; i > left; i--) a[i] = a[i - 1];
  a[left] = saved;
}

function permutationIndex(corners, start, end, fromEnd = false) {
  const last = end - start;
  const permutations = factorial(last + 1);
  const maxPosition = corners ? 7 : 11;
  const field = corners ? 'cp' : 'ep';
  const pieces = new Array(last + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= last; i++) pieces[i] = i + start;
      let rank = index % permutations;
      let positions = (index / permutations) | 0;
      const perm = cube[field];
      for (let i = 0; i <= maxPosition; i++) perm[i] = -1;
      for (let j = 1; j <= last; j++) {
        let rotations = rank % (j + 1);
        rank = (rank / (j + 1)) | 0;
        while (rotations > 0) { rotateRight(pieces, 0, j); rotations--; }
      }
      let remaining = last;
      if (fromEnd) {
        for (let j = 0; j <= maxPosition; j++) {
          const count = choose(maxPosition - j, remaining + 1);
          if (positions - count >= 0) {
            perm[j] = pieces[last - remaining];
            positions -= count;
            remaining--;
          }
        }
      } else {
        for (let j = maxPosition; j >= 0; j--) {
          const count = choose(j, remaining + 1);
          if (positions - count >= 0) {
            perm[j] = pieces[remaining];
            positions -= count;
            remaining--;
          }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[field];
      for (let i = 0; i <= last; i++) pieces[i] = -1;
      let positions = 0, rank = 0, found = 0;
      if (fromEnd) {
        for (let j = maxPosition; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) {
            positions += choose(maxPosition - j, found + 1);
            pieces[last - found] = perm[j];
            found++;
          }
        }
      } else {
        for (let j = 0; j <= maxPosition; j++) {
          if (start <= perm[j] && perm[j] <= end) {
            positions += choose(j, found + 1);
            pieces[found] = perm[j];
            found++;
          }
        }
      }
      for (let j = last; j >= 0; j--) {
        let rotations = 0;
        while (pieces[j] !== start + j) { rotateLeft(pieces, 0, j); rotations++; }
        rank = (j + 1) * rank + rotations;
      }
      return positions * permutations + rank;
    },
  };
}

const COORD = {
  twist: {
    set(cube, value) {
      let sum = 0;
      for (let i = 6; i >= 0; i--) {
        const orientation = value % 3;
        value = (value / 3) | 0;
        cube.co[i] = orientation;
        sum += orientation;
      }
      cube.co[7] = (3 - (sum % 3)) % 3;
      return cube;
    },
    get(cube) {
      let value = 0;
      for (let i = 0; i <= 6; i++) value = 3 * value + cube.co[i];
      return value;
    },
  },
  flip: {
    set(cube, value) {
      let sum = 0;
      for (let i = 10; i >= 0; i--) {
        const orientation = value % 2;
        value = (value / 2) | 0;
        cube.eo[i] = orientation;
        sum += orientation;
      }
      cube.eo[11] = (2 - (sum % 2)) % 2;
      return cube;
    },
    get(cube) {
      let value = 0;
      for (let i = 0; i <= 10; i++) value = 2 * value + cube.eo[i];
      return value;
    },
  },
  URFtoDLF: permutationIndex(true, 0, 5),
  URtoUL: permutationIndex(false, 0, 2),
  UBtoDF: permutationIndex(false, 3, 5),
  URtoDF: permutationIndex(false, 0, 5),
  FRtoBR: permutationIndex(false, 8, 11, true),
};
function cornerParity(cube) {
  let inversions = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) {
    if (cube.cp[j] > cube.cp[i]) inversions++;
  }
  return inversions % 2;
}

// Transition and admissible distance tables ---------------------------------
const N_TWIST = 2187, N_FLIP = 2048, N_FRtoBR = 11880;
const N_SLICE1 = 495, N_SLICE2 = 24;
const N_URFtoDLF = 20160, N_URtoDF = 20160;
const N_URtoUL = 1320, N_UBtoDF = 1320, N_PARITY = 2;
const PARITY_MOVE = [
  [1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1],
  [0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0],
];
// The subgroup preserves corner/edge orientation and the middle edge slice.
const MOVES2 = [0,1,2,4,7,9,10,11,13,16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

// Repeated faces are redundant. Opposite faces commute, so keep one ordering.
const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const moves = [];
  for (let face = 0; face < 6; face++) {
    if (last === 6 || (face !== last && face !== last - 3)) {
      for (let power = 0; power < 3; power++) moves.push(face * 3 + power);
    }
  }
  return Int8Array.from(moves);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(
  MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3)),
));
const T = {};

function moveTable(corners, coordinate, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const multiply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let index = 0; index < size; index++) {
    COORD[coordinate].set(cube, index);
    for (let face = 0; face < 6; face++) {
      for (let power = 0; power < 3; power++) {
        cube[multiply](BASIC[face]);
        table[index * 18 + face * 3 + power] = COORD[coordinate].get(cube);
      }
      cube[multiply](BASIC[face]); // fourth turn restores the starting state
    }
  }
  return table;
}

// Breadth-first distances from solved coordinate zero; 255 means unvisited.
function pruningTable(size, moves, transition) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  let reached = 1;
  for (let depth = 0; reached < size; depth++) {
    for (let i = 0; i < size; i++) {
      if (table[i] !== depth) continue;
      for (const m of moves) {
        const next = transition(i, m);
        if (table[next] === 255) { table[next] = depth + 1; reached++; }
      }
    }
  }
  return table;
}

export function initTables() {
  if (T.ready) return;
  T.twist = moveTable(true, 'twist', N_TWIST);
  T.flip = moveTable(false, 'flip', N_FLIP);
  T.FRtoBR = moveTable(false, 'FRtoBR', N_FRtoBR);
  T.URFtoDLF = moveTable(true, 'URFtoDLF', N_URFtoDLF);
  T.URtoDF = moveTable(false, 'URtoDF', N_URtoDF);
  T.URtoUL = moveTable(false, 'URtoUL', N_URtoUL);
  T.UBtoDF = moveTable(false, 'UBtoDF', N_UBtoDF);

  // Merge disjoint three-edge coordinates at the phase boundary. Within the
  // subgroup both ranks fit 0..335; overlapping placements are marked -1.
  T.merge = new Int32Array(336 * 336);
  const a = new Cube(), b = new Cube();
  for (let x = 0; x < 336; x++) for (let y = 0; y < 336; y++) {
    COORD.URtoUL.set(a, x);
    COORD.UBtoDF.set(b, y);
    let valid = true;
    for (let i = 0; i < 8; i++) {
      if (a.ep[i] !== -1) {
        if (b.ep[i] !== -1) { valid = false; break; }
        b.ep[i] = a.ep[i];
      }
    }
    T.merge[x * 336 + y] = valid ? COORD.URtoDF.get(b) : -1;
  }
  const allMoves = Array.from({ length: 18 }, (_, m) => m);
  T.sliceTwist = pruningTable(N_SLICE1 * N_TWIST, allMoves, (i, m) => {
    const slice = i % N_SLICE1, twist = (i / N_SLICE1) | 0;
    return T.twist[twist * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceFlip = pruningTable(N_SLICE1 * N_FLIP, allMoves, (i, m) => {
    const slice = i % N_SLICE1, flip = (i / N_SLICE1) | 0;
    return T.flip[flip * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceURFtoDLFParity = pruningTable(N_SLICE2 * N_URFtoDLF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2, slice = ((i / 2) | 0) % N_SLICE2;
    const corners = (i / 2 / N_SLICE2) | 0;
    return (T.URFtoDLF[corners * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.sliceURtoDFParity = pruningTable(N_SLICE2 * N_URtoDF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2, slice = ((i / 2) | 0) % N_SLICE2;
    const edges = (i / 2 / N_SLICE2) | 0;
    return (T.URtoDF[edges * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.ready = true;
}

// Search -------------------------------------------------------------------
// Returns {moves, nodes}; moves is null if no solution was found. With first,
// stop at the first solution. Otherwise retain the shortest found in the work
// allowance. Every recursive phase-1 and phase-2 visit consumes one node.
export function solve(cube, { maxLength = 22, nodes = Infinity, first = false } = {}) {
  initTables();
  const flip0 = COORD.flip.get(cube), twist0 = COORD.twist.get(cube);
  const frtobr0 = COORD.FRtoBR.get(cube), slice0 = (frtobr0 / 24) | 0;
  const parity0 = cornerParity(cube);
  const urftodlf0 = COORD.URFtoDLF.get(cube);
  const urtoul0 = COORD.URtoUL.get(cube), ubtodf0 = COORD.UBtoDF.get(cube);
  const path = new Int8Array(64);
  let best = null, bestLen = maxLength + 1, spent = 0, stop = false;

  const dist1 = (flip, twist, slice) => Math.max(
    T.sliceFlip[N_SLICE1 * flip + slice], T.sliceTwist[N_SLICE1 * twist + slice],
  );
  const dist2 = (edges, corners, slice, parity) => Math.max(
    T.sliceURtoDFParity[(N_SLICE2 * edges + slice) * 2 + parity],
    T.sliceURFtoDLFParity[(N_SLICE2 * corners + slice) * 2 + parity],
  );

  function phase2(depth, remaining, edges, corners, slice, parity, last) {
    if (++spent > nodes) { stop = true; return false; }
    if (remaining === 0) return dist2(edges, corners, slice, parity) === 0;
    if (dist2(edges, corners, slice, parity) > remaining) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, remaining - 1,
        T.URtoDF[edges * 18 + m], T.URFtoDLF[corners * 18 + m],
        T.FRtoBR[slice * 18 + m], PARITY_MOVE[parity][m], (m / 3) | 0)) return true;
      if (stop) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let corners = urftodlf0, slice = frtobr0, parity = parity0;
    let urtoul = urtoul0, ubtodf = ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      corners = T.URFtoDLF[corners * 18 + m];
      slice = T.FRtoBR[slice * 18 + m];
      parity = PARITY_MOVE[parity][m];
      urtoul = T.URtoUL[urtoul * 18 + m];
      ubtodf = T.UBtoDF[ubtodf * 18 + m];
    }
    const edges = T.merge[urtoul * 336 + ubtodf];
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    for (let d2 = dist2(edges, corners, slice, parity); d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, edges, corners, slice, parity, last)) {
        best = Array.from(path.subarray(0, d1 + d2));
        bestLen = d1 + d2;
        if (first) stop = true;
        return;
      }
      if (stop) return;
    }
  }

  function phase1(depth, remaining, flip, twist, slice, last) {
    if (++spent > nodes) { stop = true; return; }
    if (remaining === 0) {
      // A subgroup move at the boundary can be delegated to phase 2 instead.
      if (dist1(flip, twist, slice) === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (dist1(flip, twist, slice) > remaining) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(depth + 1, remaining - 1, T.flip[flip * 18 + m], T.twist[twist * 18 + m],
        (T.FRtoBR[slice * 24 * 18 + m] / 24) | 0, (m / 3) | 0);
      if (stop) return;
    }
  }

  for (let d1 = 0; d1 < bestLen && !stop; d1++) phase1(0, d1, flip0, twist0, slice0, 6);
  return { moves: best, nodes: Math.min(spent, nodes) };
}
