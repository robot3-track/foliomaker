/* ==========================================================================
   FOLIO PRESS — DOM RENDERER
   Applies state cleanly to the live HTML certificate via CSS custom properties.
   ========================================================================== */

import {
  buildCornersMarkup,
  buildSealSvg,
  getPaperConfig,
  TEMPLATES,
} from './templates.js';
import { isDarkColor, mixHex } from './state.js';

const TEXT_FIELDS = [
  'organization',
  'title',
  'subtitle',
  'recipient',
  'description',
  'date',
  'certId',
  'sig1Name',
  'sig1Title',
  'sig2Name',
  'sig2Title',
];

/**
 * Applies CSS variables, data attributes, images, and text content
 * to any certificate sheet element.
 */
export function applyStateToSheet(sheetEl, state, { skipFocusedEditable = false } = {}) {
  const paper = getPaperConfig(state.paper, state.orientation);
  const dark = isDarkColor(state.bgColor);
  const accentSoft = mixHex(state.accentColor, state.bgColor, dark ? 0.55 : 0.78);

  // Swap template class cleanly
  for (const tpl of TEMPLATES) {
    sheetEl.classList.remove(`tpl-${tpl.id}`);
  }
  sheetEl.classList.add(`tpl-${state.templateId}`);
  sheetEl.classList.toggle('is-portrait', paper.isPortrait);

  // Set CSS custom properties driving the design
  sheetEl.style.setProperty('--cert-width', `${paper.pxW}px`);
  sheetEl.style.setProperty('--cert-height', `${paper.pxH}px`);
  sheetEl.style.setProperty('--cert-bg', state.bgColor);
  sheetEl.style.setProperty('--cert-ink', state.inkColor);
  sheetEl.style.setProperty('--cert-accent', state.accentColor);
  sheetEl.style.setProperty('--cert-accent-soft', accentSoft);
  sheetEl.style.setProperty('--cert-muted', state.mutedColor);
  sheetEl.style.setProperty('--cert-font-title', state.fontTitle);
  sheetEl.style.setProperty('--cert-font-name', state.fontName);
  sheetEl.style.setProperty('--cert-font-body', state.fontBody);
  sheetEl.style.setProperty('--cert-title-size', `${state.titleSize}px`);
  sheetEl.style.setProperty('--cert-name-size', `${state.nameSize}px`);
  sheetEl.style.setProperty('--cert-body-size', `${state.bodySize}px`);
  sheetEl.style.setProperty('--cert-title-tracking', `${state.titleTracking}em`);
  sheetEl.style.setProperty('--cert-border-width', `${state.borderWidth}px`);

  // Set state attributes consumed by CSS rules
  sheetEl.dataset.border = state.borderStyle;
  sheetEl.dataset.texture = state.texture;
  sheetEl.dataset.dark = String(dark);
  sheetEl.dataset.showCorners = String(Boolean(state.showCorners));
  sheetEl.dataset.showDivider = String(Boolean(state.showDivider));
  sheetEl.dataset.showSeal = String(Boolean(state.showSeal && state.sealStyle !== 'none'));
  sheetEl.dataset.showMeta = String(Boolean(state.showMeta));

  // Corner flourishes
  const cornersEl = sheetEl.querySelector('.cert-corners');
  if (cornersEl && !cornersEl.dataset.ready) {
    cornersEl.innerHTML = buildCornersMarkup();
    cornersEl.dataset.ready = 'true';
  }

  // Logo image
  const logoSlot = sheetEl.querySelector('.cert-logo-slot');
  const logoImg = sheetEl.querySelector('.cert-logo-img');
  if (logoSlot && logoImg) {
    if (state.logoDataUrl) {
      logoImg.src = state.logoDataUrl;
      logoSlot.hidden = false;
    } else {
      logoImg.removeAttribute('src');
      logoSlot.hidden = true;
    }
  }

  // Editable text nodes (preserve active caret during direct inline editing)
  const activeEl = document.activeElement;
  for (const field of TEXT_FIELDS) {
    const el = sheetEl.querySelector(`[data-edit="${field}"]`);
    if (!el) continue;
    if (skipFocusedEditable && el === activeEl) continue;
    const nextVal = state[field] ?? '';
    if (el.textContent !== nextVal) {
      el.textContent = nextVal;
    }
  }

  // Signature 1 visual
  const sig1Visual = sheetEl.querySelector('#cert-sig1-visual, .js-sig1-visual');
  if (sig1Visual) {
    renderSignatureVisual(sig1Visual, state.sig1DataUrl, state.sig1Name, state.showScriptSig);
  }

  // Signature 2 block & visual
  const sig2Block = sheetEl.querySelector('#cert-sig2-block, .js-sig2-block');
  const sig2Visual = sheetEl.querySelector('#cert-sig2-visual, .js-sig2-visual');
  if (sig2Block) {
    sig2Block.style.visibility = state.showSig2 ? 'visible' : 'hidden';
  }
  if (sig2Visual) {
    renderSignatureVisual(sig2Visual, state.sig2DataUrl, state.sig2Name, state.showScriptSig);
  }

  // Seal SVG
  const sealEl = sheetEl.querySelector('.cert-center-seal');
  if (sealEl) {
    sealEl.innerHTML = buildSealSvg(
      state.sealStyle,
      state.sealText,
      state.accentColor,
      state.bgColor,
      state.inkColor
    );
  }
}

