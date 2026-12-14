import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import ScientificEvaluator from '../evaluator.js';

const { evaluate, formatResult, tokenize, EvaluationError } = ScientificEvaluator;

function assertAlmostEqual(actual, expected, epsilon = 1e-10) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `Expected ${actual} to be within ${epsilon} of ${expected}`
  );
}

describe('Basic arithmetic & precedence', () => {
  it('handles addition, subtraction, multiplication, division', () => {
    assert.equal(evaluate('2 + 3'), 5);
    assert.equal(evaluate('10 - 4.5'), 5.5);
    assert.equal(evaluate('6 * 7'), 42);
    assert.equal(evaluate('6 × 7'), 42);
    assert.equal(evaluate('15 / 4'), 3.75);
    assert.equal(evaluate('15 ÷ 4'), 3.75);
  });

  it('respects operator precedence and parentheses', () => {
    assert.equal(evaluate('2 + 3 * 4'), 14);
    assert.equal(evaluate('(2 + 3) * 4'), 20);
    assert.equal(evaluate('2 * (3 + (4 * 5))'), 46);
    assert.equal(evaluate('-5 + 12'), 7);
    assert.equal(evaluate('--5'), 5);
    assert.equal(evaluate('+3.5'), 3.5);
  });

  it('supports implicit multiplication', () => {
    assert.equal(evaluate('2(3 + 4)'), 14);
    assert.equal(evaluate('(2 + 3)(4 + 5)'), 45);
    assertAlmostEqual(evaluate('2pi'), 2 * Math.PI);
    assertAlmostEqual(evaluate('2π'), 2 * Math.PI);
    assertAlmostEqual(evaluate('2sin(30)', { angleMode: 'DEG' }), 1);
  });

  it('handles postfix percentage and binary modulo', () => {
    assert.equal(evaluate('50%'), 0.5);
    assert.equal(evaluate('200 * 15%'), 30);
    assertAlmostEqual(evaluate('50% + 25%'), 0.75);
    assertAlmostEqual(evaluate('50% - 10%'), 0.4);
    assert.equal(evaluate('10 % 3'), 1);
    assert.equal(evaluate('10 mod 3'), 1);
  });
});

describe('Powers, roots, and factorial', () => {
  it('evaluates right-associative exponentiation and unary precedence', () => {
    assert.equal(evaluate('2^10'), 1024);
    assert.equal(evaluate('2**10'), 1024);
    assert.equal(evaluate('2^3^2'), 512);
    assert.equal(evaluate('-2^2'), -4);
    assert.equal(evaluate('(-2)^2'), 4);
    assert.equal(evaluate('2^-3'), 0.125);
  });

  it('evaluates square roots and cube roots', () => {
    assert.equal(evaluate('sqrt(81)'), 9);
    assert.equal(evaluate('√(81)'), 9);
    assert.equal(evaluate('√9 + 1'), 4);
    assert.equal(evaluate('2√9'), 6);
    assert.equal(evaluate('cbrt(27)'), 3);
  });

  it('evaluates factorial via postfix ! and fact()', () => {
    assert.equal(evaluate('0!'), 1);
    assert.equal(evaluate('1!'), 1);
    assert.equal(evaluate('5!'), 120);
    assert.equal(evaluate('(2 + 3)!'), 120);
    assert.equal(evaluate('-3!'), -6);
    assert.equal(evaluate('fact(6)'), 720);
  });
});

describe('Trigonometry (DEG and RAD modes)', () => {
  it('computes trig functions accurately in DEG mode', () => {
    assert.equal(evaluate('sin(0)', { angleMode: 'DEG' }), 0);
    assertAlmostEqual(evaluate('sin(30)', { angleMode: 'DEG' }), 0.5);
    assert.equal(evaluate('sin(90)', { angleMode: 'DEG' }), 1);
    assert.equal(evaluate('sin(180)', { angleMode: 'DEG' }), 0);
    assert.equal(evaluate('cos(0)', { angleMode: 'DEG' }), 1);
    assertAlmostEqual(evaluate('cos(60)', { angleMode: 'DEG' }), 0.5);
    assert.equal(evaluate('cos(90)', { angleMode: 'DEG' }), 0);
    assert.equal(evaluate('cos(180)', { angleMode: 'DEG' }), -1);
    assert.equal(evaluate('tan(45)', { angleMode: 'DEG' }), 1);
    assert.equal(evaluate('tan(180)', { angleMode: 'DEG' }), 0);
  });

  it('computes trig functions accurately in RAD mode', () => {
    assertAlmostEqual(evaluate('sin(pi / 6)', { angleMode: 'RAD' }), 0.5);
    assertAlmostEqual(evaluate('cos(pi / 3)', { angleMode: 'RAD' }), 0.5);
    assertAlmostEqual(evaluate('tan(pi / 4)', { angleMode: 'RAD' }), 1);
    assertAlmostEqual(evaluate('sin(pi / 2)'), 1);
  });

  it('computes inverse trig functions in DEG and RAD modes', () => {
    assertAlmostEqual(evaluate('asin(0.5)', { angleMode: 'DEG' }), 30);
    assertAlmostEqual(evaluate('acos(0.5)', { angleMode: 'DEG' }), 60);
    assertAlmostEqual(evaluate('atan(1)', { angleMode: 'DEG' }), 45);
    assertAlmostEqual(evaluate('asin(1)', { angleMode: 'RAD' }), Math.PI / 2);
    assertAlmostEqual(evaluate('acos(0)', { angleMode: 'RAD' }), Math.PI / 2);
    assertAlmostEqual(evaluate('atan(1)', { angleMode: 'RAD' }), Math.PI / 4);
  });
});

