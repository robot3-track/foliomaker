/* ==========================================================================
   FOLIO PRESS — APPLICATION CONTROLLER
   Wires DOM events, inline editing, uploads, keyboard shortcuts, drafts,
   and PDF export. Pure vanilla ES modules — no React, no TypeScript.
   ========================================================================== */

import { COLOR_PALETTES, getPaperConfig } from './templates.js';
import {
  applyTemplate,
  deleteDraft,
  formatTodayDate,
  generateCertId,
  getHistoryMeta,
  getState,
  loadDrafts,
  redo,
  replaceState,
  resetCurrentTemplate,
  saveDraft,
  slugifyFilename,
  subscribe,
  undo,
  updateState,
} from './state.js';
import {
  applyStateToSheet,
  fitThumbnails,
  renderExportPreview,
  renderTemplateGallery,
  updateStageScale,
} from './renderer.js';
import { downloadPDF, downloadPNG, printVectorPDF } from './pdf-export.js';

let activeTab = 'templates';
let templateFilter = 'all';
let zoomMode = 'fit';
let manualZoom = 0.85;
let lastHistoryPush = 0;

/* --------------------------------------------------------------------------
   Boot
   -------------------------------------------------------------------------- */
function init() {
  buildPaletteButtons();
  bindNavigation();
  bindInspectorControls();
  bindInlineEditing();
  bindUploads();
  bindStageControls();
  bindDraftControls();
  bindModals();
  bindKeyboardShortcuts();

  subscribe((nextState, historyMeta) => {
    renderAll(nextState, historyMeta, { skipFocusedEditable: true });
    pulseAutosaveStatus();
  });

  renderAll(getState(), getHistoryMeta());
  refreshTemplateGallery();
  renderDraftList();

  // Keep canvas & template thumbnails scaled on resize
  window.addEventListener('resize', () => {
    updateStageScale(getState(), zoomMode, manualZoom);
    const grid = document.getElementById('template-grid');
    if (grid) fitThumbnails(grid);
  });
}

/* --------------------------------------------------------------------------
   Full UI Sync
   -------------------------------------------------------------------------- */
function renderAll(state, historyMeta, opts = {}) {
  const sheet = document.getElementById('certificate-sheet');
  if (sheet) {
    applyStateToSheet(sheet, state, opts);
  }

  // Sync text inputs (avoid fighting active input cursor)
  const active = document.activeElement;
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const key = el.dataset.bind;
    if (el === active) return;
    const val = state[key] ?? '';
    if (el.value !== val) {
      el.value = val;
    }
  });

  document.querySelectorAll('[data-bind-num]').forEach((el) => {
    const key = el.dataset.bindNum;
    if (el !== active) {
      el.value = String(state[key] ?? '');
    }
  });

  document.querySelectorAll('[data-bind-bool]').forEach((el) => {
    const key = el.dataset.bindBool;
    el.checked = Boolean(state[key]);
  });

  // Sync numeric range readouts
  setText('val-title-size', `${state.titleSize}px`);
  setText('val-name-size', `${state.nameSize}px`);
  setText('val-body-size', `${state.bodySize}px`);
  setText('val-tracking', `${Number(state.titleTracking).toFixed(2)}em`);
  setText('val-border-width', `${state.borderWidth}px`);

  // Sync hex labels
  setText('hex-bg', (state.bgColor || '').toUpperCase());
  setText('hex-ink', (state.inkColor || '').toUpperCase());
  setText('hex-accent', (state.accentColor || '').toUpperCase());
  setText('hex-muted', (state.mutedColor || '').toUpperCase());

  // Sync segmented paper & orientation buttons
  document.querySelectorAll('[data-paper]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.paper === state.paper);
  });
  document.querySelectorAll('[data-orientation]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.orientation === state.orientation);
  });

  // Sync palette active state
  document.querySelectorAll('.palette-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.paletteId === state.paletteId);
  });

  // Sync template selection ring
  document.querySelectorAll('.template-card').forEach((card) => {
    const selected = card.dataset.templateId === state.templateId;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });

  // Sync upload previews & remove buttons
  syncUploadPreview('preview-logo', 'clear-logo', state.logoDataUrl);
  syncUploadPreview('preview-sig1', 'clear-sig1', state.sig1DataUrl);
  syncUploadPreview('preview-sig2', 'clear-sig2', state.sig2DataUrl);

  // Sync second signatory form visibility
  const sig2Fields = document.getElementById('sig2-fields');
  if (sig2Fields) {
    sig2Fields.style.opacity = state.showSig2 ? '1' : '0.45';
    sig2Fields.querySelectorAll('input, button').forEach((el) => {
      el.disabled = !state.showSig2;
    });
  }

  // Undo / Redo availability
  const undoBtn = document.getElementById('btn-undo');
  const redoBtn = document.getElementById('btn-redo');
  if (undoBtn) undoBtn.disabled = !historyMeta.canUndo;
  if (redoBtn) redoBtn.disabled = !historyMeta.canRedo;

  updateStageScale(state, zoomMode, manualZoom);
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function syncUploadPreview(imgId, clearId, dataUrl) {
  const img = document.getElementById(imgId);
  const clearBtn = document.getElementById(clearId);
  if (!img || !clearBtn) return;
  if (dataUrl) {
    img.src = dataUrl;
    img.hidden = false;
    clearBtn.hidden = false;
  } else {
    img.removeAttribute('src');
    img.hidden = true;
    clearBtn.hidden = true;
  }
}

