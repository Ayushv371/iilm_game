// Full-fledged Chess Engine with complete legal move validation,
// castling, en passant, promotion, check/checkmate/stalemate & minimax AI.

export const PIECE_UNICODE = {
  wp: '♙', wn: '♘', wb: '♗', wr: '♖', wq: '♕', wk: '♔',
  bp: '♟', bn: '♞', bb: '♝', br: '♜', bq: '♛', bk: '♚',
};

const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

// Positional bonuses from white's perspective (row 0 = rank 8, row 7 = rank 1)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 20, 20, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const KNIGHT_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

export class ChessGame {
  constructor() {
    this.reset();
  }

  reset() {
    this.board = [
      ['br', 'bn', 'bb', 'bq', 'bk', 'bb', 'bn', 'br'],
      ['bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp', 'bp'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp', 'wp'],
      ['wr', 'wn', 'wb', 'wq', 'wk', 'wb', 'wn', 'wr'],
    ];
    this.turn = 'w';
    this.castling = { wK: true, wQ: true, bK: true, bQ: true };
    this.enPassant = null; // { r, c } or null
    this.history = [];
    this.lastMove = null;
    this.captured = { w: [], b: [] };
  }

  cloneState() {
    return {
      board: this.board.map((row) => row.slice()),
      turn: this.turn,
      castling: { ...this.castling },
      enPassant: this.enPassant ? { ...this.enPassant } : null,
      lastMove: this.lastMove ? { ...this.lastMove } : null,
      captured: { w: [...this.captured.w], b: [...this.captured.b] },
    };
  }

  restoreState(s) {
    this.board = s.board.map((row) => row.slice());
    this.turn = s.turn;
    this.castling = { ...s.castling };
    this.enPassant = s.enPassant ? { ...s.enPassant } : null;
    this.lastMove = s.lastMove ? { ...s.lastMove } : null;
    this.captured = { w: [...s.captured.w], b: [...s.captured.b] };
  }

  undo(steps = 1) {
    for (let i = 0; i < steps; i++) {
      if (this.history.length === 0) break;
      this.restoreState(this.history.pop());
    }
  }

  inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
  }

