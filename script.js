/* =========================================================
   Шахматы — игровая логика и интерфейс
   ========================================================= */

/* ---------- Константы ---------- */
let SETTINGS = null;
const FILES = 'abcdefgh';

let KNIGHT_DIRS = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
let KING_DIRS   = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
let ROOK_DIRS   = [[-1,0],[1,0],[0,-1],[0,1]];
let BISHOP_DIRS = [[-1,-1],[-1,1],[1,-1],[1,1]];
let QUEEN_DIRS  = ROOK_DIRS.concat(BISHOP_DIRS);

const START = [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
];

/* ---------- Утилиты ---------- */
const inB     = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
const sqName  = (r, c) => FILES[c] + (8 - r);
async function copyTextWithFeedback(btn, text) {
  const original = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Скопировано!';
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      btn.textContent = 'Скопировано!';
    } catch {
      btn.textContent = 'Ошибка';
    }
    ta.remove();
  }
  setTimeout(() => { btn.textContent = original; }, 1400);
}

/* ---------- Состояние ---------- */
function createInitialState() {
  return {
    board: SETTINGS.start.chessmap.map(row => row.split('').map(ch => (ch === '.' ? null : ch))),
    turn: SETTINGS.start.turn,
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    ep: null,          // поле для взятия на проходе {r, c}
    halfmove: 0,
    fullmove: 1,
  };
}

let state;
let allLegal = [];        // легальные ходы текущей стороны
let selected = null;      // {r, c}
let legalForSelected = [];
let gameOver = false;

let historyStack = [];    // [{ state, san, move }]
let moveLog = [];         // SAN-нотация

let pendingPromotion = null;

/* =========================================================
   Генерация ходов
   ========================================================= */
const PIECE_RULE_KEY = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
};

function pseudoMoves(st, r, c) {
  const board = st.board;
  const piece = board[r][c];
  const color = colorOf(piece);
  const type  = piece.toLowerCase();
  const moves = [];

  const add = (tr, tc, extra) => {
    moves.push(Object.assign({
      from: { r, c },
      to: { r: tr, c: tc },
      piece,
      captured: board[tr][tc],
    }, extra || {}));
  };

  const slide = dirs => {
    for (const [dr, dc] of dirs) {
      let tr = r + dr, tc = c + dc;
      while (inB(tr, tc)) {
        const t = board[tr][tc];
        if (!t) {
          add(tr, tc);
        } else {
          if (colorOf(t) !== color) add(tr, tc);
          break;
        }
        tr += dr; tc += dc;
      }
    }
  };

  const step = dirs => {
    for (const [dr, dc] of dirs) {
      const tr = r + dr, tc = c + dc;
      if (!inB(tr, tc)) continue;
      const t = board[tr][tc];
      if (t && colorOf(t) === color) continue;
      add(tr, tc);
    }
  };

  if (type === 'p') {
    const dir      = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;
    const one = r + dir;

    // ход вперёд
    if (inB(one, c) && !board[one][c]) {
      if (one === promoRow) {
        for (const p of ['q', 'r', 'b', 'n']) add(one, c, { promo: p });
      } else {
        add(one, c);
        const two = r + 2 * dir;
        if (r === startRow && !board[two][c]) {
          add(two, c, { double: true });
        }
      }
    }

    // взятия
    for (const dc of [-1, 1]) {
      const tc = c + dc;
      if (!inB(one, tc)) continue;
      const t = board[one][tc];
      if (t && colorOf(t) !== color) {
        if (one === promoRow) {
          for (const p of ['q', 'r', 'b', 'n']) add(one, tc, { promo: p });
        } else {
          add(one, tc);
        }
      } else if (!t && st.ep && st.ep.r === one && st.ep.c === tc) {
        add(one, tc, { ep: true, captured: color === 'w' ? 'p' : 'P' });
      }
    }
    return moves;
  }

  generateByRule(board, r, c, color, SETTINGS.piece[PIECE_RULE_KEY[type]], (tr, tc) => add(tr, tc));
  

  if (type === 'k') { //ыыы

    const row = color === 'w' ? 7 : 0;
    const enemyIsWhite = color === 'b';

    if (r === row && c === 4) {
      // короткая рокировка
      if (st.castling[color + 'K'] &&
          !board[row][5] && !board[row][6] &&
          board[row][7] === (color === 'w' ? 'R' : 'r') &&
          !isAttacked(board, row, 4, enemyIsWhite) &&
          !isAttacked(board, row, 5, enemyIsWhite) &&
          !isAttacked(board, row, 6, enemyIsWhite)) {
        add(row, 6, { castle: 'K' });
      }
      // длинная рокировка
      if (st.castling[color + 'Q'] &&
          !board[row][1] && !board[row][2] && !board[row][3] &&
          board[row][0] === (color === 'w' ? 'R' : 'r') &&
          !isAttacked(board, row, 4, enemyIsWhite) &&
          !isAttacked(board, row, 3, enemyIsWhite) &&
          !isAttacked(board, row, 2, enemyIsWhite)) {
        add(row, 2, { castle: 'Q' });
      }
    }
    return moves;
  }

  return moves;
}

