import { game, colorOf, copyTextWithFeedback } from './constants.js';
import {
  createInitialState,
  applyMove,
  generateLegalMoves,
  findKing,
  isKingInCheck,
} from './engine.js';
import { toSAN, toFEN } from './notation.js';
import { DEFAULT_SETTINGS, loadSettings } from './interpreter.js';

/* ---------- DOM-элементы ---------- */
const boardEl  = document.getElementById('board');
const statusEl = document.getElementById('status');
const movesEl  = document.getElementById('moves');
const promoEl  = document.getElementById('promo');
const fenEl    = document.getElementById('fen');

/* ---------- Отрисовка ---------- */

function applySettings() {
  const s = document.documentElement.style;
  const cfg = game.settings;
  s.setProperty('--sq-light', cfg.board?.lightColor || '#eddfc4');
  s.setProperty('--sq-dark', cfg.board?.darkColor || '#ab7c56');
  s.setProperty('--hl-last', cfg.board?.lastMoveColor || 'rgba(255, 214, 74, 0.34)');
  s.setProperty('--hl-check', cfg.board?.checkColor || 'rgba(255, 64, 64, 0.48)');
  s.setProperty('--hl-select', cfg.board?.selectColor || 'rgba(84, 200, 122, 0.42)');
  s.setProperty('--piece-white', cfg.piece?.whiteColor || '#fdfdfd');
  s.setProperty('--piece-black', cfg.piece?.blackColor || '#2c2c2c');
}


function applyRuntimeCSS(cssLines) {
  let el = document.getElementById('custom-css');
  if (!el) {
    el = document.createElement('style');
    el.id = 'custom-css';
    document.head.appendChild(el);
  }
  el.textContent = (cssLines || []).join('\n');
}

function render() {
  const { state, historyStack, selected, legalForSelected, settings } = game;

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
        const type = p.toLowerCase();
        const configuredGlyph = settings.glyph?.[cName]?.[type];
        el.textContent = configuredGlyph == null || configuredGlyph === ''
          ? DEFAULT_SETTINGS.glyph[cName][type]
          : String(configuredGlyph);
        sq.appendChild(el);
      }

      boardEl.appendChild(sq);
    }
  }
}

function updateStatus() {
  const { state, allLegal } = game;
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
  for (let i = 0; i < game.moveLog.length; i += 2) {
    const li = document.createElement('li');
    li.innerHTML =
      `<span class="num">${i / 2 + 1}.</span>` +
      `<span class="w">${game.moveLog[i] || ''}</span>` +
      `<span class="b">${game.moveLog[i + 1] || ''}</span>`;
    movesEl.appendChild(li);
  }
  movesEl.scrollTop = movesEl.scrollHeight;
}

function renderFen() {
  fenEl.textContent = toFEN(game.state);
}
function cloneStateSnapshot(state) {
  return {
    ...state,
    board: state.board.map(row => [...row]),
    castling: state.castling ? { ...state.castling } : undefined,
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    vars: state.vars ? JSON.parse(JSON.stringify(state.vars)) : {},
  };
}
/* ---------- Управление ходами ---------- */
function computeLegal() {
  game.allLegal = generateLegalMoves(game.state);
  game.gameOver = game.allLegal.length === 0;
}

function doMove(move) {
  const san = toSAN(game.state, move, game.allLegal);

  // Сохраняем глубокий снимок доски И переменных скрипта (state.vars)
  game.historyStack.push({
    state: cloneStateSnapshot(game.state),
    san,
    move,
  });
  game.moveLog.push(san);

  game.state = applyMove(game.state, move);

  // Событие "после хода" может менять очередь хода, доску или vars
  if (game.runtime) {
    game.runtime.runEvent('после хода', game.state, { move });
  }

  game.selected = null;
  game.legalForSelected = [];

  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
}
function cancelDrag() {
  if (!dragCandidate) return;
  if (dragEl) {
    dragEl.remove();
    dragEl = null;
  }
  isDragging = false;
  dragCandidate = null;
  render();
}
window.addEventListener('pointercancel', cancelDrag);
window.addEventListener('blur', cancelDrag);
// Браузер может вернуть вкладку из back-forward cache вместе со старым DOM.
// Пересобираем доску при таком возврате, чтобы не оставить inline opacity от drag.
window.addEventListener('pageshow', event => {
  if (event.persisted) newGame();
});
// Настройки можно сохранить в соседней вкладке редактора. Обновляем игру
// сразу после записи, чтобы она не продолжала использовать старый DOM/стили.
window.addEventListener('storage', event => {
  if (event.key === 'chess_script_v1') newGame();
});


function handleSquare(r, c) {
  if (game.gameOver || game.pendingPromotion) return;

  if (game.selected) {
    const targets = game.legalForSelected.filter(m => m.to.r === r && m.to.c === c);
    if (targets.length) {
      if (targets.length > 1) showPromotion(targets);
      else doMove(targets[0]);
      return;
    }
  }

  const p = game.state.board[r][c];

  if (p && colorOf(p) === game.state.turn) {
    if (game.selected && game.selected.r === r && game.selected.c === c) {
      game.selected = null;
      game.legalForSelected = [];
    } else {
      game.selected = { r, c };
      game.legalForSelected = game.allLegal.filter(m => m.from.r === r && m.from.c === c);
    }
  } else {
    game.selected = null;
    game.legalForSelected = [];
  }

  render();
}

