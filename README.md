# Scientific Calculator

A sleek, zero-build web-based Scientific Calculator built with vanilla HTML, CSS, and JavaScript — powered by a safe, custom recursive-descent mathematical expression evaluator (no `eval()`).

**Live Demo (GitHub Pages):** https://abitnav.github.io/scientificCalculator/  
*(Once GitHub Pages is enabled for the `master` branch root in repository Settings → Pages, `index.html` is served automatically.)*

## Features

- **Safe Expression Evaluator (`evaluator.js`)**
  - Custom tokenizer and recursive-descent parser — zero `eval()` or dynamic code execution.
  - Supports `+`, `−`, `×`, `÷`, parentheses, right-associative powers (`^`, `**`), implicit multiplication (`2π`, `2(3+4)`, `2sin(30)`), postfix percentage (`50%`), binary modulo (`10 % 3`, `10 mod 3`), and factorial (`5!`).
  - Scientific functions: `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `log` (base 10), `ln` (natural log), `sqrt` / `√`, `cbrt`, `abs`, `exp`, `fact`, `rand`, plus constants `π`, `e`, and `Ans`.
- **DEG / RAD Angle Toggle** — Instant switching between degrees and radians with exact handling of special angles (`sin(180°)`, `cos(90°)`, `tan(45°)`, undefined `tan(90°)`).
- **Live Result Preview** — Real-time preview of valid expressions as you type, with clear inline error messages on evaluation.
- **Calculation History Panel** — Stores recent calculations locally in `localStorage`; click any entry to reload the expression and its angle mode.
- **Dark / Light Theme Toggle** — Responsive modern interface that respects system preference and persists your theme selection.
- **Full Keyboard Support** — Operate the calculator entirely from your keyboard with visual key-press feedback.

## Keyboard Shortcuts

| Key(s) | Action |
| --- | --- |
| `0` – `9`, `.` | Enter digits and decimal point |
| `+`, `-`, `*`, `/`, `^`, `%`, `!` | Insert operators and factorial |
| `(`, `)` | Insert parentheses |
| `a` – `z` | Type functions & constants directly (`sin(30)`, `log(100)`, `pi`, `e`) |
| `Enter` or `=` | Evaluate expression |
| `Backspace` | Delete last character or function token |
| `Escape` or `Delete` | Clear display (`AC`) |

## Project Structure

```text
scientificCalculator/
├── index.html                  # Lowercase entry point for GitHub Pages
├── styles.css                  # Responsive Dark / Light themed styles
├── evaluator.js                # Safe recursive-descent math expression evaluator
├── script.js                   # UI state, keyboard shortcuts, history, theme logic
├── tests/
│   └── evaluator.test.mjs      # Unit tests using Node's built-in node:test runner
├── LICENSE                     # MIT License
└── README.md
```

## Running Locally & Testing

Because the app is completely zero-build, you can open `index.html` directly in your browser or serve the directory with any static HTTP server:

```bash
python3 -m http.server 8000
# Open http://localhost:8000
```

Run the built-in Node.js unit test suite (Node 18+):

```bash
node --test
```

## License

MIT © 2026 Abhinav Jha — see [LICENSE](LICENSE).