/* Атаковано ли поле (r,c) фигурами цвета byWhite (true = белыми) */
/* Атаковано ли поле (r, c) фигурами цвета byWhite (true = белыми) */
function isAttacked(board, r, c, byWhite) {
  const M = SETTINGS.movement;

  // 1. Проверка атаки пешками
  if (M.p) {
    const pawn = byWhite ? 'P' : 'p';
    const pr = r + (byWhite ? 1 : -1);
    for (const dc of [-1, 1]) {
      const cc = c + dc;
      if (inB(pr, cc) && board[pr][cc] === pawn) return true;
    }
  }

  // 2. Проверка атаки остальными фигурами по их кастомным правилам
  for (const [type, key] of Object.entries(PIECE_RULE_KEY)) {
    if (!M[type]) continue; // если фигуре запрещено ходить в настройках

    const rule = SETTINGS.piece[key];
    if (!rule || !Array.isArray(rule.dirs)) continue;

    const targetPiece = byWhite ? type.toUpperCase() : type;
    const maxSteps = rule.typeOfMove === 'slide' ? 8 : 1;

    for (const [dr, dc] of rule.dirs) {
      // Идём в обратном направлении (-dr, -dc), чтобы найти фигуру, бьющую клетку (r, c)
      let rr = r - dr;
      let cc = c - dc;
      let steps = 0;

      while (inB(rr, cc) && steps < maxSteps) {
        const p = board[rr][cc];
        if (p) {
          if (p === targetPiece) return true;
          break; // путь перекрыт другой фигурой
        }
        rr -= dr;
        cc -= dc;
        steps++;
      }
    }
  }

  return false;
}


function findKing(board, color) {
  const k = color === 'w' ? 'K' : 'k';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === k) return { r, c };
    }
  }
  return null;
}

function isKingInCheck(st, color) {
  const k = findKing(st.board, color);
  return k ? isAttacked(st.board, k.r, k.c, color === 'b') : false;
}

/* ---------- Применение хода ---------- */
function applyMove(st, move) {
  const board = st.board.map(row => row.slice());
  const color = colorOf(move.piece);

  board[move.from.r][move.from.c] = null;
  const placed = move.promo
    ? (color === 'w' ? move.promo.toUpperCase() : move.promo)
    : move.piece;
  board[move.to.r][move.to.c] = placed;

  if (move.ep) board[move.from.r][move.to.c] = null;

  if (move.castle) {
    const row = move.from.r;
    if (move.castle === 'K') {
      board[row][5] = board[row][7];
      board[row][7] = null;
    } else {
      board[row][3] = board[row][0];
      board[row][0] = null;
    }
  }

  const castling = Object.assign({}, st.castling);
  if (move.piece.toLowerCase() === 'k') {
    castling[color + 'K'] = false;
    castling[color + 'Q'] = false;
  }
  const corners = [[7, 0, 'wQ'], [7, 7, 'wK'], [0, 0, 'bQ'], [0, 7, 'bK']];
  for (const [r0, c0, key] of corners) {
    if ((move.from.r === r0 && move.from.c === c0) ||
        (move.to.r === r0 && move.to.c === c0)) {
      castling[key] = false;
    }
  }

  let ep = null;
  if (move.piece.toLowerCase() === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
    ep = { r: (move.from.r + move.to.r) / 2, c: move.from.c };
  }

  return {
    board,
    turn: color === 'w' ? 'b' : 'w',
    castling,
    ep,
    halfmove: (move.piece.toLowerCase() === 'p' || move.captured) ? 0 : st.halfmove + 1,
    fullmove: color === 'b' ? st.fullmove + 1 : st.fullmove,
  };
}

/* ---------- Легальные ходы ---------- */
function generateLegalMoves(st) {
  const color = st.turn;
  const result = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = st.board[r][c];
      if (!p || colorOf(p) !== color) continue;
      if (!SETTINGS.movement[p.toLowerCase()]) continue;   // <-- NEW

      for (const m of pseudoMoves(st, r, c)) {
        const next = applyMove(st, m);
        const k = findKing(next.board, color);
        if (!k || !isAttacked(next.board, k.r, k.c, color === 'b')) {
          result.push(m);
        }
      }
    }
  }
  return result;
}

