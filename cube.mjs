// Cubie arithmetic derived from make.fun two-phase 1.0.0 and cubejs 1.3.2.
// Both are MIT licensed; the copyright notices and terms are in NOTICE.
export const FACES = 'URFDLB';

// Position order: URF UFL ULB UBR DFR DLF DBL DRB;
// edges: UR UF UL UB DR DF DL DB FR FL BL BR.
// Each row lists the source cubie at each destination after a clockwise turn.
export const BASIC = Object.freeze([
  { cp: [3,0,1,2,4,5,6,7], co: [0,0,0,0,0,0,0,0], ep: [3,0,1,2,4,5,6,7,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [4,1,2,0,7,5,6,3], co: [2,0,0,1,1,0,0,2], ep: [8,1,2,3,11,5,6,7,4,9,10,0], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [1,5,2,3,0,4,6,7], co: [1,2,0,0,2,1,0,0], ep: [0,9,2,3,4,8,6,7,1,5,10,11], eo: [0,1,0,0,0,1,0,0,1,1,0,0] },
  { cp: [0,1,2,3,5,6,7,4], co: [0,0,0,0,0,0,0,0], ep: [0,1,2,3,5,6,7,4,8,9,10,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [0,2,6,3,4,1,5,7], co: [0,1,2,0,0,2,1,0], ep: [0,1,10,3,4,5,9,7,8,2,6,11], eo: [0,0,0,0,0,0,0,0,0,0,0,0] },
  { cp: [0,1,3,7,4,5,2,6], co: [0,0,1,2,0,0,2,1], ep: [0,1,2,11,4,5,6,10,8,9,3,7], eo: [0,0,0,1,0,0,0,1,0,0,1,1] },
]);

// Zero-based facelet offsets in the URFDLB string. The first sticker of a
// corner is its U/D sticker; the first edge sticker defines its orientation.
const CORNER_FACELET = [
  [8,9,20], [6,18,38], [0,36,47], [2,45,11],
  [29,26,15], [27,44,24], [33,53,42], [35,17,51],
];
const EDGE_FACELET = [
  [5,10], [7,19], [3,37], [1,46], [32,16], [28,25],
  [30,43], [34,52], [23,12], [21,41], [50,39], [48,14],
];
const CORNER_COLOR = ['URF','UFL','ULB','UBR','DFR','DLF','DBL','DRB'];
const EDGE_COLOR = ['UR','UF','UL','UB','DR','DF','DL','DB','FR','FL','BL','BR'];

function parity(permutation) {
  let inversions = 0;
  for (let i = 0; i < permutation.length; i++) {
    for (let j = i + 1; j < permutation.length; j++) {
      if (permutation[i] > permutation[j]) inversions++;
    }
  }
  return inversions % 2;
}

export class Cube {
  constructor(state) {
    this.cp = state ? state.cp.slice() : Array.from({ length: 8 }, (_, i) => i);
    this.co = state ? state.co.slice() : new Array(8).fill(0);
    this.ep = state ? state.ep.slice() : Array.from({ length: 12 }, (_, i) => i);
    this.eo = state ? state.eo.slice() : new Array(12).fill(0);
  }

  clone() { return new Cube(this); }

  cornerMultiply(move) {
    const cp = new Array(8), co = new Array(8);
    for (let i = 0; i < 8; i++) {
      cp[i] = this.cp[move.cp[i]];
      co[i] = (this.co[move.cp[i]] + move.co[i]) % 3;
    }
    this.cp = cp;
    this.co = co;
    return this;
  }

  edgeMultiply(move) {
    const ep = new Array(12), eo = new Array(12);
    for (let i = 0; i < 12; i++) {
      ep[i] = this.ep[move.ep[i]];
      eo[i] = (this.eo[move.ep[i]] + move.eo[i]) % 2;
    }
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  // Move indices are face * 3 + power, where powers mean 90, 180, 270 degrees.
  turn(m) {
    const move = BASIC[(m / 3) | 0];
    for (let i = 0; i <= m % 3; i++) this.cornerMultiply(move).edgeMultiply(move);
    return this;
  }

  apply(moves) {
    for (const m of moves) this.turn(m);
    return this;
  }

  isSolved() {
    return this.cp.every((p, i) => p === i && this.co[i] === 0)
      && this.ep.every((p, i) => p === i && this.eo[i] === 0);
  }

  toFacelets() {
    const out = new Array(54);
    for (let f = 0; f < 6; f++) out[9 * f + 4] = FACES[f];
    for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) {
      out[CORNER_FACELET[i][(n + this.co[i]) % 3]] = CORNER_COLOR[this.cp[i]][n];
    }
    for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) {
      out[EDGE_FACELET[i][(n + this.eo[i]) % 2]] = EDGE_COLOR[this.ep[i]][n];
    }
    return out.join('');
  }

  // Reject malformed strings and physically impossible cubes before searching.
  static fromFacelets(s) {
    if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
    for (let f = 0; f < 6; f++) if (s[9 * f + 4] !== FACES[f]) return null;
    const cube = new Cube();
    const corners = new Set(), edges = new Set();
    for (let i = 0; i < 8; i++) {
      const stickers = CORNER_FACELET[i].map((p) => s[p]);
      const ori = stickers.findIndex((c) => c === 'U' || c === 'D');
      if (ori < 0) return null;
      const colors = stickers[ori] + stickers[(ori + 1) % 3] + stickers[(ori + 2) % 3];
      const piece = CORNER_COLOR.indexOf(colors);
      if (piece < 0 || corners.has(piece)) return null;
      corners.add(piece);
      cube.cp[i] = piece;
      cube.co[i] = ori;
    }
    for (let i = 0; i < 12; i++) {
      const [a, b] = EDGE_FACELET[i].map((p) => s[p]);
      let piece = EDGE_COLOR.indexOf(a + b), ori = 0;
      if (piece < 0) { piece = EDGE_COLOR.indexOf(b + a); ori = 1; }
      if (piece < 0 || edges.has(piece)) return null;
      edges.add(piece);
      cube.ep[i] = piece;
      cube.eo[i] = ori;
    }
    if (cube.co.reduce((a, b) => a + b, 0) % 3 !== 0
      || cube.eo.reduce((a, b) => a + b, 0) % 2 !== 0
      || parity(cube.cp) !== parity(cube.ep) || cube.toFacelets() !== s) return null;
    return cube;
  }
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function parseMoves(text) {
  const moves = [];
  for (const token of text.split(/\s+/)) {
    if (!token) continue;
    const match = /^([URFDLB])([2']?)$/.exec(token);
    if (!match) return null;
    moves.push(FACES.indexOf(match[1]) * 3 + (match[2] === '' ? 0 : match[2] === '2' ? 1 : 2));
  }
  return moves;
}
