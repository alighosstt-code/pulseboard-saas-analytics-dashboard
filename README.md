# Pulseboard — SaaS Analytics Dashboard

A large, multi-view SaaS analytics dashboard built as an honest **portfolio sample** by
Alireza Torabi. Pulseboard is a fictional product: every company, person, and metric in the
app is invented demo data, and the project is not client work.

![Pulseboard cover](docs/cover.svg)

## What it demonstrates

- **Six product views** with shared navigation: Overview, Revenue, Customers, Products,
  Reports, and Team & Settings.
- **Live filtering** — date-range (7D / 30D / 90D / 12M) and customer-segment filters update
  KPIs, charts, tables, and report previews from one coherent fictional dataset.
- **Global search** (Ctrl/⌘ K) across accounts and products, with drill-down into an
  account detail drawer.
- **Interactive charts** built as lightweight custom SVG: revenue area chart with hover and
  keyboard-focus tooltips, conversion bars, acquisition donut, and KPI sparklines.
- **Data tables** with search, plan/status filters, sortable columns, pagination, empty
  states, and per-account health indicators.
- **Reports** — metric picker, live preview, CSV/JSON export, and saved views persisted in
  `localStorage`.
- **Product catalog** with category filtering and enable/disable switches.
- **Team & settings** — invite form with validation, role selection, preference switches.
- **Notifications** popover with unread state, toast feedback, loading skeletons, and a
  dark/light theme toggle persisted across visits.
- **Accessibility** — skip link, labelled controls, `aria-sort`, focus-visible states,
  keyboard-operable chart points, dialog semantics for the drawer, reduced-motion support,
  and responsive layouts from mobile to wide desktop.

## Tech stack

- Next.js 16 (App Router)
- React 19
- TypeScript (strict)
- Hand-written CSS design system with theme tokens (no UI framework)
- Custom SVG charts (no chart library)
- Node's built-in test runner for data-layer unit tests

## Project structure

```
app/            Routes, layout, and the global design system (globals.css)
components/     Dashboard shell, views, charts, data table, icons
lib/            Types, fictional dataset, analytics/filter logic, formatters
tests/          Unit tests for the data/filter logic
docs/           Repository cover artwork
```

## Run locally

```bash
npm install
npm run dev
```

Then open <http://localhost:3000>.

## Verify

```bash
npm test          # unit tests for filtering, sorting, pagination, CSV export
npm run typecheck # TypeScript strict check
npm run build     # production build
```

## LinkedIn listing

**Title**

SaaS Analytics Dashboard — Next.js & TypeScript Portfolio Sample

**Description**

A multi-view SaaS analytics dashboard built with Next.js, React, and TypeScript. It includes
Overview, Revenue, Customers, Products, Reports, and Team views; date-range and segment
filters that update KPIs and charts; global search; an account drill-down drawer;
sortable, filterable, paginated tables; custom SVG charts with tooltips; CSV/JSON report
export; saved views; notifications; and dark/light themes — all in a responsive,
accessible interface.

This is a portfolio sample created to demonstrate front-end engineering. Pulseboard is a
fictional product, and all companies, people, and metrics shown are invented demo data.


## Continuous integration

GitHub Actions runs the test suite, TypeScript check, and production build on every push and pull request targeting `main`.

## Author

Built by [Alireza Torabi](https://www.linkedin.com/in/alireza-torabi-dev) as a portfolio project. The brand, products, people, and data are fictional.
