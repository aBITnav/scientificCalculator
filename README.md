# SciCalc Studio — Engineering Scientific Calculator & 2D Graph Plotter

A zero-build, zero-dependency **Engineering Scientific Calculator & Interactive 2D Graph Plotter** built with vanilla HTML5, CSS3, and ES6 JavaScript — featuring a custom recursive-descent math parser & AST compiler (zero `eval()` / `new Function()`), Material Design 3 + Glassmorphism UI with Dark Mode (default) & Light Mode, and 5 dedicated engineering workbench modules.

**Live Demo (GitHub Pages):** https://abitnav.github.io/scientificCalculator/

## Highlights

### 1. Safe Mathematical & Engineering Engine (`evaluator.js`)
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

### 2. Interactive HiDPI 2D Graph Plotter (`grapher.js`)
- **Cartesian (`y = f(x)`):** Plot up to **4 simultaneous functions** (`f₁`..`f₄`) with color-coded curves, visibility toggles, and engineering presets (Damped Sine, Cubic + Derivative, Gaussian Bell, Sinc, Asymptotes).
- **Polar (`r = f(θ)`):** Plots polar roses, cardioids, spirals, and butterfly curves with radial rings & angular spokes.
- **Parametric (`x(t), y(t)`):** Plots Lissajous figures, hypotrochoids, and damped orbits with start/end markers.
- **Interactive Viewport:** Cursor-centered mouse-wheel zoom, click-drag pan, Zoom In / Out / Reset, grid toggle, smart discontinuity detection (cleanly handles `tan(x)` and `1/x`), and **Export PNG**.
- **Live Calculus Analysis on Canvas:**
  - Hover crosshair with live `(x, f(x))`, numerical derivative **`f′(x)`**, and tangent line segment.
  - **Find Roots** on the visible viewport with glowing coordinate markers directly on the canvas.
  - **Definite Integral `∫[a, b] f(x) dx`** (Composite Simpson's rule) with **translucent area shading** directly on the canvas.

### 3. Five Engineering Workbench Modules (`engineering.js`)
1. **Scientific & Graph** — Side-by-side calculator + live 2D grapher on desktop, cleanly tabbed on mobile.
2. **Matrix & Linear Systems (`Ax = b`)** — `2×2` and `3×3` `A + B`, `A − B`, `A × B`, `det(A)`, `Aᵀ`, `A⁻¹`, and Gaussian elimination solver with step-by-step row-operation trace.
3. **Complex Numbers & AC Phasors** — Synced Rectangular (`a + bi`) and Polar (`r ∠ θ°`) arithmetic, conjugate, magnitude/phase, **Parallel Impedance (`Z₁ || Z₂`)**, and live Argand phasor vector canvas.
4. **Equation Solver, Calculus & Engineering Units** — Quadratic & Cubic solvers (real + complex roots), numerical `d/dx`, `∫[a, b]`, root finder, and 10-category Engineering Unit Converter (Length, Mass, Temperature, Pressure, Energy, Power, Frequency, Data/Bytes, Speed, Angle).
5. **Programmer (Base-N & 32-Bit Bitwise ALU)** — Instant `HEX / DEC / OCT / BIN` sync, interactive clickable 32-bit binary register grid, and 32-bit bitwise operations (`AND`, `OR`, `XOR`, `NOT`, `NAND`, `NOR`, `<<`, `>>`, `>>>`).

## Project Structure

```text
scientificCalculator/
├── index.html                  # Zero-build entry point for GitHub Pages
├── styles.css                  # Material Design 3 + Glassmorphism Dark/Light styles
├── evaluator.js                # Safe recursive-descent parser & AST compiler
├── engineering.js              # Calculus, matrices, complex/phasors, solvers, units, Base-N
├── grapher.js                  # HiDPI HTML5 Canvas 2D Graph Plotter & Phasor renderer
├── script.js                   # Workbench state, UI bindings, keyboard shortcuts, persistence
├── tests/
│   └── evaluator.test.mjs      # Comprehensive unit tests (Node.js node:test & JSC compatible)
├── LICENSE                     # MIT License
└── README.md
```

## Running Locally & Testing

Serve directly with any static file server (zero build step required):

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

Run the automated test suite (Node.js 18+):

```bash
node --test
```

## License

MIT © 2026 Abhinav Jha — see [LICENSE](LICENSE).