/* --------------------------------------------------------------------------
   Navigation & Tabs
   -------------------------------------------------------------------------- */
function switchTab(tab) {
  activeTab = tab;

  document.querySelectorAll('.inspector-tab').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.header-nav-link[data-nav-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.navTab === tab);
  });

  document.querySelectorAll('.inspector-pane').forEach((pane) => {
    pane.classList.toggle('is-active', pane.dataset.pane === tab);
  });

  if (tab === 'templates') {
    const grid = document.getElementById('template-grid');
    if (grid) requestAnimationFrame(() => fitThumbnails(grid));
  }
  if (tab === 'saved') {
    renderDraftList();
  }

  // On mobile, switching from top nav automatically shows the editor pane
  const workspace = document.getElementById('workspace');
  if (workspace && window.innerWidth <= 780) {
    setMobileView('editor');
  }
}

function setMobileView(view) {
  const workspace = document.getElementById('workspace');
  if (!workspace) return;
  workspace.dataset.mobileView = view;
  document.querySelectorAll('[data-mobile-switch]').forEach((btn) => {
    const active = btn.dataset.mobileSwitch === view;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  if (view === 'preview') {
    requestAnimationFrame(() => updateStageScale(getState(), zoomMode, manualZoom));
  } else {
    const grid = document.getElementById('template-grid');
    if (grid) requestAnimationFrame(() => fitThumbnails(grid));
  }
}

function bindNavigation() {
  document.getElementById('brand-home')?.addEventListener('click', (e) => {
    e.preventDefault();
    switchTab('templates');
  });

  document.querySelectorAll('.inspector-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('.header-nav-link[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.navTab));
  });

  document.querySelectorAll('[data-mobile-switch]').forEach((btn) => {
    btn.addEventListener('click', () => setMobileView(btn.dataset.mobileSwitch));
  });

  // Template category filter buttons
  document.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      templateFilter = btn.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach((b) => {
        b.classList.toggle('is-active', b.dataset.filter === templateFilter);
      });
      refreshTemplateGallery();
    });
  });
}

function refreshTemplateGallery() {
  const grid = document.getElementById('template-grid');
  if (!grid) return;
  renderTemplateGallery(grid, getState().templateId, templateFilter, (tplId) => {
    applyTemplate(tplId);
    showToast('Template applied');
  });
}

/* --------------------------------------------------------------------------
   Palette Swatches
   -------------------------------------------------------------------------- */
function buildPaletteButtons() {
  const grid = document.getElementById('palette-grid');
  if (!grid) return;
  grid.innerHTML = '';

  for (const palette of COLOR_PALETTES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'palette-btn';
    btn.dataset.paletteId = palette.id;
    btn.innerHTML = `
      <span class="palette-swatches">
        <span style="background:${palette.bgColor}"></span>
        <span style="background:${palette.accentColor}"></span>
        <span style="background:${palette.inkColor}"></span>
      </span>
      <span class="palette-name">${palette.name}</span>
    `;
    btn.addEventListener('click', () => {
      updateState({
        paletteId: palette.id,
        bgColor: palette.bgColor,
        inkColor: palette.inkColor,
        accentColor: palette.accentColor,
        mutedColor: palette.mutedColor,
      });
    });
    grid.appendChild(btn);
  }
}

/* --------------------------------------------------------------------------
   Inspector Inputs
   -------------------------------------------------------------------------- */