function renderSignatureVisual(container, dataUrl, nameText, showScript) {
  if (dataUrl) {
    container.innerHTML = '';
    const img = document.createElement('img');
    img.className = 'cert-sig-img';
    img.src = dataUrl;
    img.alt = `${nameText || 'Signatory'} signature`;
    container.appendChild(img);
    return;
  }
  if (showScript && nameText) {
    container.innerHTML = '';
    const span = document.createElement('span');
    span.className = 'cert-sig-script';
    span.textContent = nameText;
    container.appendChild(span);
    return;
  }
  container.innerHTML = '';
}

/**
 * Updates the live stage scaling so the full certificate sheet stays framed
 * cleanly inside the viewport at any screen width or user zoom level.
 */
export function updateStageScale(state, zoomMode, manualZoom) {
  const viewport = document.getElementById('stage-viewport');
  const scaleBox = document.getElementById('stage-scale-box');
  const scaleInner = document.getElementById('stage-scale-inner');
  const zoomReadout = document.getElementById('zoom-readout');
  const dimsMeta = document.getElementById('stage-dims-meta');

  if (!viewport || !scaleBox || !scaleInner) return 1;

  const paper = getPaperConfig(state.paper, state.orientation);
  const availW = Math.max(240, viewport.clientWidth - 56);
  const availH = Math.max(200, viewport.clientHeight - 56);
  const fitScale = Math.min(availW / paper.pxW, availH / paper.pxH, 1.15);
  const scale = zoomMode === 'fit' ? fitScale : manualZoom;

  scaleBox.style.width = `${Math.round(paper.pxW * scale)}px`;
  scaleBox.style.height = `${Math.round(paper.pxH * scale)}px`;
  scaleInner.style.width = `${paper.pxW}px`;
  scaleInner.style.height = `${paper.pxH}px`;
  scaleInner.style.transform = `scale(${scale})`;

  if (zoomReadout) {
    zoomReadout.textContent = `${Math.round(scale * 100)}%`;
  }
  if (dimsMeta) {
    const orientLabel = paper.isPortrait ? 'Portrait' : 'Landscape';
    dimsMeta.innerHTML = `${paper.label} <span class="sep">·</span> ${paper.dimText} <span class="sep">·</span> ${orientLabel}`;
  }

  return scale;
}

/**
 * Builds crisp live HTML/CSS thumbnails for the template gallery.
 */
