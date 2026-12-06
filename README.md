# Pooneh Ghazvini — Next.js Portfolio

The App Router serves the original portfolio markup. The original animation and interaction code runs after hydration, and all artwork and fonts are local.

## Run

Requires Node.js 20.9 or newer.

```sh
npm ci
npm run dev
```

Open http://localhost:3000/. For production, use `npm run build` and `npm start`. The first install needs access to the npm registry. A running installation serves the portfolio without relying on the old hosted site.

| What to edit | Where |
| --- | --- |
| Next.js layout and page | `app/layout.jsx`, `app/page.jsx` |
| Existing markup and inline SVG icons | `content/portfolio.html` |
| CSS and motion styles | `public/styles.css` |
| Filters, scroll, animation, and dialogs | `public/portfolio.js` |
| Project, experience, and case study copy | `public/data/` |
| Project art, portrait, case studies, and WOFF2 fonts | `public/assets/` |