function shouldPushCoalescedHistory() {
  const now = Date.now();
  const push = now - lastHistoryPush > 700;
  lastHistoryPush = now;
  return push;
}

function bindInspectorControls() {
  document.querySelectorAll('[data-bind]').forEach((el) => {
    const key = el.dataset.bind;
    const isColor = el.type === 'color';
    const isSelect = el.tagName === 'SELECT';

    const handler = () => {
      const patch = { [key]: el.value };
      if (isColor) {
        patch.paletteId = 'custom';
      }
      updateState(patch, { pushHistory: isSelect ? true : shouldPushCoalescedHistory() });
    };

    el.addEventListener(isSelect ? 'change' : 'input', handler);
  });

  document.querySelectorAll('[data-bind-num]').forEach((el) => {
    const key = el.dataset.bindNum;
    el.addEventListener('input', () => {
      updateState({ [key]: parseFloat(el.value) }, { pushHistory: shouldPushCoalescedHistory() });
    });
  });

  document.querySelectorAll('[data-bind-bool]').forEach((el) => {
    const key = el.dataset.bindBool;
    el.addEventListener('change', () => {
      updateState({ [key]: el.checked });
    });
  });

  // Paper size & orientation buttons
  document.querySelectorAll('[data-paper]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateState({ paper: btn.dataset.paper });
    });
  });

  document.querySelectorAll('[data-orientation]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateState({ orientation: btn.dataset.orientation });
    });
  });

  // Quick fill buttons
  document.getElementById('btn-set-today')?.addEventListener('click', () => {
    updateState({ date: formatTodayDate() });
    showToast('Date set to today');
  });

  document.getElementById('btn-gen-id')?.addEventListener('click', () => {
    updateState({ certId: generateCertId() });
    showToast('Generated new certificate ID');
  });
}

/* --------------------------------------------------------------------------
   Direct Inline Editing on the Live Certificate Sheet
   -------------------------------------------------------------------------- */
function bindInlineEditing() {
  const sheet = document.getElementById('certificate-sheet');
  if (!sheet) return;

  sheet.querySelectorAll('[data-edit]').forEach((el) => {
    const field = el.dataset.edit;

    el.addEventListener('input', () => {
      updateState({ [field]: el.textContent }, { pushHistory: shouldPushCoalescedHistory() });
    });

    // Prevent Enter from inserting weird nested <div>s in single-line fields
    if (field !== 'description') {
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          el.blur();
        }
      });
    }

    // Paste plain text only so certificate CSS typography stays pure
    el.addEventListener('paste', (e) => {
      e.preventDefault();
      const plain = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertText', false, plain);
    });
  });
}

/* --------------------------------------------------------------------------
   Image Uploads (Logo & Signatures — stored locally as data URLs)
   -------------------------------------------------------------------------- */
function bindUploads() {
  wireImageUpload('upload-logo', 'clear-logo', 'logoDataUrl', 'Logo updated');
  wireImageUpload('upload-sig1', 'clear-sig1', 'sig1DataUrl', 'Signature uploaded');
  wireImageUpload('upload-sig2', 'clear-sig2', 'sig2DataUrl', 'Signature uploaded');
}

function wireImageUpload(inputId, clearId, stateKey, successMsg) {
  const input = document.getElementById(inputId);
  const clearBtn = document.getElementById(clearId);

  input?.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast('Please choose an image smaller than 3 MB', true);
      input.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateState({ [stateKey]: reader.result });
        showToast(successMsg);
      }
      input.value = '';
    };
    reader.onerror = () => {
      showToast('Could not read image file', true);
    };
    reader.readAsDataURL(file);
  });

  clearBtn?.addEventListener('click', () => {
    updateState({ [stateKey]: '' });
    showToast('Image removed');
  });
}

/* --------------------------------------------------------------------------
   Stage Toolbar Controls (Undo, Redo, Zoom)
   -------------------------------------------------------------------------- */
