/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import ScientificEvaluator from '../evaluator.js';
import EngineeringEngine from '../engineering.js';
import Grapher2D from '../grapher.js';
import FamousGraphs from '../famous-graphs.js';

const {
  evaluate,
  evaluateStatement,
  compile,
  formatResult,
  formatEngineering,
  formatNumber,
  tokenize,
  PHYSICAL_CONSTANTS,
  EvaluationError,
} = ScientificEvaluator;

const {
  numericalDerivative,
  definiteIntegral,
  findRoots,
  matrixAdd,
  matrixSubtract,
  matrixMultiply,
  matrixTranspose,
  matrixDeterminant,
  matrixInverse,
  solveLinearSystem,
  Complex,
  solveQuadratic,
  solveCubic,
  UNIT_CATEGORIES,
  convertUnit,
  parseBaseN,
  convertBaseN,
  bitwiseOp,
} = EngineeringEngine;

const { samplePolarCurve, sampleParametricCurve, buildCurveSvgData } = Grapher2D;
const { FAMOUS_GRAPHS, CATEGORIES, getById, getByCategory, searchGraphs } = FamousGraphs;

function assertAlmostEqual(actual, expected, epsilon = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `Expected ${actual} to be within ${epsilon} of ${expected}`
  );
}

describe('Basic arithmetic, precedence, and implicit multiplication', () => {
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
    assert.equal(evaluate('3x + 2', { variables: { x: 4 } }), 14);
    assert.equal(evaluate('x(x + 1)', { variables: { x: 5 } }), 30);
  });

  it('handles postfix percentage and modulo (infix and function)', () => {
    assert.equal(evaluate('50%'), 0.5);
    assert.equal(evaluate('200 * 15%'), 30);
    assertAlmostEqual(evaluate('50% + 25%'), 0.75);
    assert.equal(evaluate('10 % 3'), 1);
    assert.equal(evaluate('10 mod 3'), 1);
    assert.equal(evaluate('mod(17, 5)'), 2);
  });
});

describe('Powers, roots, factorial, combinatorics, and number theory', () => {
  it('evaluates right-associative exponentiation and unary precedence', () => {
    assert.equal(evaluate('2^10'), 1024);
    assert.equal(evaluate('2**10'), 1024);
    assert.equal(evaluate('2^3^2'), 512);
    assert.equal(evaluate('-2^2'), -4);
    assert.equal(evaluate('(-2)^2'), 4);
    assert.equal(evaluate('2^-3'), 0.125);
  });

  it('evaluates roots and rounding functions', () => {
    assert.equal(evaluate('sqrt(81)'), 9);
    assert.equal(evaluate('√(81)'), 9);
    assert.equal(evaluate('√9 + 1'), 4);
    assert.equal(evaluate('2√9'), 6);
    assert.equal(evaluate('cbrt(27)'), 3);
    assert.equal(evaluate('abs(-14.5)'), 14.5);
    assert.equal(evaluate('floor(3.9)'), 3);
    assert.equal(evaluate('ceil(3.1)'), 4);
    assert.equal(evaluate('round(3.6)'), 4);
  });

  it('evaluates factorial, nCr, nPr, gcd, and lcm', () => {
    assert.equal(evaluate('0!'), 1);
    assert.equal(evaluate('5!'), 120);
    assert.equal(evaluate('(2 + 3)!'), 120);
    assert.equal(evaluate('-3!'), -6);
    assert.equal(evaluate('fact(6)'), 720);
    assert.equal(evaluate('nCr(10, 3)'), 120);
    assert.equal(evaluate('nPr(10, 3)'), 720);
    assert.equal(evaluate('gcd(48, 18)'), 6);
    assert.equal(evaluate('lcm(12, 18)'), 36);
  });
});

