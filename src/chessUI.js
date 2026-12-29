import { ChessGame, PIECE_UNICODE } from './chessEngine.js';
import { sound } from './audio.js';

export function createChessController({ onMoveCallback, onCloseCallback }) {
  const game = new ChessGame();
  const modal = document.getElementById('chess-modal');
  const boardEl = document.getElementById('chess-board');
  const statusEl = document.getElementById('chess-status');
  const capWhiteEl = document.getElementById('chess-cap-w');
  const capBlackEl = document.getElementById('chess-cap-b');
  const promoBar = document.getElementById('chess-promo-bar');
  const newBtn = document.getElementById('chess-new-btn');
  const undoBtn = document.getElementById('chess-undo-btn');
  const closeBtn = document.getElementById('chess-close-btn');

  let selected = null; // { r, c }
  let legalMoves = [];
  let aiThinking = false;
  let pendingPromo = null;

  function isOpen() {
    return !modal.classList.contains('hidden');
  }

  function open() {
    modal.classList.remove('hidden');
    render();
  }

  function close() {
    modal.classList.add('hidden');
    selected = null;
    legalMoves = [];
    pendingPromo = null;
    promoBar.classList.add('hidden');
    onCloseCallback?.();
  }

  function updateStatus() {
    const st = game.getStatus();
    if (st.over) {
      if (st.result === 'checkmate_white') statusEl.textContent = 'Checkmate! You win! 🎉';
      else if (st.result === 'checkmate_black') statusEl.textContent = 'Checkmate! Computer wins.';
      else statusEl.textContent = 'Stalemate — Draw!';
    } else if (aiThinking) {
      statusEl.textContent = 'Computer is thinking...';
    } else if (game.turn === 'w') {
      statusEl.textContent = st.inCheck ? 'Your turn (White) — CHECK!' : 'Your turn (White)';
    } else {
      statusEl.textContent = 'Computer’s turn (Black)';
    }
    capWhiteEl.textContent = game.captured.w.map((p) => PIECE_UNICODE[p]).join(' ');
    capBlackEl.textContent = game.captured.b.map((p) => PIECE_UNICODE[p]).join(' ');
  }

  function triggerAI() {
    const st = game.getStatus();
    if (st.over || game.turn !== 'b') return;
    aiThinking = true;
    updateStatus();
    setTimeout(() => {
      const m = game.getBestAIMove(2);
      if (m) {
        game.makeMove(m, 'q');
        sound.playStep(false);
        onMoveCallback?.();
      }
      aiThinking = false;
      render();
    }, 260);
  }

  function executePlayerMove(move, promoType = 'q') {
    game.makeMove(move, promoType);
    selected = null;
    legalMoves = [];
    pendingPromo = null;
    promoBar.classList.add('hidden');
    sound.playChime();
    onMoveCallback?.();
    render();
    triggerAI();
  }

  function handleSquareClick(r, c) {
    if (aiThinking || pendingPromo) return;
    const st = game.getStatus();
    if (st.over || game.turn !== 'w') return;

    const matching = legalMoves.find((m) => m.toR === r && m.toC === c);
    if (matching) {
      if (matching.promo) {
        pendingPromo = matching;
        promoBar.classList.remove('hidden');
        return;
      }
      executePlayerMove(matching);
      return;
    }

    const piece = game.board[r][c];
    if (piece && piece[0] === 'w') {
      selected = { r, c };
      legalMoves = game.getLegalMoves(r, c);
    } else {
      selected = null;
      legalMoves = [];
    }
    render();
  }

  function render() {
    boardEl.innerHTML = '';
    const st = game.getStatus();
    const checkKing = st.inCheck ? game.findKing(game.turn) : null;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = document.createElement('button');
        sq.type = 'button';
        const isLight = (r + c) % 2 === 0;
        sq.className = `chess-sq ${isLight ? 'light' : 'dark'}`;

        if (selected && selected.r === r && selected.c === c) {
          sq.classList.add('selected');
        }
        if (
          game.lastMove &&
          ((game.lastMove.fromR === r && game.lastMove.fromC === c) ||
            (game.lastMove.toR === r && game.lastMove.toC === c))
        ) {
          sq.classList.add('last-move');
        }
        if (checkKing && checkKing.r === r && checkKing.c === c) {
          sq.classList.add('in-check');
        }

        const isTarget = legalMoves.some((m) => m.toR === r && m.toC === c);
        if (isTarget) {
          sq.classList.add(game.board[r][c] ? 'capture-target' : 'move-target');
        }

        const piece = game.board[r][c];
        if (piece) {
          const span = document.createElement('span');
          span.className = `chess-piece ${piece[0] === 'w' ? 'white-p' : 'black-p'}`;
          span.textContent = PIECE_UNICODE[piece];
          sq.appendChild(span);
        }

        sq.addEventListener('click', () => handleSquareClick(r, c));
        boardEl.appendChild(sq);
      }
    }
    updateStatus();
  }

  promoBar.querySelectorAll('button[data-promo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (pendingPromo) executePlayerMove(pendingPromo, btn.dataset.promo);
    });
  });

  newBtn.addEventListener('click', () => {
    game.reset();
    selected = null;
    legalMoves = [];
    aiThinking = false;
    pendingPromo = null;
    promoBar.classList.add('hidden');
    render();
  });

  undoBtn.addEventListener('click', () => {
    if (aiThinking || game.history.length === 0) return;
    game.undo(game.turn === 'w' && game.history.length >= 2 ? 2 : 1);
    selected = null;
    legalMoves = [];
    render();
  });

  closeBtn.addEventListener('click', close);

  return { open, close, isOpen };
}
