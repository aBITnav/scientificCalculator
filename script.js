(() => {
  'use strict';

  const { evaluate, formatResult } = window.ScientificEvaluator;

  const STORAGE_KEYS = {
    theme: 'scicalc.theme',
    angleMode: 'scicalc.angleMode',
    history: 'scicalc.history',
  };

  const MAX_HISTORY_ITEMS = 30;
  const MULTI_CHAR_TOKENS = ['asin(', 'acos(', 'atan(', 'sqrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'Ans', '√('];
  const CONTINUATION_OPS = new Set(['+', '-', '×', '÷', '*', '/', '^', '%', '!']);

  const state = {
    expression: '',
    previousExpression: '',
    lastAnswer: 0,
    justEvaluated: false,
    angleMode: 'DEG',
    theme: 'dark',
    history: [],
  };

  const dom = {
    root: document.documentElement,
    displayExpression: document.getElementById('display-expression'),
    displayPreview: document.getElementById('display-preview'),
    previousExpression: document.getElementById('expression-history-line'),
    angleBadge: document.getElementById('angle-badge'),
    btnDeg: document.getElementById('btn-deg'),
    btnRad: document.getElementById('btn-rad'),
    themeToggle: document.getElementById('theme-toggle'),
    keypad: document.querySelector('.keypad'),
    historyList: document.getElementById('history-list'),
    historyEmpty: document.getElementById('history-empty'),
    clearHistoryBtn: document.getElementById('clear-history'),
  };

  function safeStorageGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }

  function loadPersistedState() {
    const savedTheme = safeStorageGet(STORAGE_KEYS.theme);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      state.theme = savedTheme;
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
      state.theme = 'light';
    }

    const savedMode = safeStorageGet(STORAGE_KEYS.angleMode);
    if (savedMode === 'DEG' || savedMode === 'RAD') {
      state.angleMode = savedMode;
    }

    const savedHistory = safeStorageGet(STORAGE_KEYS.history);
    if (savedHistory) {
      try {
        const parsed = JSON.parse(savedHistory);
        if (Array.isArray(parsed)) {
          state.history = parsed
            .filter(
              (item) =>
                item &&
                typeof item.expression === 'string' &&
                typeof item.result === 'string' &&
                (item.angleMode === 'DEG' || item.angleMode === 'RAD')
            )
            .slice(0, MAX_HISTORY_ITEMS);
        }
      } catch {
        state.history = [];
      }
    }
  }

  function applyTheme(theme) {
    state.theme = theme;
    dom.root.setAttribute('data-theme', theme);
    const icon = dom.themeToggle.querySelector('.theme-icon');
    const label = dom.themeToggle.querySelector('.theme-label');

    if (theme === 'dark') {
      icon.textContent = '☀️';
      label.textContent = 'Light';
      dom.themeToggle.setAttribute('aria-label', 'Switch to light theme');
    } else {
      icon.textContent = '🌙';
      label.textContent = 'Dark';
      dom.themeToggle.setAttribute('aria-label', 'Switch to dark theme');
    }
    safeStorageSet(STORAGE_KEYS.theme, theme);
  }

  function applyAngleMode(mode) {
    state.angleMode = mode;
    dom.angleBadge.textContent = mode;
    const isDeg = mode === 'DEG';
    dom.btnDeg.classList.toggle('active', isDeg);
    dom.btnDeg.setAttribute('aria-pressed', String(isDeg));
    dom.btnRad.classList.toggle('active', !isDeg);
    dom.btnRad.setAttribute('aria-pressed', String(!isDeg));
    safeStorageSet(STORAGE_KEYS.angleMode, mode);
    renderDisplay();
  }

  function setStatusMessage(text, isError = false) {
    dom.displayPreview.textContent = text;
    dom.displayPreview.classList.toggle('is-error', isError);
  }

  function updateLivePreview() {
    if (!state.expression || state.justEvaluated) {
      setStatusMessage('');
      return;
    }

    // Skip live preview for a bare numeric literal
    if (/^[+-]?\d*\.?\d+$/.test(state.expression.trim())) {
      setStatusMessage('');
      return;
    }

    try {
      const value = evaluate(state.expression, {
        angleMode: state.angleMode,
        ans: state.lastAnswer,
      });
      setStatusMessage(`= ${formatResult(value)}`, false);
    } catch {
      setStatusMessage('');
    }
  }

  function renderDisplay() {
    dom.displayExpression.textContent = state.expression || '0';
    dom.previousExpression.textContent = state.previousExpression;
    updateLivePreview();
  }

  function renderHistory() {
    dom.historyList.textContent = '';
    const hasItems = state.history.length > 0;
    dom.historyEmpty.hidden = hasItems;
    dom.clearHistoryBtn.disabled = !hasItems;

    state.history.forEach((entry) => {
      const li = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'history-item';
      button.title = 'Click to reuse this expression';

      const exprRow = document.createElement('div');
      exprRow.className = 'history-expr-row';

      const modeBadge = document.createElement('span');
      modeBadge.className = 'history-mode';
      modeBadge.textContent = entry.angleMode;

      const exprSpan = document.createElement('span');
      exprSpan.className = 'history-expr';
      exprSpan.textContent = entry.expression;

      const resultSpan = document.createElement('span');
      resultSpan.className = 'history-result';
      resultSpan.textContent = `= ${entry.result}`;

      exprRow.append(modeBadge, exprSpan);
      button.append(exprRow, resultSpan);
      button.addEventListener('click', () => {
        state.expression = entry.expression;
        state.previousExpression = '';
        state.justEvaluated = false;
        if (entry.angleMode !== state.angleMode) {
          applyAngleMode(entry.angleMode);
        } else {
          renderDisplay();
        }
      });

      li.appendChild(button);
      dom.historyList.appendChild(li);
    });
  }

  function pushHistory(expression, result, angleMode) {
    state.history.unshift({ expression, result, angleMode });
    if (state.history.length > MAX_HISTORY_ITEMS) {
      state.history.length = MAX_HISTORY_ITEMS;
    }
    safeStorageSet(STORAGE_KEYS.history, JSON.stringify(state.history));
    renderHistory();
  }

  function clearHistory() {
    state.history = [];
    safeStorageSet(STORAGE_KEYS.history, '[]');
    renderHistory();
  }

  function insertToken(token) {
    if (state.justEvaluated) {
      if (CONTINUATION_OPS.has(token)) {
        state.justEvaluated = false;
      } else {
        state.expression = '';
        state.previousExpression = '';
        state.justEvaluated = false;
      }
    }

    if (token === '.' && (state.expression === '' || /[+\-×÷*/^%(]$/.test(state.expression))) {
      state.expression += '0.';
    } else {
      state.expression += token;
    }
    renderDisplay();
  }

  function backspace() {
    if (!state.expression) {
      return;
    }

    if (state.justEvaluated) {
      state.justEvaluated = false;
    }

    for (const token of MULTI_CHAR_TOKENS) {
      if (state.expression.endsWith(token)) {
        state.expression = state.expression.slice(0, -token.length);
        renderDisplay();
        return;
      }
    }

    state.expression = state.expression.slice(0, -1);
    renderDisplay();
  }

  function clearAll() {
    state.expression = '';
    state.previousExpression = '';
    state.justEvaluated = false;
    renderDisplay();
  }

  function evaluateCurrent() {
    if (!state.expression.trim()) {
      return;
    }

    const exprToEval = state.expression;
    try {
      const numericResult = evaluate(exprToEval, {
        angleMode: state.angleMode,
        ans: state.lastAnswer,
      });
      const formatted = formatResult(numericResult);
      state.lastAnswer = numericResult;
      state.previousExpression = `${exprToEval} =`;
      state.expression = formatted;
      state.justEvaluated = true;
      renderDisplay();
      pushHistory(exprToEval, formatted, state.angleMode);
    } catch (err) {
      const message = err && err.message ? err.message : 'Invalid expression';
      setStatusMessage(message, true);
    }
  }

  function flashKey(keyAttr) {
    if (!keyAttr) return;
    const escaped = keyAttr.replace(/["\\]/g, '\\$&');
    const btn = dom.keypad.querySelector(`[data-key="${escaped}"]`);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 130);
  }

  function handleKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const { key } = event;
    const activeEl = document.activeElement;
    const isUtilityButton =
      activeEl &&
      activeEl.tagName === 'BUTTON' &&
      !activeEl.classList.contains('key');

    if (key === 'Enter' && isUtilityButton) {
      return;
    }

    if (key === 'Enter' || key === '=') {
      event.preventDefault();
      flashKey('Enter');
      evaluateCurrent();
      return;
    }

    if (key === 'Backspace') {
      event.preventDefault();
      flashKey('Backspace');
      backspace();
      return;
    }

    if (key === 'Escape' || key === 'Delete') {
      event.preventDefault();
      flashKey('Escape');
      clearAll();
      return;
    }

    if (/^[0-9.()^%!+-]$/.test(key)) {
      event.preventDefault();
      flashKey(key);
      insertToken(key);
      return;
    }

    if (key === '*') {
      event.preventDefault();
      flashKey('*');
      insertToken('×');
      return;
    }

    if (key === '/') {
      event.preventDefault();
      flashKey('/');
      insertToken('÷');
      return;
    }

    if (/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      insertToken(key.toLowerCase());
    }
  }

  function bindEvents() {
    dom.keypad.addEventListener('click', (event) => {
      const button = event.target.closest('button.key');
      if (!button) return;

      const { action, insert } = button.dataset;
      if (action === 'clear') {
        clearAll();
      } else if (action === 'backspace') {
        backspace();
      } else if (action === 'evaluate') {
        evaluateCurrent();
      } else if (insert !== undefined) {
        insertToken(insert);
      }
    });

    dom.btnDeg.addEventListener('click', () => applyAngleMode('DEG'));
    dom.btnRad.addEventListener('click', () => applyAngleMode('RAD'));

    dom.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    dom.clearHistoryBtn.addEventListener('click', clearHistory);

    document.addEventListener('keydown', handleKeyDown);
  }

  function init() {
    loadPersistedState();
    applyTheme(state.theme);
    applyAngleMode(state.angleMode);
    renderHistory();
    renderDisplay();
    bindEvents();
  }

  init();
})();
