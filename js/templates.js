/* ==========================================================================
   FOLIO PRESS — TEMPLATES, PALETTES & SHARED VECTOR ASSETS
   Edit this file to customize default text, add templates, or tweak colors.
   ========================================================================== */

export const PAPER_SIZES = {
  letter: {
    id: 'letter',
    label: 'US Letter',
    cssSize: 'letter',
    widthIn: 11,
    heightIn: 8.5,
    dimTextLandscape: '11 × 8.5 in',
    dimTextPortrait: '8.5 × 11 in',
    // Logical preview dimensions at 96 DPI
    pxW: 1056,
    pxH: 816,
    // PDF points (72 pt per inch)
    ptW: 792,
    ptH: 612,
  },
  a4: {
    id: 'a4',
    label: 'A4',
    cssSize: 'A4',
    widthIn: 11.693,
    heightIn: 8.268,
    dimTextLandscape: '297 × 210 mm',
    dimTextPortrait: '210 × 297 mm',
    pxW: 1123,
    pxH: 794,
    ptW: 841.89,
    ptH: 595.28,
  },
};

export const COLOR_PALETTES = [
  {
    id: 'archival-gold',
    name: 'Archival Gold',
    bgColor: '#FBF8F1',
    inkColor: '#1F2421',
    accentColor: '#9A7B3E',
    mutedColor: '#5C5951',
  },
  {
    id: 'prussian-navy',
    name: 'Prussian Navy',
    bgColor: '#FFFFFF',
    inkColor: '#132238',
    accentColor: '#1E3A5F',
    mutedColor: '#526173',
  },
  {
    id: 'forest-ink',
    name: 'Forest Ink',
    bgColor: '#F7F8F5',
    inkColor: '#14261E',
    accentColor: '#1F513B',
    mutedColor: '#53615A',
  },
  {
    id: 'champagne-dark',
    name: 'Midnight Gold',
    bgColor: '#141923',
    inkColor: '#F4F1EA',
    accentColor: '#D4AF6A',
    mutedColor: '#B3B8C4',
  },
  {
    id: 'terracotta',
    name: 'Heritage Clay',
    bgColor: '#FAF6F0',
    inkColor: '#2B1F1B',
    accentColor: '#8F4A2B',
    mutedColor: '#665852',
  },
  {
    id: 'burgundy',
    name: 'Oxblood Press',
    bgColor: '#FCF9F6',
    inkColor: '#22171A',
    accentColor: '#6F2632',
    mutedColor: '#5F5155',
  },
];

export const DEFAULT_CONTENT = {
  organization: 'Hawthorne Institute',
  title: 'Certificate of Achievement',
  subtitle: 'This is proudly presented to',
  recipient: 'Elena Claire Harrison',
  description:
    'For demonstrating exceptional dedication, craftsmanship, and leadership in completing the Advanced Print & Design Fellowship with distinction.',
  date: 'December 29, 2026',
  certId: 'FP-2026-4821',
  sig1Name: 'Arthur Bennett',
  sig1Title: 'Program Director',
  sig2Name: 'Margaret Lin',
  sig2Title: 'Board Chair',
  sealText: 'HONOR',
  logoDataUrl: '',
  sig1DataUrl: '',
  sig2DataUrl: '',
};

/**
 * Declarative template catalog.
 * Each template pairs with `.tpl-<id>` styles in /css/templates.css.
 */
