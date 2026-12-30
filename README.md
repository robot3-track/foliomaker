# Folio Press — Certificate Maker

A print-ready certificate maker built with pure HTML, CSS custom properties, and vanilla JavaScript. No React, no TypeScript, and no Next.js.

## Project Structure

```
/index.html              Main HTML shell (studio header, inspector sidebar, live canvas, export dialog)
/vercel.json             Static Vercel deployment config (zero build step)
/css/
  tokens.css             Design tokens and CSS custom properties
  layout.css             App shell, header, stage, modals, and responsive layout
  editor.css             Form controls, template gallery cards, color pickers, sliders
  certificate.css        Base certificate sheet geometry, slots, seals, signatures
  templates.css          All 6 certificate templates styled strictly with CSS properties
  print.css              @page and @media print rules for crisp vector PDF printing
/js/
  templates.js           Template definitions, color palettes, and font pairings
  state.js               State management, undo/redo stack, and localStorage autosave
  renderer.js            DOM rendering & CSS variable binding for live preview
  pdf-export.js          300 DPI Canvas renderer + pure-JS PDF-1.4 file exporter & PNG download
  app.js                 UI events, inline editing, keyboard shortcuts, uploads, saved drafts
```

## Editing & Customizing

- **Add a new template**: Add an entry in `js/templates.js` and its matching `.cert-template--your-id` CSS block in `css/templates.css`.
- **Change studio theme colors or spacing**: Edit the CSS custom properties in `css/tokens.css`.
- **Adjust print margins or paper defaults**: Edit `css/print.css` and `PAPER_SIZES` in `js/templates.js`.

## Deploying to Vercel

This project is pre-configured as a pure static HTML site via `vercel.json`.

1. Push this folder to a Git repository (GitHub, GitLab, or Bitbucket).
2. Import the repository in Vercel.
3. Vercel automatically detects `vercel.json` (`outputDirectory: "."`, no build command required) and deploys instantly.

Alternatively, deploy directly from the terminal:

```bash
npx vercel --prod
```
