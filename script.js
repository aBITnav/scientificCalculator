/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

(() => {
  'use strict';

  const {
    evaluate,
    evaluateStatement,
    formatResult,
    formatEngineering,
    formatNumber,
    PHYSICAL_CONSTANTS,
  } = window.ScientificEvaluator;

  const Eng = window.EngineeringEngine;
  const { InteractiveGrapher, renderPhasorDiagram, buildCurveSvgData } = window.Grapher2D;
  const FamousLib = window.FamousGraphs || { CATEGORIES: [], FAMOUS_GRAPHS: [], getById: () => null, searchGraphs: () => [] };

  const STORAGE_KEYS = {
    theme: 'scicalc.v2.theme',
    angleMode: 'scicalc.v2.angleMode',
    numberFormat: 'scicalc.v2.format',
    decimals: 'scicalc.v2.decimals',
    memory: 'scicalc.v2.memory',
    variables: 'scicalc.v2.variables',
    history: 'scicalc.v2.history',
  };

  const MAX_HISTORY_ITEMS = 40;
  const MULTI_CHAR_TOKENS = [
    'asinh(', 'acosh(', 'atanh(', 'sinh(', 'cosh(', 'tanh(',
    'asin(', 'acos(', 'atan(', 'log10(', 'log2(', 'sqrt(', 'cbrt(',
    'floor(', 'round(', 'ceil(', 'nCr(', 'nPr(', 'gcd(', 'lcm(',
    'sin(', 'cos(', 'tan(', 'log(', 'ln(', 'exp(', 'abs(', ' mod ',
    'Ans', 'k_B', 'N_A', 'q_e', 'ε₀', 'μ₀', 'g₀', '√(',
  ];
  const CONTINUATION_OPS = new Set(['+', '-', '×', '÷', '*', '/', '^', '%', '!']);

  const state = {
    activeTab: 'scientific',
    mobileSubView: 'calc',
    expression: '',
    previousExpression: '',
    lastAnswer: 0,
    lastNumericValue: null,
    justEvaluated: false,
    angleMode: 'DEG',
    numberFormat: 'NORM',
    decimals: 3,
    theme: 'dark',
    memory: 0,
    variables: {},
    history: [],
    isSecondLayer: false,

    // Matrix state
    matrixSize: 2,

    // Complex state
    complexModes: { z1: 'rect', z2: 'rect' },
    lastComplexOp: 'parallel',

    // Polynomial state
    polyDegree: 2,

    // Programmer state
    progValue: 42,
    aluBase: 10,
    lastAluValue: 160,

    // Famous Graphs state
    famousCategory: 'All',
    famousQuery: '',
    selectedFamousId: FamousLib.FAMOUS_GRAPHS[0] ? FamousLib.FAMOUS_GRAPHS[0].id : null,
    famousShadeIntegral: true,
  };

  let grapher = null;
  let famousPreviewGrapher = null;
  const famousSvgCache = new Map();

  /* =========================================================================
   * STORAGE HELPERS
   * ========================================================================= */

  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch {
      // ignore storage errors
    }
  }

  function loadPersistedState() {
    const savedTheme = safeGet(STORAGE_KEYS.theme);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      state.theme = savedTheme;
    } else {
      state.theme = 'dark'; // Dark mode by default
    }

    const savedAngle = safeGet(STORAGE_KEYS.angleMode);
    if (savedAngle === 'DEG' || savedAngle === 'RAD' || savedAngle === 'GRAD') {
      state.angleMode = savedAngle;
    }

    const savedFormat = safeGet(STORAGE_KEYS.numberFormat);
    if (['NORM', 'ENG', 'SCI', 'FIX'].includes(savedFormat)) {
      state.numberFormat = savedFormat;
    }

    const savedDec = Number(safeGet(STORAGE_KEYS.decimals));
    if (Number.isInteger(savedDec) && savedDec >= 0 && savedDec <= 10) {
      state.decimals = savedDec;
    }

    const savedMem = Number(safeGet(STORAGE_KEYS.memory));
    if (Number.isFinite(savedMem)) {
      state.memory = savedMem;
    }

    try {
      const vars = JSON.parse(safeGet(STORAGE_KEYS.variables) || '{}');
      if (vars && typeof vars === 'object' && !Array.isArray(vars)) {
        Object.entries(vars).forEach(([k, v]) => {
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(k) && typeof v === 'number' && Number.isFinite(v)) {
            state.variables[k] = v;
          }
        });
      }
    } catch {
      state.variables = {};
    }

    try {
      const hist = JSON.parse(safeGet(STORAGE_KEYS.history) || '[]');
      if (Array.isArray(hist)) {
        state.history = hist
          .filter(
            (item) =>
              item &&
              typeof item.expression === 'string' &&
              typeof item.result === 'string' &&
              ['DEG', 'RAD', 'GRAD'].includes(item.angleMode)
          )
          .slice(0, MAX_HISTORY_ITEMS);
      }
    } catch {
      state.history = [];
    }
  }

  /* =========================================================================
   * GLOBAL THEME, ANGLE MODE, NUMBER FORMAT & TABS
   * ========================================================================= */

  const dom = {
    root: document.documentElement,
    themeToggle: document.getElementById('theme-toggle'),
    decimalsInput: document.getElementById('decimals-input'),
    decimalsControl: document.getElementById('decimals-control'),

    // Calculator
    displayInput: document.getElementById('display-expression'),
    displayPreview: document.getElementById('display-preview'),
    displayEngChip: document.getElementById('display-eng-chip'),
    prevExprLine: document.getElementById('expression-history-line'),
    angleBadge: document.getElementById('angle-badge'),
    formatBadge: document.getElementById('format-badge'),
    memoryBadge: document.getElementById('memory-badge'),
    btnSendToGraph: document.getElementById('btn-send-to-graph'),
    variablesList: document.getElementById('variables-list'),
    btnToggle2nd: document.getElementById('btn-toggle-2nd'),
    btnToggleConstants: document.getElementById('btn-toggle-constants'),
    closeConstants: document.getElementById('close-constants'),
    constantsDrawer: document.getElementById('constants-drawer'),
    constantsGrid: document.getElementById('constants-grid'),
    keypad: document.getElementById('keypad'),
    historyList: document.getElementById('history-list'),
    historyEmpty: document.getElementById('history-empty'),
    clearHistoryBtn: document.getElementById('clear-history'),
    splitWorkbench: document.querySelector('.split-workbench'),

    // Grapher
    graphCanvas: document.getElementById('graph-canvas'),
    graphPresets: document.getElementById('graph-presets'),
    graphHoverReadout: document.getElementById('graph-hover-readout'),
    graphInputsCartesian: document.getElementById('graph-inputs-cartesian'),
    graphInputsPolar: document.getElementById('graph-inputs-polar'),
    graphInputsParametric: document.getElementById('graph-inputs-parametric'),
    graphAnalysisBar: document.getElementById('graph-analysis-bar'),
    graphAnalysisOutput: document.getElementById('graph-analysis-output'),
    analysisFnLabel: document.getElementById('analysis-fn-label'),
  };

  function formatDisplayValue(num) {
    return formatNumber(num, { format: state.numberFormat, decimals: state.decimals });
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
    safeSet(STORAGE_KEYS.theme, theme);
    if (grapher) grapher.setTheme(theme);
    if (famousPreviewGrapher) famousPreviewGrapher.setTheme(theme);
    if (state.activeTab === 'complex') computeComplexOp(state.lastComplexOp);
  }

  function applyAngleMode(mode) {
    state.angleMode = mode;
    dom.angleBadge.textContent = mode;
    document.querySelectorAll('[data-angle]').forEach((btn) => {
      const active = btn.dataset.angle === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    safeSet(STORAGE_KEYS.angleMode, mode);
    if (grapher) grapher.setAngleMode(mode);
    renderCalculatorDisplay();
  }

  function applyNumberFormat(fmt) {
    state.numberFormat = fmt;
    dom.formatBadge.textContent = fmt === 'NORM' ? 'NORM' : `${fmt}(${state.decimals})`;
    document.querySelectorAll('[data-format]').forEach((btn) => {
      const active = btn.dataset.format === fmt;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    dom.decimalsControl.style.opacity = fmt === 'NORM' ? '0.55' : '1';
    safeSet(STORAGE_KEYS.numberFormat, fmt);
    renderCalculatorDisplay();
    updateMemoryBadge();
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.dataset.tab === tabId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const active = panel.id === `panel-${tabId}`;
      panel.classList.toggle('active', active);
      panel.hidden = !active;
    });

    if (tabId === 'scientific' && grapher) {
      window.requestAnimationFrame(() => grapher.resize());
    } else if (tabId === 'famous' && famousPreviewGrapher) {
      window.requestAnimationFrame(() => {
        famousPreviewGrapher.resize();
        const selected = FamousLib.getById(state.selectedFamousId) || FamousLib.FAMOUS_GRAPHS[0];
        if (selected) renderFamousPreview(selected);
      });
    } else if (tabId === 'complex') {
      window.requestAnimationFrame(() => computeComplexOp(state.lastComplexOp));
    }
  }

  /* =========================================================================
   * TAB 1: SCIENTIFIC CALCULATOR, MEMORY, VARIABLES & CONSTANTS
   * ========================================================================= */

  function setStatus(text, isError = false) {
    dom.displayPreview.textContent = text;
    dom.displayPreview.classList.toggle('is-error', isError);
  }

  function updateEngChip(num) {
    if (typeof num !== 'number' || !Number.isFinite(num) || num === 0) {
      dom.displayEngChip.hidden = true;
      return;
    }
    const eng = formatEngineering(num, Math.min(3, Math.max(1, state.decimals)));
    if (eng.prefix || state.numberFormat === 'ENG') {
      dom.displayEngChip.textContent = `SI: ${eng.siString} (${eng.formatted})`;
      dom.displayEngChip.hidden = false;
    } else {
      dom.displayEngChip.hidden = true;
    }
  }

  function updateMemoryBadge() {
    if (state.memory === 0) {
      dom.memoryBadge.hidden = true;
    } else {
      dom.memoryBadge.hidden = false;
      dom.memoryBadge.textContent = `M: ${formatResult(state.memory)}`;
    }
  }

  function renderVariablesBar() {
    dom.variablesList.textContent = '';
    const entries = Object.entries(state.variables);
    if (entries.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'vars-hint';
      hint.innerHTML = 'Define with <code>a = 9.81</code>';
      dom.variablesList.appendChild(hint);
      return;
    }

    entries.forEach(([name, val]) => {
      const chip = document.createElement('span');
      chip.className = 'var-chip';

      const useBtn = document.createElement('button');
      useBtn.type = 'button';
      useBtn.className = 'var-chip-use';
      useBtn.textContent = `${name} = ${formatResult(val)}`;
      useBtn.title = `Insert variable "${name}"`;
      useBtn.addEventListener('click', () => insertToken(name));

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'var-chip-del';
      delBtn.textContent = '×';
      delBtn.setAttribute('aria-label', `Delete variable ${name}`);
      delBtn.addEventListener('click', () => {
        delete state.variables[name];
        safeSet(STORAGE_KEYS.variables, JSON.stringify(state.variables));
        renderVariablesBar();
        if (grapher) grapher.setVariables(state.variables);
        renderCalculatorDisplay();
      });

      chip.append(useBtn, delBtn);
      dom.variablesList.appendChild(chip);
    });
  }

  function buildConstantsDrawer() {
    dom.constantsGrid.textContent = '';
    PHYSICAL_CONSTANTS.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'const-btn';
      btn.title = `Insert ${c.name} (${c.value} ${c.unit})`;

      const top = document.createElement('div');
      top.className = 'const-top';

      const sym = document.createElement('span');
      sym.className = 'const-sym';
      sym.textContent = c.symbol;

      const unit = document.createElement('span');
      unit.className = 'const-unit';
      unit.textContent = c.unit;

      top.append(sym, unit);

      const name = document.createElement('span');
      name.className = 'const-name';
      name.textContent = c.name;

      const val = document.createElement('span');
      val.className = 'const-val';
      val.textContent = formatResult(c.value);

      btn.append(top, name, val);
      btn.addEventListener('click', () => insertToken(c.insert));
      dom.constantsGrid.appendChild(btn);
    });
  }

  function renderCalculatorDisplay() {
    if (dom.displayInput.value !== state.expression) {
      dom.displayInput.value = state.expression;
    }
    dom.prevExprLine.textContent = state.previousExpression;

    if (!state.expression.trim()) {
      setStatus('');
      updateEngChip(null);
      return;
    }

    if (state.justEvaluated && typeof state.lastNumericValue === 'number') {
      const formatted = formatDisplayValue(state.lastNumericValue);
      setStatus(state.numberFormat === 'NORM' ? '' : `${state.numberFormat}: ${formatted}`);
      updateEngChip(state.lastNumericValue);
      return;
    }

    // Don't preview bare numbers unless ENG/SCI/FIX is active
    if (/^[+-]?\d*\.?\d+$/.test(state.expression.trim())) {
      const n = Number(state.expression.trim());
      if (Number.isFinite(n) && state.numberFormat !== 'NORM') {
        setStatus(`= ${formatDisplayValue(n)}`);
        updateEngChip(n);
      } else {
        setStatus('');
        updateEngChip(Number.isFinite(n) ? n : null);
      }
      return;
    }

    try {
      const previewVars = Object.assign({}, state.variables);
      const { value, assignedName } = evaluateStatement(state.expression, {
        angleMode: state.angleMode,
        ans: state.lastAnswer,
        variables: previewVars,
      });
      const out = formatDisplayValue(value);
      setStatus(assignedName ? `${assignedName} ← ${out}` : `= ${out}`, false);
      updateEngChip(value);
    } catch {
      setStatus('');
      updateEngChip(null);
    }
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

    if (token === '.' && (state.expression === '' || /[+\-×÷*/^%(,\s]$/.test(state.expression))) {
      state.expression += '0.';
    } else {
      state.expression += token;
    }
    renderCalculatorDisplay();
  }

  function backspace() {
    if (!state.expression) return;
    if (state.justEvaluated) state.justEvaluated = false;

    for (const token of MULTI_CHAR_TOKENS) {
      if (state.expression.endsWith(token)) {
        state.expression = state.expression.slice(0, -token.length);
        renderCalculatorDisplay();
        return;
      }
    }
    state.expression = state.expression.slice(0, -1);
    renderCalculatorDisplay();
  }

  function clearAll() {
    state.expression = '';
    state.previousExpression = '';
    state.justEvaluated = false;
    state.lastNumericValue = null;
    renderCalculatorDisplay();
  }

  function negateExpression() {
    const trimmed = state.expression.trim();
    if (!trimmed) {
      state.expression = '-';
    } else if (trimmed.startsWith('-(') && trimmed.endsWith(')')) {
      state.expression = trimmed.slice(2, -1);
    } else if (/^-?\d*\.?\d+$/.test(trimmed)) {
      state.expression = trimmed.startsWith('-') ? trimmed.slice(1) : `-${trimmed}`;
    } else {
      state.expression = `-(${trimmed})`;
    }
    state.justEvaluated = false;
    renderCalculatorDisplay();
  }

  function evaluateCurrent() {
    const exprToEval = state.expression.trim();
    if (!exprToEval) return;

    try {
      const { value, assignedName } = evaluateStatement(exprToEval, {
        angleMode: state.angleMode,
        ans: state.lastAnswer,
        variables: state.variables,
      });

      const formatted = formatResult(value);
      const displayFormatted = formatDisplayValue(value);

      state.lastAnswer = value;
      state.lastNumericValue = value;
      state.previousExpression = assignedName ? `${assignedName} = ${displayFormatted}` : `${exprToEval} =`;
      state.expression = formatted;
      state.justEvaluated = true;

      if (assignedName) {
        safeSet(STORAGE_KEYS.variables, JSON.stringify(state.variables));
        renderVariablesBar();
        if (grapher) grapher.setVariables(state.variables);
      }

      renderCalculatorDisplay();
      pushHistory(exprToEval, displayFormatted, state.angleMode);
    } catch (err) {
      setStatus(err && err.message ? err.message : 'Invalid expression', true);
      updateEngChip(null);
    }
  }

  function getCurrentValueForMemory() {
    const expr = state.expression.trim();
    if (!expr) return state.lastAnswer;
    return evaluate(expr, {
      angleMode: state.angleMode,
      ans: state.lastAnswer,
      variables: state.variables,
    });
  }

  function handleMemoryAction(action) {
    try {
      if (action === 'MC') {
        state.memory = 0;
        setStatus('Memory cleared');
      } else if (action === 'MR') {
        insertToken(formatResult(state.memory));
        return;
      } else if (action === 'MS') {
        state.memory = getCurrentValueForMemory();
        setStatus(`Stored M = ${formatResult(state.memory)}`);
      } else if (action === 'M+') {
        state.memory += getCurrentValueForMemory();
        setStatus(`M = ${formatResult(state.memory)}`);
      } else if (action === 'M-') {
        state.memory -= getCurrentValueForMemory();
        setStatus(`M = ${formatResult(state.memory)}`);
      }
      safeSet(STORAGE_KEYS.memory, String(state.memory));
      updateMemoryBadge();
    } catch (err) {
      setStatus(err.message || 'Cannot store invalid expression', true);
    }
  }

  function toggleSecondLayer() {
    state.isSecondLayer = !state.isSecondLayer;
    dom.btnToggle2nd.classList.toggle('active', state.isSecondLayer);
    dom.btnToggle2nd.setAttribute('aria-pressed', String(state.isSecondLayer));

    dom.keypad.querySelectorAll('button[data-alt-label]').forEach((btn) => {
      if (state.isSecondLayer) {
        btn.textContent = btn.dataset.altLabel;
        btn.dataset.insert = btn.dataset.altInsert;
      } else {
        const label = btn.dataset.primaryLabel;
        if (label === 'xʸ') {
          btn.innerHTML = 'x<sup>y</sup>';
        } else {
          btn.textContent = label;
        }
        btn.dataset.insert = btn.dataset.primaryInsert;
      }
    });
  }

  function renderHistory() {
    dom.historyList.textContent = '';
    const hasItems = state.history.length > 0;
    dom.historyEmpty.hidden = hasItems;
    dom.clearHistoryBtn.disabled = !hasItems;

    state.history.forEach((entry) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'history-item';
      btn.title = 'Click to reuse this expression';

      const exprRow = document.createElement('div');
      exprRow.className = 'history-expr-row';

      const modeBadge = document.createElement('span');
      modeBadge.className = 'history-mode';
      modeBadge.textContent = entry.angleMode;

      const exprSpan = document.createElement('span');
      exprSpan.className = 'history-expr';
      exprSpan.textContent = entry.expression;

      const resSpan = document.createElement('span');
      resSpan.className = 'history-result';
      resSpan.textContent = `= ${entry.result}`;

      exprRow.append(modeBadge, exprSpan);
      btn.append(exprRow, resSpan);
      btn.addEventListener('click', () => {
        state.expression = entry.expression;
        state.previousExpression = '';
        state.justEvaluated = false;
        if (entry.angleMode !== state.angleMode) {
          applyAngleMode(entry.angleMode);
        } else {
          renderCalculatorDisplay();
        }
        setMobileSubView('calc');
      });

      li.appendChild(btn);
      dom.historyList.appendChild(li);
    });
  }

  function pushHistory(expression, result, angleMode) {
    state.history.unshift({ expression, result, angleMode });
    if (state.history.length > MAX_HISTORY_ITEMS) {
      state.history.length = MAX_HISTORY_ITEMS;
    }
    safeSet(STORAGE_KEYS.history, JSON.stringify(state.history));
    renderHistory();
  }

  function setMobileSubView(view) {
    state.mobileSubView = view;
    if (dom.splitWorkbench) {
      dom.splitWorkbench.setAttribute('data-mobile-view', view);
    }
    document.querySelectorAll('.mobile-sub-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.subview === view);
    });
    if (view === 'graph' && grapher) {
      window.requestAnimationFrame(() => grapher.resize());
    }
  }

  /* =========================================================================
   * TAB 1 (RIGHT): INTERACTIVE 2D GRAPH PLOTTER
   * ========================================================================= */

  const GRAPH_PRESETS = {
    cartesian: [
      {
        label: 'Damped Sine',
        fns: ['exp(-0.2*x)*sin(3*x)', 'exp(-0.2*x)', '-exp(-0.2*x)', ''],
        visible: [true, true, true, false],
        bounds: [0, 'pi'],
      },
      {
        label: 'Cubic + Derivative',
        fns: ['x^3 - 3*x', '3*x^2 - 3', '', ''],
        visible: [true, true, false, false],
        bounds: [-2, 2],
      },
      {
        label: 'Gaussian Bell',
        fns: ['exp(-x^2/2)', 'exp(-x^2/2)/sqrt(2*pi)', '', ''],
        visible: [true, true, false, false],
        bounds: [-2, 2],
      },
      {
        label: 'Sinc Signal',
        fns: ['sin(x)/x', 'cos(x)/(1+0.1*x^2)', '', ''],
        visible: [true, false, false, false],
        bounds: ['-pi', 'pi'],
      },
      {
        label: 'Asymptotes (tan & 1/x)',
        fns: ['tan(x)', '1/x', '', ''],
        visible: [true, true, false, false],
        bounds: [0.2, 1.2],
      },
    ],
    polar: [
      { label: '8-Petal Rose', expr: '3*cos(4*theta)', min: '0', max: '2*pi' },
      { label: 'Cardioid', expr: '2*(1 + cos(theta))', min: '0', max: '2*pi' },
      { label: 'Archimedean Spiral', expr: '0.3*theta', min: '0', max: '6*pi' },
      { label: 'Butterfly Curve', expr: 'exp(cos(theta)) - 2*cos(4*theta) + sin(theta/12)^5', min: '0', max: '12*pi' },
    ],
    parametric: [
      { label: 'Lissajous (3:2)', x: '3*sin(3*t)', y: '3*sin(2*t)', min: '0', max: '2*pi' },
      { label: 'Hypotrochoid', x: '2.5*cos(t) + cos(2.5*t)', y: '2.5*sin(t) - sin(2.5*t)', min: '0', max: '4*pi' },
      { label: 'Damped Orbit', x: '4*exp(-0.08*t)*cos(2*t)', y: '4*exp(-0.08*t)*sin(2*t)', min: '0', max: '8*pi' },
    ],
  };

  function parseBoundExpression(str, fallback = 0) {
    const trimmed = String(str || '').trim();
    if (!trimmed) return fallback;
    return evaluate(trimmed, { angleMode: 'RAD', variables: state.variables });
  }

  function renderGraphPresets(mode) {
    dom.graphPresets.textContent = '';
    const presets = GRAPH_PRESETS[mode] || [];
    presets.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip';
      btn.textContent = p.label;
      btn.addEventListener('click', () => {
        if (mode === 'cartesian') {
          const rows = dom.graphInputsCartesian.querySelectorAll('.fn-row');
          rows.forEach((row, idx) => {
            const expr = p.fns[idx] || '';
            const vis = Boolean(p.visible[idx]);
            row.querySelector('.fn-input').value = expr;
            row.querySelector('.fn-toggle').checked = vis;
            const err = grapher.updateFunction(idx, { expr, visible: vis });
            setFnRowError(row, err);
          });
          setActiveGraphFunction(0);
          if (p.bounds) {
            document.getElementById('graph-int-a').value = String(p.bounds[0]);
            document.getElementById('graph-int-b').value = String(p.bounds[1]);
          }
          grapher.clearOverlays(false);
          dom.graphAnalysisOutput.textContent = '';
          grapher.resetViewport(8);
        } else if (mode === 'polar') {
          document.getElementById('polar-expr').value = p.expr;
          document.getElementById('polar-min').value = p.min;
          document.getElementById('polar-max').value = p.max;
          syncPolarInputs();
          grapher.resetViewport(6);
        } else if (mode === 'parametric') {
          document.getElementById('param-x').value = p.x;
          document.getElementById('param-y').value = p.y;
          document.getElementById('param-min').value = p.min;
          document.getElementById('param-max').value = p.max;
          syncParametricInputs();
          grapher.resetViewport(6);
        }
      });
      dom.graphPresets.appendChild(btn);
    });
  }

  function setFnRowError(row, errorMsg) {
    const errEl = row.querySelector('.fn-error');
    if (errorMsg) {
      errEl.textContent = 'Syntax err';
      errEl.title = errorMsg;
      errEl.hidden = false;
    } else {
      errEl.hidden = true;
    }
  }

  function setActiveGraphFunction(idx) {
    grapher.setActiveFunctionIndex(idx);
    dom.analysisFnLabel.textContent = `f${['₁', '₂', '₃', '₄'][idx]}(x)`;
    document.querySelectorAll('[data-active-fn]').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.activeFn) === idx);
    });
  }

  function syncPolarInputs() {
    const expr = document.getElementById('polar-expr').value;
    const minStr = document.getElementById('polar-min').value;
    const maxStr = document.getElementById('polar-max').value;
    const errEl = document.getElementById('polar-error');
    try {
      const thetaMin = parseBoundExpression(minStr, 0);
      const thetaMax = parseBoundExpression(maxStr, 2 * Math.PI);
      const err = grapher.updatePolar({ expr, thetaMin, thetaMax });
      errEl.textContent = err || '';
      errEl.hidden = !err;
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  }

  function syncParametricInputs() {
    const exprX = document.getElementById('param-x').value;
    const exprY = document.getElementById('param-y').value;
    const minStr = document.getElementById('param-min').value;
    const maxStr = document.getElementById('param-max').value;
    const errEl = document.getElementById('param-error');
    try {
      const tMin = parseBoundExpression(minStr, 0);
      const tMax = parseBoundExpression(maxStr, 2 * Math.PI);
      const err = grapher.updateParametric({ exprX, exprY, tMin, tMax });
      errEl.textContent = err || '';
      errEl.hidden = !err;
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    }
  }

  function switchGraphMode(mode) {
    grapher.setMode(mode);
    document.querySelectorAll('[data-graph-mode]').forEach((btn) => {
      const active = btn.dataset.graphMode === mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    dom.graphInputsCartesian.hidden = mode !== 'cartesian';
    dom.graphInputsPolar.hidden = mode !== 'polar';
    dom.graphInputsParametric.hidden = mode !== 'parametric';
    dom.graphAnalysisBar.hidden = mode !== 'cartesian';
    renderGraphPresets(mode);
    if (mode === 'polar') syncPolarInputs();
    if (mode === 'parametric') syncParametricInputs();
  }

  function initGrapher() {
    grapher = new InteractiveGrapher(dom.graphCanvas, {
      theme: state.theme,
      angleMode: state.angleMode,
      onHoverChange: (info) => {
        if (!info) {
          dom.graphHoverReadout.textContent = 'Scroll to zoom · Drag to pan · Hover for (x, y) & f′(x)';
          return;
        }
        const xStr = Eng.roundDisplay(info.x, 5);
        const yStr = Eng.roundDisplay(info.y, 5);
        if (info.mode === 'cartesian' && info.fnIndex !== null && Number.isFinite(info.slope)) {
          const sStr = Eng.roundDisplay(info.slope, 5);
          dom.graphHoverReadout.textContent = `f${info.fnIndex + 1}(${xStr}) = ${yStr}   |   f′(${xStr}) = ${sStr}`;
        } else {
          dom.graphHoverReadout.textContent = `Cursor: (${xStr}, ${yStr})`;
        }
      },
    });
    grapher.setVariables(state.variables);
    renderGraphPresets('cartesian');

    // Mode switch buttons
    document.querySelectorAll('[data-graph-mode]').forEach((btn) => {
      btn.addEventListener('click', () => switchGraphMode(btn.dataset.graphMode));
    });

    // Cartesian rows
    dom.graphInputsCartesian.querySelectorAll('.fn-row').forEach((row) => {
      const idx = Number(row.dataset.fnIndex);
      const toggle = row.querySelector('.fn-toggle');
      const input = row.querySelector('.fn-input');
      const activeBtn = row.querySelector('[data-active-fn]');

      toggle.addEventListener('change', () => {
        const err = grapher.updateFunction(idx, { visible: toggle.checked });
        setFnRowError(row, err);
      });

      input.addEventListener('input', () => {
        if (input.value.trim() && !toggle.checked) {
          toggle.checked = true;
        }
        const err = grapher.updateFunction(idx, { expr: input.value, visible: toggle.checked });
        setFnRowError(row, err);
      });

      activeBtn.addEventListener('click', () => setActiveGraphFunction(idx));
    });

    // Polar & Parametric listeners
    ['polar-expr', 'polar-min', 'polar-max'].forEach((id) => {
      document.getElementById(id).addEventListener('input', syncPolarInputs);
    });
    ['param-x', 'param-y', 'param-min', 'param-max'].forEach((id) => {
      document.getElementById(id).addEventListener('input', syncParametricInputs);
    });

    // Toolbar buttons
    document.getElementById('graph-zoom-in').addEventListener('click', () => grapher.zoomBy(0.75));
    document.getElementById('graph-zoom-out').addEventListener('click', () => grapher.zoomBy(1.33));
    document.getElementById('graph-reset').addEventListener('click', () => grapher.resetViewport(10));

    const gridBtn = document.getElementById('graph-grid-toggle');
    gridBtn.addEventListener('click', () => {
      const next = !grapher.showGrid;
      grapher.setShowGrid(next);
      gridBtn.classList.toggle('active', next);
      gridBtn.setAttribute('aria-pressed', String(next));
    });

    document.getElementById('graph-export-png').addEventListener('click', () => {
      grapher.exportPng(`scicalc-graph-${grapher.mode}.png`);
    });

    // Find Roots button
    document.getElementById('btn-graph-roots').addEventListener('click', () => {
      dom.graphAnalysisOutput.textContent = '';
      try {
        const roots = grapher.computeRootsOnViewport(grapher.activeFunctionIndex);
        const pill = document.createElement('span');
        pill.className = 'result-pill success';
        if (roots.length === 0) {
          pill.textContent = 'No roots found in current visible x-window.';
        } else {
          const preview = roots.slice(0, 8).map((r) => Eng.roundDisplay(r, 5)).join(', ');
          const extra = roots.length > 8 ? ` (+${roots.length - 8} more)` : '';
          pill.textContent = `Roots (${roots.length}): x = ${preview}${extra}`;
        }
        dom.graphAnalysisOutput.appendChild(pill);
      } catch (err) {
        const pill = document.createElement('span');
        pill.className = 'result-pill error';
        pill.textContent = err.message;
        dom.graphAnalysisOutput.appendChild(pill);
      }
    });

    // Definite Integral button
    document.getElementById('btn-graph-integral').addEventListener('click', () => {
      dom.graphAnalysisOutput.textContent = '';
      try {
        const a = parseBoundExpression(document.getElementById('graph-int-a').value, 0);
        const b = parseBoundExpression(document.getElementById('graph-int-b').value, Math.PI);
        const val = grapher.computeIntegralOverlay(a, b, grapher.activeFunctionIndex);
        const pill = document.createElement('span');
        pill.className = 'result-pill success';
        pill.textContent = `∫[${Eng.roundDisplay(a, 4)}, ${Eng.roundDisplay(b, 4)}] f${grapher.activeFunctionIndex + 1}(x) dx = ${Eng.roundDisplay(val, 8)}`;
        dom.graphAnalysisOutput.appendChild(pill);
      } catch (err) {
        const pill = document.createElement('span');
        pill.className = 'result-pill error';
        pill.textContent = err.message;
        dom.graphAnalysisOutput.appendChild(pill);
      }
    });

    document.getElementById('btn-graph-clear-overlays').addEventListener('click', () => {
      grapher.clearOverlays(true);
      dom.graphAnalysisOutput.textContent = '';
    });

    // Send expression from Calculator to Graph f1(x)
    dom.btnSendToGraph.addEventListener('click', () => {
      let expr = state.expression.trim();
      if (!expr) return;
      expr = expr.replace(/^(?:y|f\s*\(\s*x\s*\))\s*=\s*/i, '');
      switchGraphMode('cartesian');
      const row0 = dom.graphInputsCartesian.querySelector('.fn-row[data-fn-index="0"]');
      row0.querySelector('.fn-input').value = expr;
      row0.querySelector('.fn-toggle').checked = true;
      const err = grapher.updateFunction(0, { expr, visible: true });
      setFnRowError(row0, err);
      setActiveGraphFunction(0);
      setMobileSubView('graph');
    });
  }

  /* =========================================================================
   * TAB 2: FAMOUS GRAPHS & MATHEMATICAL INSIGHTS LIBRARY
   * ========================================================================= */

  function createFamousThumbSvg(graph) {
    if (famousSvgCache.has(graph.id)) {
      return famousSvgCache.get(graph.id).cloneNode(true);
    }

    const ns = 'http://www.w3.org/2000/svg';
    const data = buildCurveSvgData(graph, { width: 240, height: 118, padding: 10 });
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', data.viewBox);
    svg.setAttribute('class', 'famous-thumb-svg');
    svg.setAttribute('aria-hidden', 'true');

    if (data.axisX !== null) {
      const lineX = document.createElementNS(ns, 'line');
      lineX.setAttribute('x1', '8');
      lineX.setAttribute('x2', String(data.width - 8));
      lineX.setAttribute('y1', String(data.axisX));
      lineX.setAttribute('y2', String(data.axisX));
      lineX.setAttribute('class', 'famous-svg-axis');
      svg.appendChild(lineX);
    }

    if (data.axisY !== null) {
      const lineY = document.createElementNS(ns, 'line');
      lineY.setAttribute('x1', String(data.axisY));
      lineY.setAttribute('x2', String(data.axisY));
      lineY.setAttribute('y1', '8');
      lineY.setAttribute('y2', String(data.height - 8));
      lineY.setAttribute('class', 'famous-svg-axis');
      svg.appendChild(lineY);
    }

    data.paths.forEach((p, idx) => {
      if (!p.d) return;
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('d', p.d);
      let variant = idx === 0 ? 'primary' : 'secondary';
      if (graph.mode === 'polar') variant = 'polar';
      else if (graph.mode === 'parametric') variant = 'parametric';
      path.setAttribute('class', `famous-svg-path ${variant}`);
      svg.appendChild(path);
    });

    famousSvgCache.set(graph.id, svg);
    return svg.cloneNode(true);
  }

  function renderFamousCategoryPills() {
    const container = document.getElementById('famous-category-pills');
    if (!container) return;
    container.textContent = '';

    const allCount = FamousLib.FAMOUS_GRAPHS.length;
    const pills = [
      { label: 'All', count: allCount },
      ...FamousLib.CATEGORIES.map((cat) => ({
        label: cat,
        count: FamousLib.getByCategory(cat).length,
      })),
    ];

    pills.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `famous-cat-pill${state.famousCategory === p.label ? ' active' : ''}`;
      btn.setAttribute('aria-pressed', String(state.famousCategory === p.label));

      const lbl = document.createElement('span');
      lbl.textContent = p.label;
      const cnt = document.createElement('span');
      cnt.className = 'famous-cat-count';
      cnt.textContent = `(${p.count})`;

      btn.append(lbl, cnt);
      btn.addEventListener('click', () => {
        state.famousCategory = p.label;
        renderFamousCategoryPills();
        const matches = renderFamousGrid();
        if (matches.length > 0 && !matches.some((g) => g.id === state.selectedFamousId)) {
          selectFamousGraph(matches[0].id);
        }
      });
      container.appendChild(btn);
    });
  }

  function renderFamousGrid() {
    const grid = document.getElementById('famous-grid');
    const emptyEl = document.getElementById('famous-empty');
    const countEl = document.getElementById('famous-count');
    if (!grid) return [];

    const matches = FamousLib.searchGraphs(state.famousQuery, state.famousCategory);
    const total = FamousLib.FAMOUS_GRAPHS.length;
    if (countEl) {
      countEl.textContent = `Showing ${matches.length} of ${total} curves`;
    }

    grid.textContent = '';
    if (emptyEl) emptyEl.hidden = matches.length > 0;

    matches.forEach((graph) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `famous-card${graph.id === state.selectedFamousId ? ' active' : ''}`;
      card.dataset.famousId = graph.id;
      card.setAttribute('role', 'option');
      card.setAttribute('aria-selected', String(graph.id === state.selectedFamousId));

      const thumbBox = document.createElement('div');
      thumbBox.className = 'famous-thumb-box';
      thumbBox.appendChild(createFamousThumbSvg(graph));

      const modeTag = document.createElement('span');
      modeTag.className = 'famous-thumb-mode';
      modeTag.textContent = graph.mode;
      thumbBox.appendChild(modeTag);

      const meta = document.createElement('div');
      meta.className = 'famous-card-meta';
      const badge = document.createElement('span');
      badge.className = 'famous-card-badge';
      badge.textContent = graph.badge;
      const domain = document.createElement('span');
      domain.className = 'famous-card-domain';
      domain.textContent = graph.domainHint || '';
      meta.append(badge, domain);

      const title = document.createElement('h3');
      title.className = 'famous-card-title';
      title.textContent = graph.name;

      const eq = document.createElement('div');
      eq.className = 'famous-card-eq';
      eq.textContent = graph.equationDisplay;
      eq.title = graph.equationDisplay;

      const summary = document.createElement('p');
      summary.className = 'famous-card-summary';
      summary.textContent = graph.summary;

      card.append(thumbBox, meta, title, eq, summary);
      card.addEventListener('click', () => {
        selectFamousGraph(graph.id);
        if (window.innerWidth <= 1060) {
          const insp = document.getElementById('famous-inspector');
          if (insp) insp.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });

      grid.appendChild(card);
    });

    return matches;
  }

  function renderFamousPreview(graph) {
    if (!famousPreviewGrapher || !graph) return;
    const integralBtn = document.getElementById('btn-famous-preview-integral');
    const integralBar = document.getElementById('famous-insp-integral-bar');

    const hasIntegral = graph.mode === 'cartesian' && Boolean(graph.integralRange);
    if (integralBtn) {
      integralBtn.hidden = !hasIntegral;
      integralBtn.classList.toggle('active', state.famousShadeIntegral);
      integralBtn.setAttribute('aria-pressed', String(state.famousShadeIntegral));
    }

    const res = famousPreviewGrapher.loadPresetGraph(graph, {
      angleMode: 'RAD',
      shadeIntegral: hasIntegral && state.famousShadeIntegral,
    });

    if (integralBar) {
      if (hasIntegral && state.famousShadeIntegral && Number.isFinite(res.integralValue)) {
        const ir = graph.integralRange;
        const aLabel = ir.aExpr || Eng.roundDisplay(ir.a, 3);
        const bLabel = ir.bExpr || Eng.roundDisplay(ir.b, 3);
        const note = ir.label ? ` — ${ir.label}` : '';
        integralBar.textContent = `∫[${aLabel}, ${bLabel}] f₁(x) dx = ${Eng.roundDisplay(res.integralValue, 6)}${note}`;
        integralBar.hidden = false;
      } else {
        integralBar.hidden = true;
      }
    }
  }

  function setFamousFeedback(text) {
    const el = document.getElementById('famous-action-feedback');
    if (!el) return;
    el.textContent = text;
    if (text) {
      window.clearTimeout(el._timer);
      el._timer = window.setTimeout(() => {
        el.textContent = '';
      }, 3200);
    }
  }

  function selectFamousGraph(graphId) {
    const graph = FamousLib.getById(graphId) || FamousLib.FAMOUS_GRAPHS[0];
    if (!graph) return;
    state.selectedFamousId = graph.id;

    // Highlight active card
    document.querySelectorAll('.famous-card').forEach((card) => {
      const active = card.dataset.famousId === graph.id;
      card.classList.toggle('active', active);
      card.setAttribute('aria-selected', String(active));
    });

    // Populate inspector header & copy
    document.getElementById('famous-insp-category').textContent = graph.category;
    document.getElementById('famous-insp-mode').textContent =
      graph.mode.charAt(0).toUpperCase() + graph.mode.slice(1);
    document.getElementById('famous-insp-domain').textContent = graph.domainHint || '';
    document.getElementById('famous-insp-title').textContent = graph.name;
    document.getElementById('famous-insp-equation').textContent = graph.equationDisplay;
    document.getElementById('famous-insp-summary').textContent = graph.summary;

    const insightsEl = document.getElementById('famous-insp-insights');
    insightsEl.textContent = '';
    (graph.mathInsights || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      insightsEl.appendChild(li);
    });

    const appsEl = document.getElementById('famous-insp-apps');
    appsEl.textContent = '';
    (graph.realWorldApps || []).forEach((item) => {
      const li = document.createElement('li');
      li.textContent = item;
      appsEl.appendChild(li);
    });

    document.getElementById('famous-insp-dyk').textContent = graph.didYouKnow || '';

    // Overlay button is for Cartesian multi-curve comparison
    const overlayBtn = document.getElementById('btn-famous-overlay');
    if (overlayBtn) {
      const isCart = graph.mode === 'cartesian';
      overlayBtn.disabled = !isCart;
      overlayBtn.textContent = isCart ? 'Overlay on Current Graph' : 'Overlay (Cartesian only)';
      overlayBtn.title = isCart
        ? 'Append this curve alongside your active Cartesian plot for side-by-side comparison'
        : 'Multi-curve overlay is available for Cartesian curves — use "Open in Interactive Grapher" for Polar/Parametric curves';
    }

    setFamousFeedback('');
    renderFamousPreview(graph);
  }

  function openFamousInMainGrapher(graph) {
    if (!graph || !grapher) return;

    // Ensure RAD angle mode so all trig, polar & parametric equations match canonical form
    if (state.angleMode !== 'RAD') {
      applyAngleMode('RAD');
    }

    // Switch to Scientific & Graph tab + Graph subview on mobile
    switchTab('scientific');
    setMobileSubView('graph');

    // Update mode toggle UI & visible input panels
    document.querySelectorAll('[data-graph-mode]').forEach((btn) => {
      const active = btn.dataset.graphMode === graph.mode;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    dom.graphInputsCartesian.hidden = graph.mode !== 'cartesian';
    dom.graphInputsPolar.hidden = graph.mode !== 'polar';
    dom.graphInputsParametric.hidden = graph.mode !== 'parametric';
    dom.graphAnalysisBar.hidden = graph.mode !== 'cartesian';
    renderGraphPresets(graph.mode);

    // Populate input controls to mirror the preset
    if (graph.mode === 'cartesian') {
      const rows = dom.graphInputsCartesian.querySelectorAll('.fn-row');
      rows.forEach((row, idx) => {
        const expr = (graph.expressions && graph.expressions[idx]) || '';
        const vis = Boolean(expr.trim());
        row.querySelector('.fn-input').value = expr;
        row.querySelector('.fn-toggle').checked = vis;
        setFnRowError(row, null);
      });
      setActiveGraphFunction(0);
      if (graph.integralRange) {
        document.getElementById('graph-int-a').value = String(graph.integralRange.aExpr || graph.integralRange.a);
        document.getElementById('graph-int-b').value = String(graph.integralRange.bExpr || graph.integralRange.b);
      }
    } else if (graph.mode === 'polar') {
      const range = graph.paramRange || { minExpr: '0', maxExpr: '2*pi' };
      document.getElementById('polar-expr').value = (graph.expressions && graph.expressions[0]) || '';
      document.getElementById('polar-min').value = String(range.minExpr !== undefined ? range.minExpr : range.min);
      document.getElementById('polar-max').value = String(range.maxExpr !== undefined ? range.maxExpr : range.max);
      document.getElementById('polar-error').hidden = true;
    } else if (graph.mode === 'parametric') {
      const range = graph.paramRange || { minExpr: '0', maxExpr: '2*pi' };
      document.getElementById('param-x').value = (graph.expressions && graph.expressions[0]) || '';
      document.getElementById('param-y').value = (graph.expressions && graph.expressions[1]) || '';
      document.getElementById('param-min').value = String(range.minExpr !== undefined ? range.minExpr : range.min);
      document.getElementById('param-max').value = String(range.maxExpr !== undefined ? range.maxExpr : range.max);
      document.getElementById('param-error').hidden = true;
    }

    // Resize canvas first (since panel just became visible) then load preset with exact viewport & integral
    window.requestAnimationFrame(() => {
      grapher.resize();
      const res = grapher.loadPresetGraph(graph, {
        angleMode: 'RAD',
        shadeIntegral: graph.mode === 'cartesian' && Boolean(graph.integralRange),
      });
      dom.graphAnalysisOutput.textContent = '';
      if (graph.mode === 'cartesian' && graph.integralRange && Number.isFinite(res.integralValue)) {
        const pill = document.createElement('span');
        pill.className = 'result-pill success';
        const ir = graph.integralRange;
        pill.textContent = `${graph.name} · ∫[${ir.aExpr || ir.a}, ${ir.bExpr || ir.b}] f₁(x) dx = ${Eng.roundDisplay(res.integralValue, 6)}`;
        dom.graphAnalysisOutput.appendChild(pill);
      }
    });
  }

  function overlayFamousOnCurrentGraph(graph) {
    if (!graph || graph.mode !== 'cartesian' || !grapher) return;
    const expr = (graph.expressions && graph.expressions[0]) || '';
    if (!expr) return;

    if (state.angleMode !== 'RAD') {
      applyAngleMode('RAD');
    }

    switchTab('scientific');
    setMobileSubView('graph');

    if (grapher.mode !== 'cartesian') {
      switchGraphMode('cartesian');
    }

    const rows = Array.from(dom.graphInputsCartesian.querySelectorAll('.fn-row'));
    // Pick an existing slot if already present, else first empty/hidden slot in f2..f4, else f4
    let targetIdx = rows.findIndex((r) => r.querySelector('.fn-input').value.trim() === expr);
    if (targetIdx === -1) {
      targetIdx = rows.findIndex((r, i) => i > 0 && (!r.querySelector('.fn-input').value.trim() || !r.querySelector('.fn-toggle').checked));
    }
    if (targetIdx === -1) {
      targetIdx = rows.length - 1;
    }

    const targetRow = rows[targetIdx];
    targetRow.querySelector('.fn-input').value = expr;
    targetRow.querySelector('.fn-toggle').checked = true;
    const err = grapher.updateFunction(targetIdx, { expr, visible: true });
    setFnRowError(targetRow, err);
    setActiveGraphFunction(targetIdx);

    dom.graphAnalysisOutput.textContent = '';
    const pill = document.createElement('span');
    pill.className = 'result-pill success';
    pill.textContent = `Overlaid "${graph.name}" onto f${['₁', '₂', '₃', '₄'][targetIdx]}(x)`;
    dom.graphAnalysisOutput.appendChild(pill);

    window.requestAnimationFrame(() => grapher.resize());
  }

  function initFamousGraphsTab() {
    const badge = document.getElementById('famous-tab-badge');
    if (badge) badge.textContent = String(FamousLib.FAMOUS_GRAPHS.length);

    const previewCanvas = document.getElementById('famous-preview-canvas');
    const previewReadout = document.getElementById('famous-preview-readout');

    if (previewCanvas) {
      famousPreviewGrapher = new InteractiveGrapher(previewCanvas, {
        theme: state.theme,
        angleMode: 'RAD',
        onHoverChange: (info) => {
          if (!previewReadout) return;
          if (!info) {
            previewReadout.textContent = 'Scroll to zoom · Drag to pan · Hover to trace';
            return;
          }
          const xStr = Eng.roundDisplay(info.x, 4);
          const yStr = Eng.roundDisplay(info.y, 4);
          if (info.mode === 'cartesian' && info.fnIndex !== null && Number.isFinite(info.slope)) {
            previewReadout.textContent = `f${info.fnIndex + 1}(${xStr}) = ${yStr}  |  f′ = ${Eng.roundDisplay(info.slope, 4)}`;
          } else {
            previewReadout.textContent = `(${xStr}, ${yStr})`;
          }
        },
      });
    }

    // Search & clear controls
    const searchInput = document.getElementById('famous-search');
    const clearBtn = document.getElementById('famous-search-clear');
    const resetFilterBtn = document.getElementById('btn-famous-reset-filter');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.famousQuery = searchInput.value;
        if (clearBtn) clearBtn.hidden = !searchInput.value;
        renderFamousGrid();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        state.famousQuery = '';
        if (searchInput) searchInput.value = '';
        clearBtn.hidden = true;
        renderFamousGrid();
      });
    }

    if (resetFilterBtn) {
      resetFilterBtn.addEventListener('click', () => {
        state.famousCategory = 'All';
        state.famousQuery = '';
        if (searchInput) searchInput.value = '';
        if (clearBtn) clearBtn.hidden = true;
        renderFamousCategoryPills();
        renderFamousGrid();
      });
    }

    // Inspector preview controls
    const previewResetBtn = document.getElementById('btn-famous-preview-reset');
    if (previewResetBtn) {
      previewResetBtn.addEventListener('click', () => {
        const current = FamousLib.getById(state.selectedFamousId);
        if (current) renderFamousPreview(current);
      });
    }

    const previewIntegralBtn = document.getElementById('btn-famous-preview-integral');
    if (previewIntegralBtn) {
      previewIntegralBtn.addEventListener('click', () => {
        state.famousShadeIntegral = !state.famousShadeIntegral;
        const current = FamousLib.getById(state.selectedFamousId);
        if (current) renderFamousPreview(current);
      });
    }

    // Action buttons
    const openBtn = document.getElementById('btn-famous-open-grapher');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        const current = FamousLib.getById(state.selectedFamousId);
        if (current) openFamousInMainGrapher(current);
      });
    }

    const overlayBtn = document.getElementById('btn-famous-overlay');
    if (overlayBtn) {
      overlayBtn.addEventListener('click', () => {
        const current = FamousLib.getById(state.selectedFamousId);
        if (current && current.mode === 'cartesian') {
          overlayFamousOnCurrentGraph(current);
        }
      });
    }

    const copyBtn = document.getElementById('btn-famous-copy-eq');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const current = FamousLib.getById(state.selectedFamousId);
        if (!current) return;
        const text =
          current.mode === 'parametric'
            ? `x(t) = ${current.expressions[0]}; y(t) = ${current.expressions[1]}`
            : current.mode === 'polar'
              ? `r(theta) = ${current.expressions[0]}`
              : current.expressions.join('  |  ');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(
            () => setFamousFeedback('Copied evaluator equation to clipboard!'),
            () => setFamousFeedback(`Equation: ${text}`)
          );
        } else {
          setFamousFeedback(`Equation: ${text}`);
        }
      });
    }

    renderFamousCategoryPills();
    renderFamousGrid();
    if (state.selectedFamousId) {
      selectFamousGraph(state.selectedFamousId);
    }
  }

  /* =========================================================================
   * TAB 3: MATRIX & LINEAR SYSTEMS (Ax = b)
   * ========================================================================= */

  const MATRIX_PRESETS = {
    2: {
      system: { A: [[3, 2], [1, -4]], B: [[2, -1], [5, 3]], b: [16, -4] },
      rotation: { A: [[0.7071, -0.7071], [0.7071, 0.7071]], B: [[1, 0], [0, 1]], b: [1, 0] },
      identity: { A: [[1, 0], [0, 1]], B: [[1, 0], [0, 1]], b: [1, 1] },
      clear: { A: [[0, 0], [0, 0]], B: [[0, 0], [0, 0]], b: [0, 0] },
    },
    3: {
      system: {
        A: [[2, 1, -1], [-3, -1, 2], [-2, 1, 2]],
        B: [[1, 2, 0], [0, 1, 3], [2, -1, 1]],
        b: [8, -11, -3],
      },
      rotation: {
        A: [[0.7071, -0.7071, 0], [0.7071, 0.7071, 0], [0, 0, 1]],
        B: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
        b: [1, 0, 1],
      },
      identity: {
        A: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
        B: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
        b: [1, 1, 1],
      },
      clear: {
        A: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
        B: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
        b: [0, 0, 0],
      },
    },
  };

  function buildMatrixInputs(size, presetKey = 'system') {
    state.matrixSize = size;
    const preset = MATRIX_PRESETS[size][presetKey] || MATRIX_PRESETS[size].system;
    const gridA = document.getElementById('matrix-a-grid');
    const gridB = document.getElementById('matrix-b-grid');
    const vecB = document.getElementById('vector-b-grid');

    gridA.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
    gridB.style.gridTemplateColumns = `repeat(${size}, minmax(0, 1fr))`;
    vecB.style.gridTemplateRows = `repeat(${size}, minmax(0, 1fr))`;

    gridA.textContent = '';
    gridB.textContent = '';
    vecB.textContent = '';

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const inpA = document.createElement('input');
        inpA.type = 'number';
        inpA.step = 'any';
        inpA.className = 'matrix-cell';
        inpA.value = String(preset.A[r][c]);
        inpA.dataset.r = String(r);
        inpA.dataset.c = String(c);
        inpA.setAttribute('aria-label', `A[${r + 1},${c + 1}]`);
        gridA.appendChild(inpA);

        const inpB = document.createElement('input');
        inpB.type = 'number';
        inpB.step = 'any';
        inpB.className = 'matrix-cell';
        inpB.value = String(preset.B[r][c]);
        inpB.dataset.r = String(r);
        inpB.dataset.c = String(c);
        inpB.setAttribute('aria-label', `B[${r + 1},${c + 1}]`);
        gridB.appendChild(inpB);
      }

      const inpVec = document.createElement('input');
      inpVec.type = 'number';
      inpVec.step = 'any';
      inpVec.className = 'matrix-cell';
      inpVec.value = String(preset.b[r]);
      inpVec.dataset.r = String(r);
      inpVec.setAttribute('aria-label', `b[${r + 1}]`);
      vecB.appendChild(inpVec);
    }
  }

  function readMatrix(containerId) {
    const n = state.matrixSize;
    const M = Array.from({ length: n }, () => Array(n).fill(0));
    document.getElementById(containerId).querySelectorAll('input').forEach((inp) => {
      const r = Number(inp.dataset.r);
      const c = Number(inp.dataset.c);
      const v = Number(inp.value);
      if (!Number.isFinite(v)) throw new Error(`Invalid number at [${r + 1},${c + 1}]`);
      M[r][c] = v;
    });
    return M;
  }

  function readVector(containerId) {
    const vec = [];
    document.getElementById(containerId).querySelectorAll('input').forEach((inp) => {
      const v = Number(inp.value);
      if (!Number.isFinite(v)) throw new Error('Invalid number in vector b');
      vec.push(v);
    });
    return vec;
  }

  function renderMatrixTable(M) {
    const grid = document.createElement('div');
    grid.className = 'matrix-bracket-out';
    grid.style.gridTemplateColumns = `repeat(${M[0].length}, auto)`;
    M.forEach((row) => {
      row.forEach((v) => {
        const cell = document.createElement('span');
        cell.className = 'matrix-out-val';
        cell.textContent = Eng.roundDisplay(v, 6);
        grid.appendChild(cell);
      });
    });
    return grid;
  }

  function runMatrixOp(op) {
    const stage = document.getElementById('matrix-result-area');
    const badge = document.getElementById('matrix-op-badge');
    stage.textContent = '';

    const labels = {
      add: 'A + B',
      sub: 'A − B',
      mul: 'A × B',
      det: 'det(A)',
      transpose: 'Aᵀ',
      inverse: 'A⁻¹',
      solve: 'Ax = b',
    };
    badge.textContent = labels[op] || op;

    try {
      const A = readMatrix('matrix-a-grid');
      if (op === 'add') {
        const B = readMatrix('matrix-b-grid');
        stage.appendChild(renderMatrixTable(Eng.matrixAdd(A, B)));
      } else if (op === 'sub') {
        const B = readMatrix('matrix-b-grid');
        stage.appendChild(renderMatrixTable(Eng.matrixSubtract(A, B)));
      } else if (op === 'mul') {
        const B = readMatrix('matrix-b-grid');
        stage.appendChild(renderMatrixTable(Eng.matrixMultiply(A, B)));
      } else if (op === 'det') {
        const det = Eng.matrixDeterminant(A);
        const box = document.createElement('div');
        box.className = 'metric-box';
        box.innerHTML = `<span class="metric-label">Determinant det(A)</span><span class="metric-val">${Eng.roundDisplay(det, 8)}</span>`;
        stage.appendChild(box);
        const note = document.createElement('span');
        note.className = 'empty-note';
        note.textContent = Math.abs(det) < 1e-12 ? 'Matrix A is singular (non-invertible).' : 'Matrix A is nonsingular (invertible).';
        stage.appendChild(note);
      } else if (op === 'transpose') {
        stage.appendChild(renderMatrixTable(Eng.matrixTranspose(A)));
      } else if (op === 'inverse') {
        stage.appendChild(renderMatrixTable(Eng.matrixInverse(A)));
      } else if (op === 'solve') {
        const b = readVector('vector-b-grid');
        const { solution, determinant, steps } = Eng.solveLinearSystem(A, b);
        const solRow = document.createElement('div');
        solRow.className = 'complex-result-cards';
        solution.forEach((val, idx) => {
          const card = document.createElement('div');
          card.className = 'metric-box';
          const lbl = document.createElement('span');
          lbl.className = 'metric-label';
          lbl.textContent = `x${idx + 1}`;
          const mval = document.createElement('span');
          mval.className = 'metric-val';
          mval.textContent = Eng.roundDisplay(val, 7);
          card.append(lbl, mval);
          solRow.appendChild(card);
        });
        stage.appendChild(solRow);

        const detPill = document.createElement('span');
        detPill.className = 'result-pill';
        detPill.textContent = `det(A) = ${Eng.roundDisplay(determinant, 6)}`;
        stage.appendChild(detPill);

        const ol = document.createElement('ol');
        ol.className = 'steps-list';
        steps.forEach((s) => {
          const li = document.createElement('li');
          li.textContent = s;
          ol.appendChild(li);
        });
        stage.appendChild(ol);
      }
    } catch (err) {
      const e = document.createElement('div');
      e.className = 'inline-error';
      e.textContent = err.message;
      stage.appendChild(e);
    }
  }

  function initMatrixTab() {
    buildMatrixInputs(2, 'system');

    document.querySelectorAll('[data-matrix-size]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sz = Number(btn.dataset.matrixSize);
        document.querySelectorAll('[data-matrix-size]').forEach((b) => b.classList.toggle('active', b === btn));
        buildMatrixInputs(sz, 'system');
        runMatrixOp('solve');
      });
    });

    document.querySelectorAll('[data-mat-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        buildMatrixInputs(state.matrixSize, btn.dataset.matPreset);
      });
    });

    document.querySelectorAll('[data-mat-op]').forEach((btn) => {
      btn.addEventListener('click', () => runMatrixOp(btn.dataset.matOp));
    });

    runMatrixOp('solve');
  }

  /* =========================================================================
   * TAB 3: COMPLEX NUMBERS & AC PHASORS
   * ========================================================================= */

  function readComplexOperand(prefix) {
    const mode = state.complexModes[prefix];
    if (mode === 'rect') {
      const re = Number(document.getElementById(`${prefix}-re`).value);
      const im = Number(document.getElementById(`${prefix}-im`).value);
      return Eng.Complex.rect(re, im);
    }
    const r = Number(document.getElementById(`${prefix}-r`).value);
    const deg = Number(document.getElementById(`${prefix}-deg`).value);
    return Eng.Complex.fromPolar(r, deg);
  }

  function syncComplexReadouts() {
    ['z1', 'z2'].forEach((prefix) => {
      try {
        const z = readComplexOperand(prefix);
        const polar = Eng.Complex.toPolar(z);
        const readout = document.getElementById(`${prefix}-alt-readout`);
        if (state.complexModes[prefix] === 'rect') {
          document.getElementById(`${prefix}-r`).value = Eng.roundDisplay(polar.r, 6);
          document.getElementById(`${prefix}-deg`).value = Eng.roundDisplay(polar.deg, 5);
          readout.textContent = `Polar: ${Eng.Complex.formatPolar(z, 5)}`;
        } else {
          document.getElementById(`${prefix}-re`).value = Eng.roundDisplay(z.re, 6);
          document.getElementById(`${prefix}-im`).value = Eng.roundDisplay(z.im, 6);
          readout.textContent = `Rect: ${Eng.Complex.formatRect(z, 5)}`;
        }
      } catch {
        // ignore transient editing states
      }
    });
  }

  function computeComplexOp(op) {
    state.lastComplexOp = op;
    const readout = document.getElementById('complex-result-readout');
    const badge = document.getElementById('complex-op-badge');
    const canvas = document.getElementById('phasor-canvas');
    readout.textContent = '';

    const opLabels = {
      add: 'Z₁ + Z₂',
      sub: 'Z₁ − Z₂',
      mul: 'Z₁ × Z₂',
      div: 'Z₁ ÷ Z₂',
      conj: 'Z₁* (Conjugate)',
      magphase: '|Z₁| & ∠Z₁',
      parallel: 'Z₁ || Z₂ (Parallel)',
    };
    badge.textContent = opLabels[op] || op;

    try {
      const z1 = readComplexOperand('z1');
      const z2 = readComplexOperand('z2');
      let out;
      if (op === 'add') out = Eng.Complex.add(z1, z2);
      else if (op === 'sub') out = Eng.Complex.sub(z1, z2);
      else if (op === 'mul') out = Eng.Complex.mul(z1, z2);
      else if (op === 'div') out = Eng.Complex.div(z1, z2);
      else if (op === 'conj') out = Eng.Complex.conj(z1);
      else if (op === 'magphase') out = z1;
      else out = Eng.Complex.parallel(z1, z2);

      const polar = Eng.Complex.toPolar(out);
      const metrics = [
        { label: 'Rectangular (a + bi)', value: Eng.Complex.formatRect(out, 6) },
        { label: 'Polar (r ∠ θ°)', value: Eng.Complex.formatPolar(out, 6) },
        { label: 'Magnitude |Z|', value: Eng.roundDisplay(polar.r, 7) },
        { label: 'Phase ∠Z', value: `${Eng.roundDisplay(polar.deg, 5)}° (${Eng.roundDisplay(polar.rad, 5)} rad)` },
      ];

      metrics.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'metric-box';
        const lbl = document.createElement('span');
        lbl.className = 'metric-label';
        lbl.textContent = m.label;
        const val = document.createElement('span');
        val.className = 'metric-val';
        val.textContent = m.value;
        card.append(lbl, val);
        readout.appendChild(card);
      });

      const vectors = [
        { z: z1, color: '#38bdf8', label: 'Z₁', bold: false },
        { z: z2, color: '#a78bfa', label: 'Z₂', bold: false },
        { z: out, color: '#34d399', label: 'Out', bold: true },
      ];
      renderPhasorDiagram(canvas, vectors, state.theme);
    } catch (err) {
      const e = document.createElement('div');
      e.className = 'inline-error';
      e.style.gridColumn = '1 / -1';
      e.textContent = err.message;
      readout.appendChild(e);
    }
  }

  function initComplexTab() {
    document.querySelectorAll('[data-z-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [prefix, mode] = btn.dataset.zMode.split(':');
        syncComplexReadouts();
        state.complexModes[prefix] = mode;
        document.querySelectorAll(`[data-z-mode^="${prefix}:"]`).forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        document.getElementById(`${prefix}-rect-fields`).hidden = mode !== 'rect';
        document.getElementById(`${prefix}-polar-fields`).hidden = mode !== 'polar';
        syncComplexReadouts();
      });
    });

    ['z1-re', 'z1-im', 'z1-r', 'z1-deg', 'z2-re', 'z2-im', 'z2-r', 'z2-deg'].forEach((id) => {
      document.getElementById(id).addEventListener('input', () => {
        syncComplexReadouts();
        computeComplexOp(state.lastComplexOp);
      });
    });

    document.querySelectorAll('[data-complex-op]').forEach((btn) => {
      btn.addEventListener('click', () => computeComplexOp(btn.dataset.complexOp));
    });

    syncComplexReadouts();
    computeComplexOp('parallel');
  }

  /* =========================================================================
   * TAB 4: EQUATION SOLVER, CALCULUS & ENGINEERING UNIT CONVERTER
   * ========================================================================= */

  function solvePolynomialUI() {
    const out = document.getElementById('poly-result');
    out.textContent = '';
    try {
      const a = Number(document.getElementById('poly-a').value);
      const b = Number(document.getElementById('poly-b').value);
      const c = Number(document.getElementById('poly-c').value);
      const d = Number(document.getElementById('poly-d').value);

      const res = state.polyDegree === 2 ? Eng.solveQuadratic(a, b, c) : Eng.solveCubic(a, b, c, d);

      const summary = document.createElement('div');
      summary.className = 'result-pill success';
      summary.textContent = `${res.summary}${res.discriminant !== null ? ` · Δ = ${Eng.roundDisplay(res.discriminant, 6)}` : ''}`;
      out.appendChild(summary);

      const rootsBox = document.createElement('div');
      rootsBox.className = 'stack-fields';
      res.roots.forEach((r, idx) => {
        const line = document.createElement('div');
        line.className = 'metric-box';
        const lbl = document.createElement('span');
        lbl.className = 'metric-label';
        lbl.textContent = `Root x${idx + 1}`;
        const val = document.createElement('span');
        val.className = 'metric-val';
        val.textContent = Eng.Complex.formatRect(r, 7);
        line.append(lbl, val);
        rootsBox.appendChild(line);
      });
      out.appendChild(rootsBox);
    } catch (err) {
      const e = document.createElement('div');
      e.className = 'inline-error';
      e.textContent = err.message;
      out.appendChild(e);
    }
  }

  function initSolverCalculusUnitsTab() {
    // Polynomial degree toggle
    document.querySelectorAll('[data-poly-deg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.polyDegree = Number(btn.dataset.polyDeg);
        document.querySelectorAll('[data-poly-deg]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('poly-d-wrap').hidden = state.polyDegree === 2;
        document.getElementById('poly-formula-text').innerHTML =
          state.polyDegree === 2
            ? 'Solve <code>ax² + bx + c = 0</code> (real &amp; complex roots)'
            : 'Solve <code>ax³ + bx² + cx + d = 0</code> (Cardano / trig solver)';
        solvePolynomialUI();
      });
    });

    document.getElementById('btn-solve-poly').addEventListener('click', solvePolynomialUI);
    ['poly-a', 'poly-b', 'poly-c', 'poly-d'].forEach((id) => {
      document.getElementById(id).addEventListener('input', solvePolynomialUI);
    });

    document.getElementById('btn-plot-poly').addEventListener('click', () => {
      const a = Number(document.getElementById('poly-a').value) || 0;
      const b = Number(document.getElementById('poly-b').value) || 0;
      const c = Number(document.getElementById('poly-c').value) || 0;
      const d = Number(document.getElementById('poly-d').value) || 0;
      const expr =
        state.polyDegree === 2
          ? `${a}*x^2 + (${b})*x + (${c})`
          : `${a}*x^3 + (${b})*x^2 + (${c})*x + (${d})`;

      switchTab('scientific');
      switchGraphMode('cartesian');
      const row0 = dom.graphInputsCartesian.querySelector('.fn-row[data-fn-index="0"]');
      row0.querySelector('.fn-input').value = expr;
      row0.querySelector('.fn-toggle').checked = true;
      const err = grapher.updateFunction(0, { expr, visible: true });
      setFnRowError(row0, err);
      setActiveGraphFunction(0);
      grapher.resetViewport(8);
      setMobileSubView('graph');
    });

    solvePolynomialUI();

    // Numerical Calculus & Root Finder
    const calcOut = document.getElementById('calc-result');
    function showCalcResult(label, valueText, isError = false) {
      calcOut.textContent = '';
      if (isError) {
        const e = document.createElement('div');
        e.className = 'inline-error';
        e.textContent = valueText;
        calcOut.appendChild(e);
        return;
      }
      const box = document.createElement('div');
      box.className = 'metric-box';
      const l = document.createElement('span');
      l.className = 'metric-label';
      l.textContent = label;
      const v = document.createElement('span');
      v.className = 'metric-val';
      v.textContent = valueText;
      box.append(l, v);
      calcOut.appendChild(box);
    }

    document.getElementById('btn-calc-deriv').addEventListener('click', () => {
      try {
        const expr = document.getElementById('calc-fn-expr').value;
        const x0 = parseBoundExpression(document.getElementById('calc-deriv-x').value, 0);
        const slope = Eng.numericalDerivative(expr, x0, { angleMode: state.angleMode, variables: state.variables });
        showCalcResult(`Derivative f′(${Eng.roundDisplay(x0, 5)})`, Eng.roundDisplay(slope, 9));
      } catch (err) {
        showCalcResult('Error', err.message, true);
      }
    });

    document.getElementById('btn-calc-int').addEventListener('click', () => {
      try {
        const expr = document.getElementById('calc-fn-expr').value;
        const a = parseBoundExpression(document.getElementById('calc-int-a').value, 0);
        const b = parseBoundExpression(document.getElementById('calc-int-b').value, 1);
        const area = Eng.definiteIntegral(expr, a, b, { angleMode: state.angleMode, variables: state.variables });
        showCalcResult(`Definite Integral ∫[${Eng.roundDisplay(a, 4)}, ${Eng.roundDisplay(b, 4)}]`, Eng.roundDisplay(area, 9));
      } catch (err) {
        showCalcResult('Error', err.message, true);
      }
    });

    document.getElementById('btn-calc-roots').addEventListener('click', () => {
      try {
        const expr = document.getElementById('calc-fn-expr').value;
        const lo = parseBoundExpression(document.getElementById('calc-root-min').value, -5);
        const hi = parseBoundExpression(document.getElementById('calc-root-max').value, 5);
        const roots = Eng.findRoots(expr, lo, hi, { angleMode: state.angleMode, variables: state.variables });
        showCalcResult(
          `Roots on [${Eng.roundDisplay(lo, 4)}, ${Eng.roundDisplay(hi, 4)}]`,
          roots.length ? roots.map((r) => Eng.roundDisplay(r, 6)).join(', ') : 'No real roots found in interval'
        );
      } catch (err) {
        showCalcResult('Error', err.message, true);
      }
    });

    document.getElementById('btn-calc-visualize').addEventListener('click', () => {
      const expr = document.getElementById('calc-fn-expr').value.trim();
      const aStr = document.getElementById('calc-int-a').value.trim();
      const bStr = document.getElementById('calc-int-b').value.trim();
      if (!expr) return;
      switchTab('scientific');
      switchGraphMode('cartesian');
      const row0 = dom.graphInputsCartesian.querySelector('.fn-row[data-fn-index="0"]');
      row0.querySelector('.fn-input').value = expr;
      row0.querySelector('.fn-toggle').checked = true;
      const err = grapher.updateFunction(0, { expr, visible: true });
      setFnRowError(row0, err);
      setActiveGraphFunction(0);
      document.getElementById('graph-int-a').value = aStr;
      document.getElementById('graph-int-b').value = bStr;
      try {
        const a = parseBoundExpression(aStr, 0);
        const b = parseBoundExpression(bStr, 2);
        const val = grapher.computeIntegralOverlay(a, b, 0);
        grapher.computeRootsOnViewport(0);
        dom.graphAnalysisOutput.textContent = '';
        const pill = document.createElement('span');
        pill.className = 'result-pill success';
        pill.textContent = `∫[${Eng.roundDisplay(a, 4)}, ${Eng.roundDisplay(b, 4)}] = ${Eng.roundDisplay(val, 8)}`;
        dom.graphAnalysisOutput.appendChild(pill);
      } catch {
        // ignore overlay failure
      }
      setMobileSubView('graph');
    });

    // Trigger initial calculus example
    document.getElementById('btn-calc-deriv').click();

    // Engineering Unit Converter
    const catSelect = document.getElementById('unit-category');
    const fromSelect = document.getElementById('unit-from');
    const toSelect = document.getElementById('unit-to');
    const valInput = document.getElementById('unit-input');
    const outVal = document.getElementById('unit-output-value');
    const outEng = document.getElementById('unit-output-eng');

    Object.entries(Eng.UNIT_CATEGORIES).forEach(([key, cat]) => {
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = cat.label;
      catSelect.appendChild(opt);
    });

    function populateUnitSelects() {
      const cat = Eng.UNIT_CATEGORIES[catSelect.value];
      fromSelect.textContent = '';
      toSelect.textContent = '';
      const keys = Object.keys(cat.units);
      keys.forEach((k) => {
        const o1 = document.createElement('option');
        o1.value = k;
        o1.textContent = cat.units[k].label;
        fromSelect.appendChild(o1);

        const o2 = document.createElement('option');
        o2.value = k;
        o2.textContent = cat.units[k].label;
        toSelect.appendChild(o2);
      });
      if (keys.length > 1) {
        toSelect.value = keys[1];
      }
      updateUnitConversion();
    }

    let lastConvertedNum = null;
    function updateUnitConversion() {
      const v = Number(valInput.value);
      if (!Number.isFinite(v)) {
        outVal.textContent = '—';
        outEng.textContent = '';
        lastConvertedNum = null;
        return;
      }
      try {
        const res = Eng.convertUnit(v, catSelect.value, fromSelect.value, toSelect.value);
        lastConvertedNum = res;
        outVal.textContent = `${formatResult(res)} ${toSelect.value}`;
        const eng = formatEngineering(res, 3);
        outEng.textContent = `Engineering: ${eng.siString} (${eng.formatted})`;
      } catch (err) {
        outVal.textContent = err.message;
        outEng.textContent = '';
        lastConvertedNum = null;
      }
    }

    catSelect.addEventListener('change', populateUnitSelects);
    fromSelect.addEventListener('change', updateUnitConversion);
    toSelect.addEventListener('change', updateUnitConversion);
    valInput.addEventListener('input', updateUnitConversion);

    document.getElementById('btn-unit-swap').addEventListener('click', () => {
      const tmp = fromSelect.value;
      fromSelect.value = toSelect.value;
      toSelect.value = tmp;
      updateUnitConversion();
    });

    document.getElementById('btn-unit-to-calc').addEventListener('click', () => {
      if (lastConvertedNum === null) return;
      state.expression = formatResult(lastConvertedNum);
      state.justEvaluated = false;
      renderCalculatorDisplay();
      switchTab('scientific');
      setMobileSubView('calc');
    });

    populateUnitSelects();
  }

  /* =========================================================================
   * TAB 5: PROGRAMMER (BASE-N & 32-BIT BITWISE ALU)
   * ========================================================================= */

  function renderBitGrid(val32) {
    const grid = document.getElementById('bit-grid');
    const uint = val32 >>> 0;
    const bin32 = uint.toString(2).padStart(32, '0');
    grid.textContent = '';

    for (let nibble = 0; nibble < 8; nibble += 1) {
      const msb = 31 - nibble * 4;
      const lsb = msb - 3;
      const box = document.createElement('div');
      box.className = 'bit-nibble';

      const lbl = document.createElement('div');
      lbl.className = 'nibble-label';
      lbl.innerHTML = `<span>${msb}</span><span>${lsb}</span>`;

      const row = document.createElement('div');
      row.className = 'nibble-bits';

      for (let b = 0; b < 4; b += 1) {
        const bitPos = msb - b;
        const isOne = bin32[31 - bitPos] === '1';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `bit-btn${isOne ? ' is-one' : ''}`;
        btn.textContent = isOne ? '1' : '0';
        btn.title = `Toggle bit ${bitPos} (2^${bitPos})`;
        btn.addEventListener('click', () => {
          const toggled = (state.progValue ^ (1 << bitPos)) | 0;
          setProgrammerValue(toggled, null);
        });
        row.appendChild(btn);
      }

      box.append(lbl, row);
      grid.appendChild(box);
    }
  }

  function setProgrammerValue(int32, skipInputId = null) {
    state.progValue = int32 | 0;
    const conv = Eng.convertBaseN(state.progValue);
    document.getElementById('prog-error').hidden = true;

    if (skipInputId !== 'prog-hex') document.getElementById('prog-hex').value = conv.hex;
    if (skipInputId !== 'prog-dec') document.getElementById('prog-dec').value = conv.dec;
    if (skipInputId !== 'prog-oct') document.getElementById('prog-oct').value = conv.oct;
    if (skipInputId !== 'prog-bin') document.getElementById('prog-bin').value = conv.bin;
    document.getElementById('prog-uint-badge').textContent = `u32: ${conv.decUnsigned}`;
    renderBitGrid(state.progValue);
  }

  function evaluateBitwiseAlu() {
    const out = document.getElementById('alu-result');
    out.textContent = '';
    const op = document.getElementById('alu-op').value;
    document.getElementById('alu-b-wrap').hidden = op === 'NOT';

    try {
      const a = Eng.parseBaseN(document.getElementById('alu-a').value, state.aluBase);
      const b = op === 'NOT' ? 0 : Eng.parseBaseN(document.getElementById('alu-b').value, state.aluBase);
      const res = Eng.bitwiseOp(a, b, op);
      state.lastAluValue = res;

      const convA = Eng.convertBaseN(a);
      const convB = Eng.convertBaseN(b);
      const convR = Eng.convertBaseN(res);

      const summaryGrid = document.createElement('div');
      summaryGrid.className = 'complex-result-cards';
      [
        { label: 'HEX', value: `0x${convR.hex}` },
        { label: 'DEC (signed / u32)', value: `${convR.dec} / ${convR.decUnsigned}` },
        { label: 'OCT', value: `0o${convR.oct}` },
        { label: 'BIN (short)', value: `0b${convR.bin}` },
      ].forEach((m) => {
        const card = document.createElement('div');
        card.className = 'metric-box';
        const l = document.createElement('span');
        l.className = 'metric-label';
        l.textContent = m.label;
        const v = document.createElement('span');
        v.className = 'metric-val';
        v.textContent = m.value;
        card.append(l, v);
        summaryGrid.appendChild(card);
      });
      out.appendChild(summaryGrid);

      const lines = [
        { tag: 'A', bits: convA.binGrouped, hi: false },
        ...(op !== 'NOT' ? [{ tag: op, bits: convB.binGrouped, hi: false }] : []),
        { tag: 'RES', bits: convR.binGrouped, hi: true },
      ];
      lines.forEach((ln) => {
        const row = document.createElement('div');
        row.className = `alu-bin-line${ln.hi ? ' highlight' : ''}`;
        const t = document.createElement('span');
        t.textContent = ln.tag;
        const bSpan = document.createElement('span');
        bSpan.textContent = ln.bits;
        row.append(t, bSpan);
        out.appendChild(row);
      });
    } catch (err) {
      const e = document.createElement('div');
      e.className = 'inline-error';
      e.textContent = err.message;
      out.appendChild(e);
    }
  }

  function initProgrammerTab() {
    const radixMap = [
      { id: 'prog-hex', base: 16 },
      { id: 'prog-dec', base: 10 },
      { id: 'prog-oct', base: 8 },
      { id: 'prog-bin', base: 2 },
    ];
    const errEl = document.getElementById('prog-error');

    radixMap.forEach(({ id, base }) => {
      document.getElementById(id).addEventListener('input', (event) => {
        try {
          const val = Eng.parseBaseN(event.target.value, base);
          setProgrammerValue(val, id);
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
        }
      });
    });

    document.querySelectorAll('[data-prog-val]').forEach((btn) => {
      btn.addEventListener('click', () => setProgrammerValue(Number(btn.dataset.progVal) | 0, null));
    });

    document.querySelectorAll('[data-bit-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.bitAction;
        if (act === 'clear') setProgrammerValue(0, null);
        else if (act === 'not') setProgrammerValue(~state.progValue, null);
        else if (act === 'shl') setProgrammerValue(state.progValue << 1, null);
        else if (act === 'shr') setProgrammerValue(state.progValue >>> 1, null);
      });
    });

    document.querySelectorAll('[data-alu-base]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextBase = Number(btn.dataset.aluBase);
        const prevBase = state.aluBase;
        state.aluBase = nextBase;
        document.querySelectorAll('[data-alu-base]').forEach((b) => b.classList.toggle('active', b === btn));
        // Convert existing operands cleanly to new base
        ['alu-a', 'alu-b'].forEach((id) => {
          const el = document.getElementById(id);
          try {
            const v = Eng.parseBaseN(el.value, prevBase);
            const conv = Eng.convertBaseN(v);
            el.value = nextBase === 16 ? conv.hex : nextBase === 2 ? conv.bin : conv.dec;
          } catch {
            // keep raw
          }
        });
        evaluateBitwiseAlu();
      });
    });

    document.getElementById('alu-op').addEventListener('change', evaluateBitwiseAlu);
    document.getElementById('alu-a').addEventListener('input', evaluateBitwiseAlu);
    document.getElementById('alu-b').addEventListener('input', evaluateBitwiseAlu);
    document.getElementById('btn-alu-eval').addEventListener('click', evaluateBitwiseAlu);
    document.getElementById('btn-alu-load-reg').addEventListener('click', () => {
      setProgrammerValue(state.lastAluValue, null);
    });

    setProgrammerValue(42, null);
    evaluateBitwiseAlu();
  }

  /* =========================================================================
   * EVENT BINDING & KEYBOARD SHORTCUTS
   * ========================================================================= */

  function flashKey(keyAttr) {
    if (!keyAttr) return;
    const escaped = keyAttr.replace(/["\\]/g, '\\$&');
    const btn = dom.keypad.querySelector(`[data-key="${escaped}"]`);
    if (!btn) return;
    btn.classList.add('is-pressed');
    window.setTimeout(() => btn.classList.remove('is-pressed'), 120);
  }

  function handleGlobalKeyDown(event) {
    if (state.activeTab !== 'scientific') return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const activeEl = document.activeElement;
    const isDisplayInput = activeEl === dom.displayInput;
    const isOtherInput =
      activeEl &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT') &&
      !isDisplayInput;

    // Never hijack typing in graph function inputs or integral bounds
    if (isOtherInput) return;

    if (isDisplayInput) {
      if (event.key === 'Enter') {
        event.preventDefault();
        flashKey('Enter');
        evaluateCurrent();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        flashKey('Escape');
        clearAll();
      }
      return;
    }

    const { key } = event;
    if (key === 'Enter') {
      if (activeEl && activeEl.tagName === 'BUTTON' && !activeEl.classList.contains('key')) {
        return;
      }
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
    if (/^[0-9.()^%!+,\-=]$/.test(key)) {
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
    if (/^[a-zA-Z_ ]$/.test(key)) {
      event.preventDefault();
      insertToken(key);
    }
  }

  function bindGlobalEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Mobile sub-view switcher
    document.querySelectorAll('.mobile-sub-btn').forEach((btn) => {
      btn.addEventListener('click', () => setMobileSubView(btn.dataset.subview));
    });

    // Angle mode
    document.querySelectorAll('[data-angle]').forEach((btn) => {
      btn.addEventListener('click', () => applyAngleMode(btn.dataset.angle));
    });

    // Number format
    document.querySelectorAll('[data-format]').forEach((btn) => {
      btn.addEventListener('click', () => applyNumberFormat(btn.dataset.format));
    });

    dom.decimalsInput.addEventListener('input', () => {
      const v = Math.max(0, Math.min(10, Math.floor(Number(dom.decimalsInput.value) || 0)));
      state.decimals = v;
      safeSet(STORAGE_KEYS.decimals, String(v));
      applyNumberFormat(state.numberFormat);
    });

    // Theme toggle
    dom.themeToggle.addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    // Calculator expression direct typing
    dom.displayInput.addEventListener('input', () => {
      state.expression = dom.displayInput.value;
      state.justEvaluated = false;
      renderCalculatorDisplay();
    });

    // Keypad clicks
    dom.keypad.addEventListener('click', (event) => {
      const btn = event.target.closest('button.key');
      if (!btn) return;
      const { action, insert } = btn.dataset;
      if (action === 'clear') clearAll();
      else if (action === 'backspace') backspace();
      else if (action === 'evaluate') evaluateCurrent();
      else if (action === 'negate') negateExpression();
      else if (insert !== undefined) insertToken(insert);
    });

    // Memory buttons
    document.querySelectorAll('[data-mem]').forEach((btn) => {
      btn.addEventListener('click', () => handleMemoryAction(btn.dataset.mem));
    });

    // 2nd / Hyp layer toggle
    dom.btnToggle2nd.addEventListener('click', toggleSecondLayer);

    // Physical constants drawer toggle
    const setConstantsOpen = (open) => {
      dom.constantsDrawer.hidden = !open;
      dom.btnToggleConstants.classList.toggle('active', open);
      dom.btnToggleConstants.setAttribute('aria-expanded', String(open));
    };
    dom.btnToggleConstants.addEventListener('click', () => setConstantsOpen(dom.constantsDrawer.hidden));
    dom.closeConstants.addEventListener('click', () => setConstantsOpen(false));

    // Clear history
    dom.clearHistoryBtn.addEventListener('click', () => {
      state.history = [];
      safeSet(STORAGE_KEYS.history, '[]');
      renderHistory();
    });

    document.addEventListener('keydown', handleGlobalKeyDown);
  }

  function init() {
    loadPersistedState();
    dom.decimalsInput.value = String(state.decimals);
    applyTheme(state.theme);
    applyAngleMode(state.angleMode);
    applyNumberFormat(state.numberFormat);
    updateMemoryBadge();
    renderVariablesBar();
    buildConstantsDrawer();
    renderHistory();
    renderCalculatorDisplay();

    initGrapher();
    initFamousGraphsTab();
    initMatrixTab();
    initComplexTab();
    initSolverCalculusUnitsTab();
    initProgrammerTab();
    bindGlobalEvents();
  }

  init();
})();