function bindStageControls() {
  document.getElementById('btn-undo')?.addEventListener('click', () => {
    if (undo()) showToast('Undid last change');
  });

  document.getElementById('btn-redo')?.addEventListener('click', () => {
    if (redo()) showToast('Redid change');
  });

  document.getElementById('btn-zoom-in')?.addEventListener('click', () => {
    const current = updateStageScale(getState(), zoomMode, manualZoom);
    zoomMode = 'manual';
    manualZoom = Math.min(1.6, Math.round((current + 0.1) * 10) / 10);
    updateStageScale(getState(), zoomMode, manualZoom);
  });

  document.getElementById('btn-zoom-out')?.addEventListener('click', () => {
    const current = updateStageScale(getState(), zoomMode, manualZoom);
    zoomMode = 'manual';
    manualZoom = Math.max(0.3, Math.round((current - 0.1) * 10) / 10);
    updateStageScale(getState(), zoomMode, manualZoom);
  });

  document.getElementById('btn-zoom-fit')?.addEventListener('click', () => {
    zoomMode = 'fit';
    updateStageScale(getState(), zoomMode, manualZoom);
  });

  document.getElementById('btn-quick-orient')?.addEventListener('click', () => {
    const next = getState().orientation === 'landscape' ? 'portrait' : 'landscape';
    updateState({ orientation: next });
    zoomMode = 'fit';
    updateStageScale(getState(), zoomMode, manualZoom);
    showToast(`Switched to ${next === 'portrait' ? 'Portrait' : 'Landscape'}`);
  });
}

let autosaveTimer = null;
function pulseAutosaveStatus() {
  const el = document.getElementById('autosave-status');
  if (!el) return;
  el.textContent = 'Saving...';
  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    el.textContent = 'Saved locally';
  }, 450);
}

/* --------------------------------------------------------------------------
   Saved Drafts & JSON Backup
   -------------------------------------------------------------------------- */
function bindDraftControls() {
  const saveDraftAction = () => {
    const input = document.getElementById('draft-name-input');
    const saved = saveDraft(input?.value || '');
    if (saved) {
      if (input) input.value = '';
      renderDraftList();
      showToast('Draft saved locally');
    } else {
      showToast('Browser storage is full — remove old drafts or large images', true);
    }
  };

  document.getElementById('btn-save-draft')?.addEventListener('click', saveDraftAction);
  document.getElementById('draft-name-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      saveDraftAction();
    }
  });

  document.getElementById('btn-export-json')?.addEventListener('click', () => {
    const data = JSON.stringify(getState(), null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyFilename(getState().recipient)}-settings.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    showToast('Settings exported as JSON');
  });

  document.getElementById('import-json-input')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
        replaceState(parsed);
        showToast('Certificate settings imported');
      } catch {
        showToast('Invalid JSON settings file', true);
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('btn-reset-template')?.addEventListener('click', () => {
    resetCurrentTemplate();
    showToast('Reset to template defaults');
  });
}

function renderDraftList() {
  const listEl = document.getElementById('draft-list');
  if (!listEl) return;
  const drafts = loadDrafts();

  if (drafts.length === 0) {
    listEl.innerHTML = '<div class="empty-state">No saved drafts yet. Save your current certificate above to revisit it later.</div>';
    return;
  }

  listEl.innerHTML = '';
  for (const draft of drafts) {
    const item = document.createElement('div');
    item.className = 'draft-item';

    const dateStr = new Date(draft.savedAt).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });

    const info = document.createElement('div');
    info.className = 'draft-item-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'draft-item-name';
    nameEl.textContent = draft.name;

    const metaEl = document.createElement('div');
    metaEl.className = 'draft-item-meta';
    metaEl.textContent = `${dateStr} · ${draft.data.paper === 'a4' ? 'A4' : 'US Letter'}`;

    info.appendChild(nameEl);
    info.appendChild(metaEl);

    const actions = document.createElement('div');
    actions.className = 'draft-item-actions';

    const loadBtn = document.createElement('button');
    loadBtn.type = 'button';
    loadBtn.className = 'btn btn-secondary btn-sm';
    loadBtn.textContent = 'Load';
    loadBtn.addEventListener('click', () => {
      replaceState(draft.data);
      showToast(`Loaded "${draft.name}"`);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-ghost btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', () => {
      deleteDraft(draft.id);
      renderDraftList();
      showToast('Draft deleted');
    });

    actions.appendChild(loadBtn);
    actions.appendChild(delBtn);

    item.appendChild(info);
    item.appendChild(actions);
    listEl.appendChild(item);
  }
}

/* --------------------------------------------------------------------------
   Export PDF & Print Guide Modals
   -------------------------------------------------------------------------- */
