/* =========================================================
   Расширенный интерпретатор правил шахмат.
   Возможности:
   - Настройки (цвета, символы, ходы фигур, старт)
   - Встроенные функции (rgba/rgb/hsl/hsla)
   - Переменные и выражения (арифметика, сравнения, логика)
   - Условия:  если <expr> ... иначе ... конец
   - Функции:  функция имя(п1, п2) ... вернуть ... конец
   - Метки:    метка имя / перейти имя
   - События:  событие перед ходом ... конец
   - Новые фигуры:  новая фигура x [= r]
   - Настройка фигуры:  фигура x ход = [...] / тип = slide / превращение = да
   - CSS:  стили ... конец
   - Изменение хода:  изменить ход на w
   ========================================================= */

import { PIECE_RULE_KEY } from './constants.js';

export const PIECE_WORDS = {
  'пешка': 'p',  'пешки': 'p', 'пешку': 'p',
  'конь': 'n',   'коня': 'n',  'коню': 'n',
  'слон': 'b',   'слона': 'b', 'слону': 'b',
  'ладья': 'r',  'ладьи': 'r', 'ладью': 'r',
  'ферзь': 'q',  'ферзя': 'q', 'ферзю': 'q',
  'король': 'k', 'короля': 'k', 'королю': 'k',
};

export const SETTING_KEYS = {
  'цвет доски светлый':   ['board', 'lightColor'],
  'цвет светлой клетки':  ['board', 'lightColor'],
  'цвет доски тёмный':    ['board', 'darkColor'],
  'цвет тёмной клетки':   ['board', 'darkColor'],
  'цвет выделения':       ['board', 'lastMoveColor'],
  'цвет шаха':            ['board', 'checkColor'],
  'цвет выбора':          ['board', 'selectColor'],
  'цвет белых':           ['piece', 'whiteColor'],
  'цвет белых фигур':     ['piece', 'whiteColor'],
  'цвет чёрных':          ['piece', 'blackColor'],
  'цвет чёрных фигур':    ['piece', 'blackColor'],
  'символ пешки':         ['glyph', 'p'],
  'символ коня':          ['glyph', 'n'],
  'символ слона':         ['glyph', 'b'],
  'символ ладьи':         ['glyph', 'r'],
  'символ ферзя':         ['glyph', 'q'],
  'символ короля':        ['glyph', 'k'],
  'символ белой пешки':   ['glyph', 'w', 'p'],
  'символ белого коня':   ['glyph', 'w', 'n'],
  'символ белого слона':  ['glyph', 'w', 'b'],
  'символ белой ладьи':   ['glyph', 'w', 'r'],
  'символ белого ферзя':  ['glyph', 'w', 'q'],
  'символ белого короля': ['glyph', 'w', 'k'],
  'символ чёрной пешки':  ['glyph', 'b', 'p'],
  'символ чёрного коня':  ['glyph', 'b', 'n'],
  'символ чёрного слона': ['glyph', 'b', 'b'],
  'символ чёрной ладьи':  ['glyph', 'b', 'r'],
  'символ чёрного ферзя': ['glyph', 'b', 'q'],
  'символ чёрного короля':['glyph', 'b', 'k'],
  'старт карта': ['start', 'chessmap'],
  'старт ход':   ['start', 'turn'],
  'фигура короля ход': ['piece', 'king', 'dirs'],
  'фигура короля тип': ['piece', 'king', 'typeOfMove'],
  'фигура ферзя ход':  ['piece', 'queen', 'dirs'],
  'фигура ферзя тип':  ['piece', 'queen', 'typeOfMove'],
  'фигура ладьи ход':  ['piece', 'rook', 'dirs'],
  'фигура ладьи тип':  ['piece', 'rook', 'typeOfMove'],
  'фигура слона ход':  ['piece', 'bishop', 'dirs'],
  'фигура слона тип':  ['piece', 'bishop', 'typeOfMove'],
  'фигура коня ход':   ['piece', 'knight', 'dirs'],
  'фигура коня тип':   ['piece', 'knight', 'typeOfMove'],
};