/* ---------- SAN-нотация ---------- */
function toSAN(st, move, legalMoves) {
  let san = '';

  if (move.castle) {
    san = move.castle === 'K' ? 'O-O' : 'O-O-O';
  } else if (move.piece.toLowerCase() === 'p') {
    if (move.captured) san += FILES[move.from.c] + 'x';
    san += sqName(move.to.r, move.to.c);
    if (move.promo) san += '=' + move.promo.toUpperCase();
  } else {
    san += move.piece.toUpperCase();

    const rivals = legalMoves.filter(m =>
      m !== move &&
      m.piece === move.piece &&
      m.to.r === move.to.r &&
      m.to.c === move.to.c
    );

    if (rivals.length) {
      const sameFile = rivals.some(m => m.from.c === move.from.c);
      const sameRank = rivals.some(m => m.from.r === move.from.r);
      if (!sameFile)      san += FILES[move.from.c];
      else if (!sameRank) san += String(8 - move.from.r);
      else                san += sqName(move.from.r, move.from.c);
    }

    if (move.captured) san += 'x';
    san += sqName(move.to.r, move.to.c);
  }

  const next = applyMove(st, move);
  const nextLegal = generateLegalMoves(next);
  if (isKingInCheck(next, next.turn)) {
    san += nextLegal.length ? '+' : '#';
  }

  return san;
}
/* FEN нотация */
function toFEN(st) {
  // 1. Расположение фигур (с 8-й горизонтали по 1-ю)
  const rows = [];
  for (let r = 0; r < 8; r++) {
    let rowStr = '';
    let empty = 0;
    for (let c = 0; c < 8; c++) {
      const p = st.board[r][c];
      if (!p) {
        empty++;
      } else {
        if (empty > 0) {
          rowStr += empty;
          empty = 0;
        }
        rowStr += p;
      }
    }
    if (empty > 0) rowStr += empty;
    rows.push(rowStr);
  }
  const placement = rows.join('/');

  // 2. Очередь хода ('w' или 'b')
  const turn = st.turn;

  // 3. Права на рокировку (строго в порядке KQkq или '-')
  let castling = '';
  if (st.castling.wK) castling += 'K';
  if (st.castling.wQ) castling += 'Q';
  if (st.castling.bK) castling += 'k';
  if (st.castling.bQ) castling += 'q';
  if (!castling) castling = '-';

  // 4. Битое поле (взятие на проходе)
  const ep = st.ep ? sqName(st.ep.r, st.ep.c) : '-';

  // 5–6. Счётчик полуходов (правило 50 ходов) и номер полного хода
  return `${placement} ${turn} ${castling} ${ep} ${st.halfmove} ${st.fullmove}`;
}


/* =========================================================
   Интерфейс
   ========================================================= */
const boardEl  = document.getElementById('board');
const statusEl = document.getElementById('status');
const movesEl  = document.getElementById('moves');
const promoEl  = document.getElementById('promo');
const fenEl    = document.getElementById('fen');
function render() {
  const last = historyStack.length
    ? historyStack[historyStack.length - 1].move
    : null;

  const checkKing = isKingInCheck(state, state.turn)
    ? findKing(state.board, state.turn)
    : null;

  boardEl.innerHTML = '';

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const sq = document.createElement('div');
      sq.className = 'square ' + ((r + c) % 2 ? 'dark' : 'light');
      sq.dataset.r = r;
      sq.dataset.c = c;

      if (last &&
          ((last.from.r === r && last.from.c === c) ||
           (last.to.r === r && last.to.c === c))) {
        sq.classList.add('last-move');
      }

      if (selected && selected.r === r && selected.c === c) {
        sq.classList.add('selected');
      }

      if (checkKing && checkKing.r === r && checkKing.c === c) {
        sq.classList.add('check');
      }

      const target = legalForSelected.find(m => m.to.r === r && m.to.c === c);
      if (target) sq.classList.add(target.captured ? 'capture' : 'move');

      const p = state.board[r][c];
      if (p) {
        const el = document.createElement('span');
        const cName = colorOf(p);
        el.className = 'piece ' + (cName === 'w' ? 'white' : 'black');
        el.textContent = SETTINGS.glyph[cName][p.toLowerCase()];
        sq.appendChild(el);
      }


      boardEl.appendChild(sq);
    }
  }
}
function applySettings() {
  const s = document.documentElement.style;
  s.setProperty('--sq-light',      SETTINGS.board.lightColor);
  s.setProperty('--sq-dark',       SETTINGS.board.darkColor);
  s.setProperty('--hl-last',       SETTINGS.board.lastMoveColor);
  s.setProperty('--hl-check',      SETTINGS.board.checkColor);
  s.setProperty('--hl-select',     SETTINGS.board.selectColor);
  s.setProperty('--piece-white',   SETTINGS.piece.whiteColor);
  s.setProperty('--piece-black',   SETTINGS.piece.blackColor);
  if (Array.isArray(SETTINGS.piece?.king?.dirs)) {
    KING_DIRS = SETTINGS.piece.king.dirs;
  }
}
function generateByRule(board, r, c, color, rule, onMove) {
  if (!rule || !rule.dirs) return;
  const maxSteps = rule.typeOfMove === 'slide' ? 8 : 1;

  for (const [dr, dc] of rule.dirs) {
    let tr = r + dr, tc = c + dc;
    let steps = 0;

    while (inB(tr, tc) && steps < maxSteps) {
      const t = board[tr][tc];
      if (!t) {
        onMove(tr, tc);
      } else {
        if (colorOf(t) !== color) onMove(tr, tc);
        break;
      }
      tr += dr;
      tc += dc;
      steps++;
    }
  }
}