describe('Trigonometry (DEG, RAD, GRAD) and Hyperbolics', () => {
  it('computes trig accurately in DEG, RAD, and GRAD modes', () => {
    assert.equal(evaluate('sin(0)', { angleMode: 'DEG' }), 0);
    assertAlmostEqual(evaluate('sin(30)', { angleMode: 'DEG' }), 0.5);
    assert.equal(evaluate('sin(90)', { angleMode: 'DEG' }), 1);
    assert.equal(evaluate('cos(90)', { angleMode: 'DEG' }), 0);
    assert.equal(evaluate('tan(45)', { angleMode: 'DEG' }), 1);

    assertAlmostEqual(evaluate('sin(pi / 6)', { angleMode: 'RAD' }), 0.5);
    assertAlmostEqual(evaluate('cos(pi / 3)', { angleMode: 'RAD' }), 0.5);
    assertAlmostEqual(evaluate('tan(pi / 4)', { angleMode: 'RAD' }), 1);

    assert.equal(evaluate('sin(100)', { angleMode: 'GRAD' }), 1);
    assert.equal(evaluate('cos(100)', { angleMode: 'GRAD' }), 0);
    assert.equal(evaluate('tan(50)', { angleMode: 'GRAD' }), 1);
    assertAlmostEqual(evaluate('asin(1)', { angleMode: 'GRAD' }), 100);
    assertAlmostEqual(evaluate('atan(1)', { angleMode: 'GRAD' }), 50);
  });

  it('computes hyperbolic and inverse hyperbolic functions', () => {
    assertAlmostEqual(evaluate('sinh(0)'), 0);
    assertAlmostEqual(evaluate('cosh(0)'), 1);
    assertAlmostEqual(evaluate('tanh(1)'), Math.tanh(1));
    assertAlmostEqual(evaluate('asinh(sinh(1.5))'), 1.5);
    assertAlmostEqual(evaluate('acosh(cosh(2.2))'), 2.2);
    assertAlmostEqual(evaluate('atanh(tanh(0.4))'), 0.4);
  });
});

describe('Logarithms, variables, constants, and engineering formatting', () => {
  it('computes log, log10, log2, ln, exp', () => {
    assert.equal(evaluate('log(1000)'), 3);
    assert.equal(evaluate('log10(100)'), 2);
    assert.equal(evaluate('log2(1024)'), 10);
    assertAlmostEqual(evaluate('ln(e^5)'), 5);
    assertAlmostEqual(evaluate('exp(2)'), Math.exp(2));
  });

  it('supports user variables, assignments, Ans, and physical constants', () => {
    const vars = {};
    const assignRes = evaluateStatement('a = 9.81', { variables: vars });
    assert.equal(assignRes.assignedName, 'a');
    assert.equal(assignRes.value, 9.81);
    assert.equal(vars.a, 9.81);
    assertAlmostEqual(evaluate('2 * a', { variables: vars }), 19.62);
    assertAlmostEqual(evaluate('φ'), (1 + Math.sqrt(5)) / 2);
    assert.equal(evaluate('c'), 299792458);
    assertAlmostEqual(evaluate('g₀'), 9.80665);
    assertAlmostEqual(evaluate('k_B'), 1.380649e-23, 1e-32);
    assertAlmostEqual(evaluate('N_A'), 6.02214076e23, 1e14);
    assert.equal(PHYSICAL_CONSTANTS.length, 11);
    assert.equal(evaluate('Ans * 2', { ans: 21 }), 42);
  });

  it('formats NORM, ENG with SI prefix, SCI, and FIX accurately', () => {
    assert.equal(formatResult(0.1 + 0.2), '0.3');
    const engK = formatEngineering(4700, 2);
    assert.equal(engK.siString, '4.70 k');
    assert.equal(engK.exponent, 3);
    assert.equal(engK.prefix, 'k');

    const engMicro = formatEngineering(0.000022, 1);
    assert.equal(engMicro.siString, '22.0 μ');
    assert.equal(engMicro.exponent, -6);

    assert.equal(formatNumber(Math.PI, { format: 'FIX', decimals: 4 }), '3.1416');
    assert.equal(formatNumber(1234, { format: 'SCI', decimals: 2 }), '1.23e+3');
    assert.equal(formatNumber(4700, { format: 'ENG', decimals: 2 }), '4.70 k');
  });

  it('compiles expressions once for fast repeated evaluation', () => {
    const compiled = compile('x^2 + 2*x + 1');
    assert.equal(compiled.evaluate({ x: 3 }), 16);
    assert.equal(compiled.evaluate({ x: -1 }), 0);
  });
});

