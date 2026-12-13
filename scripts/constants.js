/* ---------- Константы ---------- */
export const FILES = 'abcdefgh';

export const KNIGHT_DIRS = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];
export const KING_DIRS   = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
export const ROOK_DIRS   = [[-1,0],[1,0],[0,-1],[0,1]];
export const BISHOP_DIRS = [[-1,-1],[-1,1],[1,-1],[1,1]];
export const QUEEN_DIRS  = ROOK_DIRS.concat(BISHOP_DIRS);

export const START = [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
];

// Теперь словарь расширяется динамически при команде "новая фигура <буква>"
export const PIECE_RULE_KEY = {
  k: 'king',
  q: 'queen',
  r: 'rook',
  b: 'bishop',
  n: 'knight',
};

/* ---------- Общее изменяемое состояние ---------- */
export const game = {
  settings: null,
  runtime: null,         // Скомпилированная VM скрипта ({ runEvent, customCSS })
  state: null,
  allLegal: [],
  selected: null,
  legalForSelected: [],
  gameOver: false,
  historyStack: [],
  moveLog: [],
  pendingPromotion: null,
};

/* ---------- Утилиты ---------- */
export const inB     = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
export const sqName  = (r, c) => FILES[c] + (8 - r);
export const parseSq = sq => {
  if (!sq || sq.length !== 2) return null;
  const c = FILES.indexOf(sq[0].toLowerCase());
  const r = 8 - parseInt(sq[1], 10);
  return inB(r, c) ? { r, c } : null;
};

export async function copyTextWithFeedback(btn, text) {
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