export const TEMPLATES = [
  {
    id: 'academic-honor',
    name: 'Academic Honor',
    category: 'classic',
    categoryLabel: 'Classic',
    defaults: {
      paletteId: 'archival-gold',
      bgColor: '#FBF8F1',
      inkColor: '#1F2421',
      accentColor: '#9A7B3E',
      mutedColor: '#5C5951',
      fontTitle: "'Cinzel', Georgia, serif",
      fontName: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Cormorant Garamond', Georgia, serif",
      titleSize: 38,
      nameSize: 64,
      bodySize: 18,
      titleTracking: 0.14,
      borderStyle: 'double',
      borderWidth: 2,
      texture: 'parchment',
      sealStyle: 'laurel',
      showCorners: true,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: true,
    },
  },
  {
    id: 'modern-executive',
    name: 'Modern Executive',
    category: 'modern',
    categoryLabel: 'Modern',
    defaults: {
      paletteId: 'prussian-navy',
      bgColor: '#FFFFFF',
      inkColor: '#132238',
      accentColor: '#1E3A5F',
      mutedColor: '#526173',
      fontTitle: "'Plus Jakarta Sans', sans-serif",
      fontName: "'Playfair Display', Georgia, serif",
      fontBody: "'DM Sans', sans-serif",
      titleSize: 38,
      nameSize: 56,
      bodySize: 16,
      titleTracking: -0.02,
      borderStyle: 'hairline',
      borderWidth: 1,
      texture: 'matte',
      sealStyle: 'ring',
      showCorners: false,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: true,
    },
  },
  {
    id: 'editorial-laurel',
    name: 'Editorial Laurel',
    category: 'classic',
    categoryLabel: 'Classic',
    defaults: {
      paletteId: 'burgundy',
      bgColor: '#FCF9F6',
      inkColor: '#22171A',
      accentColor: '#6F2632',
      mutedColor: '#5F5155',
      fontTitle: "'Playfair Display', Georgia, serif",
      fontName: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'Lora', Georgia, serif",
      titleSize: 44,
      nameSize: 64,
      bodySize: 17,
      titleTracking: 0.01,
      borderStyle: 'ornate',
      borderWidth: 1.5,
      texture: 'cotton',
      sealStyle: 'medallion',
      showCorners: true,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: true,
    },
  },
  {
    id: 'midnight-gala',
    name: 'Midnight Gala',
    category: 'formal',
    categoryLabel: 'Formal',
    defaults: {
      paletteId: 'champagne-dark',
      bgColor: '#141923',
      inkColor: '#F4F1EA',
      accentColor: '#D4AF6A',
      mutedColor: '#B3B8C4',
      fontTitle: "'Cinzel', Georgia, serif",
      fontName: "'Pinyon Script', cursive",
      fontBody: "'Cormorant Garamond', Georgia, serif",
      titleSize: 38,
      nameSize: 72,
      bodySize: 18,
      titleTracking: 0.16,
      borderStyle: 'double',
      borderWidth: 2,
      texture: 'cotton',
      sealStyle: 'medallion',
      showCorners: true,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: true,
    },
  },
  {
    id: 'atelier-minimal',
    name: 'Atelier Minimal',
    category: 'modern',
    categoryLabel: 'Modern',
    defaults: {
      paletteId: 'forest-ink',
      bgColor: '#F7F8F5',
      inkColor: '#14261E',
      accentColor: '#1F513B',
      mutedColor: '#53615A',
      fontTitle: "'Plus Jakarta Sans', sans-serif",
      fontName: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'DM Sans', sans-serif",
      titleSize: 36,
      nameSize: 60,
      bodySize: 16,
      titleTracking: -0.02,
      borderStyle: 'none',
      borderWidth: 1,
      texture: 'linen',
      sealStyle: 'ring',
      showCorners: false,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: false,
    },
  },
  {
    id: 'artisan-guild',
    name: 'Artisan Guild',
    category: 'formal',
    categoryLabel: 'Formal',
    defaults: {
      paletteId: 'terracotta',
      bgColor: '#FAF6F0',
      inkColor: '#2B1F1B',
      accentColor: '#8F4A2B',
      mutedColor: '#665852',
      fontTitle: "'Cinzel', Georgia, serif",
      fontName: "'Playfair Display', Georgia, serif",
      fontBody: "'Lora', Georgia, serif",
      titleSize: 36,
      nameSize: 54,
      bodySize: 17,
      titleTracking: 0.12,
      borderStyle: 'arch',
      borderWidth: 2,
      texture: 'parchment',
      sealStyle: 'wax',
      showCorners: false,
      showDivider: true,
      showSeal: true,
      showMeta: true,
      showSig2: true,
      showScriptSig: true,
    },
  },
];

export function getTemplateById(id) {
  return TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
}

export function getPaperConfig(paperId, orientation) {
  const base = PAPER_SIZES[paperId] || PAPER_SIZES.letter;
  const isPortrait = orientation === 'portrait';
  return {
    ...base,
    isPortrait,
    orientation: isPortrait ? 'portrait' : 'landscape',
    pxW: isPortrait ? base.pxH : base.pxW,
    pxH: isPortrait ? base.pxW : base.pxH,
    ptW: isPortrait ? base.ptH : base.ptW,
    ptH: isPortrait ? base.ptW : base.ptH,
    dimText: isPortrait ? base.dimTextPortrait : base.dimTextLandscape,
  };
}

/**
 * Generates crisp inline SVG markup for corner flourishes.
 */
export function buildCornersMarkup() {
  const pathSvg = `
    <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M4 58V14C4 8.477 8.477 4 14 4H58" stroke="currentColor" stroke-width="1.6"/>
      <path d="M12 46V20C12 15.582 15.582 12 20 12H46" stroke="currentColor" stroke-width="1" opacity="0.7"/>
      <rect x="4" y="4" width="8" height="8" transform="rotate(45 8 8)" fill="currentColor" opacity="0.22"/>
      <circle cx="14" cy="14" r="2.2" fill="currentColor"/>
    </svg>`;
  return `
    <div class="cert-corner cert-corner--tl">${pathSvg}</div>
    <div class="cert-corner cert-corner--tr">${pathSvg}</div>
    <div class="cert-corner cert-corner--bl">${pathSvg}</div>
    <div class="cert-corner cert-corner--br">${pathSvg}</div>
  `;
}

