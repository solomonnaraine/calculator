# Modern Scientific Web Calculator

A responsive, state-based web calculator built with vanilla HTML, CSS, and JavaScript. It delivers a polished dark-mode experience with standard arithmetic, toggleable scientific functions, full keyboard support, and persistent calculation history — all without relying on `eval()`.

---

## Features

- **State-Based Math Engine** — Calculations are handled through a clean state machine (`currentInput`, `previousInput`, `activeOperator`) instead of unsafe `eval()`, with support for chaining, decimal protection, and graceful error handling.

- **Complete Physical Keyboard Support** — Every button maps to a keyboard shortcut. Pressing a key flashes the matching on-screen button with a `.pressed` animation, mirroring a real mouse click.

- **Toggleable Scientific Mode** — Expand the **fx** panel to access advanced functions: square root, exponents, percentage, sign toggle, π, and trigonometry (degrees), plus logarithms (`log`, `ln`).

- **Scrollable Calculation History Panel** — Completed expressions are logged in a slide-out sidebar. Each entry shows the formula and result; click any item to restore its answer to the display and start a new calculation from that number.

- **LocalStorage Persistence** — History survives browser refreshes. Data is saved automatically after each calculation and cleared when you hit **Clear History**.

---

## Tech Stack

| Layer       | Technology                                      |
| ----------- | ----------------------------------------------- |
| Structure   | HTML5                                           |
| Styling     | CSS3 — CSS Grid, Flexbox, custom properties     |
| Logic       | Modern JavaScript (ES6+) — modules-free, vanilla |

No frameworks, no build step — open `index.html` in any modern browser and you're ready to go.

---

## Getting Started

```bash
# Clone or download the project, then open index.html
# Or serve locally with any static file server:

npx serve .
```

---

## Project Structure

```
├── index.html   # Calculator layout, keypad, and history panel
├── styles.css   # Dark theme, animations, responsive layout
├── script.js    # State machine, keyboard handling, history & storage
└── README.md
```

---

## Development Note

This project was built efficiently using **AI-assisted pair programming via [Cursor](https://cursor.com)** — combining human design direction with AI for rapid, iterative implementation across HTML structure, CSS polish, and JavaScript logic.

---

## License

Free to use, modify, and learn from. Enjoy calculating!

🚀 **[Launch Live App on GitHub Pages](https://solomonnaraine.github.io/calculator/)**