describe('Error handling and security (no eval)', () => {
  it('rejects domain errors, division by zero, invalid modes, and code injection', () => {
    assert.throws(() => evaluate('1 / 0'), EvaluationError);
    assert.throws(() => evaluate('10 % 0'), EvaluationError);
    assert.throws(() => evaluate('sqrt(-4)'), EvaluationError);
    assert.throws(() => evaluate('log(0)'), EvaluationError);
    assert.throws(() => evaluate('log2(-2)'), EvaluationError);
    assert.throws(() => evaluate('acosh(0.5)'), EvaluationError);
    assert.throws(() => evaluate('atanh(1)'), EvaluationError);
    assert.throws(() => evaluate('tan(90)', { angleMode: 'DEG' }), EvaluationError);
    assert.throws(() => evaluate('tan(100)', { angleMode: 'GRAD' }), EvaluationError);
    assert.throws(() => evaluate('nCr(3, 5)'), EvaluationError);
    assert.throws(() => evaluate('1 + 1', { angleMode: 'INVALID' }), EvaluationError);
    assert.throws(() => evaluate('process.exit(1)'), EvaluationError);
    assert.throws(() => evaluate('alert(1)'), EvaluationError);
    assert.throws(() => evaluate('pi = 3'), EvaluationError);
  });
});

describe('Numerical Calculus & Root Finding (EngineeringEngine)', () => {
  it('computes accurate numerical derivatives', () => {
    // d/dx(x^3) at x=2 is 12
    assertAlmostEqual(numericalDerivative('x^3', 2), 12, 1e-6);
    // d/dx(sin(x)) at x=0 is 1
    assertAlmostEqual(numericalDerivative('sin(x)', 0, { angleMode: 'RAD' }), 1, 1e-6);
    // d/dx(exp(2*x)) at x=1 is 2*e^2
    assertAlmostEqual(numericalDerivative('exp(2*x)', 1), 2 * Math.exp(2), 1e-5);
  });

  it('computes definite integrals via Composite Simpson rule', () => {
    // ∫[0, pi] sin(x) dx = 2
    assertAlmostEqual(definiteIntegral('sin(x)', 0, Math.PI, { angleMode: 'RAD' }), 2, 1e-7);
    // ∫[0, 3] x^2 dx = 9
    assertAlmostEqual(definiteIntegral('x^2', 0, 3), 9, 1e-7);
    // Reversed bounds negate sign
    assertAlmostEqual(definiteIntegral('x^2', 3, 0), -9, 1e-7);
  });

  it('finds real roots accurately and ignores vertical asymptotes', () => {
    // x^3 - 3x = 0 -> -sqrt(3), 0, sqrt(3)
    const cubicRoots = findRoots('x^3 - 3*x', -4, 4);
    assert.equal(cubicRoots.length, 3);
    assertAlmostEqual(cubicRoots[0], -Math.sqrt(3), 1e-6);
    assertAlmostEqual(cubicRoots[1], 0, 1e-6);
    assertAlmostEqual(cubicRoots[2], Math.sqrt(3), 1e-6);

    // 1/x has NO roots (asymptote at 0 must not be reported as a root!)
    const invRoots = findRoots('1/x', -3, 3);
    assert.equal(invRoots.length, 0);
  });
});

describe('Matrix & Linear Systems (Ax = b)', () => {
  it('computes addition, subtraction, multiplication, transpose, determinant, inverse', () => {
    const A = [
      [4, 7],
      [2, 6],
    ];
    const B = [
      [1, 2],
      [3, 4],
    ];
    assert.deepEqual(matrixAdd(A, B), [
      [5, 9],
      [5, 10],
    ]);
    assert.deepEqual(matrixSubtract(A, B), [
      [3, 5],
      [-1, 2],
    ]);
    assert.deepEqual(matrixMultiply(A, B), [
      [25, 36],
      [20, 28],
    ]);
    assert.deepEqual(matrixTranspose(A), [
      [4, 2],
      [7, 6],
    ]);
    assert.equal(matrixDeterminant(A), 10);

    const invA = matrixInverse(A);
    const prod = matrixMultiply(A, invA);
    assertAlmostEqual(prod[0][0], 1);
    assertAlmostEqual(prod[0][1], 0);
    assertAlmostEqual(prod[1][0], 0);
    assertAlmostEqual(prod[1][1], 1);
  });

  it('solves 3x3 linear systems Ax = b via Gaussian elimination', () => {
    const A = [
      [2, 1, -1],
      [-3, -1, 2],
      [-2, 1, 2],
    ];
    const b = [8, -11, -3];
    const { solution, determinant, steps } = solveLinearSystem(A, b);
    assertAlmostEqual(determinant, -1);
    assertAlmostEqual(solution[0], 2);
    assertAlmostEqual(solution[1], 3);
    assertAlmostEqual(solution[2], -1);
    assert.ok(steps.length >= 3);
  });
});

