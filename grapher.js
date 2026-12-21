/*
 * Copyright (c) 2018-2026 eAbhiSoft — Abhinav Jha (aBITnav)
 * Licensed under the eAbhiSoft Public License v1.0 (EASL-1.0)
 * SPDX-License-Identifier: LicenseRef-EASL-1.0
 * https://eabhisoft.github.io/eAbhiSoft/license.html
 */

/**
 * Interactive HiDPI HTML5 Canvas 2D Graph Plotter & Engineering Visualizer.
 * Supports Cartesian (up to 4 simultaneous functions), Polar (r = f(θ)), and
 * Parametric (x(t), y(t)) modes with mouse-wheel zoom, drag pan, discontinuity
 * detection, hover crosshair + numerical derivative f'(x), root markers,
 * Simpson's definite integral shading, and PNG export.
 */
const Grapher2D = (() => {
  'use strict';

  function getEvaluator() {
    if (typeof globalThis !== 'undefined' && globalThis.ScientificEvaluator) {
      return globalThis.ScientificEvaluator;
    }
    if (typeof require === 'function') {
      return require('./evaluator.js');
    }
    throw new Error('ScientificEvaluator is required by Grapher2D');
  }

  function getEngineering() {
    if (typeof globalThis !== 'undefined' && globalThis.EngineeringEngine) {
      return globalThis.EngineeringEngine;
    }
    if (typeof require === 'function') {
      return require('./engineering.js');
    }
    throw new Error('EngineeringEngine is required by Grapher2D');
  }

  const DEFAULT_COLORS = ['#38bdf8', '#a78bfa', '#34d399', '#fb923c'];

  /**
   * Pure polar curve sampler: returns array of { theta, r, x, y } points.
   */
  function samplePolarCurve(expr, thetaMin, thetaMax, steps = 1200, options = {}) {
    const evaluator = getEvaluator();
    const compiled = evaluator.compile(expr, {
      angleMode: options.angleMode || 'RAD',
      variables: options.variables || {},
    });
    const points = [];
    const dt = (thetaMax - thetaMin) / steps;
    const isDeg = (options.angleMode || 'RAD').toUpperCase() === 'DEG';
    const isGrad = (options.angleMode || 'RAD').toUpperCase() === 'GRAD';

    for (let i = 0; i <= steps; i += 1) {
      const theta = thetaMin + i * dt;
      try {
        const r = compiled.evaluate({ theta, t: theta, x: theta });
        if (!Number.isFinite(r)) {
          points.push(null);
          continue;
        }
        const rad = isDeg ? (theta * Math.PI) / 180 : isGrad ? (theta * Math.PI) / 200 : theta;
        points.push({
          theta,
          r,
          x: r * Math.cos(rad),
          y: r * Math.sin(rad),
        });
      } catch {
        points.push(null);
      }
    }
    return points;
  }

  /**
   * Pure parametric curve sampler: returns array of { t, x, y } points.
   */
  function sampleParametricCurve(exprX, exprY, tMin, tMax, steps = 1200, options = {}) {
    const evaluator = getEvaluator();
    const compileOpts = {
      angleMode: options.angleMode || 'RAD',
      variables: options.variables || {},
    };
    const compX = evaluator.compile(exprX, compileOpts);
    const compY = evaluator.compile(exprY, compileOpts);
    const points = [];
    const dt = (tMax - tMin) / steps;

    for (let i = 0; i <= steps; i += 1) {
      const t = tMin + i * dt;
      try {
        const x = compX.evaluate({ t, theta: t });
        const y = compY.evaluate({ t, theta: t });
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          points.push(null);
          continue;
        }
        points.push({ t, x, y });
      } catch {
        points.push(null);
      }
    }
    return points;
  }

  function niceStep(range, targetTicks = 10) {
    if (!Number.isFinite(range) || range <= 0) return 1;
    const rough = range / Math.max(2, targetTicks);
    const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
    const norm = rough / pow10;
    let niceNorm;
    if (norm < 1.5) niceNorm = 1;
    else if (norm < 3.2) niceNorm = 2;
    else if (norm < 7.2) niceNorm = 5;
    else niceNorm = 10;
    return niceNorm * pow10;
  }

  function formatTick(val, step) {
    if (Math.abs(val) < step * 1e-6) return '0';
    const abs = Math.abs(val);
    if (abs >= 1e5 || (abs > 0 && abs < 1e-3)) {
      return val.toExponential(1).replace(/\.0e/, 'e');
    }
    const decimals = Math.max(0, -Math.floor(Math.log10(step)) + 1);
    return Number(val.toFixed(Math.min(6, decimals))).toString();
  }

  function getThemePalette(theme) {
    if (theme === 'light') {
      return {
        bg: '#f8fafc',
        bgGradientTop: '#ffffff',
        bgGradientBottom: '#f1f5f9',
        gridMinor: 'rgba(15, 23, 42, 0.045)',
        gridMajor: 'rgba(15, 23, 42, 0.11)',
        axis: 'rgba(15, 23, 42, 0.55)',
        axisText: '#334155',
        polarRing: 'rgba(15, 23, 42, 0.11)',
        crosshair: 'rgba(2, 132, 199, 0.45)',
        tooltipBg: 'rgba(255, 255, 255, 0.94)',
        tooltipBorder: 'rgba(15, 23, 42, 0.15)',
        tooltipText: '#0f172a',
        tooltipSub: '#475569',
        rootFill: '#ec4899',
        rootStroke: '#ffffff',
        integralPos: 'rgba(14, 165, 233, 0.24)',
        integralNeg: 'rgba(244, 63, 94, 0.22)',
        integralBorder: 'rgba(2, 132, 199, 0.7)',
        tangent: 'rgba(245, 158, 11, 0.85)',
      };
    }
    return {
      bg: '#080e1c',
      bgGradientTop: '#0b1326',
      bgGradientBottom: '#060a15',
      gridMinor: 'rgba(148, 163, 184, 0.055)',
      gridMajor: 'rgba(148, 163, 184, 0.14)',
      axis: 'rgba(226, 232, 240, 0.55)',
      axisText: '#94a3b8',
      polarRing: 'rgba(148, 163, 184, 0.14)',
      crosshair: 'rgba(56, 189, 248, 0.5)',
      tooltipBg: 'rgba(15, 23, 42, 0.92)',
      tooltipBorder: 'rgba(148, 163, 184, 0.26)',
      tooltipText: '#f8fafc',
      tooltipSub: '#94a3b8',
      rootFill: '#f472b6',
      rootStroke: '#0f172a',
      integralPos: 'rgba(56, 189, 248, 0.24)',
      integralNeg: 'rgba(248, 113, 113, 0.24)',
      integralBorder: 'rgba(56, 189, 248, 0.8)',
      tangent: 'rgba(251, 191, 36, 0.9)',
    };
  }

  class InteractiveGrapher {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onHoverChange = options.onHoverChange || (() => {});
      this.onViewportChange = options.onViewportChange || (() => {});

      this.mode = 'cartesian'; // 'cartesian' | 'polar' | 'parametric'
      this.theme = options.theme || 'dark';
      this.angleMode = options.angleMode || 'RAD';
      this.showGrid = true;
      this.variables = {};

      // Viewport in world units
      this.viewport = { xMin: -10, xMax: 10, yMin: -6.5, yMax: 6.5 };
      this.preserveAspect = true;

      // Cartesian functions (up to 4)
      this.functions = [
        { id: 0, expr: 'exp(-0.2*x)*sin(3*x)', color: DEFAULT_COLORS[0], visible: true, compiled: null, error: null },
        { id: 1, expr: '0.25*x^2 - 2', color: DEFAULT_COLORS[1], visible: false, compiled: null, error: null },
        { id: 2, expr: 'sin(x)/x', color: DEFAULT_COLORS[2], visible: false, compiled: null, error: null },
        { id: 3, expr: '', color: DEFAULT_COLORS[3], visible: false, compiled: null, error: null },
      ];

      // Polar function
      this.polar = {
        expr: '3*cos(4*theta)',
        thetaMin: 0,
        thetaMax: 2 * Math.PI,
        color: DEFAULT_COLORS[0],
        error: null,
      };

      // Parametric curve
      this.parametric = {
        exprX: '3*sin(3*t)',
        exprY: '3*sin(2*t)',
        tMin: 0,
        tMax: 2 * Math.PI,
        color: DEFAULT_COLORS[1],
        error: null,
      };

      // Engineering overlays (Cartesian)
      this.activeFunctionIndex = 0;
      this.roots = []; // array of { x, y, fnIndex }
      this.integral = null; // { fnIndex, a, b, value }

      // Interaction state
      this.isDragging = false;
      this.dragStart = null;
      this.hoverPx = null;
      this.hoverInfo = null;
      this.pinchDist = null;

      this.cssWidth = 640;
      this.cssHeight = 420;
      this.dpr = 1;

      this.recompileAll();
      this.bindEvents();
      this.resize();
    }

    setTheme(theme) {
      this.theme = theme;
      this.render();
    }

    setAngleMode(mode) {
      this.angleMode = mode;
      this.recompileAll();
      this.clearOverlays(false);
      this.render();
    }

    setVariables(vars) {
      this.variables = Object.assign({}, vars || {});
      this.recompileAll();
      this.render();
    }

    setMode(mode) {
      this.mode = mode;
      this.hoverInfo = null;
      this.onHoverChange(null);
      this.recompileAll();
      this.render();
    }

    setShowGrid(flag) {
      this.showGrid = Boolean(flag);
      this.render();
    }

    setActiveFunctionIndex(idx) {
      this.activeFunctionIndex = Math.max(0, Math.min(3, idx));
      this.render();
    }

    updateFunction(index, patch) {
      const fn = this.functions[index];
      if (!fn) return null;
      Object.assign(fn, patch);
      this.compileFunction(fn);
      if (this.integral && this.integral.fnIndex === index) {
        this.integral = null;
      }
      this.roots = this.roots.filter((r) => r.fnIndex !== index);
      this.render();
      return fn.error;
    }

    updatePolar(patch) {
      Object.assign(this.polar, patch);
      this.polar.error = null;
      if (this.polar.expr.trim()) {
        try {
          getEvaluator().compile(this.polar.expr, {
            angleMode: this.angleMode,
            variables: this.variables,
          });
        } catch (err) {
          this.polar.error = err.message;
        }
      }
      this.render();
      return this.polar.error;
    }

    updateParametric(patch) {
      Object.assign(this.parametric, patch);
      this.parametric.error = null;
      if (this.parametric.exprX.trim() && this.parametric.exprY.trim()) {
        try {
          const ev = getEvaluator();
          ev.compile(this.parametric.exprX, { angleMode: this.angleMode, variables: this.variables });
          ev.compile(this.parametric.exprY, { angleMode: this.angleMode, variables: this.variables });
        } catch (err) {
          this.parametric.error = err.message;
        }
      }
      this.render();
      return this.parametric.error;
    }

    compileFunction(fn) {
      fn.compiled = null;
      fn.error = null;
      const trimmed = (fn.expr || '').trim();
      if (!trimmed) return;
      try {
        fn.compiled = getEvaluator().compile(trimmed, {
          angleMode: this.angleMode,
          variables: this.variables,
        });
      } catch (err) {
        fn.error = err.message;
      }
    }

    recompileAll() {
      this.functions.forEach((fn) => this.compileFunction(fn));
      if (this.polar.expr.trim()) {
        try {
          getEvaluator().compile(this.polar.expr, { angleMode: this.angleMode, variables: this.variables });
          this.polar.error = null;
        } catch (err) {
          this.polar.error = err.message;
        }
      }
      if (this.parametric.exprX.trim() && this.parametric.exprY.trim()) {
        try {
          const ev = getEvaluator();
          ev.compile(this.parametric.exprX, { angleMode: this.angleMode, variables: this.variables });
          ev.compile(this.parametric.exprY, { angleMode: this.angleMode, variables: this.variables });
          this.parametric.error = null;
        } catch (err) {
          this.parametric.error = err.message;
        }
      }
    }

    clearOverlays(rerender = true) {
      this.roots = [];
      this.integral = null;
      if (rerender) this.render();
    }

    resetViewport(xRange = 10) {
      const aspect = this.cssHeight > 0 ? this.cssWidth / this.cssHeight : 1.5;
      const yRange = xRange / Math.max(0.4, aspect);
      this.preserveAspect = true;
      this.viewport = {
        xMin: -xRange,
        xMax: xRange,
        yMin: -yRange,
        yMax: yRange,
      };
      this.onViewportChange(this.viewport);
      this.render();
    }

    setViewport(vp, options = {}) {
      if (!vp || !Number.isFinite(vp.xMin) || !Number.isFinite(vp.xMax) || !Number.isFinite(vp.yMin) || !Number.isFinite(vp.yMax)) {
        return;
      }
      const preserveAspect = options.preserveAspect !== undefined ? Boolean(options.preserveAspect) : this.mode !== 'cartesian';
      this.preserveAspect = preserveAspect;

      let { xMin, xMax, yMin, yMax } = vp;
      if (preserveAspect && this.cssWidth > 10 && this.cssHeight > 10) {
        const aspect = this.cssWidth / this.cssHeight;
        const xSpan = Math.max(1e-6, xMax - xMin);
        const ySpan = Math.max(1e-6, yMax - yMin);
        const currentRatio = xSpan / ySpan;
        const xMid = 0.5 * (xMin + xMax);
        const yMid = 0.5 * (yMin + yMax);
        if (currentRatio < aspect) {
          const targetXSpan = ySpan * aspect;
          xMin = xMid - targetXSpan * 0.5;
          xMax = xMid + targetXSpan * 0.5;
        } else if (currentRatio > aspect) {
          const targetYSpan = xSpan / aspect;
          yMin = yMid - targetYSpan * 0.5;
          yMax = yMid + targetYSpan * 0.5;
        }
      }

      this.viewport = { xMin, xMax, yMin, yMax };
      this.onViewportChange(this.viewport);
      if (options.render !== false) {
        this.render();
      }
    }

    /**
     * Load a Famous Graph / preset specification cleanly into the grapher:
     * switches mode, sets angleMode (default RAD), loads 1-4 curves or polar/parametric
     * expressions with custom parameter ranges, frames ideal viewport, and optionally
     * shades a key definite integral or highlights roots.
     */
    loadPresetGraph(preset, options = {}) {
      if (!preset || typeof preset !== 'object') {
        throw new Error('Preset graph specification is required');
      }

      const mode = preset.mode || 'cartesian';
      const angleMode = options.angleMode || 'RAD';
      const shadeIntegral = options.shadeIntegral !== undefined ? Boolean(options.shadeIntegral) : Boolean(preset.integralRange);
      const showRoots = Boolean(options.showRoots);

      this.mode = mode;
      this.angleMode = angleMode;
      this.hoverInfo = null;
      this.onHoverChange(null);
      this.clearOverlays(false);

      const exprs = Array.isArray(preset.expressions) ? preset.expressions : [];

      if (mode === 'cartesian') {
        this.functions.forEach((fn, idx) => {
          const expr = exprs[idx] || '';
          fn.expr = expr;
          fn.visible = Boolean(expr.trim());
          this.compileFunction(fn);
        });
        this.activeFunctionIndex = 0;
      } else if (mode === 'polar') {
        const range = preset.paramRange || { min: 0, max: 2 * Math.PI };
        this.polar.expr = exprs[0] || '';
        this.polar.thetaMin = Number.isFinite(range.min) ? range.min : 0;
        this.polar.thetaMax = Number.isFinite(range.max) ? range.max : 2 * Math.PI;
        this.polar.color = (options.colors && options.colors[0]) || DEFAULT_COLORS[0];
        this.polar.error = null;
        if (this.polar.expr.trim()) {
          try {
            getEvaluator().compile(this.polar.expr, {
              angleMode: this.angleMode,
              variables: this.variables,
            });
          } catch (err) {
            this.polar.error = err.message;
          }
        }
      } else if (mode === 'parametric') {
        const range = preset.paramRange || { min: 0, max: 2 * Math.PI };
        this.parametric.exprX = exprs[0] || '';
        this.parametric.exprY = exprs[1] || '';
        this.parametric.tMin = Number.isFinite(range.min) ? range.min : 0;
        this.parametric.tMax = Number.isFinite(range.max) ? range.max : 2 * Math.PI;
        this.parametric.color = (options.colors && options.colors[0]) || DEFAULT_COLORS[1];
        this.parametric.error = null;
        if (this.parametric.exprX.trim() && this.parametric.exprY.trim()) {
          try {
            const ev = getEvaluator();
            ev.compile(this.parametric.exprX, { angleMode: this.angleMode, variables: this.variables });
            ev.compile(this.parametric.exprY, { angleMode: this.angleMode, variables: this.variables });
          } catch (err) {
            this.parametric.error = err.message;
          }
        }
      }

      if (preset.viewport) {
        const preserveAspect =
          options.preserveAspect !== undefined ? Boolean(options.preserveAspect) : mode !== 'cartesian';
        this.setViewport(preset.viewport, { preserveAspect, render: false });
      } else {
        this.resetViewport(8);
      }

      let integralValue = null;
      let roots = [];

      if (mode === 'cartesian' && shadeIntegral && preset.integralRange) {
        try {
          const { a, b } = preset.integralRange;
          if (Number.isFinite(a) && Number.isFinite(b) && this.functions[0].compiled) {
            const eng = getEngineering();
            integralValue = eng.definiteIntegral(this.functions[0].compiled, a, b, {
              angleMode: this.angleMode,
              subintervals: 1000,
            });
            this.integral = {
              fnIndex: 0,
              a,
              b,
              value: integralValue,
              color: this.functions[0].color,
            };
          }
        } catch {
          this.integral = null;
        }
      }

      if (mode === 'cartesian' && showRoots && this.functions[0].compiled) {
        try {
          const eng = getEngineering();
          roots = eng.findRoots(this.functions[0].compiled, this.viewport.xMin, this.viewport.xMax, {
            angleMode: this.angleMode,
            samples: 1000,
          });
          this.roots = roots.map((x) => ({ x, y: 0, fnIndex: 0, color: this.functions[0].color }));
        } catch {
          this.roots = [];
        }
      }

      this.render();
      return {
        mode: this.mode,
        angleMode: this.angleMode,
        viewport: { ...this.viewport },
        integralValue,
        roots,
      };
    }

    zoomBy(factor, centerWorldX = null, centerWorldY = null) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const cx = centerWorldX !== null ? centerWorldX : 0.5 * (xMin + xMax);
      const cy = centerWorldY !== null ? centerWorldY : 0.5 * (yMin + yMax);

      const newHalfW = (xMax - xMin) * factor;
      const newHalfH = (yMax - yMin) * factor;
      if (newHalfW < 1e-6 || newHalfW > 1e8 || newHalfH < 1e-6 || newHalfH > 1e8) return;

      const rx = (cx - xMin) / (xMax - xMin);
      const ry = (cy - yMin) / (yMax - yMin);

      this.viewport = {
        xMin: cx - rx * newHalfW,
        xMax: cx + (1 - rx) * newHalfW,
        yMin: cy - ry * newHalfH,
        yMax: cy + (1 - ry) * newHalfH,
      };
      this.onViewportChange(this.viewport);
      this.render();
    }

    worldToScreen(wx, wy) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const sx = ((wx - xMin) / (xMax - xMin)) * this.cssWidth;
      const sy = ((yMax - wy) / (yMax - yMin)) * this.cssHeight;
      return { sx, sy };
    }

    screenToWorld(sx, sy) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const wx = xMin + (sx / this.cssWidth) * (xMax - xMin);
      const wy = yMax - (sy / this.cssHeight) * (yMax - yMin);
      return { wx, wy };
    }

    computeRootsOnViewport(fnIndex = this.activeFunctionIndex) {
      const fn = this.functions[fnIndex];
      if (!fn || !fn.compiled || !fn.visible) {
        throw new Error(`Function f${fnIndex + 1}(x) is empty or hidden`);
      }
      const eng = getEngineering();
      const found = eng.findRoots(fn.compiled, this.viewport.xMin, this.viewport.xMax, {
        angleMode: this.angleMode,
        samples: 1200,
      });
      this.roots = found.map((x) => ({ x, y: 0, fnIndex, color: fn.color }));
      this.render();
      return found;
    }

    computeIntegralOverlay(a, b, fnIndex = this.activeFunctionIndex) {
      const fn = this.functions[fnIndex];
      if (!fn || !fn.compiled || !fn.visible) {
        throw new Error(`Function f${fnIndex + 1}(x) is empty or hidden`);
      }
      const eng = getEngineering();
      const value = eng.definiteIntegral(fn.compiled, a, b, {
        angleMode: this.angleMode,
        subintervals: 1000,
      });
      this.integral = { fnIndex, a, b, value, color: fn.color };
      this.render();
      return value;
    }

    exportPng(filename = 'scientific-calculator-graph.png') {
      const link = document.createElement('a');
      link.download = filename;
      link.href = this.canvas.toDataURL('image/png');
      link.click();
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const prevAspect = this.cssHeight > 0 ? this.cssWidth / this.cssHeight : rect.width / rect.height;
      this.cssWidth = rect.width;
      this.cssHeight = rect.height;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      this.canvas.width = Math.round(this.cssWidth * this.dpr);
      this.canvas.height = Math.round(this.cssHeight * this.dpr);

      // Keep aspect ratio proportional when resized if equal-aspect mode is active
      const newAspect = this.cssWidth / this.cssHeight;
      if (this.preserveAspect && Math.abs(newAspect - prevAspect) > 0.01) {
        const yMid = 0.5 * (this.viewport.yMin + this.viewport.yMax);
        const xSpan = this.viewport.xMax - this.viewport.xMin;
        const halfY = xSpan / (2 * newAspect);
        this.viewport.yMin = yMid - halfY;
        this.viewport.yMax = yMid + halfY;
      }

      this.render();
    }

    bindEvents() {
      const canvas = this.canvas;

      canvas.addEventListener(
        'wheel',
        (event) => {
          event.preventDefault();
          const rect = canvas.getBoundingClientRect();
          const sx = event.clientX - rect.left;
          const sy = event.clientY - rect.top;
          const { wx, wy } = this.screenToWorld(sx, sy);
          const factor = event.deltaY < 0 ? 0.86 : 1.16;
          this.zoomBy(factor, wx, wy);
        },
        { passive: false }
      );

      canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        this.isDragging = true;
        canvas.setPointerCapture(event.pointerId);
        const rect = canvas.getBoundingClientRect();
        this.dragStart = {
          sx: event.clientX - rect.left,
          sy: event.clientY - rect.top,
          viewport: { ...this.viewport },
        };
        canvas.classList.add('is-grabbing');
      });

      canvas.addEventListener('pointermove', (event) => {
        const rect = canvas.getBoundingClientRect();
        const sx = event.clientX - rect.left;
        const sy = event.clientY - rect.top;

        if (this.isDragging && this.dragStart) {
          const dxPx = sx - this.dragStart.sx;
          const dyPx = sy - this.dragStart.sy;
          const vp = this.dragStart.viewport;
          const dxWorld = -(dxPx / this.cssWidth) * (vp.xMax - vp.xMin);
          const dyWorld = (dyPx / this.cssHeight) * (vp.yMax - vp.yMin);
          this.viewport = {
            xMin: vp.xMin + dxWorld,
            xMax: vp.xMax + dxWorld,
            yMin: vp.yMin + dyWorld,
            yMax: vp.yMax + dyWorld,
          };
          this.onViewportChange(this.viewport);
          this.render();
          return;
        }

        this.hoverPx = { sx, sy };
        this.updateHoverInfo(sx, sy);
        this.render();
      });

      const endDrag = () => {
        if (!this.isDragging) return;
        this.isDragging = false;
        this.dragStart = null;
        canvas.classList.remove('is-grabbing');
      };

      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      canvas.addEventListener('pointerleave', () => {
        endDrag();
        this.hoverPx = null;
        this.hoverInfo = null;
        this.onHoverChange(null);
        this.render();
      });

      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(canvas);
      } else {
        window.addEventListener('resize', () => this.resize());
      }
    }

    updateHoverInfo(sx, sy) {
      const { wx, wy } = this.screenToWorld(sx, sy);

      if (this.mode !== 'cartesian') {
        this.hoverInfo = { mode: this.mode, x: wx, y: wy, sx, sy };
        this.onHoverChange(this.hoverInfo);
        return;
      }

      // Snap to nearest visible function near cursor, prioritizing activeFunctionIndex
      let best = null;
      let bestDist = Infinity;

      this.functions.forEach((fn, idx) => {
        if (!fn.visible || !fn.compiled) return;
        try {
          const fy = fn.compiled.evaluate({ x: wx });
          if (!Number.isFinite(fy)) return;
          const { sy: curveSy } = this.worldToScreen(wx, fy);
          const dist = Math.abs(curveSy - sy);
          const bias = idx === this.activeFunctionIndex ? 0.65 : 1.0;
          if (dist * bias < bestDist) {
            bestDist = dist * bias;
            best = { fn, idx, fy, curveSy };
          }
        } catch {
          // ignore domain gaps
        }
      });

      if (best && bestDist < 120) {
        let slope = null;
        try {
          slope = getEngineering().numericalDerivative(best.fn.compiled, wx, {
            angleMode: this.angleMode,
          });
        } catch {
          slope = null;
        }
        this.hoverInfo = {
          mode: 'cartesian',
          x: wx,
          y: best.fy,
          slope,
          fnIndex: best.idx,
          color: best.fn.color,
          sx,
          sy: best.curveSy,
        };
      } else {
        this.hoverInfo = {
          mode: 'cartesian',
          x: wx,
          y: wy,
          slope: null,
          fnIndex: null,
          sx,
          sy,
        };
      }
      this.onHoverChange(this.hoverInfo);
    }

    render() {
      const ctx = this.ctx;
      if (!ctx || this.cssWidth < 10 || this.cssHeight < 10) return;
      const palette = getThemePalette(this.theme);

      ctx.save();
      ctx.scale(this.dpr, this.dpr);

      // Background
      const grad = ctx.createLinearGradient(0, 0, 0, this.cssHeight);
      grad.addColorStop(0, palette.bgGradientTop);
      grad.addColorStop(1, palette.bgGradientBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.cssWidth, this.cssHeight);

      if (this.showGrid) {
        if (this.mode === 'polar') {
          this.drawPolarGrid(ctx, palette);
        }
        this.drawCartesianGrid(ctx, palette);
      }

      this.drawAxes(ctx, palette);

      if (this.mode === 'cartesian') {
        if (this.integral) {
          this.drawIntegralShading(ctx, palette);
        }
        this.drawCartesianFunctions(ctx);
        this.drawRoots(ctx, palette);
      } else if (this.mode === 'polar') {
        this.drawPolarCurve(ctx);
      } else if (this.mode === 'parametric') {
        this.drawParametricCurve(ctx);
      }

      if (this.hoverInfo && !this.isDragging) {
        this.drawCrosshair(ctx, palette);
      }

      this.drawLegendBadge(ctx, palette);
      ctx.restore();
    }

    drawCartesianGrid(ctx, palette) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const xStep = niceStep(xMax - xMin, Math.max(6, Math.floor(this.cssWidth / 75)));
      const yStep = niceStep(yMax - yMin, Math.max(5, Math.floor(this.cssHeight / 65)));

      // Minor grid (subdivisions of 5)
      ctx.lineWidth = 1;
      ctx.strokeStyle = palette.gridMinor;
      ctx.beginPath();
      const xMinor = xStep / 5;
      const yMinor = yStep / 5;
      for (let x = Math.ceil(xMin / xMinor) * xMinor; x <= xMax; x += xMinor) {
        const { sx } = this.worldToScreen(x, 0);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this.cssHeight);
      }
      for (let y = Math.ceil(yMin / yMinor) * yMinor; y <= yMax; y += yMinor) {
        const { sy } = this.worldToScreen(0, y);
        ctx.moveTo(0, sy);
        ctx.lineTo(this.cssWidth, sy);
      }
      ctx.stroke();

      // Major grid
      ctx.strokeStyle = palette.gridMajor;
      ctx.beginPath();
      for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
        const { sx } = this.worldToScreen(x, 0);
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, this.cssHeight);
      }
      for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
        const { sy } = this.worldToScreen(0, y);
        ctx.moveTo(0, sy);
        ctx.lineTo(this.cssWidth, sy);
      }
      ctx.stroke();

      this._lastSteps = { xStep, yStep };
    }

    drawPolarGrid(ctx, palette) {
      const { sx: ox, sy: oy } = this.worldToScreen(0, 0);
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const maxR = Math.hypot(Math.max(Math.abs(xMin), Math.abs(xMax)), Math.max(Math.abs(yMin), Math.abs(yMax)));
      const rStep = niceStep(maxR, 6);
      const pxPerUnit = this.cssWidth / (xMax - xMin);

      ctx.save();
      ctx.strokeStyle = palette.polarRing;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      for (let r = rStep; r <= maxR; r += rStep) {
        const radiusPx = r * pxPerUnit;
        if (radiusPx < 4 || radiusPx > 3000) continue;
        ctx.beginPath();
        ctx.arc(ox, oy, radiusPx, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // Radial spokes every 30°
      const maxPx = Math.hypot(this.cssWidth, this.cssHeight);
      for (let deg = 0; deg < 360; deg += 30) {
        const rad = (deg * Math.PI) / 180;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + maxPx * Math.cos(rad), oy - maxPx * Math.sin(rad));
        ctx.stroke();
      }
      ctx.restore();
    }

    drawAxes(ctx, palette) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const origin = this.worldToScreen(0, 0);
      const xStep = this._lastSteps ? this._lastSteps.xStep : niceStep(xMax - xMin, 8);
      const yStep = this._lastSteps ? this._lastSteps.yStep : niceStep(yMax - yMin, 6);

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (origin.sy >= 0 && origin.sy <= this.cssHeight) {
        ctx.moveTo(0, origin.sy);
        ctx.lineTo(this.cssWidth, origin.sy);
      }
      if (origin.sx >= 0 && origin.sx <= this.cssWidth) {
        ctx.moveTo(origin.sx, 0);
        ctx.lineTo(origin.sx, this.cssHeight);
      }
      ctx.stroke();

      // Axis tick labels
      ctx.fillStyle = palette.axisText;
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';

      const xLabelY = Math.min(Math.max(origin.sy + 14, 16), this.cssHeight - 8);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
        if (Math.abs(x) < xStep * 1e-5) continue;
        const { sx } = this.worldToScreen(x, 0);
        if (sx < 22 || sx > this.cssWidth - 22) continue;
        ctx.fillText(formatTick(x, xStep), sx, xLabelY - 8);
      }

      const yLabelX = Math.min(Math.max(origin.sx - 8, 34), this.cssWidth - 10);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
        if (Math.abs(y) < yStep * 1e-5) continue;
        const { sy } = this.worldToScreen(0, y);
        if (sy < 14 || sy > this.cssHeight - 14) continue;
        ctx.fillText(formatTick(y, yStep), yLabelX, sy);
      }
    }

    drawIntegralShading(ctx, palette) {
      const info = this.integral;
      if (!info) return;
      const fn = this.functions[info.fnIndex];
      if (!fn || !fn.compiled || !fn.visible) return;

      const lo = Math.min(info.a, info.b);
      const hi = Math.max(info.a, info.b);
      if (hi <= this.viewport.xMin || lo >= this.viewport.xMax) return;

      const drawLo = Math.max(lo, this.viewport.xMin);
      const drawHi = Math.min(hi, this.viewport.xMax);
      const steps = 320;
      const dx = (drawHi - drawLo) / steps;
      const { sy: zeroY } = this.worldToScreen(0, 0);
      const clampedZeroY = Math.max(-20, Math.min(this.cssHeight + 20, zeroY));

      // Draw positive & negative slabs cleanly
      for (let i = 0; i < steps; i += 1) {
        const x1 = drawLo + i * dx;
        const x2 = x1 + dx;
        try {
          const y1 = fn.compiled.evaluate({ x: x1 });
          const y2 = fn.compiled.evaluate({ x: x2 });
          if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
          const p1 = this.worldToScreen(x1, y1);
          const p2 = this.worldToScreen(x2, y2);
          if (Math.abs(p1.sy - p2.sy) > this.cssHeight * 1.4) continue;

          ctx.fillStyle = y1 + y2 >= 0 ? palette.integralPos : palette.integralNeg;
          ctx.beginPath();
          ctx.moveTo(p1.sx, clampedZeroY);
          ctx.lineTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.lineTo(p2.sx, clampedZeroY);
          ctx.closePath();
          ctx.fill();
        } catch {
          // skip undefined subintervals
        }
      }

      // Draw vertical bound markers at a and b
      ctx.save();
      ctx.strokeStyle = palette.integralBorder;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      [lo, hi].forEach((boundX) => {
        const { sx } = this.worldToScreen(boundX, 0);
        if (sx < 0 || sx > this.cssWidth) return;
        let boundY = 0;
        try {
          boundY = fn.compiled.evaluate({ x: boundX });
        } catch {
          boundY = 0;
        }
        const { sy } = this.worldToScreen(boundX, Number.isFinite(boundY) ? boundY : 0);
        ctx.beginPath();
        ctx.moveTo(sx, clampedZeroY);
        ctx.lineTo(sx, Math.max(0, Math.min(this.cssHeight, sy)));
        ctx.stroke();
      });
      ctx.restore();
    }

    drawCartesianFunctions(ctx) {
      const { xMin, xMax, yMin, yMax } = this.viewport;
      const ySpan = yMax - yMin;
      const rawSamples = Math.max(700, Math.round(this.cssWidth * 2));
      const samples = rawSamples % 2 === 0 ? rawSamples + 1 : rawSamples;
      const dx = (xMax - xMin) / samples;

      this.functions.forEach((fn, idx) => {
        if (!fn.visible || !fn.compiled) return;

        ctx.save();
        ctx.strokeStyle = fn.color;
        ctx.lineWidth = idx === this.activeFunctionIndex ? 2.6 : 2.0;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();

        let penDown = false;
        let prevY = null;
        let prevSy = null;

        for (let i = 0; i <= samples; i += 1) {
          const x = xMin + i * dx;
          let y;
          try {
            y = fn.compiled.evaluate({ x });
          } catch {
            penDown = false;
            prevY = null;
            prevSy = null;
            continue;
          }

          if (!Number.isFinite(y) || Math.abs(y) > ySpan * 400) {
            penDown = false;
            prevY = null;
            prevSy = null;
            continue;
          }

          const { sx, sy } = this.worldToScreen(x, y);

          // Smart discontinuity / vertical asymptote detection (e.g., tan(x), 1/x)
          let discontinuous = false;
          if (penDown && prevY !== null) {
            const dyWorld = Math.abs(y - prevY);
            const dyPx = Math.abs(sy - prevSy);
            const signFlip = (prevY > 0 && y < 0) || (prevY < 0 && y > 0);
            if (dyPx > this.cssHeight * 0.85 && (signFlip || dyWorld > ySpan * 0.9)) {
              discontinuous = true;
            } else if (signFlip && dyWorld > ySpan * 0.65) {
              // Double-check midpoint to separate steep continuous slopes from asymptotes
              try {
                const midY = fn.compiled.evaluate({ x: x - dx * 0.5 });
                if (!Number.isFinite(midY) || Math.abs(midY) > Math.max(Math.abs(prevY), Math.abs(y)) * 1.5) {
                  discontinuous = true;
                }
              } catch {
                discontinuous = true;
              }
            }
          }

          if (!penDown || discontinuous) {
            ctx.moveTo(sx, sy);
            penDown = true;
          } else {
            ctx.lineTo(sx, sy);
          }

          prevY = y;
          prevSy = sy;
        }

        ctx.stroke();
        ctx.restore();
      });
    }

    drawPolarCurve(ctx) {
      if (!this.polar.expr.trim() || this.polar.error) return;
      const span = Math.abs(this.polar.thetaMax - this.polar.thetaMin);
      const steps = Math.min(4800, Math.max(1500, Math.round(span * 120)));
      const pts = samplePolarCurve(this.polar.expr, this.polar.thetaMin, this.polar.thetaMax, steps, {
        angleMode: this.angleMode,
        variables: this.variables,
      });

      ctx.save();
      ctx.strokeStyle = this.polar.color;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      let penDown = false;
      let prev = null;
      for (const p of pts) {
        if (!p) {
          penDown = false;
          prev = null;
          continue;
        }
        const { sx, sy } = this.worldToScreen(p.x, p.y);
        if (penDown && prev && Math.hypot(sx - prev.sx, sy - prev.sy) > this.cssHeight * 0.85) {
          penDown = false;
        }
        if (!penDown) {
          ctx.moveTo(sx, sy);
          penDown = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prev = { sx, sy };
      }
      ctx.stroke();
      ctx.restore();
    }

    drawParametricCurve(ctx) {
      if (!this.parametric.exprX.trim() || !this.parametric.exprY.trim() || this.parametric.error) return;
      const span = Math.abs(this.parametric.tMax - this.parametric.tMin);
      const steps = Math.min(4800, Math.max(1500, Math.round(span * 160)));
      const pts = sampleParametricCurve(
        this.parametric.exprX,
        this.parametric.exprY,
        this.parametric.tMin,
        this.parametric.tMax,
        steps,
        { angleMode: this.angleMode, variables: this.variables }
      );

      ctx.save();
      ctx.strokeStyle = this.parametric.color;
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.beginPath();

      let penDown = false;
      let prev = null;
      let firstValid = null;
      let lastValid = null;

      for (const p of pts) {
        if (!p) {
          penDown = false;
          prev = null;
          continue;
        }
        const { sx, sy } = this.worldToScreen(p.x, p.y);
        if (!firstValid) firstValid = { sx, sy };
        lastValid = { sx, sy };

        if (penDown && prev && Math.hypot(sx - prev.sx, sy - prev.sy) > this.cssHeight * 0.85) {
          penDown = false;
        }
        if (!penDown) {
          ctx.moveTo(sx, sy);
          penDown = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prev = { sx, sy };
      }
      ctx.stroke();

      // Start & end markers
      if (firstValid) {
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(firstValid.sx, firstValid.sy, 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      if (lastValid) {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(lastValid.sx, lastValid.sy, 4.5, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.restore();
    }

    drawRoots(ctx, palette) {
      if (!this.roots.length) return;
      ctx.save();
      ctx.font = '600 10.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';

      this.roots.forEach((root) => {
        const { sx, sy } = this.worldToScreen(root.x, 0);
        if (sx < -10 || sx > this.cssWidth + 10 || sy < -10 || sy > this.cssHeight + 10) return;

        // Halo
        ctx.fillStyle = 'rgba(244, 114, 182, 0.25)';
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, 2 * Math.PI);
        ctx.fill();

        // Dot
        ctx.fillStyle = palette.rootFill;
        ctx.strokeStyle = palette.rootStroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 4.8, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Coordinate pill
        const label = `x=${getEngineering().roundDisplay(root.x, 4)}`;
        const tw = ctx.measureText(label).width + 10;
        const pillY = sy - 24;
        ctx.fillStyle = palette.tooltipBg;
        ctx.strokeStyle = palette.rootFill;
        ctx.lineWidth = 1;
        this.roundRect(ctx, sx - tw / 2, pillY, tw, 17, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = palette.tooltipText;
        ctx.textBaseline = 'middle';
        ctx.fillText(label, sx, pillY + 8.5);
      });
      ctx.restore();
    }

    drawCrosshair(ctx, palette) {
      const info = this.hoverInfo;
      const { sx, sy } = info;
      if (sx < 0 || sx > this.cssWidth || sy < 0 || sy > this.cssHeight) return;

      ctx.save();
      ctx.strokeStyle = palette.crosshair;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);

      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, this.cssHeight);
      ctx.moveTo(0, sy);
      ctx.lineTo(this.cssWidth, sy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw tangent segment if snapped to Cartesian curve with finite slope
      if (info.mode === 'cartesian' && info.fnIndex !== null && Number.isFinite(info.slope)) {
        const dxWorld = (this.viewport.xMax - this.viewport.xMin) * 0.055;
        const p1 = this.worldToScreen(info.x - dxWorld, info.y - info.slope * dxWorld);
        const p2 = this.worldToScreen(info.x + dxWorld, info.y + info.slope * dxWorld);
        ctx.strokeStyle = palette.tangent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p1.sx, p1.sy);
        ctx.lineTo(p2.sx, p2.sy);
        ctx.stroke();

        // Point marker on curve
        ctx.fillStyle = info.color || '#38bdf8';
        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sx, sy, 5.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }

      // Floating coordinate & slope tooltip
      const eng = getEngineering();
      const line1 = `x = ${eng.roundDisplay(info.x, 5)}   y = ${eng.roundDisplay(info.y, 5)}`;
      const line2 =
        info.mode === 'cartesian' && info.fnIndex !== null && Number.isFinite(info.slope)
          ? `f${info.fnIndex + 1}'(x) = ${eng.roundDisplay(info.slope, 5)}`
          : null;

      ctx.font = '600 11.5px "JetBrains Mono", ui-monospace, monospace';
      const w1 = ctx.measureText(line1).width;
      const w2 = line2 ? ctx.measureText(line2).width : 0;
      const boxW = Math.max(w1, w2) + 18;
      const boxH = line2 ? 42 : 26;

      let bx = sx + 14;
      let by = sy - boxH - 12;
      if (bx + boxW > this.cssWidth - 8) bx = sx - boxW - 14;
      if (by < 8) by = sy + 14;

      ctx.fillStyle = palette.tooltipBg;
      ctx.strokeStyle = palette.tooltipBorder;
      ctx.lineWidth = 1;
      this.roundRect(ctx, bx, by, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = palette.tooltipText;
      ctx.fillText(line1, bx + 9, by + 6);
      if (line2) {
        ctx.fillStyle = palette.tangent;
        ctx.fillText(line2, bx + 9, by + 23);
      }

      ctx.restore();
    }

    drawLegendBadge(ctx, palette) {
      const items = [];
      if (this.mode === 'cartesian') {
        this.functions.forEach((fn, idx) => {
          if (fn.visible && fn.compiled) {
            items.push({ color: fn.color, label: `f${idx + 1}(x) = ${fn.expr}` });
          }
        });
      } else if (this.mode === 'polar' && this.polar.expr.trim() && !this.polar.error) {
        items.push({ color: this.polar.color, label: `r(θ) = ${this.polar.expr}` });
      } else if (this.mode === 'parametric' && !this.parametric.error) {
        items.push({
          color: this.parametric.color,
          label: `(${this.parametric.exprX}, ${this.parametric.exprY})`,
        });
      }
      if (!items.length) return;

      ctx.save();
      ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
      let maxW = 0;
      items.forEach((item) => {
        maxW = Math.max(maxW, ctx.measureText(item.label).width);
      });
      const boxW = Math.min(this.cssWidth - 20, maxW + 30);
      const boxH = items.length * 18 + 10;
      const bx = 10;
      const by = 10;

      ctx.fillStyle = palette.tooltipBg;
      ctx.strokeStyle = palette.tooltipBorder;
      ctx.lineWidth = 1;
      this.roundRect(ctx, bx, by, boxW, boxH, 8);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      items.forEach((item, i) => {
        const y = by + 14 + i * 18;
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.arc(bx + 11, y, 4, 0, 2 * Math.PI);
        ctx.fill();

        ctx.fillStyle = palette.tooltipText;
        const clipped = item.label.length > 34 ? `${item.label.slice(0, 32)}…` : item.label;
        ctx.fillText(clipped, bx + 21, y);
      });
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  /**
   * Render a crisp Argand / AC Phasor vector diagram on a canvas for Tab 3.
   */
  function renderPhasorDiagram(canvas, vectors, theme = 'dark') {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(220, rect.width || 280);
    const h = Math.max(200, rect.height || 240);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);

    const ctx = canvas.getContext('2d');
    const palette = getThemePalette(theme);
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.4;

    let maxMag = 1;
    vectors.forEach((v) => {
      if (v && v.z) {
        const m = Math.hypot(v.z.re, v.z.im);
        if (Number.isFinite(m) && m > maxMag) maxMag = m;
      }
    });
    const scale = radius / (maxMag * 1.15);

    // Concentric rings
    ctx.strokeStyle = palette.polarRing;
    ctx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach((frac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * frac, 0, 2 * Math.PI);
      ctx.stroke();
    });

    // Real & Imaginary axes
    ctx.strokeStyle = palette.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(12, cy);
    ctx.lineTo(w - 12, cy);
    ctx.moveTo(cx, 12);
    ctx.lineTo(cx, h - 12);
    ctx.stroke();

    ctx.fillStyle = palette.axisText;
    ctx.font = '600 10.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Re', w - 10, cy - 6);
    ctx.textAlign = 'left';
    ctx.fillText('Im (j)', cx + 6, 18);

    // Vectors
    vectors.forEach((vec) => {
      if (!vec || !vec.z) return;
      const ex = cx + vec.z.re * scale;
      const ey = cy - vec.z.im * scale;
      const len = Math.hypot(ex - cx, ey - cy);

      ctx.strokeStyle = vec.color;
      ctx.fillStyle = vec.color;
      ctx.lineWidth = vec.bold ? 2.8 : 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      if (len > 4) {
        const angle = Math.atan2(ey - cy, ex - cx);
        const head = 8;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - head * Math.cos(angle - Math.PI / 6), ey - head * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(ex - head * Math.cos(angle + Math.PI / 6), ey - head * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
      }

      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = ex >= cx ? 'left' : 'right';
      ctx.fillText(vec.label, ex + (ex >= cx ? 6 : -6), ey + (ey >= cy ? 12 : -6));
    });

    ctx.restore();
  }

  /**
   * Pure SVG sparkline path generator for Famous Graphs thumbnail cards.
   * Works identically in Browser, Node.js, and JavaScriptCore (zero DOM required).
   */
  function buildCurveSvgData(preset, options = {}) {
    const width = options.width || 240;
    const height = options.height || 126;
    const pad = options.padding || 10;
    const mode = preset.mode || 'cartesian';
    const evaluator = getEvaluator();

    let { xMin, xMax, yMin, yMax } = preset.viewport || { xMin: -5, xMax: 5, yMin: -3, yMax: 3 };
    const innerW = width - pad * 2;
    const innerH = height - pad * 2;

    if (mode !== 'cartesian') {
      const aspect = innerW / innerH;
      const xSpan = Math.max(1e-6, xMax - xMin);
      const ySpan = Math.max(1e-6, yMax - yMin);
      const xMid = 0.5 * (xMin + xMax);
      const yMid = 0.5 * (yMin + yMax);
      if (xSpan / ySpan < aspect) {
        const targetX = ySpan * aspect;
        xMin = xMid - targetX * 0.5;
        xMax = xMid + targetX * 0.5;
      } else {
        const targetY = xSpan / aspect;
        yMin = yMid - targetY * 0.5;
        yMax = yMid + targetY * 0.5;
      }
    }

    const toPx = (wx, wy) => ({
      sx: pad + ((wx - xMin) / (xMax - xMin)) * innerW,
      sy: pad + ((yMax - wy) / (yMax - yMin)) * innerH,
    });

    const round2 = (n) => Math.round(n * 100) / 100;
    const paths = [];
    let validPointCount = 0;

    if (mode === 'cartesian') {
      const exprs = Array.isArray(preset.expressions) ? preset.expressions : [];
      const steps = options.steps || 181;
      const dx = (xMax - xMin) / steps;
      const ySpan = yMax - yMin;

      exprs.forEach((expr, idx) => {
        if (!expr || !expr.trim()) return;
        const compiled = evaluator.compile(expr, { angleMode: 'RAD' });
        const segs = [];
        let penDown = false;
        let prevY = null;
        let prevSy = null;

        for (let i = 0; i <= steps; i += 1) {
          const x = xMin + i * dx;
          let y;
          try {
            y = compiled.evaluate({ x });
          } catch {
            penDown = false;
            prevY = null;
            prevSy = null;
            continue;
          }
          if (!Number.isFinite(y) || Math.abs(y) > ySpan * 60) {
            penDown = false;
            prevY = null;
            prevSy = null;
            continue;
          }
          const { sx, sy } = toPx(x, y);
          const clampedSy = Math.max(-height * 0.5, Math.min(height * 1.5, sy));
          if (penDown && prevY !== null && Math.abs(clampedSy - prevSy) > height * 0.85) {
            penDown = false;
          }
          segs.push(`${penDown ? 'L' : 'M'}${round2(sx)} ${round2(clampedSy)}`);
          penDown = true;
          prevY = y;
          prevSy = clampedSy;
          validPointCount += 1;
        }
        paths.push({ d: segs.join(' '), colorIndex: idx, dashed: idx > 0 });
      });
    } else if (mode === 'polar') {
      const expr = (preset.expressions && preset.expressions[0]) || '';
      const range = preset.paramRange || { min: 0, max: 2 * Math.PI };
      const span = Math.abs(range.max - range.min);
      const steps = options.steps || Math.min(900, Math.max(260, Math.round(span * 36)));
      const pts = samplePolarCurve(expr, range.min, range.max, steps, { angleMode: 'RAD' });
      const segs = [];
      let penDown = false;
      let prev = null;
      for (const p of pts) {
        if (!p) {
          penDown = false;
          prev = null;
          continue;
        }
        const { sx, sy } = toPx(p.x, p.y);
        if (penDown && prev && Math.hypot(sx - prev.sx, sy - prev.sy) > height * 0.85) {
          penDown = false;
        }
        segs.push(`${penDown ? 'L' : 'M'}${round2(sx)} ${round2(sy)}`);
        penDown = true;
        prev = { sx, sy };
        validPointCount += 1;
      }
      paths.push({ d: segs.join(' '), colorIndex: 0, dashed: false });
    } else if (mode === 'parametric') {
      const exprX = (preset.expressions && preset.expressions[0]) || '';
      const exprY = (preset.expressions && preset.expressions[1]) || '';
      const range = preset.paramRange || { min: 0, max: 2 * Math.PI };
      const span = Math.abs(range.max - range.min);
      const steps = options.steps || Math.min(900, Math.max(260, Math.round(span * 45)));
      const pts = sampleParametricCurve(exprX, exprY, range.min, range.max, steps, { angleMode: 'RAD' });
      const segs = [];
      let penDown = false;
      let prev = null;
      for (const p of pts) {
        if (!p) {
          penDown = false;
          prev = null;
          continue;
        }
        const { sx, sy } = toPx(p.x, p.y);
        if (penDown && prev && Math.hypot(sx - prev.sx, sy - prev.sy) > height * 0.85) {
          penDown = false;
        }
        segs.push(`${penDown ? 'L' : 'M'}${round2(sx)} ${round2(sy)}`);
        penDown = true;
        prev = { sx, sy };
        validPointCount += 1;
      }
      paths.push({ d: segs.join(' '), colorIndex: 1, dashed: false });
    }

    const origin = toPx(0, 0);
    const axisX = origin.sy >= pad && origin.sy <= height - pad ? round2(origin.sy) : null;
    const axisY = origin.sx >= pad && origin.sx <= width - pad ? round2(origin.sx) : null;

    return {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      axisX,
      axisY,
      paths,
      validPointCount,
    };
  }

  return {
    InteractiveGrapher,
    samplePolarCurve,
    sampleParametricCurve,
    buildCurveSvgData,
    renderPhasorDiagram,
    DEFAULT_COLORS,
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = Grapher2D;
} else if (typeof globalThis !== 'undefined') {
  globalThis.Grapher2D = Grapher2D;
}
