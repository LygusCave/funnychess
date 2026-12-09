/* Логика страницы-редактора */

import {
  DEFAULT_SETTINGS,
  DEFAULT_SCRIPT,
  parseScript,
  loadScriptText,
  saveScriptText
} from './scripts/interpreter.js';

const input    = document.getElementById('scriptInput');
const errorsEl = document.getElementById('errorBox');
const saveBtn  = document.getElementById('saveBtn');
const defBtn   = document.getElementById('defaultBtn');

function loadIntoEditor() {
  const saved = loadScriptText();
  input.value = saved || DEFAULT_SCRIPT;
  validate();
}

function validate() {
  const { errors } = parseScript(input.value, DEFAULT_SETTINGS);

  if (!errors.length) {
    errorsEl.innerHTML = '<div class="ok">✓ Скрипт понятен</div>';
    return;
  }

  errorsEl.innerHTML = errors
    .map(e => `<div class="err">Строка ${e.line}: ${e.message}</div>`)
    .join('');
}

input.addEventListener('input', validate);

saveBtn.addEventListener('click', () => {
  if (!saveScriptText(input.value)) {
    errorsEl.innerHTML =
      '<div class="err">Не удалось сохранить в localStorage</div>';
    return;
  }

  errorsEl.innerHTML =
    '<div class="ok">✓ Сохранено. <a href="index.html" style="color:#7ee0a0">Открыть игру →</a></div>';
});

defBtn.addEventListener('click', () => {
  if (!confirm('Вернуть стандартный скрипт?')) return;

  input.value = DEFAULT_SCRIPT;
  saveScriptText(DEFAULT_SCRIPT);
  validate();
});

loadIntoEditor();