describe('Complex Numbers, AC Phasors, and Polynomial Solvers', () => {
  it('handles rectangular/polar conversions and AC parallel impedance', () => {
    const z1 = Complex.rect(3, 4);
    const polar = Complex.toPolar(z1);
    assertAlmostEqual(polar.r, 5);
    assertAlmostEqual(polar.deg, 53.130102354, 1e-6);

    const back = Complex.fromPolar(polar.r, polar.deg);
    assertAlmostEqual(back.re, 3);
    assertAlmostEqual(back.im, 4);

    // Parallel impedance of two equal 10+j0 resistors is 5+j0
    const par = Complex.parallel(Complex.rect(10, 0), Complex.rect(10, 0));
    assertAlmostEqual(par.re, 5);
    assertAlmostEqual(par.im, 0);

    // Complex division & conjugate
    const z2 = Complex.rect(1, -2);
    const q = Complex.div(Complex.mul(z1, z2), z2);
    assertAlmostEqual(q.re, 3);
    assertAlmostEqual(q.im, 4);
    assert.deepEqual(Complex.conj(z1), { re: 3, im: -4 });
  });

  it('solves quadratic and cubic equations (real and complex roots)', () => {
    const qReal = solveQuadratic(1, -5, 6);
    assertAlmostEqual(qReal.roots[0].re, 3);
    assertAlmostEqual(qReal.roots[1].re, 2);

    const qComplex = solveQuadratic(1, 0, 4);
    assertAlmostEqual(qComplex.roots[0].re, 0);
    assertAlmostEqual(Math.abs(qComplex.roots[0].im), 2);

    // (x - 1)(x - 2)(x + 3) = x^3 - 7x + 6
    const cReal = solveCubic(1, 0, -7, 6);
    assert.equal(cReal.roots.length, 3);
    const reals = cReal.roots.map((r) => r.re).sort((a, b) => a - b);
    assertAlmostEqual(reals[0], -3, 1e-7);
    assertAlmostEqual(reals[1], 1, 1e-7);
    assertAlmostEqual(reals[2], 2, 1e-7);

    // x^3 - 1 = 0 -> 1 real + 2 complex roots
    const cMix = solveCubic(1, 0, 0, -1);
    assertAlmostEqual(cMix.roots[0].re, 1, 1e-7);
    assertAlmostEqual(cMix.roots[1].re, -0.5, 1e-7);
    assertAlmostEqual(Math.abs(cMix.roots[1].im), Math.sqrt(3) / 2, 1e-7);
  });
});