function bindModals() {
  document.getElementById('open-export-btn')?.addEventListener('click', openExportModal);
  document.getElementById('open-print-guide')?.addEventListener('click', () => {
    openModal('print-guide-modal');
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeModal(backdrop.id);
    });
  });

  const paperSelect = document.getElementById('export-paper-select');
  const orientSelect = document.getElementById('export-orientation-select');

  paperSelect?.addEventListener('change', () => {
    updateState({ paper: paperSelect.value });
    updateExportPreview();
  });

  orientSelect?.addEventListener('change', () => {
    updateState({ orientation: orientSelect.value });
    updateExportPreview();
  });

  document.getElementById('btn-download-pdf')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-download-pdf');
    const status = document.getElementById('export-status');
    const filename = document.getElementById('export-filename')?.value || getState().recipient;
    btn.disabled = true;
    if (status) status.textContent = 'Rendering 300 DPI print-ready PDF...';
    try {
      await downloadPDF(getState(), filename);
      if (status) status.textContent = 'PDF downloaded.';
      showToast('PDF certificate downloaded');
    } catch {
      if (status) status.textContent = 'Could not generate PDF. Try Print / Save Vector PDF instead.';
      showToast('PDF export failed', true);
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-download-png')?.addEventListener('click', async () => {
    const btn = document.getElementById('btn-download-png');
    const status = document.getElementById('export-status');
    const filename = document.getElementById('export-filename')?.value || getState().recipient;
    btn.disabled = true;
    if (status) status.textContent = 'Rendering 300 DPI PNG image...';
    try {
      await downloadPNG(getState(), filename);
      if (status) status.textContent = 'PNG downloaded.';
      showToast('PNG certificate downloaded');
    } catch {
      if (status) status.textContent = 'Could not generate PNG.';
      showToast('PNG export failed', true);
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
    closeModal('export-modal');
    setTimeout(() => printVectorPDF(getState()), 120);
  });
}

function openExportModal() {
  const state = getState();
  const filenameInput = document.getElementById('export-filename');
  const paperSelect = document.getElementById('export-paper-select');
  const orientSelect = document.getElementById('export-orientation-select');
  const status = document.getElementById('export-status');

  if (filenameInput) {
    filenameInput.value = `certificate-${slugifyFilename(state.recipient)}`;
  }
  if (paperSelect) paperSelect.value = state.paper;
  if (orientSelect) orientSelect.value = state.orientation;
  if (status) status.textContent = '';

  openModal('export-modal');
  requestAnimationFrame(updateExportPreview);
}

function updateExportPreview() {
  const state = getState();
  const paper = getPaperConfig(state.paper, state.orientation);
  const mount = document.getElementById('export-preview-mount');
  const spec = document.getElementById('export-spec-line');
  if (mount) renderExportPreview(mount, state);
  if (spec) {
    const pxW = Math.round(paper.pxW * 3);
    const pxH = Math.round(paper.pxH * 3);
    spec.textContent = `${paper.label} · ${paper.dimText} · ${paper.isPortrait ? 'Portrait' : 'Landscape'} · ${pxW} × ${pxH} px (300 DPI)`;
  }
}

function openModal(id) {
  document.getElementById(id)?.classList.add('is-open');
}

function closeModal(id) {
  document.getElementById(id)?.classList.remove('is-open');
}

/* --------------------------------------------------------------------------
   Keyboard Shortcuts
   -------------------------------------------------------------------------- */
function bindKeyboardShortcuts() {
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
      return;
    }

    const isMod = e.metaKey || e.ctrlKey;
    if (!isMod) return;

    const tag = document.activeElement?.tagName;
    const isTyping =
      tag === 'INPUT' ||
      tag === 'TEXTAREA' ||
      document.activeElement?.getAttribute('contenteditable') === 'true';

    if (!isTyping && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      if (undo()) showToast('Undid last change');
    } else if (!isTyping && ((e.key.toLowerCase() === 'z' && e.shiftKey) || e.key.toLowerCase() === 'y')) {
      e.preventDefault();
      if (redo()) showToast('Redid change');
    } else if (e.key.toLowerCase() === 'p') {
      e.preventDefault();
      openExportModal();
    }
  });
}

/* --------------------------------------------------------------------------
   Toast Feedback
   -------------------------------------------------------------------------- */
function showToast(message, isError = false) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = `toast${isError ? ' is-error' : ''}`;
  el.textContent = message;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  setTimeout(() => {
    el.classList.remove('is-visible');
    setTimeout(() => el.remove(), 220);
  }, 2400);
}

init();
