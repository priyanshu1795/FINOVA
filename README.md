# FINOVA — Smart Finance Tracker

A modern, fully responsive personal finance management web application built with HTML, CSS, and JavaScript.

## Features

- **Dashboard** — Live balance, income, expense, and savings stats with animated counters
- **Add Transaction** — Income/expense toggle, categories, date, notes
- **Analytics** — Pie chart (category breakdown), Bar chart (monthly spending), Line chart (savings growth)
- **Budget Planner** — Set total & per-category budgets with progress bars and warnings
- **Transaction History** — Search, filter by type/category, edit & delete
- **Savings Goals** — Create and track financial goals with progress indicators
- **Finance Tips** — 9 curated smart money management tips
- **Dark/Light Mode** — Toggle with persistent preference
- **Export PDF** — Download full transaction report
- **Currency Selector** — INR, USD, EUR, GBP, JPY
- **Local Storage** — All data persists across sessions
- **Responsive** — Mobile-first, works on all screen sizes

## Tech Stack

- HTML5 (semantic structure)
- CSS3 (glassmorphism, CSS variables, animations, grid/flexbox)
- Vanilla JavaScript (ES6+)
- Chart.js 4.4 (charts)
- jsPDF 2.5 (PDF export)
- Google Fonts: Syne + DM Sans

## Folder Structure

```
finova/
├── index.html          # Main HTML
├── style.css           # All styles (dark/light theme)
├── script.js           # Core app logic
├── charts/
│   └── chart-config.js # Chart.js configurations
└── README.md
```

## Getting Started

1. Open `index.html` in any modern browser
2. No build step or server required — runs entirely in the browser
3. All data is saved to localStorage automatically

## Color Theme

- Dark Navy `#060b1a` background
- Blue Gradient `#4f8ef7 → #8b5cf6` primary
- Cyan `#22d3ee` highlights
- Green `#10b981` income
- Rose `#f43f5e` expenses

---
Built with ❤️ for FINOVA
