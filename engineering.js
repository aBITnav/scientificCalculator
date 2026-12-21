/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

/**
 * Zero-dependency Engineering Computation Library.
 * Includes: Numerical Calculus & Root Finder, Matrix & Linear System Solver,
 * Complex & AC Phasor Arithmetic, Quadratic/Cubic Solvers, Engineering Unit Converter,
 * and 32-bit Programmer Base-N & Bitwise ALU.
 *
 * Works in browsers (globalThis.EngineeringEngine), JavaScriptCore, and Node.js.
 */
const EngineeringEngine = (() => {
  'use strict';

  function getEvaluator() {
    if (typeof globalThis !== 'undefined' && globalThis.ScientificEvaluator) {
      return globalThis.ScientificEvaluator;
    }
    if (typeof require === 'function') {
      return require('./evaluator.js');
    }
    throw new Error('ScientificEvaluator must be loaded before EngineeringEngine');
  }

  function cleanZero(n, eps = 1e-12) {
    if (!Number.isFinite(n)) return n;
    return Math.abs(n) < eps ? 0 : n;
  }

  function roundDisplay(n, digits = 6) {
    if (!Number.isFinite(n)) return String(n);
    const c = cleanZero(n, 1e-12);
    if (c === 0) return '0';
    const abs = Math.abs(c);
    if (abs >= 1e9 || abs < 1e-6) {
      return Number(c.toPrecision(digits)).toExponential().replace(/\.?0+e/, 'e');
    }
    return String(Number(c.toPrecision(digits)));
  }

  /* =========================================================================
   * 1. NUMERICAL CALCULUS & ROOT FINDING
   * ========================================================================= */

  function numericalDerivative(exprOrCompiled, x0, options = {}) {
    if (typeof x0 !== 'number' || !Number.isFinite(x0)) {
      throw new Error('Evaluation point x₀ must be a finite number');
    }
    const evaluator = getEvaluator();
    const compiled =
      typeof exprOrCompiled === 'string'
        ? evaluator.compile(exprOrCompiled, {
            angleMode: options.angleMode || 'RAD',
            variables: options.variables || {},
          })
        : exprOrCompiled;

    const varName = options.variable || 'x';
    const h = options.h || Math.max(1e-5, Math.abs(x0) * 1e-5);
    const evalAt = (val) => compiled.evaluate({ [varName]: val });

    // 4th-order central difference: (-f(x+2h) + 8f(x+h) - 8f(x-h) + f(x-2h)) / (12h)
    try {
      const fP2 = evalAt(x0 + 2 * h);
      const fP1 = evalAt(x0 + h);
      const fM1 = evalAt(x0 - h);
      const fM2 = evalAt(x0 - 2 * h);
      const deriv = (-fP2 + 8 * fP1 - 8 * fM1 + fM2) / (12 * h);
      if (Number.isFinite(deriv)) return cleanZero(deriv, 1e-11);
    } catch {
      // Fallback to 2-point central or one-sided difference near domain boundary
    }

    const hSmall = Math.max(1e-6, Math.abs(x0) * 1e-6);
    try {
      const fP = evalAt(x0 + hSmall);
      const fM = evalAt(x0 - hSmall);
      const deriv = (fP - fM) / (2 * hSmall);
      if (Number.isFinite(deriv)) return cleanZero(deriv, 1e-11);
    } catch {
      // Try forward or backward difference
    }

    try {
      const f0 = evalAt(x0);
      const fP = evalAt(x0 + hSmall);
      return cleanZero((fP - f0) / hSmall, 1e-11);
    } catch {
      const f0 = evalAt(x0);
      const fM = evalAt(x0 - hSmall);
      return cleanZero((f0 - fM) / hSmall, 1e-11);
    }
  }

  function definiteIntegral(exprOrCompiled, a, b, options = {}) {
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      throw new Error('Integration bounds a and b must be finite numbers');
    }
    if (a === b) return 0;

    const evaluator = getEvaluator();
    const compiled =
      typeof exprOrCompiled === 'string'
        ? evaluator.compile(exprOrCompiled, {
            angleMode: options.angleMode || 'RAD',
            variables: options.variables || {},
          })
        : exprOrCompiled;

    const varName = options.variable || 'x';
    let n = typeof options.subintervals === 'number' ? Math.floor(options.subintervals) : 1000;
    if (n < 2) n = 2;
    if (n % 2 !== 0) n += 1;

    const sign = b < a ? -1 : 1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const h = (hi - lo) / n;

    const safeEval = (x) => {
      try {
        const y = compiled.evaluate({ [varName]: x });
        return Number.isFinite(y) ? y : NaN;
      } catch {
        return NaN;
      }
    };

    // Slightly nudge endpoints if an integrable removable singularity like sin(x)/x at 0 occurs
    const evalPoint = (x) => {
      const y = safeEval(x);
      if (Number.isFinite(y)) return y;
      const eps = Math.max(h * 1e-4, 1e-10);
      const yL = safeEval(x - eps);
      const yR = safeEval(x + eps);
      if (Number.isFinite(yL) && Number.isFinite(yR) && Math.abs(yL - yR) < 1e4) {
        return 0.5 * (yL + yR);
      }
      if (Number.isFinite(yR)) return yR;
      if (Number.isFinite(yL)) return yL;
      throw new Error(`Function is undefined or singular near x = ${roundDisplay(x, 5)}`);
    };

    let sum = evalPoint(lo) + evalPoint(hi);
    for (let i = 1; i < n; i += 1) {
      const x = lo + i * h;
      const y = evalPoint(x);
      sum += (i % 2 === 0 ? 2 : 4) * y;
    }

    const result = sign * (h / 3) * sum;
    if (!Number.isFinite(result)) {
      throw new Error('Integral diverged or encountered a singularity');
    }
    return cleanZero(result, 1e-11);
  }

  function findRoots(exprOrCompiled, xMin, xMax, options = {}) {
    if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMax <= xMin) {
      throw new Error('Root search interval must satisfy xMin < xMax');
    }

    const evaluator = getEvaluator();
    const compiled =
      typeof exprOrCompiled === 'string'
        ? evaluator.compile(exprOrCompiled, {
            angleMode: options.angleMode || 'RAD',
            variables: options.variables || {},
          })
        : exprOrCompiled;

    const varName = options.variable || 'x';
    const samples = Math.max(200, Math.min(4000, options.samples || 1000));
    const tol = options.tolerance || 1e-11;
    const dx = (xMax - xMin) / samples;

    const safeEval = (x) => {
      try {
        const y = compiled.evaluate({ [varName]: x });
        return Number.isFinite(y) ? y : NaN;
      } catch {
        return NaN;
      }
    };

    const rawRoots = [];

    function addRoot(r) {
      if (!Number.isFinite(r) || r < xMin - tol || r > xMax + tol) return;
      const yCheck = safeEval(r);
      if (!Number.isFinite(yCheck) || Math.abs(yCheck) > 1e-3) return;
      const cleaned = cleanZero(r, 1e-10);
      for (const existing of rawRoots) {
        if (Math.abs(existing - cleaned) < Math.max(1e-5, dx * 0.5)) {
          return;
        }
      }
      rawRoots.push(cleaned);
    }

    let prevX = xMin;
    let prevY = safeEval(prevX);

    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-12) {
      addRoot(prevX);
    }

    for (let i = 1; i <= samples; i += 1) {
      const currX = i === samples ? xMax : xMin + i * dx;
      const currY = safeEval(currX);

      if (Number.isFinite(currY) && Math.abs(currY) < 1e-12) {
        addRoot(currX);
      } else if (
        Number.isFinite(prevY) &&
        Number.isFinite(currY) &&
        ((prevY < 0 && currY > 0) || (prevY > 0 && currY < 0))
      ) {
        // Bisection refinement
        let a = prevX;
        let b = currX;
        let fa = prevY;
        let fb = currY;
        let ok = true;

        for (let iter = 0; iter < 60; iter += 1) {
          const mid = 0.5 * (a + b);
          const fm = safeEval(mid);
          if (!Number.isFinite(fm)) {
            ok = false;
            break;
          }
          if (Math.abs(fm) < tol || Math.abs(b - a) < tol) {
            a = mid;
            b = mid;
            break;
          }
          if ((fa < 0 && fm > 0) || (fa > 0 && fm < 0)) {
            b = mid;
            fb = fm;
          } else {
            a = mid;
            fa = fm;
          }
        }

        if (ok) {
          const root = 0.5 * (a + b);
          // Reject vertical asymptotes (e.g., 1/x or tan(x)) where values stay huge near midpoint
          const fRoot = safeEval(root);
          const eps = Math.max(1e-7, (xMax - xMin) * 1e-7);
          const fL = safeEval(root - eps);
          const fR = safeEval(root + eps);
          const maxNearby = Math.max(Math.abs(fL || 0), Math.abs(fR || 0));
          if (Number.isFinite(fRoot) && Math.abs(fRoot) < 1e-4 && maxNearby < 1e3) {
            addRoot(root);
          }
        }
      } else if (Number.isFinite(prevY) && Number.isFinite(currY) && i < samples) {
        // Check for touching roots (even multiplicity, e.g., x^2 = 0) via local minimum of |f(x)|
        const nextX = xMin + (i + 1) * dx;
        const nextY = safeEval(nextX);
        if (
          Number.isFinite(nextY) &&
          Math.abs(currY) <= Math.abs(prevY) &&
          Math.abs(currY) <= Math.abs(nextY) &&
          Math.abs(currY) < 0.05
        ) {
          // Golden-section search on |f(x)| in [prevX, nextX]
          let lo = prevX;
          let hi = nextX;
          const phi = (Math.sqrt(5) - 1) / 2;
          let c = hi - phi * (hi - lo);
          let d = lo + phi * (hi - lo);
          let fc = Math.abs(safeEval(c));
          let fd = Math.abs(safeEval(d));
          for (let iter = 0; iter < 50 && hi - lo > tol; iter += 1) {
            if (fc < fd) {
              hi = d;
              d = c;
              fd = fc;
              c = hi - phi * (hi - lo);
              fc = Math.abs(safeEval(c));
            } else {
              lo = c;
              c = d;
              fc = fd;
              d = lo + phi * (hi - lo);
              fd = Math.abs(safeEval(d));
            }
          }
          const cand = 0.5 * (lo + hi);
          const fCand = safeEval(cand);
          if (Number.isFinite(fCand) && Math.abs(fCand) < 1e-6) {
            addRoot(cand);
          }
        }
      }

      prevX = currX;
      prevY = currY;
    }

    rawRoots.sort((u, v) => u - v);
    return rawRoots;
  }

  /* =========================================================================
   * 2. MATRIX & LINEAR SYSTEMS (Ax = b)
   * ========================================================================= */

  function validateMatrix(M, label = 'Matrix') {
    if (!Array.isArray(M) || M.length === 0 || !Array.isArray(M[0]) || M[0].length === 0) {
      throw new Error(`${label} must be a non-empty 2D array`);
    }
    const cols = M[0].length;
    for (let r = 0; r < M.length; r += 1) {
      if (!Array.isArray(M[r]) || M[r].length !== cols) {
        throw new Error(`${label} rows must all have equal length`);
      }
      for (let c = 0; c < cols; c += 1) {
        if (typeof M[r][c] !== 'number' || !Number.isFinite(M[r][c])) {
          throw new Error(`${label}[${r + 1},${c + 1}] must be a finite number`);
        }
      }
    }
    return { rows: M.length, cols };
  }

  function matrixAdd(A, B) {
    const dA = validateMatrix(A, 'A');
    const dB = validateMatrix(B, 'B');
    if (dA.rows !== dB.rows || dA.cols !== dB.cols) {
      throw new Error('Matrix addition requires matching dimensions');
    }
    return A.map((row, r) => row.map((v, c) => cleanZero(v + B[r][c])));
  }

  function matrixSubtract(A, B) {
    const dA = validateMatrix(A, 'A');
    const dB = validateMatrix(B, 'B');
    if (dA.rows !== dB.rows || dA.cols !== dB.cols) {
      throw new Error('Matrix subtraction requires matching dimensions');
    }
    return A.map((row, r) => row.map((v, c) => cleanZero(v - B[r][c])));
  }

  function matrixMultiply(A, B) {
    const dA = validateMatrix(A, 'A');
    const dB = validateMatrix(B, 'B');
    if (dA.cols !== dB.rows) {
      throw new Error(`Cannot multiply ${dA.rows}×${dA.cols} by ${dB.rows}×${dB.cols}`);
    }
    const out = Array.from({ length: dA.rows }, () => Array(dB.cols).fill(0));
    for (let r = 0; r < dA.rows; r += 1) {
      for (let c = 0; c < dB.cols; c += 1) {
        let sum = 0;
        for (let k = 0; k < dA.cols; k += 1) {
          sum += A[r][k] * B[k][c];
        }
        out[r][c] = cleanZero(sum);
      }
    }
    return out;
  }

  function matrixTranspose(A) {
    const { rows, cols } = validateMatrix(A, 'A');
    const out = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        out[c][r] = cleanZero(A[r][c]);
      }
    }
    return out;
  }

  function matrixDeterminant(A) {
    const { rows, cols } = validateMatrix(A, 'A');
    if (rows !== cols) {
      throw new Error('Determinant requires a square matrix');
    }
    const n = rows;
    if (n === 1) return cleanZero(A[0][0]);
    if (n === 2) return cleanZero(A[0][0] * A[1][1] - A[0][1] * A[1][0]);
    if (n === 3) {
      const det =
        A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) -
        A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) +
        A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
      return cleanZero(det);
    }

    // General n×n via Gaussian elimination with partial pivoting
    const M = A.map((row) => row.slice());
    let det = 1;
    for (let col = 0; col < n; col += 1) {
      let pivotRow = col;
      let maxVal = Math.abs(M[col][col]);
      for (let r = col + 1; r < n; r += 1) {
        if (Math.abs(M[r][col]) > maxVal) {
          maxVal = Math.abs(M[r][col]);
          pivotRow = r;
        }
      }
      if (maxVal < 1e-12) return 0;
      if (pivotRow !== col) {
        const tmp = M[col];
        M[col] = M[pivotRow];
        M[pivotRow] = tmp;
        det = -det;
      }
      det *= M[col][col];
      for (let r = col + 1; r < n; r += 1) {
        const factor = M[r][col] / M[col][col];
        for (let c = col + 1; c < n; c += 1) {
          M[r][c] -= factor * M[col][c];
        }
      }
    }
    return cleanZero(det);
  }

  function matrixInverse(A) {
    const { rows, cols } = validateMatrix(A, 'A');
    if (rows !== cols) {
      throw new Error('Matrix inverse requires a square matrix');
    }
    const n = rows;
    const aug = A.map((row, r) => [
      ...row.slice(),
      ...Array.from({ length: n }, (_, c) => (r === c ? 1 : 0)),
    ]);

    for (let col = 0; col < n; col += 1) {
      let pivotRow = col;
      let maxVal = Math.abs(aug[col][col]);
      for (let r = col + 1; r < n; r += 1) {
        if (Math.abs(aug[r][col]) > maxVal) {
          maxVal = Math.abs(aug[r][col]);
          pivotRow = r;
        }
      }
      if (maxVal < 1e-12) {
        throw new Error('Matrix is singular (det = 0) and has no inverse');
      }
      if (pivotRow !== col) {
        const tmp = aug[col];
        aug[col] = aug[pivotRow];
        aug[pivotRow] = tmp;
      }
      const pivotVal = aug[col][col];
      for (let c = 0; c < 2 * n; c += 1) {
        aug[col][c] /= pivotVal;
      }
      for (let r = 0; r < n; r += 1) {
        if (r === col) continue;
        const factor = aug[r][col];
        if (Math.abs(factor) < 1e-15) continue;
        for (let c = 0; c < 2 * n; c += 1) {
          aug[r][c] -= factor * aug[col][c];
        }
      }
    }

    return aug.map((row) => row.slice(n).map((v) => cleanZero(v)));
  }

  function solveLinearSystem(A, b) {
    const { rows, cols } = validateMatrix(A, 'A');
    if (rows !== cols) {
      throw new Error('Coefficient matrix A must be square');
    }
    if (!Array.isArray(b) || b.length !== rows) {
      throw new Error(`Right-hand vector b must have length ${rows}`);
    }
    for (let i = 0; i < rows; i += 1) {
      if (typeof b[i] !== 'number' || !Number.isFinite(b[i])) {
        throw new Error(`Vector entry b[${i + 1}] must be a finite number`);
      }
    }

    const n = rows;
    const det = matrixDeterminant(A);
    const aug = A.map((row, r) => [...row.slice(), b[r]]);
    const steps = [];

    steps.push(`Initial augmented matrix [A | b] (det(A) = ${roundDisplay(det, 6)})`);

    for (let col = 0; col < n; col += 1) {
      let pivotRow = col;
      let maxVal = Math.abs(aug[col][col]);
      for (let r = col + 1; r < n; r += 1) {
        if (Math.abs(aug[r][col]) > maxVal) {
          maxVal = Math.abs(aug[r][col]);
          pivotRow = r;
        }
      }
      if (maxVal < 1e-12) {
        throw new Error('System has no unique solution (singular matrix, det(A) = 0)');
      }
      if (pivotRow !== col) {
        const tmp = aug[col];
        aug[col] = aug[pivotRow];
        aug[pivotRow] = tmp;
        steps.push(`Swap R${col + 1} ↔ R${pivotRow + 1} (partial pivot = ${roundDisplay(aug[col][col], 5)})`);
      }

      for (let r = col + 1; r < n; r += 1) {
        const factor = aug[r][col] / aug[col][col];
        if (Math.abs(factor) < 1e-15) continue;
        for (let c = col; c <= n; c += 1) {
          aug[r][c] -= factor * aug[col][c];
        }
        steps.push(`R${r + 1} ← R${r + 1} − (${roundDisplay(factor, 4)})·R${col + 1}`);
      }
    }

    // Back-substitution
    const x = Array(n).fill(0);
    for (let r = n - 1; r >= 0; r -= 1) {
      let rhs = aug[r][n];
      for (let c = r + 1; c < n; c += 1) {
        rhs -= aug[r][c] * x[c];
      }
      x[r] = cleanZero(rhs / aug[r][r]);
      steps.push(`Back-substitute: x${r + 1} = ${roundDisplay(x[r], 6)}`);
    }

    return {
      solution: x,
      determinant: det,
      steps,
    };
  }

  /* =========================================================================
   * 3. COMPLEX NUMBERS & AC PHASORS
   * ========================================================================= */

  const Complex = {
    rect(re, im = 0) {
      if (!Number.isFinite(re) || !Number.isFinite(im)) {
        throw new Error('Complex components must be finite numbers');
      }
      return { re: cleanZero(re), im: cleanZero(im) };
    },

    fromPolar(r, angleDeg) {
      if (!Number.isFinite(r) || !Number.isFinite(angleDeg)) {
        throw new Error('Polar magnitude and angle must be finite numbers');
      }
      const rad = (angleDeg * Math.PI) / 180;
      return {
        re: cleanZero(r * Math.cos(rad)),
        im: cleanZero(r * Math.sin(rad)),
      };
    },

    toPolar(z) {
      const r = Math.hypot(z.re, z.im);
      const rad = Math.atan2(z.im, z.re);
      const deg = (rad * 180) / Math.PI;
      return { r: cleanZero(r), deg: cleanZero(deg), rad: cleanZero(rad) };
    },

    add(a, b) {
      return Complex.rect(a.re + b.re, a.im + b.im);
    },

    sub(a, b) {
      return Complex.rect(a.re - b.re, a.im - b.im);
    },

    mul(a, b) {
      return Complex.rect(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
    },

    div(a, b) {
      const denom = b.re * b.re + b.im * b.im;
      if (denom < 1e-24) {
        throw new Error('Complex division by zero');
      }
      return Complex.rect((a.re * b.re + a.im * b.im) / denom, (a.im * b.re - a.re * b.im) / denom);
    },

    conj(z) {
      return Complex.rect(z.re, -z.im);
    },

    abs(z) {
      return cleanZero(Math.hypot(z.re, z.im));
    },

    argDeg(z) {
      return cleanZero((Math.atan2(z.im, z.re) * 180) / Math.PI);
    },

    parallel(z1, z2) {
      const sum = Complex.add(z1, z2);
      const prod = Complex.mul(z1, z2);
      if (Math.hypot(sum.re, sum.im) < 1e-24) {
        throw new Error('Parallel impedance undefined when Z₁ + Z₂ = 0 (series resonance)');
      }
      return Complex.div(prod, sum);
    },

    formatRect(z, digits = 5) {
      const re = cleanZero(z.re);
      const im = cleanZero(z.im);
      if (im === 0) return roundDisplay(re, digits);
      if (re === 0) return `${roundDisplay(im, digits)}i`;
      const sign = im >= 0 ? ' + ' : ' − ';
      return `${roundDisplay(re, digits)}${sign}${roundDisplay(Math.abs(im), digits)}i`;
    },

    formatPolar(z, digits = 5) {
      const { r, deg } = Complex.toPolar(z);
      return `${roundDisplay(r, digits)} ∠ ${roundDisplay(deg, digits)}°`;
    },
  };

  /* =========================================================================
   * 4. POLYNOMIAL EQUATION SOLVERS (QUADRATIC & CUBIC)
   * ========================================================================= */

  function solveQuadratic(a, b, c) {
    if (![a, b, c].every((v) => typeof v === 'number' && Number.isFinite(v))) {
      throw new Error('Coefficients a, b, c must be finite numbers');
    }
    if (Math.abs(a) < 1e-14) {
      if (Math.abs(b) < 1e-14) {
        throw new Error(Math.abs(c) < 1e-14 ? 'Infinite solutions (0 = 0)' : 'No solution (contradiction)');
      }
      const root = cleanZero(-c / b);
      return {
        degree: 1,
        discriminant: null,
        vertex: null,
        roots: [Complex.rect(root, 0)],
        summary: 'Linear equation (a = 0)',
      };
    }

    const disc = cleanZero(b * b - 4 * a * c);
    const vx = cleanZero(-b / (2 * a));
    const vy = cleanZero(a * vx * vx + b * vx + c);

    if (disc > 0) {
      const sqrtD = Math.sqrt(disc);
      const r1 = cleanZero((-b + sqrtD) / (2 * a));
      const r2 = cleanZero((-b - sqrtD) / (2 * a));
      return {
        degree: 2,
        discriminant: disc,
        vertex: { x: vx, y: vy },
        roots: [Complex.rect(r1, 0), Complex.rect(r2, 0)],
        summary: 'Two distinct real roots',
      };
    }
    if (disc === 0) {
      const r = cleanZero(-b / (2 * a));
      return {
        degree: 2,
        discriminant: 0,
        vertex: { x: vx, y: vy },
        roots: [Complex.rect(r, 0), Complex.rect(r, 0)],
        summary: 'One repeated real root',
      };
    }
    const realPart = cleanZero(-b / (2 * a));
    const imagPart = cleanZero(Math.sqrt(-disc) / (2 * Math.abs(a)));
    return {
      degree: 2,
      discriminant: disc,
      vertex: { x: vx, y: vy },
      roots: [Complex.rect(realPart, imagPart), Complex.rect(realPart, -imagPart)],
      summary: 'Two complex conjugate roots',
    };
  }

  function solveCubic(a, b, c, d) {
    if (![a, b, c, d].every((v) => typeof v === 'number' && Number.isFinite(v))) {
      throw new Error('Coefficients a, b, c, d must be finite numbers');
    }
    if (Math.abs(a) < 1e-14) {
      return solveQuadratic(b, c, d);
    }

    // Normalize: x^3 + B x^2 + C x + D = 0
    const B = b / a;
    const C = c / a;
    const D = d / a;

    // Depressed cubic: t^3 + p t + q = 0 where x = t - B/3
    const p = C - (B * B) / 3;
    const q = (2 * B * B * B) / 27 - (B * C) / 3 + D;
    const shift = B / 3;
    const delta = cleanZero((q * q) / 4 + (p * p * p) / 27, 1e-14);
    const polyDisc = cleanZero(
      18 * a * b * c * d - 4 * b * b * b * d + b * b * c * c - 4 * a * c * c * c - 27 * a * a * d * d,
      1e-11
    );

    let roots;
    let summary;

    if (delta > 0) {
      const sqrtDelta = Math.sqrt(delta);
      const u = Math.cbrt(-q / 2 + sqrtDelta);
      const v = Math.cbrt(-q / 2 - sqrtDelta);
      const r1 = cleanZero(u + v - shift);
      const realPart = cleanZero(-(u + v) / 2 - shift);
      const imagPart = cleanZero(((u - v) * Math.sqrt(3)) / 2);
      roots = [
        Complex.rect(r1, 0),
        Complex.rect(realPart, Math.abs(imagPart)),
        Complex.rect(realPart, -Math.abs(imagPart)),
      ];
      summary = 'One real root and two complex conjugate roots';
    } else if (delta === 0) {
      if (Math.abs(p) < 1e-14 && Math.abs(q) < 1e-14) {
        const r = cleanZero(-shift);
        roots = [Complex.rect(r, 0), Complex.rect(r, 0), Complex.rect(r, 0)];
        summary = 'Triple real root';
      } else {
        const u = Math.cbrt(-q / 2);
        const r1 = cleanZero(2 * u - shift);
        const r2 = cleanZero(-u - shift);
        roots = [Complex.rect(r1, 0), Complex.rect(r2, 0), Complex.rect(r2, 0)];
        summary = 'Three real roots (with a repeated root)';
      }
    } else {
      // Three distinct real roots (casus irreducibilis): trigonometric method
      const r = Math.sqrt((-p * p * p) / 27);
      const cosArg = Math.max(-1, Math.min(1, -q / (2 * r)));
      const phi = Math.acos(cosArg);
      const mag = 2 * Math.cbrt(r);
      const r1 = cleanZero(mag * Math.cos(phi / 3) - shift);
      const r2 = cleanZero(mag * Math.cos((phi + 2 * Math.PI) / 3) - shift);
      const r3 = cleanZero(mag * Math.cos((phi + 4 * Math.PI) / 3) - shift);
      const sorted = [r1, r2, r3].sort((u, v) => v - u);
      roots = sorted.map((val) => Complex.rect(val, 0));
      summary = 'Three distinct real roots';
    }

    return {
      degree: 3,
      discriminant: polyDisc,
      roots,
      summary,
    };
  }

  /* =========================================================================
   * 5. ENGINEERING UNIT CONVERTER (10 CATEGORIES)
   * ========================================================================= */

  const UNIT_CATEGORIES = Object.freeze({
    length: {
      label: 'Length',
      base: 'm',
      units: {
        m: { label: 'Meter (m)', factor: 1 },
        km: { label: 'Kilometer (km)', factor: 1000 },
        cm: { label: 'Centimeter (cm)', factor: 0.01 },
        mm: { label: 'Millimeter (mm)', factor: 0.001 },
        um: { label: 'Micrometer (μm)', factor: 1e-6 },
        nm: { label: 'Nanometer (nm)', factor: 1e-9 },
        in: { label: 'Inch (in)', factor: 0.0254 },
        ft: { label: 'Foot (ft)', factor: 0.3048 },
        yd: { label: 'Yard (yd)', factor: 0.9144 },
        mi: { label: 'Mile (mi)', factor: 1609.344 },
        nmi: { label: 'Nautical mile (nmi)', factor: 1852 },
      },
    },
    mass: {
      label: 'Mass',
      base: 'kg',
      units: {
        kg: { label: 'Kilogram (kg)', factor: 1 },
        g: { label: 'Gram (g)', factor: 0.001 },
        mg: { label: 'Milligram (mg)', factor: 1e-6 },
        t: { label: 'Metric tonne (t)', factor: 1000 },
        lb: { label: 'Pound (lb)', factor: 0.45359237 },
        oz: { label: 'Ounce (oz)', factor: 0.028349523125 },
        slug: { label: 'Slug (slug)', factor: 14.5939029372 },
      },
    },
    temperature: {
      label: 'Temperature',
      base: 'K',
      affine: true,
      units: {
        C: { label: 'Celsius (°C)', toBase: (v) => v + 273.15, fromBase: (k) => k - 273.15 },
        F: { label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9 + 273.15, fromBase: (k) => ((k - 273.15) * 9) / 5 + 32 },
        K: { label: 'Kelvin (K)', toBase: (v) => v, fromBase: (k) => k },
        R: { label: 'Rankine (°R)', toBase: (v) => (v * 5) / 9, fromBase: (k) => (k * 9) / 5 },
      },
    },
    pressure: {
      label: 'Pressure',
      base: 'Pa',
      units: {
        Pa: { label: 'Pascal (Pa)', factor: 1 },
        kPa: { label: 'Kilopascal (kPa)', factor: 1e3 },
        MPa: { label: 'Megapascal (MPa)', factor: 1e6 },
        bar: { label: 'Bar (bar)', factor: 1e5 },
        atm: { label: 'Atmosphere (atm)', factor: 101325 },
        psi: { label: 'PSI (lbf/in²)', factor: 6894.757293168 },
        mmHg: { label: 'mmHg / Torr', factor: 133.322387415 },
      },
    },
    energy: {
      label: 'Energy',
      base: 'J',
      units: {
        J: { label: 'Joule (J)', factor: 1 },
        kJ: { label: 'Kilojoule (kJ)', factor: 1e3 },
        MJ: { label: 'Megajoule (MJ)', factor: 1e6 },
        Wh: { label: 'Watt-hour (Wh)', factor: 3600 },
        kWh: { label: 'Kilowatt-hour (kWh)', factor: 3.6e6 },
        cal: { label: 'Calorie (cal)', factor: 4.184 },
        kcal: { label: 'Kilocalorie (kcal)', factor: 4184 },
        eV: { label: 'Electronvolt (eV)', factor: 1.602176634e-19 },
        BTU: { label: 'BTU (IT)', factor: 1055.05585262 },
      },
    },
    power: {
      label: 'Power',
      base: 'W',
      units: {
        W: { label: 'Watt (W)', factor: 1 },
        mW: { label: 'Milliwatt (mW)', factor: 1e-3 },
        kW: { label: 'Kilowatt (kW)', factor: 1e3 },
        MW: { label: 'Megawatt (MW)', factor: 1e6 },
        hp: { label: 'Horsepower (hp)', factor: 745.699871582 },
        BTUh: { label: 'BTU/hour', factor: 0.293071070172 },
      },
    },
    frequency: {
      label: 'Frequency',
      base: 'Hz',
      units: {
        Hz: { label: 'Hertz (Hz)', factor: 1 },
        kHz: { label: 'Kilohertz (kHz)', factor: 1e3 },
        MHz: { label: 'Megahertz (MHz)', factor: 1e6 },
        GHz: { label: 'Gigahertz (GHz)', factor: 1e9 },
        rpm: { label: 'RPM (rev/min)', factor: 1 / 60 },
        rads: { label: 'rad/s', factor: 1 / (2 * Math.PI) },
      },
    },
    data: {
      label: 'Data / Bytes',
      base: 'B',
      units: {
        bit: { label: 'Bit (b)', factor: 0.125 },
        B: { label: 'Byte (B)', factor: 1 },
        KB: { label: 'Kilobyte (KB, 10³)', factor: 1e3 },
        MB: { label: 'Megabyte (MB, 10⁶)', factor: 1e6 },
        GB: { label: 'Gigabyte (GB, 10⁹)', factor: 1e9 },
        TB: { label: 'Terabyte (TB, 10¹²)', factor: 1e12 },
        KiB: { label: 'Kibibyte (KiB, 2¹⁰)', factor: 1024 },
        MiB: { label: 'Mebibyte (MiB, 2²⁰)', factor: 1048576 },
        GiB: { label: 'Gibibyte (GiB, 2³⁰)', factor: 1073741824 },
      },
    },
    speed: {
      label: 'Speed',
      base: 'ms',
      units: {
        ms: { label: 'Meter/sec (m/s)', factor: 1 },
        kmh: { label: 'Kilometer/hr (km/h)', factor: 1 / 3.6 },
        mph: { label: 'Miles/hr (mph)', factor: 0.44704 },
        kn: { label: 'Knot (kn)', factor: 1852 / 3600 },
        fts: { label: 'Feet/sec (ft/s)', factor: 0.3048 },
        mach: { label: 'Mach (ISA sea level)', factor: 340.29 },
      },
    },
    angle: {
      label: 'Angle',
      base: 'rad',
      units: {
        deg: { label: 'Degree (°)', factor: Math.PI / 180 },
        rad: { label: 'Radian (rad)', factor: 1 },
        grad: { label: 'Gradian (gon)', factor: Math.PI / 200 },
        arcmin: { label: 'Arcminute (′)', factor: Math.PI / (180 * 60) },
        arcsec: { label: 'Arcsecond (″)', factor: Math.PI / (180 * 3600) },
        rev: { label: 'Revolution (turn)', factor: 2 * Math.PI },
      },
    },
  });

  function convertUnit(value, categoryKey, fromUnit, toUnit) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error('Value to convert must be a finite number');
    }
    const category = UNIT_CATEGORIES[categoryKey];
    if (!category) {
      throw new Error(`Unknown unit category "${categoryKey}"`);
    }
    const fromSpec = category.units[fromUnit];
    const toSpec = category.units[toUnit];
    if (!fromSpec || !toSpec) {
      throw new Error(`Invalid unit conversion "${fromUnit}" → "${toUnit}" in ${categoryKey}`);
    }
    if (fromUnit === toUnit) return value;

    if (category.affine) {
      const baseVal = fromSpec.toBase(value);
      return cleanZero(toSpec.fromBase(baseVal), 1e-12);
    }

    const baseVal = value * fromSpec.factor;
    return cleanZero(baseVal / toSpec.factor, 1e-12);
  }

  /* =========================================================================
   * 6. PROGRAMMER (BASE-N & 32-BIT BITWISE ALU)
   * ========================================================================= */

  function parseBaseN(rawStr, base = 10) {
    if (![2, 8, 10, 16].includes(base)) {
      throw new Error('Supported bases are 2, 8, 10, and 16');
    }
    const cleaned = String(rawStr || '')
      .trim()
      .replace(/[\s_]/g, '')
      .replace(/^0[xX]/, '')
      .replace(/^0[bB]/, '')
      .replace(/^0[oO]/, '');

    if (cleaned === '' || cleaned === '-' || cleaned === '+') return 0;

    const patterns = {
      2: /^[+-]?[01]+$/,
      8: /^[+-]?[0-7]+$/,
      10: /^[+-]?[0-9]+$/,
      16: /^[+-]?[0-9a-fA-F]+$/,
    };
    if (!patterns[base].test(cleaned)) {
      throw new Error(`Invalid base-${base} integer "${rawStr}"`);
    }

    const parsed = parseInt(cleaned, base);
    if (!Number.isFinite(parsed)) {
      throw new Error('Integer out of range');
    }
    // Truncate to 32-bit signed integer
    return parsed | 0;
  }

  function convertBaseN(value) {
    const int32 = value | 0;
    const uint32 = int32 >>> 0;
    const bin32 = uint32.toString(2).padStart(32, '0');
    const binGrouped = bin32.replace(/(.{4})/g, '$1 ').trim();
    const binShort = uint32.toString(2);
    return {
      int32,
      uint32,
      dec: String(int32),
      decUnsigned: String(uint32),
      hex: uint32.toString(16).toUpperCase(),
      oct: uint32.toString(8),
      bin: binShort,
      bin32,
      binGrouped,
    };
  }

  function bitwiseOp(a, b, op) {
    const x = a | 0;
    const y = (b || 0) | 0;
    switch (op.toUpperCase()) {
      case 'AND':
        return (x & y) | 0;
      case 'OR':
        return (x | y) | 0;
      case 'XOR':
        return (x ^ y) | 0;
      case 'NOT':
        return ~x | 0;
      case 'NAND':
        return ~(x & y) | 0;
      case 'NOR':
        return ~(x | y) | 0;
      case 'SHL':
      case '<<':
        return (x << (y & 31)) | 0;
      case 'SHR':
      case '>>':
        return (x >> (y & 31)) | 0;
      case 'USHR':
      case '>>>':
        return (x >>> (y & 31)) | 0;
      default:
        throw new Error(`Unknown bitwise operator "${op}"`);
    }
  }

  return {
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
    roundDisplay,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = EngineeringEngine;
} else if (typeof globalThis !== 'undefined') {
  globalThis.EngineeringEngine = EngineeringEngine;
}