export const DEFAULT_SETTINGS = {
  board: {
    lightColor:    '#eddfc4',
    darkColor:     '#ab7c56',
    lastMoveColor: 'rgba(255, 214, 74, 0.34)',
    checkColor:    'rgba(255, 64, 64, 0.48)',
    selectColor:   'rgba(84, 200, 122, 0.42)',
  },
  piece: {
    whiteColor: '#fdfdfd',
    blackColor: '#2c2c2c',
    king:   { dirs: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]], typeOfMove: 'step' },
    queen:  { dirs: [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]], typeOfMove: 'slide' },
    rook:   { dirs: [[-1,0],[1,0],[0,-1],[0,1]], typeOfMove: 'slide' },
    bishop: { dirs: [[-1,-1],[-1,1],[1,-1],[1,1]], typeOfMove: 'slide' },
    knight: { dirs: [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], typeOfMove: 'step' },
  },
  glyph: {
    w: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
    b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
  },
  movement: { p: true, n: true, b: true, r: true, q: true, k: true },
  promotions: ['q', 'r', 'b', 'n'],
  global: {},
  start: {
    chessmap: [
      'rnbqkbnr', 'pppppppp', '........', '........',
      '........', '........', 'PPPPPPPP', 'RNBQKBNR',
    ],
    turn: 'w',
  },
};

export const DEFAULT_SCRIPT = `# Мои правила для шахмат
# Строки с # — комментарии

# Цвета
цвет доски светлый = #eddfc4
цвет доски тёмный = #ab7c56
цвет белых = #fdfdfd
цвет чёрных = #2c2c2c

# Символы
символ пешки = ♟
символ коня = ♞
символ слона = ♝
символ ладьи = ♜
символ ферзя = ♛
символ короля = ♚

# Ходы фигур
пешка ходит
конь ходит
слон ходит
ладья ходит
ферзь ходит
король ходит

# Старт
старт карта = [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
]
старт ход = w

фигура короля ход = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]
фигура короля тип = step

# --- Новые возможности (примеры в комментариях) ---
#
# Условия:
#   если ход = w
#     переменная = 'белые'
#   иначе
#     переменная = 'чёрные'
#   конец
#
# Функции:
#   функция привет(имя)
#     вернуть 'Привет, ' + имя
#   конец
#   вызвать привет('мир')
#
# Метки и переходы:
#   метка начало
#   если vars.i < 3
#     vars.i = vars.i + 1
#     перейти начало
#   конец
#
# Новые фигуры:
#   новая фигура x = r
#   фигура x ход = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]]
#   фигура x тип = slide
#   символ фигуры x = ♛
#   фигура x превращение = да
#
# События:
#   событие перед ходом
#     # запретить ход белой пешкой с поля a2
#     если ход = w и move.from.r = 6 и move.from.c = 0
#       запретить_ход = да
#     конец
#   конец
#
#   событие после хода
#     если ход = w
#       изменить ход на b
#     конец
#   конец
#
# CSS:
#   стили
#   .piece { font-size: 2em; }
#   конец
`;

