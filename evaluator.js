/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

/**
 * Safe, zero-dependency mathematical & engineering expression evaluator.
 * Pure lexer + recursive-descent parser + AST compiler (zero eval() or Function()).
 * Works in browsers (globalThis.ScientificEvaluator), JavaScriptCore, and Node.js.
 */
const ScientificEvaluator = (() => {
  'use strict';

  const MAX_EXPRESSION_LENGTH = 600;
  const MAX_DEPTH = 64;

  class EvaluationError extends Error {
    constructor(message) {
      super(message);
      this.name = 'EvaluationError';
    }
  }

  const TOKEN = Object.freeze({
    NUMBER: 'NUMBER',
    IDENT: 'IDENT',
    OP: 'OP',
    ASSIGN: 'ASSIGN',
    LPAREN: 'LPAREN',
    RPAREN: 'RPAREN',
    COMMA: 'COMMA',
    SQRT: 'SQRT',
    EOF: 'EOF',
  });

  const SI_PREFIXES = Object.freeze([
    { exp: 24, symbol: 'Y', name: 'yotta' },
    { exp: 21, symbol: 'Z', name: 'zetta' },
    { exp: 18, symbol: 'E', name: 'exa' },
    { exp: 15, symbol: 'P', name: 'peta' },
    { exp: 12, symbol: 'T', name: 'tera' },
    { exp: 9, symbol: 'G', name: 'giga' },
    { exp: 6, symbol: 'M', name: 'mega' },
    { exp: 3, symbol: 'k', name: 'kilo' },
    { exp: 0, symbol: '', name: '' },
    { exp: -3, symbol: 'm', name: 'milli' },
    { exp: -6, symbol: 'μ', name: 'micro' },
    { exp: -9, symbol: 'n', name: 'nano' },
    { exp: -12, symbol: 'p', name: 'pico' },
    { exp: -15, symbol: 'f', name: 'femto' },
    { exp: -18, symbol: 'a', name: 'atto' },
    { exp: -21, symbol: 'z', name: 'zepto' },
    { exp: -24, symbol: 'y', name: 'yocto' },
  ]);

  const PHYSICAL_CONSTANTS = Object.freeze([
    { id: 'c', symbol: 'c', insert: 'c', name: 'Speed of light', value: 299792458, unit: 'm/s' },
    { id: 'G', symbol: 'G', insert: 'G', name: 'Gravitational constant', value: 6.6743e-11, unit: 'm³·kg⁻¹·s⁻²' },
    { id: 'h', symbol: 'h', insert: 'h', name: 'Planck constant', value: 6.62607015e-34, unit: 'J·s' },
    { id: 'hbar', symbol: 'ℏ', insert: 'ℏ', name: 'Reduced Planck', value: 1.054571817e-34, unit: 'J·s' },
    { id: 'k_B', symbol: 'k_B', insert: 'k_B', name: 'Boltzmann constant', value: 1.380649e-23, unit: 'J/K' },
    { id: 'N_A', symbol: 'N_A', insert: 'N_A', name: 'Avogadro constant', value: 6.02214076e23, unit: 'mol⁻¹' },
    { id: 'q_e', symbol: 'q_e', insert: 'q_e', name: 'Elementary charge', value: 1.602176634e-19, unit: 'C' },
    { id: 'eps0', symbol: 'ε₀', insert: 'ε₀', name: 'Vacuum permittivity', value: 8.8541878128e-12, unit: 'F/m' },
    { id: 'mu0', symbol: 'μ₀', insert: 'μ₀', name: 'Vacuum permeability', value: 1.25663706212e-6, unit: 'N/A²' },
    { id: 'g0', symbol: 'g₀', insert: 'g₀', name: 'Standard gravity', value: 9.80665, unit: 'm/s²' },
    { id: 'R', symbol: 'R', insert: 'R', name: 'Ideal gas constant', value: 8.314462618, unit: 'J/(mol·K)' },
  ]);

  const PHYSICAL_EXACT_MAP = Object.freeze({
    c: 299792458,
    G: 6.6743e-11,
    h: 6.62607015e-34,
    hbar: 1.054571817e-34,
    k_B: 1.380649e-23,
    kB: 1.380649e-23,
    N_A: 6.02214076e23,
    NA: 6.02214076e23,
    q_e: 1.602176634e-19,
    qe: 1.602176634e-19,
    eps0: 8.8541878128e-12,
    mu0: 1.25663706212e-6,
    g0: 9.80665,
    R: 8.314462618,
  });

  const PHYSICAL_LOWER_MAP = Object.freeze({
    hbar: 1.054571817e-34,
    k_b: 1.380649e-23,
    n_a: 6.02214076e23,
    q_e: 1.602176634e-19,
    eps0: 8.8541878128e-12,
    mu0: 1.25663706212e-6,
    g0: 9.80665,
  });

  const CORE_CONSTANTS = Object.freeze({
    pi: Math.PI,
    e: Math.E,
    phi: (1 + Math.sqrt(5)) / 2,
    tau: 2 * Math.PI,
  });

  const RESERVED_NAMES = new Set([
    'pi', 'e', 'phi', 'tau', 'ans', 'mod',
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh',
    'log', 'log10', 'log2', 'ln', 'exp', 'sqrt', 'cbrt',
    'abs', 'floor', 'ceil', 'round', 'sign', 'fact',
    'ncr', 'npr', 'gcd', 'lcm', 'min', 'max', 'rand',
  ]);

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function isAlpha(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }

  function isIdentChar(ch) {
    return isAlpha(ch) || isDigit(ch);
  }

  function normalizeAngleMode(raw) {
    const mode = (raw || 'RAD').toString().toUpperCase();
    if (mode !== 'RAD' && mode !== 'DEG' && mode !== 'GRAD') {
      throw new EvaluationError(`Invalid angle mode "${raw}". Use "DEG", "RAD", or "GRAD".`);
    }
    return mode;
  }

  /**
   * Convert an expression string into a flat token array ending with EOF.
   */
  function tokenize(expression) {
    if (typeof expression !== 'string') {
      throw new EvaluationError('Expression must be a string');
    }

    const input = expression.trim();
    if (input.length === 0) {
      throw new EvaluationError('Expression cannot be empty');
    }
    if (input.length > MAX_EXPRESSION_LENGTH) {
      throw new EvaluationError(`Expression exceeds maximum length of ${MAX_EXPRESSION_LENGTH} characters`);
    }

    const tokens = [];
    let i = 0;

    while (i < input.length) {
      const ch = input[i];

      // Skip whitespace
      if (/\s/.test(ch)) {
        i += 1;
        continue;
      }

      // Number literals (including decimals and scientific notation like 1.5e-3)
      if (isDigit(ch) || ch === '.') {
        const start = i;
        let dotCount = 0;

        while (i < input.length && (isDigit(input[i]) || input[i] === '.')) {
          if (input[i] === '.') {
            dotCount += 1;
            if (dotCount > 1) {
              throw new EvaluationError(`Invalid number syntax at position ${i + 1}`);
            }
          }
          i += 1;
        }

        const baseSlice = input.slice(start, i);
        if (baseSlice === '.') {
          throw new EvaluationError(`Unexpected "." at position ${start + 1}`);
        }

        // Optional exponent part (e.g. 1e5, 2.5E-4), only if followed by digits
        if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
          let expPos = i + 1;
          if (expPos < input.length && (input[expPos] === '+' || input[expPos] === '-')) {
            expPos += 1;
          }
          if (expPos < input.length && isDigit(input[expPos])) {
            i = expPos;
            while (i < input.length && isDigit(input[i])) {
              i += 1;
            }
          }
        }

        const raw = input.slice(start, i);
        const value = Number(raw);
        if (!Number.isFinite(value)) {
          throw new EvaluationError(`Number out of range: "${raw}"`);
        }
        tokens.push({ type: TOKEN.NUMBER, value, pos: start });
        continue;
      }

      // Multi-char Unicode physical constants with subscript zero
      if (ch === 'ε' && input[i + 1] === '₀') {
        tokens.push({ type: TOKEN.IDENT, value: 'eps0', raw: 'eps0', pos: i });
        i += 2;
        continue;
      }
      if (ch === 'μ' && input[i + 1] === '₀') {
        tokens.push({ type: TOKEN.IDENT, value: 'mu0', raw: 'mu0', pos: i });
        i += 2;
        continue;
      }
      if (ch === 'g' && input[i + 1] === '₀') {
        tokens.push({ type: TOKEN.IDENT, value: 'g0', raw: 'g0', pos: i });
        i += 2;
        continue;
      }

      // Single-char Unicode mathematical & physical symbols
      if (ch === 'π') {
        tokens.push({ type: TOKEN.IDENT, value: 'pi', raw: 'pi', pos: i });
        i += 1;
        continue;
      }
      if (ch === 'φ' || ch === 'ϕ') {
        tokens.push({ type: TOKEN.IDENT, value: 'phi', raw: 'phi', pos: i });
        i += 1;
        continue;
      }
      if (ch === 'τ') {
        tokens.push({ type: TOKEN.IDENT, value: 'tau', raw: 'tau', pos: i });
        i += 1;
        continue;
      }
      if (ch === 'θ') {
        tokens.push({ type: TOKEN.IDENT, value: 'theta', raw: 'theta', pos: i });
        i += 1;
        continue;
      }
      if (ch === 'ℏ') {
        tokens.push({ type: TOKEN.IDENT, value: 'hbar', raw: 'hbar', pos: i });
        i += 1;
        continue;
      }
      if (ch === '√') {
        tokens.push({ type: TOKEN.SQRT, value: '√', pos: i });
        i += 1;
        continue;
      }

      // Identifiers (functions, constants, variables, "mod")
      if (isAlpha(ch)) {
        const start = i;
        while (i < input.length && isIdentChar(input[i])) {
          i += 1;
        }
        const raw = input.slice(start, i);
        tokens.push({ type: TOKEN.IDENT, value: raw.toLowerCase(), raw, pos: start });
        continue;
      }

      // Power operator **
      if (ch === '*' && input[i + 1] === '*') {
        tokens.push({ type: TOKEN.OP, value: '^', pos: i });
        i += 2;
        continue;
      }

      // Single-character operators and punctuation
      if (ch === '=') {
        tokens.push({ type: TOKEN.ASSIGN, value: '=', pos: i });
        i += 1;
        continue;
      }
      if (ch === '+') {
        tokens.push({ type: TOKEN.OP, value: '+', pos: i });
        i += 1;
        continue;
      }
      if (ch === '-' || ch === '−') {
        tokens.push({ type: TOKEN.OP, value: '-', pos: i });
        i += 1;
        continue;
      }
      if (ch === '*' || ch === '×' || ch === '·') {
        tokens.push({ type: TOKEN.OP, value: '*', pos: i });
        i += 1;
        continue;
      }
      if (ch === '/' || ch === '÷') {
        tokens.push({ type: TOKEN.OP, value: '/', pos: i });
        i += 1;
        continue;
      }
      if (ch === '^' || ch === '%' || ch === '!') {
        tokens.push({ type: TOKEN.OP, value: ch, pos: i });
        i += 1;
        continue;
      }
      if (ch === '(') {
        tokens.push({ type: TOKEN.LPAREN, value: '(', pos: i });
        i += 1;
        continue;
      }
      if (ch === ')') {
        tokens.push({ type: TOKEN.RPAREN, value: ')', pos: i });
        i += 1;
        continue;
      }
      if (ch === ',') {
        tokens.push({ type: TOKEN.COMMA, value: ',', pos: i });
        i += 1;
        continue;
      }

      throw new EvaluationError(`Unexpected character "${ch}" at position ${i + 1}`);
    }

    tokens.push({ type: TOKEN.EOF, value: null, pos: input.length });
    return tokens;
  }

  function factorial(n) {
    if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
      throw new EvaluationError('Factorial is only defined for non-negative integers');
    }
    if (n > 170) {
      throw new EvaluationError('Factorial result exceeds finite range');
    }
    let result = 1;
    for (let k = 2; k <= n; k += 1) {
      result *= k;
    }
    return result;
  }

  function nPr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      throw new EvaluationError('nPr requires non-negative integers');
    }
    if (r > n) {
      throw new EvaluationError('nPr requires r ≤ n');
    }
    let result = 1;
    for (let k = 0; k < r; k += 1) {
      result *= n - k;
      if (!Number.isFinite(result)) {
        throw new EvaluationError('nPr result exceeds finite range');
      }
    }
    return result;
  }

  function nCr(n, r) {
    if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0) {
      throw new EvaluationError('nCr requires non-negative integers');
    }
    if (r > n) {
      throw new EvaluationError('nCr requires r ≤ n');
    }
    const kMax = Math.min(r, n - r);
    let result = 1;
    for (let k = 1; k <= kMax; k += 1) {
      result = (result * (n - kMax + k)) / k;
      if (!Number.isFinite(result)) {
        throw new EvaluationError('nCr result exceeds finite range');
      }
    }
    return Math.round(result);
  }

  function gcd(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new EvaluationError('gcd requires integer arguments');
    }
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x;
  }

  function lcm(a, b) {
    if (!Number.isInteger(a) || !Number.isInteger(b)) {
      throw new EvaluationError('lcm requires integer arguments');
    }
    if (a === 0 || b === 0) return 0;
    const res = Math.abs((a / gcd(a, b)) * b);
    if (!Number.isFinite(res)) {
      throw new EvaluationError('lcm result exceeds finite range');
    }
    return res;
  }

  function normalizePeriod(val, period) {
    return ((val % period) + period) % period;
  }

  function trigSin(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizePeriod(x, 360);
      if (norm === 0 || norm === 180) return 0;
      if (norm === 90) return 1;
      if (norm === 270) return -1;
      return Math.sin((x * Math.PI) / 180);
    }
    if (angleMode === 'GRAD') {
      const norm = normalizePeriod(x, 400);
      if (norm === 0 || norm === 200) return 0;
      if (norm === 100) return 1;
      if (norm === 300) return -1;
      return Math.sin((x * Math.PI) / 200);
    }
    return Math.sin(x);
  }

  function trigCos(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizePeriod(x, 360);
      if (norm === 90 || norm === 270) return 0;
      if (norm === 0) return 1;
      if (norm === 180) return -1;
      return Math.cos((x * Math.PI) / 180);
    }
    if (angleMode === 'GRAD') {
      const norm = normalizePeriod(x, 400);
      if (norm === 100 || norm === 300) return 0;
      if (norm === 0) return 1;
      if (norm === 200) return -1;
      return Math.cos((x * Math.PI) / 200);
    }
    return Math.cos(x);
  }

  function trigTan(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizePeriod(x, 360);
      if (norm === 90 || norm === 270) {
        throw new EvaluationError('Tangent is undefined at odd multiples of 90°');
      }
      if (norm === 0 || norm === 180) return 0;
      if (norm === 45 || norm === 225) return 1;
      if (norm === 135 || norm === 315) return -1;
      return Math.tan((x * Math.PI) / 180);
    }
    if (angleMode === 'GRAD') {
      const norm = normalizePeriod(x, 400);
      if (norm === 100 || norm === 300) {
        throw new EvaluationError('Tangent is undefined at odd multiples of 100 grad');
      }
      if (norm === 0 || norm === 200) return 0;
      if (norm === 50 || norm === 250) return 1;
      if (norm === 150 || norm === 350) return -1;
      return Math.tan((x * Math.PI) / 200);
    }
    if (Math.abs(Math.cos(x)) < 1e-15) {
      throw new EvaluationError('Tangent is undefined at odd multiples of π/2');
    }
    return Math.tan(x);
  }

  function fromRadians(rad, angleMode) {
    if (angleMode === 'DEG') return (rad * 180) / Math.PI;
    if (angleMode === 'GRAD') return (rad * 200) / Math.PI;
    return rad;
  }

  function trigAsin(x, angleMode) {
    if (x < -1 || x > 1) {
      throw new EvaluationError('asin domain error: input must be in [-1, 1]');
    }
    return fromRadians(Math.asin(x), angleMode);
  }

  function trigAcos(x, angleMode) {
    if (x < -1 || x > 1) {
      throw new EvaluationError('acos domain error: input must be in [-1, 1]');
    }
    return fromRadians(Math.acos(x), angleMode);
  }

  function trigAtan(x, angleMode) {
    return fromRadians(Math.atan(x), angleMode);
  }

  const FUNCTION_SPECS = {
    sin: { min: 1, max: 1, fn: (ctx, x) => trigSin(x, ctx.angleMode) },
    cos: { min: 1, max: 1, fn: (ctx, x) => trigCos(x, ctx.angleMode) },
    tan: { min: 1, max: 1, fn: (ctx, x) => trigTan(x, ctx.angleMode) },
    asin: { min: 1, max: 1, fn: (ctx, x) => trigAsin(x, ctx.angleMode) },
    acos: { min: 1, max: 1, fn: (ctx, x) => trigAcos(x, ctx.angleMode) },
    atan: { min: 1, max: 1, fn: (ctx, x) => trigAtan(x, ctx.angleMode) },
    sinh: { min: 1, max: 1, fn: (_ctx, x) => Math.sinh(x) },
    cosh: { min: 1, max: 1, fn: (_ctx, x) => Math.cosh(x) },
    tanh: { min: 1, max: 1, fn: (_ctx, x) => Math.tanh(x) },
    asinh: { min: 1, max: 1, fn: (_ctx, x) => Math.asinh(x) },
    acosh: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x < 1) throw new EvaluationError('acosh domain error: input must be ≥ 1');
        return Math.acosh(x);
      },
    },
    atanh: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x <= -1 || x >= 1) throw new EvaluationError('atanh domain error: input must be in (-1, 1)');
        return Math.atanh(x);
      },
    },
    log: {
      min: 1,
      max: 2,
      fn: (_ctx, x, base) => {
        if (x <= 0) throw new EvaluationError('log domain error: input must be positive');
        if (base === undefined) return Math.log10(x);
        if (base <= 0 || base === 1) throw new EvaluationError('log base error: base must be positive and ≠ 1');
        return Math.log(x) / Math.log(base);
      },
    },
    log10: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x <= 0) throw new EvaluationError('log10 domain error: input must be positive');
        return Math.log10(x);
      },
    },
    log2: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x <= 0) throw new EvaluationError('log2 domain error: input must be positive');
        return Math.log2(x);
      },
    },
    ln: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x <= 0) throw new EvaluationError('ln domain error: input must be positive');
        return Math.log(x);
      },
    },
    sqrt: {
      min: 1,
      max: 1,
      fn: (_ctx, x) => {
        if (x < 0) throw new EvaluationError('sqrt domain error: input cannot be negative');
        return Math.sqrt(x);
      },
    },
    cbrt: { min: 1, max: 1, fn: (_ctx, x) => Math.cbrt(x) },
    abs: { min: 1, max: 1, fn: (_ctx, x) => Math.abs(x) },
    exp: { min: 1, max: 1, fn: (_ctx, x) => Math.exp(x) },
    floor: { min: 1, max: 1, fn: (_ctx, x) => Math.floor(x) },
    ceil: { min: 1, max: 1, fn: (_ctx, x) => Math.ceil(x) },
    round: { min: 1, max: 1, fn: (_ctx, x) => Math.round(x) },
    sign: { min: 1, max: 1, fn: (_ctx, x) => Math.sign(x) },
    fact: { min: 1, max: 1, fn: (_ctx, x) => factorial(x) },
    ncr: { min: 2, max: 2, fn: (_ctx, n, r) => nCr(n, r) },
    npr: { min: 2, max: 2, fn: (_ctx, n, r) => nPr(n, r) },
    gcd: { min: 2, max: 2, fn: (_ctx, a, b) => gcd(a, b) },
    lcm: { min: 2, max: 2, fn: (_ctx, a, b) => lcm(a, b) },
    mod: {
      min: 2,
      max: 2,
      fn: (_ctx, a, b) => {
        if (b === 0) throw new EvaluationError('Modulo by zero');
        return a % b;
      },
    },
    min: { min: 2, max: 32, fn: (_ctx, ...args) => Math.min(...args) },
    max: { min: 2, max: 32, fn: (_ctx, ...args) => Math.max(...args) },
    rand: { min: 0, max: 0, fn: (ctx) => ctx.random() },
  };

  function canStartPrimary(tok, nextTok) {
    if (!tok) return false;
    if (tok.type === TOKEN.NUMBER || tok.type === TOKEN.LPAREN || tok.type === TOKEN.SQRT) {
      return true;
    }
    if (tok.type === TOKEN.IDENT) {
      if (tok.value === 'mod') {
        return Boolean(nextTok && nextTok.type === TOKEN.LPAREN);
      }
      return true;
    }
    return false;
  }

  /**
   * Parse tokens into a lightweight AST for fast repeated evaluation (graphing, calculus).
   */
  function parseToAst(tokens) {
    let cursor = 0;
    let depth = 0;

    function peek(offset = 0) {
      return tokens[cursor + offset] || tokens[tokens.length - 1];
    }

    function consume() {
      const tok = tokens[cursor];
      cursor += 1;
      return tok;
    }

    function enterDepth() {
      depth += 1;
      if (depth > MAX_DEPTH) {
        throw new EvaluationError('Expression nesting is too deep');
      }
    }

    function exitDepth() {
      depth -= 1;
    }

    function parseStatement() {
      if (peek().type === TOKEN.IDENT && peek(1).type === TOKEN.ASSIGN) {
        const nameTok = consume();
        consume(); // '='
        if (RESERVED_NAMES.has(nameTok.value)) {
          throw new EvaluationError(`Cannot assign to reserved identifier "${nameTok.raw}"`);
        }
        const rhs = parseExpression();
        return { kind: 'assign', raw: nameTok.raw, name: nameTok.value, expr: rhs };
      }
      return parseExpression();
    }

    function parseExpression() {
      enterDepth();
      try {
        return parseAdditive();
      } finally {
        exitDepth();
      }
    }

    function parseAdditive() {
      let node = parseMultiplicative();
      while (peek().type === TOKEN.OP && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMultiplicative();
        node = { kind: 'binary', op, left: node, right };
      }
      return node;
    }

    function parseMultiplicative() {
      let node = parseUnary();

      while (true) {
        const tok = peek();
        const nextTok = peek(1);
        if (tok.type === TOKEN.OP && (tok.value === '*' || tok.value === '/')) {
          const op = consume().value;
          const right = parseUnary();
          node = { kind: 'binary', op, left: node, right };
        } else if (tok.type === TOKEN.IDENT && tok.value === 'mod' && nextTok.type !== TOKEN.LPAREN) {
          consume();
          const right = parseUnary();
          node = { kind: 'binary', op: 'mod', left: node, right };
        } else if (tok.type === TOKEN.OP && tok.value === '%' && canStartPrimary(nextTok, peek(2))) {
          consume();
          const right = parseUnary();
          node = { kind: 'binary', op: 'mod', left: node, right };
        } else if (canStartPrimary(tok, nextTok)) {
          const right = parseUnary();
          node = { kind: 'binary', op: '*', left: node, right };
        } else {
          break;
        }
      }

      return node;
    }

    function parseUnary() {
      enterDepth();
      try {
        const tok = peek();
        if (tok.type === TOKEN.OP && (tok.value === '+' || tok.value === '-')) {
          const op = consume().value;
          const arg = parseUnary();
          return { kind: 'unary', op, arg };
        }
        return parsePower();
      } finally {
        exitDepth();
      }
    }

    function parsePower() {
      const base = parsePostfix();
      if (peek().type === TOKEN.OP && peek().value === '^') {
        consume();
        const exponent = parseUnary();
        return { kind: 'binary', op: '^', left: base, right: exponent };
      }
      return base;
    }

    function parsePostfix() {
      let node = parsePrimary();

      while (true) {
        const tok = peek();
        if (tok.type === TOKEN.OP && tok.value === '!') {
          consume();
          node = { kind: 'postfix', op: '!', arg: node };
        } else if (tok.type === TOKEN.OP && tok.value === '%' && !canStartPrimary(peek(1), peek(2))) {
          consume();
          node = { kind: 'postfix', op: '%', arg: node };
        } else {
          break;
        }
      }

      return node;
    }

    function parsePrimary() {
      const tok = peek();

      if (tok.type === TOKEN.NUMBER) {
        consume();
        return { kind: 'number', value: tok.value };
      }

      if (tok.type === TOKEN.LPAREN) {
        consume();
        if (peek().type === TOKEN.RPAREN) {
          throw new EvaluationError('Empty parentheses "()"');
        }
        const node = parseExpression();
        if (peek().type !== TOKEN.RPAREN) {
          throw new EvaluationError('Unclosed parenthesis: expected ")"');
        }
        consume();
        return node;
      }

      if (tok.type === TOKEN.SQRT) {
        consume();
        const operand = peek().type === TOKEN.LPAREN ? parsePrimary() : parsePower();
        return { kind: 'call', name: 'sqrt', args: [operand] };
      }

      if (tok.type === TOKEN.IDENT) {
        const identTok = consume();
        const name = identTok.value;

        if (Object.prototype.hasOwnProperty.call(FUNCTION_SPECS, name)) {
          const spec = FUNCTION_SPECS[name];
          if (peek().type !== TOKEN.LPAREN) {
            throw new EvaluationError(`Expected "(" after function "${name}"`);
          }
          consume(); // '('
          const args = [];
          if (peek().type !== TOKEN.RPAREN) {
            args.push(parseExpression());
            while (peek().type === TOKEN.COMMA) {
              consume();
              args.push(parseExpression());
            }
          }
          if (peek().type !== TOKEN.RPAREN) {
            throw new EvaluationError(`Unclosed parenthesis in "${name}(...)"`);
          }
          consume(); // ')'

          if (args.length < spec.min || args.length > spec.max) {
            const expected = spec.min === spec.max ? `${spec.min}` : `${spec.min}–${spec.max}`;
            throw new EvaluationError(
              `Function "${name}" expects ${expected} argument${spec.max === 1 ? '' : 's'}, got ${args.length}`
            );
          }
          return { kind: 'call', name, args };
        }

        if (peek().type === TOKEN.LPAREN) {
          // Could be implicit multiplication like x(x+1) ONLY if not unknown call-like injection?
          // Keep unknown identifiers as errors at eval time if not in variables, OR handle variables cleanly:
          // Actually in math, a(b+c) is implicit multiplication when 'a' is a variable/constant!
          // Returning ident node allows parseMultiplicative to see '(' and do implicit multiply!
          return { kind: 'ident', name, raw: identTok.raw };
        }

        return { kind: 'ident', name, raw: identTok.raw };
      }

      if (tok.type === TOKEN.EOF) {
        throw new EvaluationError('Unexpected end of expression');
      }

      throw new EvaluationError(`Unexpected token "${tok.value}" at position ${tok.pos + 1}`);
    }

    const ast = parseStatement();

    if (peek().type !== TOKEN.EOF) {
      const extra = peek();
      throw new EvaluationError(`Unexpected token "${extra.value}" at position ${extra.pos + 1}`);
    }

    return ast;
  }

  function resolveIdentifier(raw, lower, ctx) {
    if (lower === 'ans') {
      return ctx.ans;
    }
    if (ctx.variables) {
      if (Object.prototype.hasOwnProperty.call(ctx.variables, raw) && typeof ctx.variables[raw] === 'number') {
        return ctx.variables[raw];
      }
      if (Object.prototype.hasOwnProperty.call(ctx.variables, lower) && typeof ctx.variables[lower] === 'number') {
        return ctx.variables[lower];
      }
    }
    if (Object.prototype.hasOwnProperty.call(CORE_CONSTANTS, lower)) {
      return CORE_CONSTANTS[lower];
    }
    if (Object.prototype.hasOwnProperty.call(PHYSICAL_EXACT_MAP, raw)) {
      return PHYSICAL_EXACT_MAP[raw];
    }
    if (Object.prototype.hasOwnProperty.call(PHYSICAL_LOWER_MAP, lower)) {
      return PHYSICAL_LOWER_MAP[lower];
    }
    throw new EvaluationError(`Unknown identifier "${raw}"`);
  }

  function evalAst(node, ctx) {
    switch (node.kind) {
      case 'number':
        return node.value;

      case 'ident':
        return resolveIdentifier(node.raw, node.name, ctx);

      case 'assign': {
        const val = evalAst(node.expr, ctx);
        if (!Number.isFinite(val)) {
          throw new EvaluationError('Result is undefined or out of range');
        }
        const cleaned = Object.is(val, -0) ? 0 : val;
        if (ctx.variables && typeof ctx.variables === 'object') {
          ctx.variables[node.raw] = cleaned;
        }
        ctx.assignedName = node.raw;
        return cleaned;
      }

      case 'unary': {
        const v = evalAst(node.arg, ctx);
        return node.op === '-' ? -v : v;
      }

      case 'postfix': {
        const v = evalAst(node.arg, ctx);
        if (node.op === '!') return factorial(v);
        return v / 100;
      }

      case 'binary': {
        const l = evalAst(node.left, ctx);
        const r = evalAst(node.right, ctx);
        switch (node.op) {
          case '+':
            return l + r;
          case '-':
            return l - r;
          case '*':
            return l * r;
          case '/':
            if (r === 0) throw new EvaluationError('Division by zero');
            return l / r;
          case 'mod':
            if (r === 0) throw new EvaluationError('Modulo by zero');
            return l % r;
          case '^': {
            const res = Math.pow(l, r);
            if (!Number.isFinite(res)) {
              throw new EvaluationError('Power operation produced an undefined or infinite result');
            }
            return res;
          }
          default:
            throw new EvaluationError(`Unsupported operator "${node.op}"`);
        }
      }

      case 'call': {
        const spec = FUNCTION_SPECS[node.name];
        const evaluatedArgs = node.args.map((arg) => evalAst(arg, ctx));
        return spec.fn(ctx, ...evaluatedArgs);
      }

      default:
        throw new EvaluationError('Invalid AST node');
    }
  }

  /**
   * Compile an expression once into a reusable fast evaluator for graphing & calculus.
   */
  function compile(expression, defaultOptions = {}) {
    const tokens = tokenize(expression);
    const ast = parseToAst(tokens);
    const defaultMode = normalizeAngleMode(defaultOptions.angleMode || 'RAD');
    const baseVariables = defaultOptions.variables ? { ...defaultOptions.variables } : {};
    const defaultAns =
      typeof defaultOptions.ans === 'number' && Number.isFinite(defaultOptions.ans) ? defaultOptions.ans : 0;
    const defaultRandom = typeof defaultOptions.random === 'function' ? defaultOptions.random : Math.random;

    return {
      ast,
      evaluate(vars = {}, overrideOptions = {}) {
        const angleMode = overrideOptions.angleMode ? normalizeAngleMode(overrideOptions.angleMode) : defaultMode;
        const mergedVars = Object.assign({}, baseVariables, vars);
        const ctx = {
          angleMode,
          ans: typeof overrideOptions.ans === 'number' ? overrideOptions.ans : defaultAns,
          random: typeof overrideOptions.random === 'function' ? overrideOptions.random : defaultRandom,
          variables: mergedVars,
          assignedName: null,
        };
        const result = evalAst(ast, ctx);
        if (!Number.isFinite(result)) {
          throw new EvaluationError('Result is undefined or out of range');
        }
        return Object.is(result, -0) ? 0 : result;
      },
    };
  }

  /**
   * Evaluate a mathematical expression or variable assignment statement safely.
   * Returns { value, assignedName }.
   */
  function evaluateStatement(expression, options = {}) {
    const angleMode = normalizeAngleMode(options.angleMode || 'RAD');
    const ansValue = typeof options.ans === 'number' && Number.isFinite(options.ans) ? options.ans : 0;
    const randomFn = typeof options.random === 'function' ? options.random : Math.random;
    const variables = options.variables && typeof options.variables === 'object' ? options.variables : null;

    const tokens = tokenize(expression);
    const ast = parseToAst(tokens);
    const ctx = {
      angleMode,
      ans: ansValue,
      random: randomFn,
      variables,
      assignedName: null,
    };

    const result = evalAst(ast, ctx);
    if (!Number.isFinite(result)) {
      throw new EvaluationError('Result is undefined or out of range');
    }

    return {
      value: Object.is(result, -0) ? 0 : result,
      assignedName: ctx.assignedName,
    };
  }

  /**
   * Evaluate a mathematical expression string safely and return the numeric result.
   */
  function evaluate(expression, options = {}) {
    return evaluateStatement(expression, options).value;
  }

  /**
   * Format a numeric result cleanly for NORM display, removing IEEE-754 trailing artifacts.
   */
  function formatResult(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new EvaluationError('Cannot format non-finite number');
    }
    if (value === 0) return '0';

    const abs = Math.abs(value);
    if (abs >= 1e12 || (abs > 0 && abs < 1e-9)) {
      return Number(value.toPrecision(10)).toExponential().replace(/\.?0+e/, 'e');
    }

    const cleaned = Number(value.toPrecision(12));
    return String(Object.is(cleaned, -0) ? 0 : cleaned);
  }

  /**
   * Format a number in engineering notation (exponents multiple of 3) with SI prefix info.
   */
  function formatEngineering(value, decimals = 3) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new EvaluationError('Cannot format non-finite number');
    }
    const dec = Math.max(0, Math.min(10, Math.floor(decimals)));
    if (value === 0) {
      return {
        formatted: (0).toFixed(dec),
        mantissa: 0,
        exponent: 0,
        prefix: '',
        siString: (0).toFixed(dec),
      };
    }

    const abs = Math.abs(value);
    const exp10 = Math.floor(Math.log10(abs));
    let engExp = Math.floor(exp10 / 3) * 3;
    let mantissa = value / Math.pow(10, engExp);

    // Handle rounding rollover (e.g. 999.999 -> 1000.000)
    if (Math.abs(Number(mantissa.toFixed(dec))) >= 1000) {
      engExp += 3;
      mantissa = value / Math.pow(10, engExp);
    }

    const mantissaStr = mantissa.toFixed(dec);
    const expSign = engExp >= 0 ? '+' : '';
    const formatted = engExp === 0 ? mantissaStr : `${mantissaStr}e${expSign}${engExp}`;
    const prefixEntry = SI_PREFIXES.find((p) => p.exp === engExp);
    const prefix = prefixEntry ? prefixEntry.symbol : '';
    const siString = prefixEntry
      ? (prefix ? `${mantissaStr} ${prefix}` : mantissaStr)
      : `${mantissaStr}×10^${engExp}`;

    return {
      formatted,
      mantissa: Number(mantissaStr),
      exponent: engExp,
      prefix,
      siString,
    };
  }

  /**
   * Format a number according to selected display mode: NORM | ENG | SCI | FIX.
   */
  function formatNumber(value, options = {}) {
    const mode = (options.format || 'NORM').toString().toUpperCase();
    const decimals = typeof options.decimals === 'number' ? Math.max(0, Math.min(10, Math.floor(options.decimals))) : 4;

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new EvaluationError('Cannot format non-finite number');
    }

    switch (mode) {
      case 'ENG': {
        const eng = formatEngineering(value, decimals);
        return eng.siString;
      }
      case 'SCI': {
        if (value === 0) return (0).toExponential(decimals);
        return value.toExponential(decimals);
      }
      case 'FIX': {
        const normalized = Object.is(value, -0) ? 0 : value;
        return normalized.toFixed(decimals);
      }
      case 'NORM':
      default:
        return formatResult(value);
    }
  }

  return {
    evaluate,
    evaluateStatement,
    compile,
    tokenize,
    formatResult,
    formatEngineering,
    formatNumber,
    PHYSICAL_CONSTANTS,
    SI_PREFIXES,
    EvaluationError,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ScientificEvaluator;
} else if (typeof globalThis !== 'undefined') {
  globalThis.ScientificEvaluator = ScientificEvaluator;
}
