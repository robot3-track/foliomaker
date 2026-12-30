/* ==========================================================================
   FOLIO PRESS — STATE STORE & LOCAL STORAGE PERSISTENCE
   Manages certificate state, undo/redo history stack, and saved drafts.
   ========================================================================== */

import { DEFAULT_CONTENT, getTemplateById } from './templates.js';

const STORAGE_KEY_CURRENT = 'folio-press.current.v1';
const STORAGE_KEY_DRAFTS = 'folio-press.drafts.v1';
const MAX_HISTORY = 40;

const subscribers = new Set();
let pastHistory = [];
let futureHistory = [];
let state = loadInitialState();

function buildDefaultState(templateId = 'academic-honor') {
  const tpl = getTemplateById(templateId);
  return {
    templateId: tpl.id,
    paper: 'letter',
    orientation: 'landscape',
    ...DEFAULT_CONTENT,
    ...tpl.defaults,
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CURRENT);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...buildDefaultState(parsed.templateId), ...parsed };
    }
  } catch {
    // Ignore storage read errors and fall back to defaults
  }
  return buildDefaultState('academic-honor');
}

function persistState() {
  try {
    localStorage.setItem(STORAGE_KEY_CURRENT, JSON.stringify(state));
  } catch {
    // Storage quota exceeded (e.g. large uploaded image) — silently keep in memory
  }
}

function notify() {
  for (const fn of subscribers) {
    fn(state, getHistoryMeta());
  }
}

export function subscribe(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

export function getState() {
  return state;
}

export function getHistoryMeta() {
  return {
    canUndo: pastHistory.length > 0,
    canRedo: futureHistory.length > 0,
  };
}

/**
 * Updates state with a partial patch.
 * Set pushHistory=false for rapid typing/dragging if you coalesce separately.
 */
export function updateState(patch, { pushHistory = true } = {}) {
  if (pushHistory) {
    pastHistory.push(structuredClone(state));
    if (pastHistory.length > MAX_HISTORY) {
      pastHistory.shift();
    }
    futureHistory = [];
  }
  state = { ...state, ...patch };
  persistState();
  notify();
}

export function applyTemplate(templateId) {
  const tpl = getTemplateById(templateId);
  pastHistory.push(structuredClone(state));
  if (pastHistory.length > MAX_HISTORY) {
    pastHistory.shift();
  }
  futureHistory = [];
  state = {
    ...state,
    templateId: tpl.id,
    ...tpl.defaults,
  };
  persistState();
  notify();
}

export function resetCurrentTemplate() {
  const tpl = getTemplateById(state.templateId);
  updateState({
    ...DEFAULT_CONTENT,
    ...tpl.defaults,
    paper: 'letter',
    orientation: 'landscape',
  });
}

export function replaceState(newState) {
  const tpl = getTemplateById(newState.templateId);
  pastHistory.push(structuredClone(state));
  if (pastHistory.length > MAX_HISTORY) {
    pastHistory.shift();
  }
  futureHistory = [];
  state = {
    ...buildDefaultState(tpl.id),
    ...newState,
  };
  persistState();
  notify();
}

export function undo() {
  if (pastHistory.length === 0) return false;
  futureHistory.push(structuredClone(state));
  state = pastHistory.pop();
  persistState();
  notify();
  return true;
}

export function redo() {
  if (futureHistory.length === 0) return false;
  pastHistory.push(structuredClone(state));
  state = futureHistory.pop();
  persistState();
  notify();
  return true;
}

/* --------------------------------------------------------------------------
   Saved Drafts (localStorage)
   -------------------------------------------------------------------------- */
export function loadDrafts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DRAFTS);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function saveDraftsList(list) {
  try {
    localStorage.setItem(STORAGE_KEY_DRAFTS, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function saveDraft(name) {
  const drafts = loadDrafts();
  const cleanName = (name || '').trim() || `${state.recipient || 'Untitled'} — ${state.title || 'Certificate'}`;
  const entry = {
    id: `draft_${Date.now()}`,
    name: cleanName,
    savedAt: new Date().toISOString(),
    data: structuredClone(state),
  };
  drafts.unshift(entry);
  const ok = saveDraftsList(drafts.slice(0, 25));
  return ok ? entry : null;
}

export function deleteDraft(id) {
  const drafts = loadDrafts().filter((d) => d.id !== id);
  saveDraftsList(drafts);
  return drafts;
}

/* --------------------------------------------------------------------------
   Helpers
   -------------------------------------------------------------------------- */
export function isDarkColor(hex) {
  const clean = (hex || '#FFFFFF').replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.45;
}

export function mixHex(hexA, hexB, weightB = 0.72) {
  const a = (hexA || '#9A7B3E').replace('#', '');
  const b = (hexB || '#FBF8F1').replace('#', '');
  if (a.length !== 6 || b.length !== 6) return '#E8DEC7';
  const ar = parseInt(a.slice(0, 2), 16);
  const ag = parseInt(a.slice(2, 4), 16);
  const ab = parseInt(a.slice(4, 6), 16);
  const br = parseInt(b.slice(0, 2), 16);
  const bg = parseInt(b.slice(2, 4), 16);
  const bb = parseInt(b.slice(4, 6), 16);
  const r = Math.round(ar * (1 - weightB) + br * weightB);
  const g = Math.round(ag * (1 - weightB) + bg * weightB);
  const bl = Math.round(ab * (1 - weightB) + bb * weightB);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${bl.toString(16).padStart(2, '0')}`;
}

export function generateCertId() {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FP-${year}-${num}`;
}

export function formatTodayDate() {
  return new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function slugifyFilename(text) {
  return (
    String(text || 'certificate')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'certificate'
  );
}