function updateStatus() {
  const inCheck = isKingInCheck(state, state.turn);

  if (allLegal.length === 0) {
    if (inCheck) {
      statusEl.textContent = state.turn === 'w'
        ? 'Мат! Победа чёрных'
        : 'Мат! Победа белых';
    } else {
      statusEl.textContent = 'Пат — ничья';
    }
    statusEl.className = 'status over';
    return;
  }

  statusEl.textContent =
    (state.turn === 'w' ? 'Ход белых' : 'Ход чёрных') +
    (inCheck ? ' — шах!' : '');
  statusEl.className = 'status' + (inCheck ? ' check' : '');
}

function renderMoves() {
  movesEl.innerHTML = '';
  for (let i = 0; i < moveLog.length; i += 2) {
    const li = document.createElement('li');
    li.innerHTML =
      `<span class="num">${i / 2 + 1}.</span>` +
      `<span class="w">${moveLog[i] || ''}</span>` +
      `<span class="b">${moveLog[i + 1] || ''}</span>`;
    movesEl.appendChild(li);
  }
  movesEl.scrollTop = movesEl.scrollHeight;
}
function renderFen() {
  fenEl.textContent = toFEN(state);
}
function computeLegal() {
  allLegal = generateLegalMoves(state);
  gameOver = allLegal.length === 0;
}

/* ---------- Ход ---------- */
function doMove(move) {
  const san = toSAN(state, move, allLegal);
  
  historyStack.push({ state, san, move });
  moveLog.push(san);

  state = applyMove(state, move);
  selected = null;
  legalForSelected = [];

  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
}

/* ---------- Клик по полю ---------- */
function handleSquare(r, c) {
  if (gameOver || pendingPromotion) return;

  if (selected) {
    const targets = legalForSelected.filter(m => m.to.r === r && m.to.c === c);
    if (targets.length) {
      if (targets.length > 1) showPromotion(targets);
      else doMove(targets[0]);
      return;
    }
  }

  const p = state.board[r][c];

  if (p && colorOf(p) === state.turn) {
    if (selected && selected.r === r && selected.c === c) {
      selected = null;
      legalForSelected = [];
    } else {
      selected = { r, c };
      legalForSelected = allLegal.filter(m => m.from.r === r && m.from.c === c);
    }
  } else {
    selected = null;
    legalForSelected = [];
  }

  render();
}

/* ---------- Выбор фигуры при превращении ---------- */
function showPromotion(moves) {
  pendingPromotion = moves;
  const color = colorOf(moves[0].piece);
  promoEl.querySelectorAll('button').forEach(btn => {
    btn.textContent = SETTINGS.glyph[color][btn.dataset.promo];
    btn.style.color = color === 'w' ? SETTINGS.piece.whiteColor : SETTINGS.piece.blackColor;

    btn.style.textShadow = color === 'w'
      ? '-1px -1px 0 #333, 1px -1px 0 #333, -1px 1px 0 #333, 1px 1px 0 #333'
      : 'none';
  });
  promoEl.classList.remove('hidden');
}

promoEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-promo]');
  if (!btn || !pendingPromotion) return;

  const move = pendingPromotion.find(m => m.promo === btn.dataset.promo);
  pendingPromotion = null;
  promoEl.classList.add('hidden');

  if (move) doMove(move);
  else render();
});