/* ================= Токенизатор выражений ================= */
function tokenizeExpr(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }

    if (c === '#') {
      const m = src.slice(i).match(/^#[0-9a-fA-F]{2,8}/);
      if (m) { out.push({ t: 'str', v: m[0] }); i += m[0].length; continue; }
      break;
    }
    if (c === '"' || c === "'") {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) s += src[j++];
      if (j >= src.length) throw new Error('Незакрытая строка');
      out.push({ t: 'str', v: s });
      i = j + 1;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < src.length && /[0-9.]/.test(src[j])) j++;
      out.push({ t: 'num', v: parseFloat(src.slice(i, j)) });
      i = j;
      continue;
    }
    if (/[a-zA-Zа-яА-ЯёЁ_]/.test(c)) {
      let j = i;
      while (j < src.length && /[a-zA-Zа-яА-ЯёЁ0-9_.]/.test(src[j])) j++;
      out.push({ t: 'word', v: src.slice(i, j) });
      i = j;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>='].includes(two)) { out.push({ t: 'op', v: two }); i += 2; continue; }
    if ('+-*/%<>()[],'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    if (c === '.') { out.push({ t: 'op', v: c }); i++; continue; }
    let j = i;
    while (j < src.length && !/[\s0-9a-zA-Zа-яА-ЯёЁ_'"\[\]()+\-*/%<>=!,.]/.test(src[j])) j++;
    out.push({ t: 'str', v: src.slice(i, j) });
    i = j;
  }
  return out;
}

/* ================= Парсер выражений ================= */
function parseExprTokens(tokens) {
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr() {
    let left = parseAnd();
    while (peek() && peek().t === 'word' && (peek().v === 'или' || peek().v === 'or')) {
      consume();
      left = { type: 'or', left, right: parseAnd() };
    }
    return left;
  }
  function parseAnd() {
    let left = parseCompare();
    while (peek() && peek().t === 'word' && (peek().v === 'и' || peek().v === 'and')) {
      consume();
      left = { type: 'and', left, right: parseCompare() };
    }
    return left;
  }
  function parseCompare() {
    let left = parseAdd();
    while (peek() && peek().t === 'op' && ['==', '!=', '<', '>', '<=', '>='].includes(peek().v)) {
      const op = consume().v;
      left = { type: 'bin', op, left, right: parseAdd() };
    }
    return left;
  }
  function parseAdd() {
    let left = parseMul();
    while (peek() && peek().t === 'op' && ['+', '-'].includes(peek().v)) {
      const op = consume().v;
      left = { type: 'bin', op, left, right: parseMul() };
    }
    return left;
  }
  function parseMul() {
    let left = parseUnary();
    while (peek() && peek().t === 'op' && ['*', '/', '%'].includes(peek().v)) {
      const op = consume().v;
      left = { type: 'bin', op, left, right: parseUnary() };
    }
    return left;
  }
  function parseUnary() {
    if (peek() && peek().t === 'word' && (peek().v === 'не' || peek().v === 'not')) {
      consume();
      return { type: 'not', expr: parseUnary() };
    }
    if (peek() && peek().t === 'op' && peek().v === '-') {
      consume();
      return { type: 'neg', expr: parseUnary() };
    }
    return parsePrimary();
  }
  function parsePrimary() {
    const tok = peek();
    if (!tok) throw new Error('Неожиданный конец выражения');
    if (tok.t === 'num' || tok.t === 'str') {
      consume();
      return { type: 'lit', value: tok.v };
    }
    if (tok.t === 'word') {
      consume();
      let node = { type: 'var', name: tok.v };
      if (peek() && peek().t === 'op' && peek().v === '(') {
        consume();
        const args = [];
        if (!(peek() && peek().t === 'op' && peek().v === ')')) {
          args.push(parseOr());
          while (peek() && peek().t === 'op' && peek().v === ',') { consume(); args.push(parseOr()); }
        }
        if (!(peek() && peek().t === 'op' && peek().v === ')')) throw new Error('Ожидалась «)»');
        consume();
        node = { type: 'call', name: tok.v, args };
      }
      while (peek() && peek().t === 'op' && peek().v === '[') {
        consume();
        const idx = parseOr();
        if (!(peek() && peek().t === 'op' && peek().v === ']')) throw new Error('Ожидалась «]»');
        consume();
        node = { type: 'index', obj: node, index: idx };
      }
      return node;
    }
    if (tok.t === 'op' && tok.v === '(') {
      consume();
      const e = parseOr();
      if (!(peek() && peek().t === 'op' && peek().v === ')')) throw new Error('Ожидалась «)»');
      consume();
      return e;
    }
    if (tok.t === 'op' && tok.v === '[') {
      consume();
      const items = [];
      if (!(peek() && peek().t === 'op' && peek().v === ']')) {
        items.push(parseOr());
        while (peek() && peek().t === 'op' && peek().v === ',') {
          consume();
          if (peek() && peek().t === 'op' && peek().v === ']') break;
          items.push(parseOr());
        }
      }
      if (!(peek() && peek().t === 'op' && peek().v === ']')) throw new Error('Ожидалась «]»');
      consume();
      return { type: 'array', items };
    }
    throw new Error(`Неожиданный токен: ${tok.v}`);
  }

  const result = parseOr();
  if (pos < tokens.length) {
    throw new Error(`Лишние токены после выражения: ${tokens.slice(pos).map(t => t.v).join(' ')}`);
  }
  return result;
}

function parseValueSrc(src) {
  try {
    const tokens = tokenizeExpr(src);
    if (tokens.length === 0) return { type: 'lit', value: '' };
    return parseExprTokens(tokens);
  } catch {
    return { type: 'lit', value: src };
  }
}

/* ================= Вычислитель ================= */
const RESERVED = {
  'да': true, 'yes': true, 'true': true, 'истина': true,
  'нет': false, 'no': false, 'false': false, 'ложь': false,
  'w': 'w', 'белые': 'w', 'white': 'w',
  'b': 'b', 'чёрные': 'b', 'черные': 'b', 'black': 'b',
};

const BUILTINS = {
  'rgba': (a) => `rgba(${a.join(',')})`,
  'rgb':  (a) => `rgb(${a.join(',')})`,
  'hsl':  (a) => `hsl(${a.join(',')})`,
  'hsla': (a) => `hsla(${a.join(',')})`,
  'строка': (a) => String(a[0]),
  'число': (a) => Number(a[0]),
};

function walk(obj, parts, start) {
  for (let i = start; i < parts.length; i++) {
    if (obj == null) return undefined;
    obj = obj[parts[i]];
  }
  return obj;
}

function lookupVar(name, ctx) {
  const parts = name.split('.');
  const first = parts[0];

  if (parts.length === 1 && ctx.locals && first in ctx.locals) return ctx.locals[first];

  if (first === 'settings' || first === 'настройки') return walk(ctx.settings, parts, 1);
  if (first === 'state' || first === 'состояние') return walk(ctx.state, parts, 1);
  if (first === 'ctx' || first === 'контекст') return walk(ctx.ctx, parts, 1);
  if (first === 'vars' || first === 'переменные') return walk(ctx.vars, parts, 1);

  if (parts.length === 1) {
    if (first === 'ход' || first === 'turn') return ctx.state?.turn;
    if (first === 'доска' || first === 'board') return ctx.state?.board;
    if (first === 'move' || first === 'текущий_ход') return ctx.ctx?.move;
    if (first === 'запретить_ход') return ctx.ctx?.запретить_ход;
    if (ctx.vars && first in ctx.vars) return ctx.vars[first];
    return undefined;
  }

  if (ctx.vars && first in ctx.vars) return walk(ctx.vars[first], parts, 1);
  return undefined;
}

function evalExpr(node, ctx) {
  switch (node.type) {
    case 'lit': return node.value;
    case 'array': return node.items.map(i => evalExpr(i, ctx));
    case 'not': return !evalExpr(node.expr, ctx);
    case 'neg': return -evalExpr(node.expr, ctx);
    case 'and': return evalExpr(node.left, ctx) && evalExpr(node.right, ctx);
    case 'or': return evalExpr(node.left, ctx) || evalExpr(node.right, ctx);
    case 'bin': {
      const l = evalExpr(node.left, ctx);
      const r = evalExpr(node.right, ctx);
      switch (node.op) {
        case '+': return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/': return l / r;
        case '%': return l % r;
        case '==': return l === r;
        case '!=': return l !== r;
        case '<': return l < r;
        case '>': return l > r;
        case '<=': return l <= r;
        case '>=': return l >= r;
      }
      throw new Error(`Неизвестный оператор: ${node.op}`);
    }
    case 'var': {
      if (node.name in RESERVED) return RESERVED[node.name];
      return lookupVar(node.name, ctx);
    }
    case 'index': {
      const obj = evalExpr(node.obj, ctx);
      const idx = evalExpr(node.index, ctx);
      if (obj == null) return undefined;
      return obj[idx];
    }
    case 'call': {
      const args = node.args.map(a => evalExpr(a, ctx));
      return callFunction(node.name, args, ctx);
    }
    default:
      throw new Error(`Неизвестное выражение: ${node.type}`);
  }
}

function evalValue(node, ctx) {
  const result = evalExpr(node, ctx);
  if (result === undefined && node.type === 'var') return node.name;
  return result;
}

function callFunction(name, args, ctx) {
  if (BUILTINS[name]) return BUILTINS[name](args, ctx);
  const func = ctx.functions.get(name);
  if (!func) throw new Error(`Функция «${name}» не найдена`);
  return callUserFunction(func, args, ctx);
}

function callUserFunction(funcDef, args, ctx) {
  const newCtx = Object.assign({}, ctx, { locals: {}, returnValue: undefined });
  for (let i = 0; i < funcDef.params.length; i++) {
    newCtx.locals[funcDef.params[i]] = args[i];
  }
  executeStatements(funcDef.body, newCtx);
  return newCtx.returnValue;
}

function setVar(ctx, target, val) {
  if (target === 'запретить_ход') { if (ctx.ctx) ctx.ctx.запретить_ход = val; return; }
  if (target === 'ход' || target === 'turn') { if (ctx.state) ctx.state.turn = val; return; }
  if (target === 'доска' || target === 'board') { if (ctx.state) ctx.state.board = val; return; }

  const parts = target.split('.');
  const first = parts[0];

  if (parts.length === 1) {
    if (ctx.locals && first in ctx.locals) { ctx.locals[first] = val; return; }
    if (!ctx.vars) ctx.vars = {};
    ctx.vars[first] = val;
    return;
  }

  let obj;
  if (first === 'settings' || first === 'настройки') obj = ctx.settings;
  else if (first === 'state' || first === 'состояние') obj = ctx.state;
  else if (first === 'ctx' || first === 'контекст') obj = ctx.ctx;
  else if (first === 'vars' || first === 'переменные') obj = ctx.vars;
  else {
    if (!ctx.vars) ctx.vars = {};
    if (ctx.vars[first] == null) ctx.vars[first] = {};
    obj = ctx.vars[first];
  }

  if (!obj) return;
  for (let i = 1; i < parts.length - 1; i++) {
    if (obj[parts[i]] == null) obj[parts[i]] = {};
    obj = obj[parts[i]];
  }
  obj[parts[parts.length - 1]] = val;
}

function setPath(obj, path, val) {
  let o = obj;
  for (let i = 0; i < path.length - 1; i++) {
    if (o[path[i]] == null) o[path[i]] = {};
    o = o[path[i]];
  }
  o[path[path.length - 1]] = val;
}

/* ================= Парсер скрипта ================= */
function findAssignEq(line) {
  let inQuote = null;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inQuote) { if (c === inQuote) inQuote = null; continue; }
    if (c === '"' || c === "'") { inQuote = c; continue; }
    if (c === '=') {
      if (line[i + 1] === '=') return -1;
      if (i > 0 && '!<>'.includes(line[i - 1])) return -1;
      return i;
    }
  }
  return -1;
}

