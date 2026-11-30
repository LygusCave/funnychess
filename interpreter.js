/* =========================================================
   Простой интерпретатор правил для шахмат.
   Читает текст построчно, возвращает объект настроек.
   ========================================================= */

const PIECE_WORDS = {
  'пешка': 'p',  'пешки': 'p', 'пешку': 'p',
  'конь': 'n',   'коня': 'n',  'коню': 'n',
  'слон': 'b',   'слона': 'b', 'слону': 'b',
  'ладья': 'r',  'ладьи': 'r', 'ладью': 'r',
  'ферзь': 'q',  'ферзя': 'q', 'ферзю': 'q',
  'король': 'k', 'короля': 'k', 'королю': 'k',
};

const SETTING_KEYS = {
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

  // Только для белых
  'символ белой пешки': ['glyph', 'w', 'p'],
  'символ белого коня':  ['glyph', 'w', 'n'],
  'символ белого слона':         ['glyph', 'w', 'b'],
  'символ белой ладьи':         ['glyph', 'w','r'],
  'символ белого ферзя':         ['glyph', 'w', 'q'],
  'символ белого короля':        ['glyph', 'w', 'k'],


  // Только для чёрных
  'символ чёрной пешки': ['glyph', 'b', 'p'],
  'символ чёрного коня':  ['glyph', 'b', 'n'],
  'символ чёрного слона':         ['glyph', 'b', 'b'],
  'символ чёрной ладьи':         ['glyph', 'b','r'],
  'символ чёрного ферзя':         ['glyph', 'b', 'q'],
  'символ чёрного короля':        ['glyph', 'b', 'k'],
  
  // Старт
  'старт карта': ['start', 'chessmap'],
  'старт ход': ['start', 'turn'],
  // Ходы фигур
  'фигура короля ход': ['piece', 'king', 'dirs'],
  'фигура короля тип': ['piece', 'king', 'typeOfMove'],
  'фигура ферзя ход': ['piece', 'queen', 'dirs'],
  'фигура ферзя тип': ['piece', 'queen', 'typeOfMove'],
  'фигура ладьи ход': ['piece', 'rook', 'dirs'],
  'фигура ладьи тип': ['piece', 'rook', 'typeOfMove'],
  'фигура слона ход': ['piece', 'bishop', 'dirs'],
  'фигура слона тип': ['piece', 'bishop', 'typeOfMove'],
  'фигура коня ход': ['piece', 'knight', 'dirs'],
  'фигура коня тип': ['piece', 'knight', 'typeOfMove'],
};

const DEFAULT_SETTINGS = {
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
    king: {
      dirs: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],
      typeOfMove: 'step'
    },
    queen: {
    dirs: [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]],
    typeOfMove: 'slide'
  },
  rook: {
    dirs: [[-1,0],[1,0],[0,-1],[0,1]],
    typeOfMove: 'slide'
  },
  bishop: {
    dirs: [[-1,-1],[-1,1],[1,-1],[1,1]],
    typeOfMove: 'slide'
  },
  knight: {
    dirs: [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],
    typeOfMove: 'step'
  }},
    glyph: {
    w: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
    b: { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚' },
  },

  movement: { p: true, n: true, b: true, r: true, q: true, k: true },
  start: {
    chessmap: [
  'rnbqkbnr',
  'pppppppp',
  '........',
  '........',
  '........',
  '........',
  'PPPPPPPP',
  'RNBQKBNR',
    ],
  turn: 'w'},
};

const DEFAULT_SCRIPT = `# Мои правила для шахмат
# Строки с # — это комментарии, они не выполняются

# Цвета доски
цвет доски светлый = #eddfc4
цвет доски тёмный = #ab7c56

# Цвета фигур
цвет белых = #fdfdfd
цвет чёрных = #2c2c2c

# Символы фигур
символ пешки = ♟
символ коня = ♞
символ слона = ♝
символ ладьи = ♜
символ ферзя = ♛
символ короля = ♚

# Какие фигуры могут ходить
пешка ходит
конь ходит
слон ходит
ладья ходит
ферзь ходит
король ходит

# Стартовые позиции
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
фигура короля ход =[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]

фигура короля тип = step
`;

/**
 * Разбирает текст скрипта.
 * Возвращает { settings, errors }.
 * errors: [{ line, text, message }]
 */