  findKing(color) {
    const target = color + 'k';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (this.board[r][c] === target) return { r, c };
      }
    }
    return null;
  }

  isSquareAttacked(tr, tc, byColor) {
    // Pawns
    const pDir = byColor === 'w' ? 1 : -1;
    for (const dc of [-1, 1]) {
      const r = tr + pDir;
      const c = tc + dc;
      if (this.inBounds(r, c) && this.board[r][c] === byColor + 'p') return true;
    }
    // Knights
    const kOffsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of kOffsets) {
      const r = tr + dr;
      const c = tc + dc;
      if (this.inBounds(r, c) && this.board[r][c] === byColor + 'n') return true;
    }
    // King
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const r = tr + dr;
        const c = tc + dc;
        if (this.inBounds(r, c) && this.board[r][c] === byColor + 'k') return true;
      }
    }
    // Sliders (Rook/Queen straight, Bishop/Queen diag)
    const dirs = [
      { dr: -1, dc: 0, p: ['r', 'q'] }, { dr: 1, dc: 0, p: ['r', 'q'] },
      { dr: 0, dc: -1, p: ['r', 'q'] }, { dr: 0, dc: 1, p: ['r', 'q'] },
      { dr: -1, dc: -1, p: ['b', 'q'] }, { dr: -1, dc: 1, p: ['b', 'q'] },
      { dr: 1, dc: -1, p: ['b', 'q'] }, { dr: 1, dc: 1, p: ['b', 'q'] },
    ];
    for (const { dr, dc, p } of dirs) {
      let r = tr + dr;
      let c = tc + dc;
      while (this.inBounds(r, c)) {
        const piece = this.board[r][c];
        if (piece) {
          if (piece[0] === byColor && p.includes(piece[1])) return true;
          break;
        }
        r += dr;
        c += dc;
      }
    }
    return false;
  }

  isInCheck(color) {
    const k = this.findKing(color);
    if (!k) return false;
    return this.isSquareAttacked(k.r, k.c, color === 'w' ? 'b' : 'w');
  }

  pseudoLegalMoves(r, c) {
    const piece = this.board[r][c];
    if (!piece) return [];
    const color = piece[0];
    const type = piece[1];
    const opp = color === 'w' ? 'b' : 'w';
    const moves = [];

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1;
      const startRow = color === 'w' ? 6 : 1;
      const promoRow = color === 'w' ? 0 : 7;
      // Forward 1
      if (this.inBounds(r + dir, c) && !this.board[r + dir][c]) {
        moves.push({ fromR: r, fromC: c, toR: r + dir, toC: c, promo: r + dir === promoRow });
        // Forward 2
        if (r === startRow && !this.board[r + dir * 2][c]) {
          moves.push({ fromR: r, fromC: c, toR: r + dir * 2, toC: c, doublePawn: true });
        }
      }
      // Captures & en passant
      for (const dc of [-1, 1]) {
        const nr = r + dir;
        const nc = c + dc;
        if (!this.inBounds(nr, nc)) continue;
        const target = this.board[nr][nc];
        if (target && target[0] === opp) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, promo: nr === promoRow });
        } else if (this.enPassant && this.enPassant.r === nr && this.enPassant.c === nc) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc, enPassant: true });
        }
      }
    } else if (type === 'n') {
      const offsets = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
      for (const [dr, dc] of offsets) {
        const nr = r + dr;
        const nc = c + dc;
        if (!this.inBounds(nr, nc)) continue;
        if (!this.board[nr][nc] || this.board[nr][nc][0] === opp) {
          moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
        }
      }
    } else if (type === 'b' || type === 'r' || type === 'q') {
      const dirs = [];
      if (type !== 'b') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
      if (type !== 'r') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (this.inBounds(nr, nc)) {
          const target = this.board[nr][nc];
          if (!target) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
          } else {
            if (target[0] === opp) moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
    } else if (type === 'k') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (dr === 0 && dc === 0) continue;
          const nr = r + dr;
          const nc = c + dc;
          if (!this.inBounds(nr, nc)) continue;
          if (!this.board[nr][nc] || this.board[nr][nc][0] === opp) {
            moves.push({ fromR: r, fromC: c, toR: nr, toC: nc });
          }
        }
      }
      // Castling
      const backRow = color === 'w' ? 7 : 0;
      if (r === backRow && c === 4 && !this.isSquareAttacked(backRow, 4, opp)) {
        const canK = color === 'w' ? this.castling.wK : this.castling.bK;
        const canQ = color === 'w' ? this.castling.wQ : this.castling.bQ;
        if (
          canK &&
          !this.board[backRow][5] &&
          !this.board[backRow][6] &&
          !this.isSquareAttacked(backRow, 5, opp) &&
          !this.isSquareAttacked(backRow, 6, opp) &&
          this.board[backRow][7] === color + 'r'
        ) {
          moves.push({ fromR: backRow, fromC: 4, toR: backRow, toC: 6, castle: 'K' });
        }
        if (
          canQ &&
          !this.board[backRow][3] &&
          !this.board[backRow][2] &&
          !this.board[backRow][1] &&
          !this.isSquareAttacked(backRow, 3, opp) &&
          !this.isSquareAttacked(backRow, 2, opp) &&
          this.board[backRow][0] === color + 'r'
        ) {
          moves.push({ fromR: backRow, fromC: 4, toR: backRow, toC: 2, castle: 'Q' });
        }
      }
    }
    return moves;
  }

  applyMoveRaw(m, promoType = 'q') {
    const piece = this.board[m.fromR][m.fromC];
    const color = piece[0];
    const opp = color === 'w' ? 'b' : 'w';
    let cap = this.board[m.toR][m.toC];

    if (m.enPassant) {
      cap = this.board[m.fromR][m.toC];
      this.board[m.fromR][m.toC] = null;
    }
    if (cap) this.captured[color].push(cap);

    this.board[m.toR][m.toC] = m.promo ? color + promoType : piece;
    this.board[m.fromR][m.fromC] = null;

    if (m.castle === 'K') {
      this.board[m.toR][5] = this.board[m.toR][7];
      this.board[m.toR][7] = null;
    } else if (m.castle === 'Q') {
      this.board[m.toR][3] = this.board[m.toR][0];
      this.board[m.toR][0] = null;
    }

    // Update castling rights
    if (piece === 'wk') { this.castling.wK = false; this.castling.wQ = false; }
    if (piece === 'bk') { this.castling.bK = false; this.castling.bQ = false; }
    if (m.fromR === 7 && m.fromC === 0) this.castling.wQ = false;
    if (m.fromR === 7 && m.fromC === 7) this.castling.wK = false;
    if (m.fromR === 0 && m.fromC === 0) this.castling.bQ = false;
    if (m.fromR === 0 && m.fromC === 7) this.castling.bK = false;
    if (m.toR === 7 && m.toC === 0) this.castling.wQ = false;
    if (m.toR === 7 && m.toC === 7) this.castling.wK = false;
    if (m.toR === 0 && m.toC === 0) this.castling.bQ = false;
    if (m.toR === 0 && m.toC === 7) this.castling.bK = false;

    // En passant square
    if (m.doublePawn) {
      this.enPassant = { r: (m.fromR + m.toR) / 2, c: m.fromC };
    } else {
      this.enPassant = null;
    }

    this.lastMove = { fromR: m.fromR, fromC: m.fromC, toR: m.toR, toC: m.toC };
    this.turn = opp;
  }

  getLegalMoves(r, c) {
    const piece = this.board[r][c];
    if (!piece || piece[0] !== this.turn) return [];
    const color = this.turn;
    const candidates = this.pseudoLegalMoves(r, c);
    const legal = [];
    for (const m of candidates) {
      const snap = this.cloneState();
      this.applyMoveRaw(m, 'q');
      if (!this.isInCheck(color)) legal.push(m);
      this.restoreState(snap);
    }
    return legal;
  }

  getAllLegalMoves() {
    const all = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (p && p[0] === this.turn) {
          all.push(...this.getLegalMoves(r, c));
        }
      }
    }
    return all;
  }

  makeMove(move, promoType = 'q') {
    this.history.push(this.cloneState());
    this.applyMoveRaw(move, promoType);
  }

  getStatus() {
    const moves = this.getAllLegalMoves();
    const inCheck = this.isInCheck(this.turn);
    if (moves.length === 0) {
      if (inCheck) return { over: true, result: this.turn === 'w' ? 'checkmate_black' : 'checkmate_white', inCheck: true };
      return { over: true, result: 'stalemate', inCheck: false };
    }
    return { over: false, result: 'playing', inCheck };
  }

  evaluate() {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = this.board[r][c];
        if (!p) continue;
        const isW = p[0] === 'w';
        const type = p[1];
        let val = PIECE_VALUES[type];
        const pr = isW ? r : 7 - r;
        if (type === 'p') val += PAWN_PST[pr][c];
        else if (type === 'n') val += KNIGHT_PST[pr][c];
        else if (type === 'b') val += BISHOP_PST[pr][c];
        score += isW ? val : -val;
      }
    }
    return score;
  }

  getBestAIMove(depth = 2) {
    const isMaximizing = this.turn === 'w';
    const moves = this.getAllLegalMoves();
    if (moves.length === 0) return null;

    // Slight randomization for varied openings
    moves.sort(() => Math.random() - 0.5);

    let bestMove = moves[0];
    let bestScore = isMaximizing ? -Infinity : Infinity;

    for (const m of moves) {
      const snap = this.cloneState();
      this.applyMoveRaw(m, 'q');
      const score = this.minimax(depth - 1, -Infinity, Infinity, !isMaximizing);
      this.restoreState(snap);
      if (isMaximizing ? score > bestScore : score < bestScore) {
        bestScore = score;
        bestMove = m;
      }
    }
    return bestMove;
  }

  minimax(depth, alpha, beta, isMaximizing) {
    const moves = this.getAllLegalMoves();
    if (moves.length === 0) {
      if (this.isInCheck(this.turn)) {
        return this.turn === 'w' ? -99999 - depth : 99999 + depth;
      }
      return 0; // stalemate
    }
    if (depth === 0) return this.evaluate();

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const m of moves) {
        const snap = this.cloneState();
        this.applyMoveRaw(m, 'q');
        const val = this.minimax(depth - 1, alpha, beta, false);
        this.restoreState(snap);
        if (val > maxEval) maxEval = val;
        if (val > alpha) alpha = val;
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const m of moves) {
        const snap = this.cloneState();
        this.applyMoveRaw(m, 'q');
        const val = this.minimax(depth - 1, alpha, beta, true);
        this.restoreState(snap);
        if (val < minEval) minEval = val;
        if (val < beta) beta = val;
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }
}