function parseBlock(lines, startIdx, terminators) {
  const statements = [];
  const errors = [];
  let i = startIdx;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();
    const lineNo = i + 1;
    const lower = trimmed.toLowerCase();

    if (!trimmed || trimmed.startsWith('#')) { i++; continue; }

    if (terminators.has(lower)) {
      return { statements, errors, nextIdx: i, terminator: lower };
    }

    // --- стили ---
    if (lower === 'стили') {
      const cssLines = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim().toLowerCase() !== 'конец') {
        cssLines.push(lines[j]);
        j++;
      }
      if (j >= lines.length) {
        errors.push({ line: lineNo, text: raw, message: 'Не найден «конец» для блока «стили»' });
      } else {
        statements.push({ type: 'cssBlock', content: cssLines.join('\n'), line: lineNo });
      }
      i = j + 1;
      continue;
    }

    // --- если ---
    if (lower.startsWith('если ')) {
      const condSrc = trimmed.slice(5).trim();
      const cond = parseValueSrc(condSrc);

      const thenRes = parseBlock(lines, i + 1, new Set(['иначе', 'конец']));
      errors.push(...thenRes.errors);

      let elseStmts = null;
      let endIdx = thenRes.nextIdx;

      if (thenRes.terminator === 'иначе') {
        const elseRes = parseBlock(lines, endIdx + 1, new Set(['конец']));
        errors.push(...elseRes.errors);
        elseStmts = elseRes.statements;
        endIdx = elseRes.nextIdx;
      }

      if (endIdx >= lines.length || lines[endIdx].trim().toLowerCase() !== 'конец') {
        errors.push({ line: lineNo, text: raw, message: 'Не найден «конец» для блока «если»' });
        i = endIdx;
        continue;
      }

      statements.push({ type: 'if', cond, then: thenRes.statements, else: elseStmts, line: lineNo });
      i = endIdx + 1;
      continue;
    }

    // --- функция ---
    if (lower.startsWith('функция ')) {
      const m = trimmed.match(/^функция\s+([a-zA-Zа-яА-ЯёЁ_][a-zA-Zа-яА-ЯёЁ0-9_]*)\s*(?:\(([^)]*)\))?\s*$/i);
      if (!m) {
        errors.push({ line: lineNo, text: raw, message: 'Ожидалось: функция имя(параметры)' });
        i++;
        continue;
      }
      const params = m[2]
        ? m[2].split(',').map(s => s.trim()).filter(Boolean)
        : [];
      const bodyRes = parseBlock(lines, i + 1, new Set(['конец']));
      errors.push(...bodyRes.errors);
      statements.push({ type: 'funcDef', name: m[1], params, body: bodyRes.statements, line: lineNo });
      i = bodyRes.nextIdx + 1;
      continue;
    }

    // --- событие ---
    if (lower.startsWith('событие ')) {
      const name = trimmed.slice(8).trim().toLowerCase();
      const bodyRes = parseBlock(lines, i + 1, new Set(['конец']));
     errors.push(...bodyRes.errors);
      statements.push({ type: 'eventDef', name, body: bodyRes.statements, line: lineNo });
      i = bodyRes.nextIdx + 1;
      continue;
    }

    // --- метка ---
    if (lower.startsWith('метка ')) {
      statements.push({ type: 'label', name: trimmed.slice(6).trim(), line: lineNo });
      i++;
      continue;
    }

    // --- перейти ---
    if (lower.startsWith('перейти ')) {
      statements.push({ type: 'goto', target: trimmed.slice(8).trim(), line: lineNo });
      i++;
      continue;
    }

    // --- вернуть ---
    if (lower === 'вернуть') {
      statements.push({ type: 'return', value: null, line: lineNo });
      i++;
      continue;
    }
    if (lower.startsWith('вернуть ')) {
      statements.push({ type: 'return', value: parseValueSrc(trimmed.slice(8).trim()), line: lineNo });
      i++;
      continue;
    }

    // --- вызвать ---
    if (lower.startsWith('вызвать ')) {
      const src = trimmed.slice(8).trim();
      statements.push({ type: 'exprStmt', expr: parseValueSrc(src), line: lineNo });
      i++;
      continue;
    }

    // --- изменить ход на X ---
    const turnMatch = trimmed.match(/^изменить ход на\s+(.+)$/i);
    if (turnMatch) {
      const v = turnMatch[1].trim().toLowerCase();
      const turn = (v === 'b' || v === 'ч' || v === 'чёрные' || v === 'черные' || v === 'black') ? 'b' : 'w';
      statements.push({ type: 'setTurn', value: turn, line: lineNo });
      i++;
      continue;
    }

    // --- новая фигура X [= Y] ---
    const newPieceMatch = trimmed.match(/^новая фигура\s+([a-zA-Z])(?:\s*=\s*([a-zA-Z]))?$/i);
    if (newPieceMatch) {
      statements.push({
        type: 'newPiece',
        letter: newPieceMatch[1].toLowerCase(),
        base: newPieceMatch[2] ? newPieceMatch[2].toLowerCase() : null,
        line: lineNo,
      });
      i++;
      continue;
    }

    // --- символ белой/чёрной фигуры X = ... ---
    const glyphSideMatch = trimmed.match(/^символ\s+(белой|чёрной|черной)\s+фигуры\s+([a-zA-Z])\s*=\s*(.+)$/i);
    if (glyphSideMatch) {
      const side = (glyphSideMatch[1].toLowerCase() === 'белой') ? 'w' : 'b';
      statements.push({
        type: 'customGlyphSide',
        side,
        letter: glyphSideMatch[2].toLowerCase(),
        value: parseValueSrc(glyphSideMatch[3].trim()),
        line: lineNo,
      });
      i++;
      continue;
    }

    // --- символ фигуры X = ... ---
    const glyphMatch = trimmed.match(/^символ фигуры\s+([a-zA-Z])\s*=\s*(.+)$/i);
    if (glyphMatch) {
      statements.push({
        type: 'customGlyph',
        letter: glyphMatch[1].toLowerCase(),
        value: parseValueSrc(glyphMatch[2].trim()),
        line: lineNo,
      });
      i++;
      continue;
    }

    // --- фигура X ходит / не ходит ---
    const customMoveMatch = trimmed.match(/^фигура\s+([a-zA-Z])\s+(ходит|не ходит|может ходить|не может ходить)$/i);
    if (customMoveMatch) {
      const can = customMoveMatch[2].toLowerCase() === 'ходит' || customMoveMatch[2].toLowerCase() === 'может ходить';
      statements.push({ type: 'moveToggle', piece: customMoveMatch[1].toLowerCase(), can, line: lineNo });
      i++;
      continue;
    }

    // --- css = ... ---
    if (lower.startsWith('css ')) {
      const eq = trimmed.indexOf('=');
      if (eq >= 0) {
        statements.push({ type: 'cssLine', content: trimmed.slice(eq + 1).trim(), line: lineNo });
        i++;
        continue;
      }
    }

    // --- присваивания / команды фигур ---
    const eqPos = findAssignEq(trimmed);
    if (eqPos >= 0) {
      const key = trimmed.slice(0, eqPos).trim();
      let valueStr = trimmed.slice(eqPos + 1).trim();

      // Многострочный массив?
      if (valueStr.startsWith('[') && !valueStr.endsWith(']') && !valueStr.startsWith('[[')) {
        const arrParts = [valueStr.slice(1)];
        let j = i + 1;
        let closed = false;
        while (j < lines.length) {
          const l = lines[j].trim();
          const closeIdx = l.indexOf(']');
          if (closeIdx >= 0) {
            arrParts.push(l.slice(0, closeIdx));
            closed = true;
            break;
          }
          arrParts.push(l);
          j++;
        }
        if (!closed) {
          errors.push({ line: lineNo, text: raw, message: 'Не закрыт массив (ожидалась «]»)' });
          i = j;
          continue;
        }
        const items = arrParts.join(' ').split(',').map(s => s.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean);
        valueStr = '[' + items.map(it => JSON.stringify(it)).join(',') + ']';
        i = j + 1;
      } else {
        i++;
      }

      const normKey = key.toLowerCase().replace(/\s+/g, ' ');

      // Кастомная фигура: фигура <буква> ход/тип/превращение
      const cpMatch = key.match(/^фигура\s+([a-zA-Z])\s+(ход|тип|превращение)$/i);
      if (cpMatch) {
        statements.push({
          type: 'pieceConfigAssign',
          letter: cpMatch[1].toLowerCase(),
          prop: cpMatch[2].toLowerCase(),
          value: parseValueSrc(valueStr),
          line: lineNo,
        });
        continue;
      }

      // Стандартные настройки
      if (SETTING_KEYS[normKey]) {
        statements.push({
          type: 'settingsSet',
          path: SETTING_KEYS[normKey],
          value: parseValueSrc(valueStr),
          line: lineNo,
        });
        continue;
      }

      // Обычная переменная / вложенный путь
      statements.push({
        type: 'assign',
        target: key,
        value: parseValueSrc(valueStr),
        line: lineNo,
      });
      continue;
    }

    // --- команда: пешка ходит / не ходит ---
    const words = lower.replace(/\s+/g, ' ').split(' ');
    const pieceKey = PIECE_WORDS[words[0]];
    if (pieceKey) {
      const rest = words.slice(1).join(' ');
      if (rest === 'ходит' || rest === 'может ходить') {
        statements.push({ type: 'moveToggle', piece: pieceKey, can: true, line: lineNo });
        i++;
        continue;
      }
      if (rest === 'не ходит' || rest === 'не может ходить') {
        statements.push({ type: 'moveToggle', piece: pieceKey, can: false, line: lineNo });
        i++;
        continue;
      }
    }

    errors.push({ line: lineNo, text: raw, message: `Непонятная команда: «${trimmed}»` });
    i++;
  }

  return { statements, errors, nextIdx: i, terminator: null };
}