function parseScript(text, base) {
  const settings = JSON.parse(JSON.stringify(base || DEFAULT_SETTINGS));
  const errors = [];
  const lines = (text || '').split('\n');

  // Переменные состояния для сбора многострочного массива
  let currentArray = null;
  let arrayTarget = null;
  let arrayStartLine = 0;

  // Helper-функция для записи готового значения в settings
  const applySetting = (target, value) => {
    if (target.length === 3) {
      const [section, sub, prop] = target;
      settings[section][sub][prop] = value;
    } else if (target.length === 2) {
      const [section, prop] = target;
      if (section === 'glyph') {
        settings.glyph.w[prop] = value;
        settings.glyph.b[prop] = value;
      } else {
        settings[section][prop] = value;
      }
    } else if (target.length === 1) {
      // Для корневых ключей вроде ['start']
      settings[target[0]] = value;
    }
  };

  // Очищает строку внутри массива от кавычек и запятых
  const cleanArrayItem = (str) => {
    return str
      .replace(/,$/, '')           // убираем запятую в конце
      .trim()
      .replace(/^['"]|['"]$/g, ''); // убираем кавычки по краям
  };

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const lineNo = idx + 1;
    const line = rawLine.trim();

    // Игнорируем пустые строки и комментарии даже внутри массива
    if (!line || line.startsWith('#')) continue;

    // 1. РЕЖИМ СБОРА МАССИВА (если мы уже встретили '[')
    if (currentArray !== null) {
      if (line.includes(']')) {
        // Если перед ']' на этой же строке есть элемент (например: 'RNBQKBNR' ])
        const beforeClose = line.slice(0, line.indexOf(']')).trim();
        if (beforeClose) {
          const item = cleanArrayItem(beforeClose);
          if (item) currentArray.push(item);
        }

        // Сохраняем собранный массив и сбрасываем режим
        applySetting(arrayTarget, currentArray);
        currentArray = null;
        arrayTarget = null;
      } else {
        // Обычная строка внутри массива
        const item = cleanArrayItem(line);
        if (item) currentArray.push(item);
      }
      continue; // Переходим к следующей строке скрипта
    }

    // 2. НАСТРОЙКА ВИДА "ключ = значение"
    if (line.includes('=')) {
      const eq = line.indexOf('=');
      const key = line.slice(0, eq).trim().toLowerCase().replace(/\s+/g, ' ');
      const val = line.slice(eq + 1).trim();

      const target = SETTING_KEYS[key];
      if (!target) {
        errors.push({ line: lineNo, text: rawLine, message: `Неизвестная настройка: «${key}»` });
        continue;
      }
      if (!val) {
        errors.push({ line: lineNo, text: rawLine, message: 'Пустое значение после «=»' });
        continue;
      }

      // Проверяем, начинается ли значение с '['
            // Проверяем, начинается ли значение с '['
      if (val.startsWith('[')) {
        // Если это вложенный массив координат вроде [[-1,-1], [1,1]]
        if (val.startsWith('[[')) {
          try {
            const parsed = JSON.parse(val);
            if (!Array.isArray(parsed)) throw new Error();
            applySetting(target, parsed);
          } catch {
            errors.push({ line: lineNo, text: rawLine, message: 'Ошибка в формате координат (ожидался массив вроде [[-1,0],[1,0]])' });
          }
          continue;
        }

        const afterOpen = val.slice(1).trim();

        // Случай А: плоский массив в одну строку -> старт = ['...', '...']
        if (afterOpen.endsWith(']')) {
          const inner = afterOpen.slice(0, -1).trim();
          const items = inner
            ? inner.split(',').map(cleanArrayItem).filter(Boolean)
            : [];
          applySetting(target, items);
        } else {
          // Случай Б: многострочный массив -> включаем режим сбора
          currentArray = [];
          arrayTarget = target;
          arrayStartLine = lineNo;

          if (afterOpen) {
            const item = cleanArrayItem(afterOpen);
            if (item) currentArray.push(item);
          }
        }
        continue;
      }

      // Обычное одиночное значение
      applySetting(target, val);
      continue;
    }

    // 3. КОМАНДА ВИДА "фигура ходит / не ходит"
    const words = line.toLowerCase().replace(/\s+/g, ' ').split(' ');
    const pieceKey = PIECE_WORDS[words[0]];

    if (!pieceKey) {
      errors.push({ line: lineNo, text: rawLine, message: `Непонятная команда: «${line}»` });
      continue;
    }

    const rest = words.slice(1).join(' ');
    if (rest === 'ходит' || rest === 'может ходить') {
      settings.movement[pieceKey] = true;
    } else if (rest === 'не ходит' || rest === 'не может ходить') {
      settings.movement[pieceKey] = false;
    } else {
      errors.push({ line: lineNo, text: rawLine, message: `Не понял, что делать с «${words[0]}»` });
    }
  }

  // Проверка после окончания всех строк: вдруг пользователь забыл закрыть ']'
  if (currentArray !== null) {
    errors.push({
      line: arrayStartLine,
      text: lines[arrayStartLine - 1],
      message: 'Не закрыт массив (ожидалась «]»)',
    });
  }

  return { settings, errors };
}

/* ---------- Хранилище ---------- */
const STORAGE_KEY = 'chess_script_v1';

function loadScriptText() {
  try { return localStorage.getItem(STORAGE_KEY) || ''; }
  catch { return ''; }
}

function saveScriptText(text) {
  try { localStorage.setItem(STORAGE_KEY, text); return true; }
  catch { return false; }
}

function loadSettings() {
  return parseScript(loadScriptText(), DEFAULT_SETTINGS);
}