/**
 * Generates inline SVG emblem for the center certificate seal.
 */
export function buildSealSvg(style, label, accentColor, bgColor, inkColor) {
  if (style === 'none') return '';
  const safeLabel = (label || 'HONOR').slice(0, 12).toUpperCase();
  const safeColor = accentColor || '#9A7B3E';
  const safeBg = bgColor || '#FBF8F1';
  const safeInk = inkColor || '#1F2421';

  if (style === 'laurel') {
    return `
      <svg class="cert-seal-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="60" cy="60" r="46" stroke="${safeColor}" stroke-width="1.5" stroke-dasharray="2.5 3.5"/>
        <circle cx="60" cy="60" r="39" fill="${safeBg}" stroke="${safeColor}" stroke-width="1.4"/>
        <circle cx="60" cy="60" r="33" stroke="${safeColor}" stroke-width="0.9" opacity="0.6"/>
        <path d="M26 78C18 63 20 41 34 27M94 78C102 63 100 41 86 27" stroke="${safeColor}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M28 68L20 62M26 57L18 51M28 46L21 39M34 36L29 28M92 68L100 62M94 57L102 51M92 46L99 39M86 36L91 28" stroke="${safeColor}" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M60 40L62.6 45.4L68.5 46.2L64.2 50.3L65.2 56.2L60 53.4L54.8 56.2L55.8 50.3L51.5 46.2L57.4 45.4L60 40Z" fill="${safeColor}"/>
        <text x="60" y="73" text-anchor="middle" fill="${safeInk}" font-family="Cinzel, Georgia, serif" font-size="9.5" font-weight="700" letter-spacing="1.6">${escapeXml(safeLabel)}</text>
        <path d="M46 81H74" stroke="${safeColor}" stroke-width="1" opacity="0.7"/>
      </svg>`;
  }

  if (style === 'medallion') {
    const rays = Array.from({ length: 24 }, (_, i) => {
      const a = (i * Math.PI) / 12;
      const r1 = i % 2 === 0 ? 52 : 45;
      const x1 = (60 + Math.cos(a) * r1).toFixed(1);
      const y1 = (60 + Math.sin(a) * r1).toFixed(1);
      return `${x1},${y1}`;
    }).join(' ');
    return `
      <svg class="cert-seal-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <polygon points="${rays}" fill="${safeColor}" opacity="0.18" stroke="${safeColor}" stroke-width="1"/>
        <circle cx="60" cy="60" r="36" fill="${safeBg}" stroke="${safeColor}" stroke-width="1.8"/>
        <circle cx="60" cy="60" r="31" stroke="${safeColor}" stroke-width="0.9" stroke-dasharray="2 2"/>
        <text x="60" y="63" text-anchor="middle" fill="${safeInk}" font-family="Cinzel, Georgia, serif" font-size="9.5" font-weight="700" letter-spacing="1.4">${escapeXml(safeLabel)}</text>
        <text x="60" y="75" text-anchor="middle" fill="${safeColor}" font-family="DM Sans, sans-serif" font-size="6.5" font-weight="600" letter-spacing="1.8">CERTIFIED</text>
      </svg>`;
  }

  if (style === 'wax') {
    return `
      <svg class="cert-seal-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M46 78L36 112L49 104L55 113L59 81" fill="${safeColor}" opacity="0.88"/>
        <path d="M74 78L84 112L71 104L65 113L61 81" fill="${safeColor}" opacity="0.76"/>
        <circle cx="60" cy="52" r="34" fill="${safeColor}"/>
        <circle cx="60" cy="52" r="28" stroke="${safeBg}" stroke-width="1.2" opacity="0.75"/>
        <circle cx="60" cy="52" r="24" stroke="${safeBg}" stroke-width="0.8" stroke-dasharray="2 2" opacity="0.6"/>
        <text x="60" y="55.5" text-anchor="middle" fill="${safeBg}" font-family="Cinzel, Georgia, serif" font-size="9" font-weight="700" letter-spacing="1.3">${escapeXml(safeLabel)}</text>
      </svg>`;
  }

  // Minimal monogram ring
  return `
    <svg class="cert-seal-svg" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="60" cy="60" r="42" stroke="${safeColor}" stroke-width="1.6"/>
      <circle cx="60" cy="60" r="36" stroke="${safeColor}" stroke-width="0.8" opacity="0.65"/>
      <text x="60" y="63" text-anchor="middle" fill="${safeColor}" font-family="Plus Jakarta Sans, sans-serif" font-size="9" font-weight="700" letter-spacing="1.8">${escapeXml(safeLabel)}</text>
      <circle cx="60" cy="36" r="2" fill="${safeColor}"/>
      <circle cx="60" cy="84" r="2" fill="${safeColor}"/>
    </svg>`;
}

export function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