/* ---------- Превращение пешки ---------- */
function showPromotion(moves) {
  game.pendingPromotion = moves;
  const color = colorOf(moves[0].piece);
  const { glyph, piece } = game.settings;

  promoEl.querySelectorAll('button').forEach(btn => {
    btn.textContent = glyph[color][btn.dataset.promo];
    btn.style.color = color === 'w' ? piece.whiteColor : piece.blackColor;

    btn.style.textShadow = color === 'w'
      ? '-1px -1px 0 #333, 1px -1px 0 #333, -1px 1px 0 #333, 1px 1px 0 #333'
      : 'none';
  });
  promoEl.classList.remove('hidden');
}

promoEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-promo]');
  if (!btn || !game.pendingPromotion) return;

  const move = game.pendingPromotion.find(m => m.promo === btn.dataset.promo);
  game.pendingPromotion = null;
  promoEl.classList.add('hidden');

  if (move) doMove(move);
  else render();
});

/* ---------- Перетаскивание (Drag & Drop) ---------- */
let dragCandidate = null;
let dragEl = null;
let isDragging = false;
let suppressClick = false;

boardEl.addEventListener('pointerdown', e => {
  if (e.button !== 0 || game.gameOver || game.pendingPromotion) return;

  const sq = e.target.closest('.square');
  if (!sq) return;

  const r = +sq.dataset.r;
  const c = +sq.dataset.c;
  const p = game.state.board[r][c];

  if (!p || colorOf(p) !== game.state.turn) return;

  dragCandidate = { r, c, x: e.clientX, y: e.clientY };
});

window.addEventListener('pointermove', e => {
  if (!dragCandidate) return;

  if (!isDragging) {
    if (Math.hypot(e.clientX - dragCandidate.x, e.clientY - dragCandidate.y) < 6) return;

    isDragging = true;
    game.selected = { r: dragCandidate.r, c: dragCandidate.c };
    game.legalForSelected = game.allLegal.filter(
      m => m.from.r === game.selected.r && m.from.c === game.selected.c
    );
    render();

    const sqEl = boardEl.querySelector(
      `[data-r="${game.selected.r}"][data-c="${game.selected.c}"]`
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
      const targets = game.legalForSelected.filter(m => m.to.r === r && m.to.c === c);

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

/* ---------- Клик по доске ---------- */
boardEl.addEventListener('click', e => {
  if (suppressClick) { suppressClick = false; return; }

  const sq = e.target.closest('.square');
  if (!sq) return;

  handleSquare(+sq.dataset.r, +sq.dataset.c);
});

/* ---------- Кнопки управления ---------- */
document.getElementById('undoBtn').addEventListener('click', () => {
  if (!game.historyStack.length) return;

  const last = game.historyStack.pop();
  // Восстанавливаем доску, очередь хода и переменные скрипта (vars) на момент до хода
  game.state = last.state;
  game.moveLog.pop();

  game.selected = null;
  game.legalForSelected = [];
  game.pendingPromotion = null;
  promoEl.classList.add('hidden');

  if (game.runtime) {
    game.runtime.runEvent('отмена хода', game.state, { move: last.move });
  }

  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
});

document.getElementById('resetBtn').addEventListener('click', newGame);

document.getElementById('copyBtn').addEventListener('click', () => {
  const btn = document.getElementById('copyBtn');

  if (!game.moveLog.length) {
    const original = btn.textContent;
    btn.textContent = 'Ходов нет';
    setTimeout(() => { btn.textContent = original; }, 1200);
    return;
  }

  const parts = [];
  for (let i = 0; i < game.moveLog.length; i += 2) {
    const num = i / 2 + 1;
    const w = game.moveLog[i];
    const b = game.moveLog[i + 1];
    parts.push(b ? `${num}. ${w} ${b}` : `${num}. ${w}`);
  }
  
  copyTextWithFeedback(btn, parts.join(' '));
});

document.getElementById('copyFenBtn').addEventListener('click', () => {
  const btn = document.getElementById('copyFenBtn');
  copyTextWithFeedback(btn, toFEN(game.state));
});

/* ---------- Старт игры ---------- */
function newGame() {
  // 1. Заново загружаем и компилируем скрипт, чтобы сбросить мутированные настройки/правила
  const { settings, errors, runtime } = loadSettings();
  game.settings = settings;
  game.runtime = runtime;

  if (errors && errors.length) {
    console.warn('Ошибки в скрипте правил:', errors);
  }

  applyRuntimeCSS(runtime.customCSS);
  applySettings();

  // 2. Создаём начальное состояние и копируем в него глобальные переменные из скрипта
  game.state = createInitialState();
  game.state.vars = JSON.parse(JSON.stringify(settings.global || {}));

  game.historyStack = [];
  game.moveLog = [];
  game.selected = null;
  game.legalForSelected = [];
  game.pendingPromotion = null;
  promoEl.classList.add('hidden');

  // 3. Вызываем стартовое событие (если определено в скрипте: "событие старт ... конец")
  if (game.runtime) {
    game.runtime.runEvent('старт', game.state, {});
  }

  computeLegal();
  render();
  updateStatus();
  renderMoves();
  renderFen();
}
// ---------- Инициализация ----------
const { settings, errors, runtime } = loadSettings();
game.settings = settings;
game.runtime = runtime;            // <-- теперь runtime доступен движку
applyRuntimeCSS(runtime.customCSS);
applySettings();
newGame();