/* ---------- Перетаскивание ---------- */
let dragCandidate = null;
let dragEl = null;
let isDragging = false;
let suppressClick = false;

boardEl.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  if (gameOver || pendingPromotion) return;

  const sq = e.target.closest('.square');
  if (!sq) return;

  const r = +sq.dataset.r;
  const c = +sq.dataset.c;
  const p = state.board[r][c];

  if (!p || colorOf(p) !== state.turn) return;

  dragCandidate = { r, c, x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', e => {
  if (!dragCandidate) return;

  if (!isDragging) {
    if (Math.hypot(e.clientX - dragCandidate.x, e.clientY - dragCandidate.y) < 6) return;

    isDragging = true;
    selected = { r: dragCandidate.r, c: dragCandidate.c };
    legalForSelected = allLegal.filter(
      m => m.from.r === selected.r && m.from.c === selected.c
    );
    render();

    const sqEl = boardEl.querySelector(
      `[data-r="${selected.r}"][data-c="${selected.c}"]`
    );
    const pieceEl = sqEl && sqEl.querySelector('.piece');
    if (pieceEl) {
      dragEl = pieceEl.cloneNode(true);
      dragEl.classList.add('dragging-piece');
      document.body.appendChild(dragEl);
      pieceEl.style.opacity = '0';
    }
  }

  if (dragEl) {
    dragEl.style.left = e.clientX + 'px';
    dragEl.style.top  = e.clientY + 'px';
  }
});

window.addEventListener('pointerup', e => {
  if (!dragCandidate) return;

  if (isDragging) {
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const sq = el && el.closest ? el.closest('.square') : null;

    if (dragEl) { dragEl.remove(); dragEl = null; }
    isDragging = false;

    if (sq) {
      const r = +sq.dataset.r;
      const c = +sq.dataset.c;
      const targets = legalForSelected.filter(m => m.to.r === r && m.to.c === c);

      if (targets.length) {
        dragCandidate = null;
        if (targets.length > 1) { render(); showPromotion(targets); return; }
        doMove(targets[0]);
        return;
      }
    }
    render();
  }

  dragCandidate = null;
});

/* ---------- Клик (выбор / ход) ---------- */
boardEl.addEventListener('click', e => {
  if (suppressClick) { suppressClick = false; return; }

  const sq = e.target.closest('.square');
  if (!sq) return;

  handleSquare(+sq.dataset.r, +sq.dataset.c);
});

/* ---------- Кнопки ---------- */
document.getElementById('undoBtn').addEventListener('click', () => {
  if (!historyStack.length) return;

  const last = historyStack.pop();
  state = last.state;
  moveLog.pop();

  selected = null;
  legalForSelected = [];
  pendingPromotion = null;
  promoEl.classList.add('hidden');

  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
});

document.getElementById('resetBtn').addEventListener('click', newGame);

/* ---------- Копирование SAN-нотации ---------- */
document.getElementById('copyBtn').addEventListener('click', async () => {
  const btn = document.getElementById('copyBtn');

  if (!moveLog.length) {
    const original = btn.textContent;
    btn.textContent = 'Ходов нет';
    setTimeout(() => { btn.textContent = original; }, 1200);
    return;
  }

  // Формат: "1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"
  const parts = [];
  for (let i = 0; i < moveLog.length; i += 2) {
    const num = i / 2 + 1;
    const w = moveLog[i];
    const b = moveLog[i + 1];
    parts.push(b ? `${num}. ${w} ${b}` : `${num}. ${w}`);
  }
  const text = parts.join(' ');
  const original = btn.textContent;

  try {
    await navigator.clipboard.writeText(text);
    btn.textContent = 'Скопировано!';
  } catch {
    // Fallback: http / старые браузеры без Clipboard API
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      btn.textContent = 'Скопировано!';
    } catch {
      btn.textContent = 'Ошибка';
    }
    ta.remove();
  }

  setTimeout(() => { btn.textContent = original; }, 1400);
});
/* ---------- Копирование FEN-нотации ---------- */
document.getElementById('copyFenBtn').addEventListener('click', () => {
  const btn = document.getElementById('copyFenBtn');
  copyTextWithFeedback(btn, toFEN(state));
});

/* ---------- Старт ---------- */
function newGame() {
  state = createInitialState();
  historyStack = [];
  moveLog = [];
  selected = null;
  legalForSelected = [];
  pendingPromotion = null;
  promoEl.classList.add('hidden');
  
  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
  
}

SETTINGS = loadSettings().settings;
applySettings();
newGame();

