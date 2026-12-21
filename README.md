# SciCalc Studio — Engineering Scientific Calculator, 2D Grapher & Famous Graphs Library

A zero-build, zero-dependency **Engineering Scientific Calculator, Interactive 2D Graph Plotter & Famous Graphs Library** built with vanilla HTML5, CSS3, and ES6 JavaScript — featuring a custom recursive-descent math parser & AST compiler (zero `eval()` / `new Function()`), Material Design 3 + Glassmorphism UI with Dark Mode (default) & Light Mode, **27 iconic Famous Graphs with live previews & deep mathematical insights**, and 6 dedicated engineering workbench tabs.

**Live Demo (GitHub Pages):** https://eabhisoft.github.io/scientificCalculator/

## Highlights

### 1. Famous Graphs & Mathematical Insights Library (`famous-graphs.js` — 27 Iconic Curves)
Explore **27 celebrated mathematical, physical, and AI curves** organized into **5 curated categories** with instant search, category filter pills, live mini-SVG sparklines, and a sticky **Interactive Insight Inspector**:
- **AI & Probability (5):** Gaussian Bell Curve (Normal PDF), Sigmoid & Derivative, SiLU / Swish vs. Softplus, Shannon Binary Entropy, Hyperbolic Tangent & Sech².
- **Physics & Signals (7):** Sinc Function (Cardinal Sine), Damped Harmonic Oscillator + Envelope, Fourier Square Wave & Gibbs Phenomenon, Mexican Hat / Ricker Wavelet, Wave Packet / Acoustic Beats, Catenary vs. Parabola, Double-Exponential / Bateman Impulse.
- **Calculus & Analysis (4):** Witch of Agnesi / Lorentzian, Gamma / Erlang Peak Envelope, Weierstrass Multi-Harmonic Fractal, Logistic Growth & Carrying Capacity.
- **Polar Classics (5):** Temple Fay Butterfly Curve (`θ ∈ [0, 12π]`), Cardioid, Rhodonea 8-Petal Rose, Archimedean Spiral, Logarithmic / Golden Spiral.
- **Parametric Geometry (6):** Parametric Heart Curve, Lissajous 3:2 Harmonic, Lemniscate of Bernoulli, Astroid Hypocycloid, Brachistochrone Cycloid, Epitrochoid Spirograph.
- **Interactive Inspector & One-Click Grapher Handoff:**
  - Live HiDPI interactive preview canvas (zoom, pan, hover trace, toggle shaded definite integral).
  - Deep **Mathematical Insights**, **Real-World Engineering / Physics / AI Applications**, and **"Did You Know?"** historical takeaways.
  - **"Open in Interactive Grapher →"** loads the exact curve(s), coordinate mode, parameter bounds, ideal viewport, and shaded definite integral directly into the main Grapher.
  - **"Overlay on Current Graph"** appends Cartesian curves to `f₂–f₄` for instant side-by-side comparison.

### 2. Safe Mathematical & Engineering Engine (`evaluator.js`)
- **Pure recursive-descent parser & AST compiler** — zero `eval()` or dynamic code execution.
- **Variables & Assignment:** Supports `x`, `t`, `theta` / `θ`, `Ans`, plus user-defined persistent variables (e.g., `a = 9.81`, `v0 = 25`).
- **Full Scientific Function Set:**
  - Trig & Inverse Trig (`sin`, `cos`, `tan`, `asin`, `acos`, `atan`) across **`DEG` / `RAD` / `GRAD`** with exact special-angle handling.
  - Hyperbolic (`sinh`, `cosh`, `tanh`, `asinh`, `acosh`, `atanh`).
  - Combinatorics & Number Theory (`nCr(n,r)`, `nPr(n,r)`, `gcd(a,b)`, `lcm(a,b)`, `x!`, `fact(x)`).
  - Logs, Powers & Rounding (`log2`, `log10` / `log`, `ln`, `exp`, `sqrt` / `√`, `cbrt`, `abs`, `floor`, `ceil`, `round`, `mod`, `min`, `max`, `rand`).
  - Math & CODATA Physical Constants (`π`, `e`, `φ`, `c`, `G`, `h`, `ℏ`, `k_B`, `N_A`, `q_e`, `ε₀`, `μ₀`, `g₀`, `R`) with a Quick-Insert Drawer.
- **Number Display Formats:** `NORM`, `ENG` (exponents of `10^(3k)` with live SI prefix badge like `4.70 k`, `22.0 μ`), `SCI`, and `FIX` (0–10 decimals).
- **Memory Registers:** `MC`, `MR`, `M+`, `M-`, `MS` with live memory indicator.

