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
  state: null,
  allLegal: [],          // легальные ходы текущей стороны
  selected: null,        // {r, c}
  legalForSelected: [],
  gameOver: false,
  historyStack: [],      // [{ state, san, move }]
  moveLog: [],           // SAN-нотация
  pendingPromotion: null,
};

/* ---------- Утилиты ---------- */
export const inB     = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
export const colorOf = p => (p === p.toUpperCase() ? 'w' : 'b');
export const sqName  = (r, c) => FILES[c] + (8 - r);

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