export function renderTemplateGallery(containerEl, activeTemplateId, filterCategory, onSelect) {
  const filtered =
    filterCategory === 'all'
      ? TEMPLATES
      : TEMPLATES.filter((t) => t.category === filterCategory);

  containerEl.innerHTML = '';

  for (const tpl of filtered) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `template-card${tpl.id === activeTemplateId ? ' is-selected' : ''}`;
    card.dataset.templateId = tpl.id;
    card.setAttribute('aria-pressed', String(tpl.id === activeTemplateId));

    const thumb = document.createElement('div');
    thumb.className = 'template-thumb';

    const inner = document.createElement('div');
    inner.className = 'template-thumb-inner';

    const miniSheet = document.createElement('div');
    miniSheet.className = `cert-sheet tpl-${tpl.id}`;
    miniSheet.innerHTML = `
      <div class="cert-frame-outer">
        <div class="cert-corners"></div>
        <div class="cert-frame-inner">
          <div class="cert-header-band">
            <p class="cert-org" data-edit="organization"></p>
            <div class="cert-title-block">
              <div class="cert-title" data-edit="title"></div>
              <div class="cert-divider">
                <span class="cert-divider-line"></span>
                <span class="cert-divider-mark"></span>
                <span class="cert-divider-line"></span>
              </div>
            </div>
          </div>
          <div class="cert-body-band">
            <p class="cert-subtitle" data-edit="subtitle"></p>
            <p class="cert-recipient" data-edit="recipient"></p>
            <p class="cert-description" data-edit="description"></p>
          </div>
          <div class="cert-footer-band">
            <div class="cert-sig-block">
              <div class="cert-sig-visual js-sig1-visual"></div>
              <div class="cert-sig-line"></div>
              <p class="cert-sig-name" data-edit="sig1Name"></p>
              <p class="cert-sig-title" data-edit="sig1Title"></p>
            </div>
            <div class="cert-center-seal"></div>
            <div class="cert-sig-block js-sig2-block">
              <div class="cert-sig-visual js-sig2-visual"></div>
              <div class="cert-sig-line"></div>
              <p class="cert-sig-name" data-edit="sig2Name"></p>
              <p class="cert-sig-title" data-edit="sig2Title"></p>
            </div>
          </div>
          <div class="cert-meta-strip">
            <span>Issued <span data-edit="date"></span></span>
            <span class="cert-meta-sep">·</span>
            <span>ID <span data-edit="certId"></span></span>
          </div>
        </div>
      </div>
    `;

    applyStateToSheet(miniSheet, {
      templateId: tpl.id,
      paper: 'letter',
      orientation: 'landscape',
      organization: 'Hawthorne Institute',
      title: 'Certificate of Honor',
      subtitle: 'Proudly presented to',
      recipient: 'Claire Harrison',
      description: 'In recognition of outstanding achievement and dedication.',
      date: 'Dec 29, 2026',
      certId: 'FP-2026',
      sig1Name: 'A. Bennett',
      sig1Title: 'Director',
      sig2Name: 'M. Lin',
      sig2Title: 'Chair',
      sealText: 'HONOR',
      logoDataUrl: '',
      sig1DataUrl: '',
      sig2DataUrl: '',
      ...tpl.defaults,
    });

    // Scale 1056px wide certificate sheet smoothly into thumbnail container
    inner.appendChild(miniSheet);
    thumb.appendChild(inner);

    const meta = document.createElement('div');
    meta.className = 'template-card-meta';
    meta.innerHTML = `
      <span class="template-card-name">${tpl.name}</span>
      <span class="template-card-cat">${tpl.categoryLabel}</span>
    `;

    card.appendChild(thumb);
    card.appendChild(meta);
    card.addEventListener('click', () => onSelect(tpl.id));
    containerEl.appendChild(card);
  }

  fitThumbnails(containerEl);
}

/**
 * Scales every rendered template card thumbnail cleanly to its container width.
 */
export function fitThumbnails(containerEl) {
  const thumbs = containerEl.querySelectorAll('.template-thumb');
  for (const thumb of thumbs) {
    const inner = thumb.querySelector('.template-thumb-inner');
    if (!inner) continue;
    const width = thumb.clientWidth || 290;
    const scale = width / 1056;
    inner.style.transform = `scale(${scale})`;
  }
}

/**
 * Renders a scaled live clone inside the Export PDF preview modal.
 */
export function renderExportPreview(mountEl, state) {
  const paper = getPaperConfig(state.paper, state.orientation);
  const maxW = 460;
  const maxH = 220;
  const scale = Math.min(maxW / paper.pxW, maxH / paper.pxH);

  mountEl.innerHTML = '';
  mountEl.style.width = `${Math.round(paper.pxW * scale)}px`;
  mountEl.style.height = `${Math.round(paper.pxH * scale)}px`;

  const source = document.getElementById('certificate-sheet');
  if (!source) return;

  const clone = source.cloneNode(true);
  clone.removeAttribute('id');
  clone.style.transformOrigin = 'top left';
  clone.style.transform = `scale(${scale})`;
  clone.style.boxShadow = 'none';
  clone.querySelectorAll('[contenteditable]').forEach((n) => n.removeAttribute('contenteditable'));

  // Remove duplicate IDs inside the preview clone
  clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));

  mountEl.appendChild(clone);
}