describe('Logarithms, constants, scientific notation, and Ans', () => {
  it('computes log (base 10) and ln (natural log)', () => {
    assert.equal(evaluate('log(1000)'), 3);
    assert.equal(evaluate('log(1)'), 0);
    assertAlmostEqual(evaluate('ln(e)'), 1);
    assertAlmostEqual(evaluate('ln(e^5)'), 5);
    assertAlmostEqual(evaluate('exp(2)'), Math.exp(2));
  });

  it('distinguishes scientific notation from Euler constant e', () => {
    assert.equal(evaluate('1e3'), 1000);
    assert.equal(evaluate('2.5e-2'), 0.025);
    assertAlmostEqual(evaluate('2e'), 2 * Math.E);
    assertAlmostEqual(evaluate('e + 1'), Math.E + 1);
  });

  it('supports Ans and deterministic rand() injection', () => {
    assert.equal(evaluate('Ans * 2', { ans: 21 }), 42);
    assert.equal(evaluate('rand() + 1', { random: () => 0.25 }), 1.25);
  });
});

describe('Error handling and safety', () => {
  it('rejects division/modulo by zero and domain errors', () => {
    assert.throws(() => evaluate('1 / 0'), EvaluationError);
    assert.throws(() => evaluate('10 % 0'), EvaluationError);
    assert.throws(() => evaluate('sqrt(-4)'), EvaluationError);
    assert.throws(() => evaluate('log(0)'), EvaluationError);
    assert.throws(() => evaluate('ln(-1)'), EvaluationError);
    assert.throws(() => evaluate('asin(2)', { angleMode: 'DEG' }), EvaluationError);
    assert.throws(() => evaluate('acos(-1.5)', { angleMode: 'RAD' }), EvaluationError);
    assert.throws(() => evaluate('tan(90)', { angleMode: 'DEG' }), EvaluationError);
    assert.throws(() => evaluate('(-3)!'), EvaluationError);
    assert.throws(() => evaluate('2.5!'), EvaluationError);
    assert.throws(() => evaluate('171!'), EvaluationError);
  });

  it('rejects malformed expressions and unsafe code injection attempts', () => {
    assert.throws(() => evaluate(''), EvaluationError);
    assert.throws(() => evaluate('   '), EvaluationError);
    assert.throws(() => evaluate('()'), EvaluationError);
    assert.throws(() => evaluate('(2 + 3'), EvaluationError);
    assert.throws(() => evaluate('2 + 3)'), EvaluationError);
    assert.throws(() => evaluate('1.2.3'), EvaluationError);
    assert.throws(() => evaluate('sin 30'), EvaluationError);
    assert.throws(() => evaluate('process.exit(1)'), EvaluationError);
    assert.throws(() => evaluate('alert(1)'), EvaluationError);
    assert.throws(() => evaluate('constructor.constructor("return 1")()'), EvaluationError);
  });

  it('rejects invalid angle modes and overly deep expressions', () => {
    assert.throws(() => evaluate('1 + 1', { angleMode: 'GRAD' }), EvaluationError);
    const deep = '('.repeat(80) + '1' + ')'.repeat(80);
    assert.throws(() => evaluate(deep), EvaluationError);
  });
});

describe('formatResult and tokenize', () => {
  it('removes floating point noise cleanly', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
    assert.equal(formatResult(-0), '0');
    assert.equal(formatResult(1e15), '1e+15');
    assert.equal(formatResult(1e-12), '1e-12');
  });

  it('tokenizes expressions cleanly', () => {
    const tokens = tokenize('2π + sin(30)');
    assert.equal(tokens[0].value, 2);
    assert.equal(tokens[1].value, 'pi');
    assert.equal(tokens[tokens.length - 1].type, 'EOF');
  });
});