/* ================= Исполнитель ================= */
const RETURN_SENTINEL = Symbol('return');

function executeStatements(stmts, ctx) {
  const labels = new Map();
  for (let i = 0; i < stmts.length; i++) {
    if (stmts[i].type === 'label') labels.set(stmts[i].name, i);
  }

  let pc = 0;
  while (pc < stmts.length) {
    const stmt = stmts[pc];
    let result;
    try {
      result = executeStatement(stmt, ctx);
    } catch (e) {
      ctx.errors.push({ line: stmt.line, message: e.message });
      return;
    }

    if (result === RETURN_SENTINEL) return RETURN_SENTINEL;
    if (result && result.type === 'goto') {
      if (labels.has(result.target)) { pc = labels.get(result.target); continue; }
      return result;
    }
    pc++;
  }
  return undefined;
}
function executeStatement(s, ctx) {
  switch (s.type) {
    case 'settingsSet': {
      const val = evalValue(s.value, ctx);
      // Общая команда «символ пешки = …» задаёт один символ обеим сторонам.
      // Отдельные команды «символ белой/чёрной пешки» имеют путь из 3 частей.
      if (s.path[0] === 'glyph' && s.path.length === 2) {
        ctx.settings.glyph.w[s.path[1]] = val;
        ctx.settings.glyph.b[s.path[1]] = val;
      } else {
        setPath(ctx.settings, s.path, val);
      }
      return;
    }
    case 'assign': {
      const val = evalValue(s.value, ctx);
      setVar(ctx, s.target, val);
      return;
    }
    case 'moveToggle': {
      ctx.settings.movement[s.piece] = s.can;
      return;
    }
    case 'newPiece': {
      const letter = s.letter;
      let baseRule = null;
      if (s.base) {
        const baseKey = PIECE_RULE_KEY[s.base] || s.base;
        baseRule = ctx.settings.piece[baseKey];
      }
      ctx.settings.piece[letter] = baseRule
        ? JSON.parse(JSON.stringify(baseRule))
        : { dirs: [], typeOfMove: 'step' };
      ctx.settings.movement[letter] = true;
      if (!ctx.settings.glyph.w[letter]) ctx.settings.glyph.w[letter] = '?';
      if (!ctx.settings.glyph.b[letter]) ctx.settings.glyph.b[letter] = '?';
      return;
    }
    case 'pieceConfigAssign': {
      const piece = ctx.settings.piece[s.letter];
      if (!piece) throw new Error(`Фигура «${s.letter}» не создана (используйте «новая фигура ${s.letter}»)`);
      const val = evalValue(s.value, ctx);
      if (s.prop === 'ход') piece.dirs = val;
      else if (s.prop === 'тип') piece.typeOfMove = String(val).toLowerCase();
      else if (s.prop === 'превращение') {
        if (val === true || val === 'да') {
          if (!ctx.settings.promotions.includes(s.letter)) ctx.settings.promotions.push(s.letter);
        }
      }
      return;
    }
    case 'customGlyph': {
      const v = evalValue(s.value, ctx);
      ctx.settings.glyph.w[s.letter] = v;
      ctx.settings.glyph.b[s.letter] = v;
      return;
    }
    case 'customGlyphSide': {
      const v = evalValue(s.value, ctx);
      ctx.settings.glyph[s.side][s.letter] = v;
      return;
    }
    case 'cssLine':
    case 'cssBlock': {
      if (ctx.css) ctx.css.push(s.content);
      return;
    }
    case 'setTurn': {
      if (!ctx.state) throw new Error('«изменить ход» можно использовать только в событиях');
      ctx.state.turn = s.value;
      return;
    }
    case 'if': {
      const cond = evalExpr(s.cond, ctx);
      const branch = cond ? s.then : (s.else || []);
      return executeStatements(branch, ctx);
    }
    case 'goto': return { type: 'goto', target: s.target };
    case 'label': return;
    case 'return': {
      ctx.returnValue = s.value ? evalValue(s.value, ctx) : undefined;
      return RETURN_SENTINEL;
    }
    case 'exprStmt': {
      evalValue(s.expr, ctx);
      return;
    }
    case 'funcDef':
    case 'eventDef':
      return;
    default:
      throw new Error(`Неизвестный оператор: ${s.type}`);
  }
}