describe('Polar/Parametric Sampling, Engineering Units, and Base-N Programmer', () => {
  it('samples polar and parametric curves accurately', () => {
    const polarPts = samplePolarCurve('2*cos(4*theta)', 0, 2 * Math.PI, 100);
    assert.equal(polarPts.length, 101);
    assertAlmostEqual(polarPts[0].x, 2);
    assertAlmostEqual(polarPts[0].y, 0);

    const paramPts = sampleParametricCurve('3*cos(t)', '3*sin(t)', 0, 2 * Math.PI, 100);
    assert.equal(paramPts.length, 101);
    assertAlmostEqual(paramPts[0].x, 3);
    assertAlmostEqual(paramPts[0].y, 0);
    assertAlmostEqual(paramPts[25].x, 0, 1e-6);
    assertAlmostEqual(paramPts[25].y, 3, 1e-6);
  });

  it('converts across all 10 engineering unit categories accurately', () => {
    assert.equal(Object.keys(UNIT_CATEGORIES).length, 10);
    assertAlmostEqual(convertUnit(100, 'temperature', 'C', 'F'), 212);
    assertAlmostEqual(convertUnit(32, 'temperature', 'F', 'C'), 0);
    assertAlmostEqual(convertUnit(0, 'temperature', 'C', 'K'), 273.15);
    assertAlmostEqual(convertUnit(1, 'length', 'mi', 'km'), 1.609344);
    assertAlmostEqual(convertUnit(1, 'pressure', 'atm', 'kPa'), 101.325);
    assertAlmostEqual(convertUnit(1, 'energy', 'kWh', 'MJ'), 3.6);
    assertAlmostEqual(convertUnit(1, 'data', 'KiB', 'B'), 1024);
    assertAlmostEqual(convertUnit(180, 'angle', 'deg', 'rad'), Math.PI);
  });

  it('handles Base-N conversions and 32-bit bitwise operations', () => {
    assert.equal(parseBaseN('0xFF', 16), 255);
    assert.equal(parseBaseN('101010', 2), 42);
    assert.equal(parseBaseN('52', 8), 42);

    const conv = convertBaseN(42);
    assert.equal(conv.hex, '2A');
    assert.equal(conv.oct, '52');
    assert.equal(conv.bin, '101010');

    assert.equal(bitwiseOp(0b1100, 0b1010, 'AND'), 0b1000);
    assert.equal(bitwiseOp(0b1100, 0b1010, 'OR'), 0b1110);
    assert.equal(bitwiseOp(0b1100, 0b1010, 'XOR'), 0b0110);
    assert.equal(bitwiseOp(0, 0, 'NOT'), -1);
    assert.equal(bitwiseOp(1, 8, '<<'), 256);
    assert.equal(bitwiseOp(256, 4, '>>'), 16);
  });

  it('tokenizes expressions cleanly', () => {
    const tokens = tokenize('2π + sin(30) + k_B');
    assert.equal(tokens[0].value, 2);
    assert.equal(tokens[1].value, 'pi');
    assert.equal(tokens[tokens.length - 1].type, 'EOF');
  });
});

