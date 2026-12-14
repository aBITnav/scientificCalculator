/**
 * Safe, zero-dependency mathematical expression evaluator.
 * Uses a lexer + recursive descent parser (no eval() or Function()).
 * Works both in browsers (window.ScientificEvaluator) and in Node.js (CommonJS / ESM import).
 */
const ScientificEvaluator = (() => {
  'use strict';

  const MAX_EXPRESSION_LENGTH = 500;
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
    LPAREN: 'LPAREN',
    RPAREN: 'RPAREN',
    COMMA: 'COMMA',
    SQRT: 'SQRT',
    EOF: 'EOF',
  });

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function isAlpha(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z');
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

      // Unicode pi and square root symbols
      if (ch === 'π') {
        tokens.push({ type: TOKEN.IDENT, value: 'pi', pos: i });
        i += 1;
        continue;
      }
      if (ch === '√') {
        tokens.push({ type: TOKEN.SQRT, value: '√', pos: i });
        i += 1;
        continue;
      }

      // Identifiers (functions, constants, "mod")
      if (isAlpha(ch)) {
        const start = i;
        while (i < input.length && isAlpha(input[i])) {
          i += 1;
        }
        const ident = input.slice(start, i).toLowerCase();
        tokens.push({ type: TOKEN.IDENT, value: ident, pos: start });
        continue;
      }

      // Power operator **
      if (ch === '*' && input[i + 1] === '*') {
        tokens.push({ type: TOKEN.OP, value: '^', pos: i });
        i += 2;
        continue;
      }

      // Single-character operators and punctuation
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

  function normalizeDegrees(deg) {
    return ((deg % 360) + 360) % 360;
  }

  function trigSin(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizeDegrees(x);
      if (norm === 0 || norm === 180) return 0;
      if (norm === 90) return 1;
      if (norm === 270) return -1;
      return Math.sin((x * Math.PI) / 180);
    }
    return Math.sin(x);
  }

  function trigCos(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizeDegrees(x);
      if (norm === 90 || norm === 270) return 0;
      if (norm === 0) return 1;
      if (norm === 180) return -1;
      return Math.cos((x * Math.PI) / 180);
    }
    return Math.cos(x);
  }

  function trigTan(x, angleMode) {
    if (angleMode === 'DEG') {
      const norm = normalizeDegrees(x);
      if (norm === 90 || norm === 270) {
        throw new EvaluationError('Tangent is undefined at odd multiples of 90°');
      }
      if (norm === 0 || norm === 180) return 0;
      if (norm === 45 || norm === 225) return 1;
      if (norm === 135 || norm === 315) return -1;
      return Math.tan((x * Math.PI) / 180);
    }
    if (Math.abs(Math.cos(x)) < 1e-15) {
      throw new EvaluationError('Tangent is undefined at odd multiples of π/2');
    }
    return Math.tan(x);
  }

  function trigAsin(x, angleMode) {
    if (x < -1 || x > 1) {
      throw new EvaluationError('asin domain error: input must be in [-1, 1]');
    }
    const rad = Math.asin(x);
    return angleMode === 'DEG' ? (rad * 180) / Math.PI : rad;
  }

  function trigAcos(x, angleMode) {
    if (x < -1 || x > 1) {
      throw new EvaluationError('acos domain error: input must be in [-1, 1]');
    }
    const rad = Math.acos(x);
    return angleMode === 'DEG' ? (rad * 180) / Math.PI : rad;
  }

  function trigAtan(x, angleMode) {
    const rad = Math.atan(x);
    return angleMode === 'DEG' ? (rad * 180) / Math.PI : rad;
  }

  function createFunctions(angleMode, randomFn) {
    return {
      sin: { arity: 1, fn: (x) => trigSin(x, angleMode) },
      cos: { arity: 1, fn: (x) => trigCos(x, angleMode) },
      tan: { arity: 1, fn: (x) => trigTan(x, angleMode) },
      asin: { arity: 1, fn: (x) => trigAsin(x, angleMode) },
      acos: { arity: 1, fn: (x) => trigAcos(x, angleMode) },
      atan: { arity: 1, fn: (x) => trigAtan(x, angleMode) },
      log: {
        arity: 1,
        fn: (x) => {
          if (x <= 0) throw new EvaluationError('log domain error: input must be positive');
          return Math.log10(x);
        },
      },
      ln: {
        arity: 1,
        fn: (x) => {
          if (x <= 0) throw new EvaluationError('ln domain error: input must be positive');
          return Math.log(x);
        },
      },
      sqrt: {
        arity: 1,
        fn: (x) => {
          if (x < 0) throw new EvaluationError('sqrt domain error: input cannot be negative');
          return Math.sqrt(x);
        },
      },
      cbrt: { arity: 1, fn: (x) => Math.cbrt(x) },
      abs: { arity: 1, fn: (x) => Math.abs(x) },
      exp: { arity: 1, fn: (x) => Math.exp(x) },
      fact: { arity: 1, fn: (x) => factorial(x) },
      rand: { arity: 0, fn: () => randomFn() },
    };
  }

  function canStartPrimary(tok) {
    if (!tok) return false;
    if (tok.type === TOKEN.NUMBER || tok.type === TOKEN.LPAREN || tok.type === TOKEN.SQRT) {
      return true;
    }
    if (tok.type === TOKEN.IDENT && tok.value !== 'mod') {
      return true;
    }
    return false;
  }

  /**
   * Evaluate a mathematical expression string safely.
   *
   * @param {string} expression
   * @param {object} [options]
   * @param {'RAD'|'DEG'} [options.angleMode='RAD']
   * @param {number} [options.ans=0]
   * @param {() => number} [options.random=Math.random]
   * @returns {number}
   */
  function evaluate(expression, options = {}) {
    const rawMode = (options.angleMode || 'RAD').toString().toUpperCase();
    if (rawMode !== 'RAD' && rawMode !== 'DEG') {
      throw new EvaluationError(`Invalid angle mode "${options.angleMode}". Use "DEG" or "RAD".`);
    }

    const ansValue = typeof options.ans === 'number' && Number.isFinite(options.ans) ? options.ans : 0;
    const randomFn = typeof options.random === 'function' ? options.random : Math.random;

    const constants = {
      pi: Math.PI,
      e: Math.E,
      ans: ansValue,
    };
    const functions = createFunctions(rawMode, randomFn);

    const tokens = tokenize(expression);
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

    // expression := additive
    function parseExpression() {
      enterDepth();
      try {
        return parseAdditive();
      } finally {
        exitDepth();
      }
    }

    // additive := multiplicative (('+' | '-') multiplicative)*
    function parseAdditive() {
      let left = parseMultiplicative();
      while (peek().type === TOKEN.OP && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMultiplicative();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    // multiplicative := unary (('*' | '/' | 'mod' | binary '%' | implicit '*') unary)*
    function parseMultiplicative() {
      let left = parseUnary();

      while (true) {
        const tok = peek();
        if (tok.type === TOKEN.OP && (tok.value === '*' || tok.value === '/')) {
          const op = consume().value;
          const right = parseUnary();
          if (op === '/') {
            if (right === 0) {
              throw new EvaluationError('Division by zero');
            }
            left /= right;
          } else {
            left *= right;
          }
        } else if (tok.type === TOKEN.IDENT && tok.value === 'mod') {
          consume();
          const right = parseUnary();
          if (right === 0) {
            throw new EvaluationError('Modulo by zero');
          }
          left %= right;
        } else if (tok.type === TOKEN.OP && tok.value === '%' && canStartPrimary(peek(1))) {
          // Binary modulo (e.g. 10 % 3)
          consume();
          const right = parseUnary();
          if (right === 0) {
            throw new EvaluationError('Modulo by zero');
          }
          left %= right;
        } else if (canStartPrimary(tok)) {
          // Implicit multiplication (e.g. 2pi, 2(3+4), (1+2)(3+4), 2sin(30))
          const right = parseUnary();
          left *= right;
        } else {
          break;
        }
      }

      return left;
    }

    // unary := ('+' | '-') unary | power
    function parseUnary() {
      enterDepth();
      try {
        const tok = peek();
        if (tok.type === TOKEN.OP && (tok.value === '+' || tok.value === '-')) {
          const op = consume().value;
          const val = parseUnary();
          return op === '-' ? -val : val;
        }
        return parsePower();
      } finally {
        exitDepth();
      }
    }

    // power := postfix ('^' unary)?   (right-associative; allows 2^-3 and -2^2 = -(2^2))
    function parsePower() {
      const base = parsePostfix();
      if (peek().type === TOKEN.OP && peek().value === '^') {
        consume();
        const exponent = parseUnary();
        const result = Math.pow(base, exponent);
        if (!Number.isFinite(result)) {
          throw new EvaluationError('Power operation produced an undefined or infinite result');
        }
        return result;
      }
      return base;
    }

    // postfix := primary ('!' | postfix '%')*
    function parsePostfix() {
      let value = parsePrimary();

      while (true) {
        const tok = peek();
        if (tok.type === TOKEN.OP && tok.value === '!') {
          consume();
          value = factorial(value);
        } else if (tok.type === TOKEN.OP && tok.value === '%' && !canStartPrimary(peek(1))) {
          // Postfix percentage (e.g. 50% = 0.5, 200 * 15% = 30)
          consume();
          value /= 100;
        } else {
          break;
        }
      }

      return value;
    }

    // primary := NUMBER | '(' expression ')' | '√' primary | constant | function '(' args ')'
    function parsePrimary() {
      const tok = peek();

      if (tok.type === TOKEN.NUMBER) {
        consume();
        return tok.value;
      }

      if (tok.type === TOKEN.LPAREN) {
        consume();
        if (peek().type === TOKEN.RPAREN) {
          throw new EvaluationError('Empty parentheses "()"');
        }
        const value = parseExpression();
        if (peek().type !== TOKEN.RPAREN) {
          throw new EvaluationError('Unclosed parenthesis: expected ")"');
        }
        consume();
        return value;
      }

      if (tok.type === TOKEN.SQRT) {
        consume();
        const operand = peek().type === TOKEN.LPAREN ? parsePrimary() : parsePower();
        return functions.sqrt.fn(operand);
      }

      if (tok.type === TOKEN.IDENT) {
        const name = consume().value;

        if (Object.prototype.hasOwnProperty.call(functions, name)) {
          const spec = functions[name];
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

          if (args.length !== spec.arity) {
            throw new EvaluationError(
              `Function "${name}" expects ${spec.arity} argument${spec.arity === 1 ? '' : 's'}, got ${args.length}`
            );
          }
          return spec.fn(...args);
        }

        if (Object.prototype.hasOwnProperty.call(constants, name)) {
          return constants[name];
        }

        throw new EvaluationError(`Unknown identifier "${name}"`);
      }

      if (tok.type === TOKEN.EOF) {
        throw new EvaluationError('Unexpected end of expression');
      }

      throw new EvaluationError(`Unexpected token "${tok.value}" at position ${tok.pos + 1}`);
    }

    const result = parseExpression();

    if (peek().type !== TOKEN.EOF) {
      const extra = peek();
      throw new EvaluationError(`Unexpected token "${extra.value}" at position ${extra.pos + 1}`);
    }

    if (!Number.isFinite(result)) {
      throw new EvaluationError('Result is undefined or out of range');
    }

    return Object.is(result, -0) ? 0 : result;
  }

  /**
   * Format a numeric result cleanly for display, removing IEEE-754 trailing artifacts.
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

  return {
    evaluate,
    tokenize,
    formatResult,
    EvaluationError,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    evaluate: ScientificEvaluator.evaluate,
    tokenize: ScientificEvaluator.tokenize,
    formatResult: ScientificEvaluator.formatResult,
    EvaluationError: ScientificEvaluator.EvaluationError,
  };
} else if (typeof globalThis !== 'undefined') {
  globalThis.ScientificEvaluator = ScientificEvaluator;
}
