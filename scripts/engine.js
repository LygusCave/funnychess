import { PIECE_RULE_KEY, game, inB, colorOf } from './constants.js';

/* ---------- Инициализация состояния ---------- */
export function createInitialState() {
  const { start } = game.settings;
  return {
    board: start.chessmap.map(row => row.split('').map(ch => (ch === '.' ? null : ch))),
    turn: start.turn,
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    ep: null,
    halfmove: 0,
    fullmove: 1,
    vars: {}, // Пользовательские переменные VM (сохраняются в истории ходов)
  };
}

/* ---------- Генерация ходов ---------- */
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

export function pseudoMoves(st, r, c) {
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

  if (type === 'p') {
    const dir      = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    const promoRow = color === 'w' ? 0 : 7;
    const one = r + dir;

    // Список фигур для превращения (базовые + кастомные с флагом promo: true)
    const promoList = game.settings.promotions || ['q', 'r', 'b', 'n'];

    if (inB(one, c) && !board[one][c]) {
      if (one === promoRow) {
        for (const p of promoList) add(one, c, { promo: p });
      } else {
        add(one, c);
        const two = r + 2 * dir;
        if (r === startRow && !board[two][c]) {
          add(two, c, { double: true });
        }
      }
    }

    for (const dc of [-1, 1]) {
      const tc = c + dc;
      if (!inB(one, tc)) continue;
      const t = board[one][tc];
      if (t && colorOf(t) !== color) {
        if (one === promoRow) {
          for (const p of promoList) add(one, tc, { promo: p });
        } else {
          add(one, tc);
        }
      } else if (!t && st.ep && st.ep.r === one && st.ep.c === tc) {
        add(one, tc, { ep: true, captured: color === 'w' ? 'p' : 'P' });
      }
    }
    return moves;
  }

  // Ищем правило сначала по ключу PIECE_RULE_KEY, затем напрямую по букве фигуры
  const ruleKey = PIECE_RULE_KEY[type] || type;
  generateByRule(board, r, c, color, game.settings.piece[ruleKey], (tr, tc) => add(tr, tc));

  if (type === 'k') {
    const row = color === 'w' ? 7 : 0;
    const enemyIsWhite = color === 'b';

    if (r === row && c === 4) {
      if (st.castling[color + 'K'] &&
          !board[row][5] && !board[row][6] &&
          board[row][7] === (color === 'w' ? 'R' : 'r') &&
          !isAttacked(board, row, 4, enemyIsWhite) &&
          !isAttacked(board, row, 5, enemyIsWhite) &&
          !isAttacked(board, row, 6, enemyIsWhite)) {
        add(row, 6, { castle: 'K' });
      }
      if (st.castling[color + 'Q'] &&
          !board[row][1] && !board[row][2] && !board[row][3] &&
          board[row][0] === (color === 'w' ? 'R' : 'r') &&
          !isAttacked(board, row, 4, enemyIsWhite) &&
          !isAttacked(board, row, 3, enemyIsWhite) &&
          !isAttacked(board, row, 2, enemyIsWhite)) {
        add(row, 2, { castle: 'Q' });
      }
    }
  }

  return moves;
}

/* Атаковано ли поле (r, c) фигурами цвета byWhite */
export function isAttacked(board, r, c, byWhite) {
  const M = game.settings.movement;

  if (M.p) {
    const pawn = byWhite ? 'P' : 'p';
    const pr = r + (byWhite ? 1 : -1);
    for (const dc of [-1, 1]) {
      const cc = c + dc;
      if (inB(pr, cc) && board[pr][cc] === pawn) return true;
    }
  }

  // Проверяем все фигуры, у которых разрешено движение (базовые + кастомные)
  for (const [type, canMove] of Object.entries(M)) {
    if (!canMove || type === 'p') continue;

    const ruleKey = PIECE_RULE_KEY[type] || type;
    const rule = game.settings.piece[ruleKey];
    if (!rule || !Array.isArray(rule.dirs)) continue;

    const targetPiece = byWhite ? type.toUpperCase() : type;
    const maxSteps = rule.typeOfMove === 'slide' ? 8 : 1;

    for (const [dr, dc] of rule.dirs) {
      let rr = r - dr;
      let cc = c - dc;
      let steps = 0;

      while (inB(rr, cc) && steps < maxSteps) {
        const p = board[rr][cc];
        if (p) {
          if (p === targetPiece) return true;
          break;
        }
        rr -= dr;
        cc -= dc;
        steps++;
      }
    }
  }

  return false;
}

export function findKing(board, color) {
  const k = color === 'w' ? 'K' : 'k';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === k) return { r, c };
    }
  }
  return null;
}

export function isKingInCheck(st, color) {
  const k = findKing(st.board, color);
  return k ? isAttacked(st.board, k.r, k.c, color === 'b') : false;
}

/* ---------- Применение хода ---------- */
export function applyMove(st, move) {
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
    vars: Object.assign({}, st.vars),
  };
}

/* ---------- Легальные ходы ---------- */
export function generateLegalMoves(st) {
  const color = st.turn;
  const result = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = st.board[r][c];
      if (!p || colorOf(p) !== color) continue;
      if (!game.settings.movement[p.toLowerCase()]) continue;

      for (const m of pseudoMoves(st, r, c)) {
        // Хук "перед ходом": скрипт может запретить ход (запретить_ход = да)
        if (game.runtime) {
          const ctx = { move: m, запретить_ход: false };
          game.runtime.runEvent('перед ходом', st, ctx);
          if (ctx.запретить_ход) continue;
        }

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
