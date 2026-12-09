import { FILES, sqName } from './constants.js';
import { applyMove, generateLegalMoves, isKingInCheck } from './engine.js';

/* ---------- SAN-нотация ---------- */
export function toSAN(st, move, legalMoves) {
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

/* ---------- FEN-нотация ---------- */
export function toFEN(st) {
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

  const turn = st.turn;

  let castling = '';
  if (st.castling.wK) castling += 'K';
  if (st.castling.wQ) castling += 'Q';
  if (st.castling.bK) castling += 'k';
  if (st.castling.bQ) castling += 'q';
  if (!castling) castling = '-';

  const ep = st.ep ? sqName(st.ep.r, st.ep.c) : '-';

  return `${placement} ${turn} ${castling} ${ep} ${st.halfmove} ${st.fullmove}`;
}