### 3. Interactive HiDPI 2D Graph Plotter (`grapher.js`)
- **Cartesian (`y = f(x)`):** Plot up to **4 simultaneous functions** (`f₁`..`f₄`) with color-coded curves, visibility toggles, and engineering presets.
- **Polar (`r = f(θ)`):** Adaptive high-density sampling (up to 4,800 samples) for custom `θ` ranges like `[0, 12π]` Butterfly Curves & Spirals.
- **Parametric (`x(t), y(t)`):** Configurable `[tMin, tMax]` bounds with start/end markers and equal-aspect framing.
- **`loadPresetGraph(preset, options)` & `buildCurveSvgData(preset)`:** Programmatic one-call preset loading (mode, viewport, curves, integral shading, roots) and pure SVG sparkline generation.
- **Interactive Viewport & Live Calculus Overlays:** Cursor-centered mouse-wheel zoom, click-drag pan, smart discontinuity detection, hover crosshair with live `f′(x)` tangent line, **Find Roots**, **Composite Simpson Definite Integral shading**, and **Export PNG**.

### 4. Six Engineering Workbench Modules (`engineering.js`)
1. **Scientific & Graph** — Side-by-side calculator + live 2D grapher on desktop, cleanly tabbed on mobile.
2. **Famous Graphs (`27`)** — Searchable 27-curve gallery with live mini-SVG previews, interactive inspector, mathematical insights, and Grapher handoff.
3. **Matrix & Linear Systems (`Ax = b`)** — `2×2` and `3×3` `A + B`, `A − B`, `A × B`, `det(A)`, `Aᵀ`, `A⁻¹`, and Gaussian elimination solver with step-by-step trace.
4. **Complex Numbers & AC Phasors** — Synced Rectangular (`a + bi`) and Polar (`r ∠ θ°`) arithmetic, conjugate, magnitude/phase, **Parallel Impedance (`Z₁ || Z₂`)**, and live Argand phasor canvas.
5. **Equation Solver, Calculus & Engineering Units** — Quadratic & Cubic solvers (real + complex roots), numerical `d/dx`, `∫[a, b]`, root finder, and 10-category Engineering Unit Converter.
6. **Programmer (Base-N & 32-Bit Bitwise ALU)** — Instant `HEX / DEC / OCT / BIN` sync, clickable 32-bit binary register grid, and 32-bit bitwise operations.

### 5. Agentic Plug-and-Play Endpoints (`llms.txt` & `catalog.json`)
AI coding agents and external apps can consume the live catalog and zero-build JS modules directly via GitHub Pages:
- **LLM Index:** https://eabhisoft.github.io/scientificCalculator/llms.txt
- **Structured JSON Catalog (27 curves):** https://eabhisoft.github.io/scientificCalculator/catalog.json

## Project Structure

```text
scientificCalculator/
├── index.html                  # Zero-build entry point for GitHub Pages
├── styles.css                  # Material Design 3 + Glassmorphism Dark/Light styles
├── evaluator.js                # Safe recursive-descent parser & AST compiler
├── engineering.js              # Calculus, matrices, complex/phasors, solvers, units, Base-N
├── grapher.js                  # HiDPI HTML5 Canvas 2D Graph Plotter, preset loader & SVG builder
├── famous-graphs.js            # 27 Iconic Famous Graphs dataset & search/filter helpers
├── script.js                   # Workbench state, UI bindings, keyboard shortcuts, persistence
├── catalog.json                # Machine-readable JSON catalog of all 27 Famous Graphs
├── llms.txt                    # AI agent plug-and-play index & usage reference
├── tests/
│   └── evaluator.test.mjs      # Unit tests covering evaluator, engineering, grapher & all 27 curves
├── LICENSE                     # eAbhiSoft Public License v1.0 (EASL-1.0)
└── README.md
```

## Running Locally & Testing

Serve directly with any static file server (zero build step required):

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

Run the automated test suite (Node.js 18+ or macOS JavaScriptCore):

```bash
node --test
```

## License & Copyright

[![License: eAbhiSoft EASL-1.0](https://img.shields.io/badge/License-eAbhiSoft_EASL--1.0-6366f1?style=flat-square)](https://eabhisoft.github.io/eAbhiSoft/license.html)

**Copyright © 2018–2026 [eAbhiSoft](https://eabhisoft.github.io/eAbhiSoft/) — Founded by [Abhinav Jha (`aBITnav`)](https://github.com/aBITnav)**

This project is an official artifact under the **eAbhiSoft** umbrella, licensed under the **[eAbhiSoft Public License v1.0 (`EASL-1.0`)](LICENSE)** (`LicenseRef-EASL-1.0`) — see [COPYRIGHT.md](COPYRIGHT.md), [NOTICE](NOTICE), and the [Interactive License Portal](https://eabhisoft.github.io/eAbhiSoft/license.html).
