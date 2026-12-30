# Folio Press

Folio Press is a browser-based certificate maker built with pure HTML, CSS custom properties, and vanilla JavaScript—no React, TypeScript, or Next.js.

## What It Does

- **Six Ready-Made Templates**: Choose from Classic, Modern, and Formal certificate designs (`Academic Honor`, `Modern Executive`, `Editorial Laurel`, `Midnight Gala`, `Atelier Minimal`, and `Artisan Guild`) arranged in a scannable gallery with category filters.
- **Direct & Sidebar Editing**: Click any text directly on the live certificate to edit it in place, or use the structured Content panel for the issuer, title, lead-in, recipient, achievement statement, date, certificate ID, and up to two signatories.
- **Design & Typography Controls**: Customize paper size (US Letter or A4), orientation (Landscape or Portrait, including a quick Flip Orientation toggle in the toolbar), curated color palettes or custom hex colors, font pairings, text sizing, letter spacing, border styles, border thickness, and paper finishes.
- **Logos, Signatures & Seals**: Upload a custom organization logo and signature images, or toggle built-in script signatures and vector seal emblems (`Laurel Wreath`, `Starburst Medallion`, `Minimal Monogram`, or `Ribbon Seal`).
- **Autosave, Drafts & Undo/Redo**: Edits save automatically in your browser, with undo/redo history (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`), named local drafts, and JSON settings import/export.
- **Print-Ready Exports**: Download a 300 DPI PDF sized to exact US Letter or A4 print dimensions, export a 300 DPI PNG, or use native browser printing for vector PDF output.

## File Organization

```
/index.html              Main HTML layout (header, inspector sidebar, live stage, export & guide dialogs)
/css/
  tokens.css             Design tokens and CSS custom properties for the studio UI
  layout.css             App shell, toolbar, modals, toasts, and responsive rules
  editor.css             Form controls, 2-column template picker, swatches, sliders, and draft list
  certificate.css        Base certificate geometry, typography slots, borders, textures, and seals
  templates.css          Visual definitions for all 6 pure-CSS certificate templates
  print.css              @page and @media print rules for borderless vector PDF printing
/js/
  templates.js           Template catalog, color palettes, paper sizes, and SVG ornament/seal builders
  state.js               Application state, undo/redo history, and localStorage autosave/drafts
  renderer.js            Live DOM rendering, CSS variable binding, thumbnails, and stage scaling
  pdf-export.js          300 DPI Canvas renderer, dependency-free PDF-1.4 writer, PNG export, and print trigger
  app.js                 Event handlers, inline editing, file uploads, shortcuts, and modals
```

## Customizing Templates

- Add or adjust template defaults, palettes, and paper dimensions in `js/templates.js`.
- Add matching visual rules under `.cert-sheet.tpl-<id>` in `css/templates.css`.
- Tweak the studio interface palette, spacing, or sidebar width in `css/tokens.css`.