describe('Famous Graphs Library (27 Iconic Curves & Insights)', () => {
  it('contains at least 27 unique curves across all 5 categories with rich metadata', () => {
    assert.equal(CATEGORIES.length, 5);
    assert.ok(FAMOUS_GRAPHS.length >= 27, `Expected >= 27 famous graphs, found ${FAMOUS_GRAPHS.length}`);

    const seenIds = new Set();
    const seenNames = new Set();
    for (const g of FAMOUS_GRAPHS) {
      assert.ok(g.id && !seenIds.has(g.id), `Duplicate or missing id: ${g.id}`);
      assert.ok(g.name && !seenNames.has(g.name), `Duplicate or missing name: ${g.name}`);
      seenIds.add(g.id);
      seenNames.add(g.name);

      assert.ok(CATEGORIES.includes(g.category), `Unknown category for ${g.id}: ${g.category}`);
      assert.ok(['cartesian', 'polar', 'parametric'].includes(g.mode), `Invalid mode for ${g.id}`);
      assert.ok(Array.isArray(g.expressions) && g.expressions.length >= 1, `Missing expressions for ${g.id}`);
      assert.ok(g.viewport && g.viewport.xMax > g.viewport.xMin && g.viewport.yMax > g.viewport.yMin, `Invalid viewport for ${g.id}`);
      assert.ok(g.equationDisplay && g.summary && g.didYouKnow, `Missing copy fields for ${g.id}`);
      assert.ok(Array.isArray(g.mathInsights) && g.mathInsights.length >= 3, `Need >= 3 insights for ${g.id}`);
      assert.ok(Array.isArray(g.realWorldApps) && g.realWorldApps.length >= 2, `Need >= 2 apps for ${g.id}`);
    }

    assert.equal(getById('temple-fay-butterfly')?.mode, 'polar');
    assert.equal(getByCategory('AI & Probability').length, 5);
    assert.ok(searchGraphs('Gibbs').some((g) => g.id === 'fourier-square-gibbs'));
  });

  it('evaluates every single one of the 27 famous graph expressions at valid sample domain points', () => {
    for (const g of FAMOUS_GRAPHS) {
      if (g.mode === 'cartesian') {
        const sampleXs =
          g.id === 'shannon-entropy'
            ? [0.1, 0.25, 0.5, 0.75, 0.9]
            : g.id === 'sinc-cardinal'
              ? [-2.5, -0.5, 0.5, 1.5, 2.5]
              : [
                  g.viewport.xMin + 0.2 * (g.viewport.xMax - g.viewport.xMin),
                  g.viewport.xMin + 0.37 * (g.viewport.xMax - g.viewport.xMin),
                  g.viewport.xMin + 0.53 * (g.viewport.xMax - g.viewport.xMin),
                  g.viewport.xMin + 0.71 * (g.viewport.xMax - g.viewport.xMin),
                  g.viewport.xMin + 0.85 * (g.viewport.xMax - g.viewport.xMin),
                ];

        for (const expr of g.expressions) {
          const compiled = compile(expr, { angleMode: 'RAD' });
          for (const x of sampleXs) {
            const y = compiled.evaluate({ x });
            assert.ok(
              Number.isFinite(y),
              `Expected finite value for "${g.id}" (${expr}) at x=${x}, got ${y}`
            );
          }
        }

        if (g.integralRange) {
          const area = definiteIntegral(g.expressions[0], g.integralRange.a, g.integralRange.b, {
            angleMode: 'RAD',
            subintervals: 400,
          });
          assert.ok(Number.isFinite(area), `Expected finite integral for ${g.id}, got ${area}`);
        }
      } else if (g.mode === 'polar') {
        assert.ok(g.paramRange && g.paramRange.max > g.paramRange.min, `Missing paramRange for ${g.id}`);
        const pts = samplePolarCurve(g.expressions[0], g.paramRange.min, g.paramRange.max, 120, {
          angleMode: 'RAD',
        });
        const valid = pts.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
        assert.equal(valid.length, 121, `Expected all 121 finite polar samples for ${g.id}`);
      } else if (g.mode === 'parametric') {
        assert.equal(g.expressions.length, 2, `Parametric graph ${g.id} must have [x(t), y(t)]`);
        assert.ok(g.paramRange && g.paramRange.max > g.paramRange.min, `Missing paramRange for ${g.id}`);
        const pts = sampleParametricCurve(
          g.expressions[0],
          g.expressions[1],
          g.paramRange.min,
          g.paramRange.max,
          120,
          { angleMode: 'RAD' }
        );
        const valid = pts.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y));
        assert.equal(valid.length, 121, `Expected all 121 finite parametric samples for ${g.id}`);
      }
    }
  });

  it('generates valid SVG sparkline paths for all 27 famous graphs', () => {
    for (const g of FAMOUS_GRAPHS) {
      const svg = buildCurveSvgData(g);
      assert.ok(svg.paths.length >= 1, `Expected >= 1 SVG path for ${g.id}`);
      assert.ok(svg.validPointCount >= 50, `Expected >= 50 valid points for ${g.id}, got ${svg.validPointCount}`);
      for (const p of svg.paths) {
        assert.ok(p.d.startsWith('M') && p.d.includes('L'), `Invalid SVG path data for ${g.id}`);
      }
    }
  });

  it('matches known analytical benchmarks for iconic curves', () => {
    // Gaussian peak at x=0 is 1/sqrt(2*pi), integral over [-1, 1] is ~0.682689
    assertAlmostEqual(evaluate(getById('gaussian-bell').expressions[0], { variables: { x: 0 } }), 1 / Math.sqrt(2 * Math.PI), 1e-10);
    assertAlmostEqual(definiteIntegral(getById('gaussian-bell').expressions[0], -1, 1), 0.682689492, 1e-6);

    // Shannon entropy peaks at H2(0.5) = 1 bit
    assertAlmostEqual(evaluate(getById('shannon-entropy').expressions[0], { variables: { x: 0.5 } }), 1, 1e-10);

    // Sigmoid at x=0 is 0.5 and derivative is 0.25
    const sig = getById('sigmoid-logistic');
    assertAlmostEqual(evaluate(sig.expressions[0], { variables: { x: 0 } }), 0.5, 1e-10);
    assertAlmostEqual(evaluate(sig.expressions[1], { variables: { x: 0 } }), 0.25, 1e-10);

    // Witch of Agnesi integral over [-2, 2] is exactly 2*pi
    assertAlmostEqual(definiteIntegral(getById('witch-of-agnesi').expressions[0], -2, 2), 2 * Math.PI, 1e-6);

    // Gamma proxy x^3 * e^-x peaks at x = 3 with 27 / e^3
    assertAlmostEqual(evaluate(getById('gamma-erlang-envelope').expressions[0], { variables: { x: 3 } }), 27 * Math.exp(-3), 1e-10);
  });
});