/* ================= Runtime ================= */
export class Runtime {
  constructor({ settings, errors, program, css }) {
    this.settings = settings;
    this.errors = errors || [];
    this.functions = program.functions;
    this.events = program.events;
    this.customCSS = css || [];
  }

  runEvent(name, state, ctx) {
    const handler = this.events.get(name.toLowerCase());
    if (!handler) return;

    if (state && !state.vars) state.vars = {};

    const runCtx = {
      settings: this.settings,
      state,
      ctx: ctx || {},
      vars: state?.vars || {},
      locals: {},
      functions: this.functions,
      events: this.events,
      errors: this.errors,
      css: [],
      returnValue: undefined,
    };
    executeStatements(handler.body, runCtx);
  }
}

/* ================= Публичный API ================= */
export function parseScript(text, base) {
  const settings = JSON.parse(JSON.stringify(base || DEFAULT_SETTINGS));
  if (!settings.promotions) settings.promotions = ['q', 'r', 'b', 'n'];
  if (!settings.global) settings.global = {};
  if (!settings.piece) settings.piece = {};

  const lines = (text || '').split('\n');
  const parseRes = parseBlock(lines, 0, new Set());
  const errors = [...parseRes.errors];

  const functions = new Map();
  const events = new Map();
  const topLevel = [];

  for (const stmt of parseRes.statements) {
    if (stmt.type === 'funcDef') functions.set(stmt.name, stmt);
    else if (stmt.type === 'eventDef') events.set(stmt.name, stmt);
    else topLevel.push(stmt);
  }

  const ctx = {
    settings,
    state: null,
    ctx: {},
    vars: settings.global,
    locals: {},
    functions,
    events,
    errors,
    css: [],
    returnValue: undefined,
  };

  executeStatements(topLevel, ctx);

  return {
    settings,
    errors,
    program: { functions, events },
    css: ctx.css,
  };
}

export function compile(text) {
  const result = parseScript(text, DEFAULT_SETTINGS);
  const runtime = new Runtime(result);
  return { settings: result.settings, errors: result.errors, runtime };
}

/* ---------- Хранилище ---------- */
const STORAGE_KEY = 'chess_script_v1';

export function loadScriptText() {
  try { return localStorage.getItem(STORAGE_KEY) || ''; }
  catch { return ''; }
}

export function saveScriptText(text) {
  try { localStorage.setItem(STORAGE_KEY, text); return true; }
  catch { return false; }
}

export function loadSettings() {
  return compile(loadScriptText());
}
