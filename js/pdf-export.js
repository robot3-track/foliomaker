/* ==========================================================================
   FOLIO PRESS — PRINT-READY PDF & PNG EXPORTER (ZERO DEPENDENCIES)
   Renders the certificate at 300 DPI onto an HTML5 Canvas mirroring every
   CSS template, border, texture, seal, logo, and typography setting, then
   packages it into a standards-compliant PDF-1.4 file with exact Letter/A4
   physical print dimensions.
   ========================================================================== */

import { buildSealSvg, getPaperConfig } from './templates.js';
import { isDarkColor, mixHex, slugifyFilename } from './state.js';

/**
 * Updates the dynamic @page rule and launches browser vector Print-to-PDF.
 */
export function printVectorPDF(state) {
  const paper = getPaperConfig(state.paper, state.orientation);
  const styleEl = document.getElementById('dynamic-page-style');
  if (styleEl) {
    styleEl.textContent = `@page { size: ${paper.cssSize} ${paper.orientation}; margin: 0; }`;
  }
  window.print();
}

/**
 * Generates and downloads a 300 DPI PNG image of the certificate.
 */
export async function downloadPNG(state, filename) {
  const canvas = await renderCertificateToCanvas(state, 3);
  const dataUrl = canvas.toDataURL('image/png');
  triggerDownload(dataUrl, `${slugifyFilename(filename || state.recipient)}.png`);
}

/**
 * Generates and downloads a real, print-sized PDF-1.4 binary file (300 DPI).
 */
export async function downloadPDF(state, filename) {
  const paper = getPaperConfig(state.paper, state.orientation);
  // Scale factor 3 produces ~3168x2448 px (US Letter) or ~3369x2382 px (A4) — crisp ~300 DPI
  const canvas = await renderCertificateToCanvas(state, 3);
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const jpegBytes = dataUrlToBytes(jpegDataUrl);

  const pdfBytes = buildPdfFromJpeg(jpegBytes, canvas.width, canvas.height, paper.ptW, paper.ptH);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);

  triggerDownload(blobUrl, `${slugifyFilename(filename || state.recipient)}.pdf`);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
}

function triggerDownload(href, downloadName) {
  const a = document.createElement('a');
  a.href = href;
  a.download = downloadName;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* --------------------------------------------------------------------------
   High-DPI Canvas Renderer (mirrors CSS templates accurately)
   -------------------------------------------------------------------------- */
async function renderCertificateToCanvas(state, scale = 3) {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts if font loading fails offline
    }
  }

  const paper = getPaperConfig(state.paper, state.orientation);
  const W = paper.pxW;
  const H = paper.pxH;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);

  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  const dark = isDarkColor(state.bgColor);
  const accentSoft = mixHex(state.accentColor, state.bgColor, dark ? 0.55 : 0.78);
  const isModernLeft = state.templateId === 'modern-executive';

  // 1. Paper Background
  ctx.fillStyle = state.bgColor;
  ctx.fillRect(0, 0, W, H);

  // 2. Subtle Paper Texture
  drawPaperTexture(ctx, state.texture, W, H);

  // 3. Template Ambient Accents
  drawTemplateBackdrop(ctx, state, W, H, dark);

  // 4. Outer Padding & Border Frame
  const padMap = {
    'academic-honor': 30,
    'modern-executive': 34,
    'editorial-laurel': 36,
    'midnight-gala': 28,
    'atelier-minimal': 40,
    'artisan-guild': 26,
  };
  const outerPad = padMap[state.templateId] ?? 32;
  const fx = outerPad;
  const fy = outerPad;
  const fw = W - outerPad * 2;
  const fh = H - outerPad * 2;

  drawBorderFrame(ctx, state.borderStyle, state.borderWidth, fx, fy, fw, fh, state.accentColor, accentSoft);

  // 5. Corner Ornaments
  if (state.showCorners) {
    drawCornerOrnaments(ctx, fx + 8, fy + 8, fw - 16, fh - 16, state.accentColor);
  }

  // 6. Template Inner Accent Bars (Artisan Guild)
  if (state.templateId === 'artisan-guild') {
    const gradTop = ctx.createLinearGradient(W / 2 - 55, 0, W / 2 + 55, 0);
    gradTop.addColorStop(0, 'transparent');
    gradTop.addColorStop(0.5, state.accentColor);
    gradTop.addColorStop(1, 'transparent');
    ctx.fillStyle = gradTop;
    ctx.fillRect(W / 2 - 55, fy + 22, 110, 3);
    ctx.fillRect(W / 2 - 55, fy + fh - 25, 110, 3);
  }

  // 7. Inner Content Geometry
  const innerPadX = isModernLeft ? 78 : paper.isPortrait ? 52 : 68;
  const innerPadY = paper.isPortrait ? 54 : 46;
  const cx = isModernLeft ? fx + innerPadX : W / 2;
  const maxTextW = fw - innerPadX * 2;
  const textAlign = isModernLeft ? 'left' : 'center';

  ctx.textAlign = textAlign;
  ctx.textBaseline = 'top';

  let y = fy + innerPadY;

  // Optional Logo
  if (state.logoDataUrl) {
    const logoImg = await loadImage(state.logoDataUrl);
    if (logoImg) {
      const ratio = Math.min(180 / logoImg.width, 58 / logoImg.height, 1);
      const lw = logoImg.width * ratio;
      const lh = logoImg.height * ratio;
      const lx = isModernLeft ? cx : cx - lw / 2;
      ctx.drawImage(logoImg, lx, y, lw, lh);
      y += lh + 10;
    }
  }

  // Organization Name
  const orgText = (state.organization || '').toUpperCase();
  const orgColor = state.templateId === 'atelier-minimal' ? state.mutedColor : state.accentColor;
  ctx.fillStyle = orgColor;
  ctx.font = `600 13px ${state.fontTitle}`;
  drawSpacedText(ctx, orgText, cx, y, 3.1, textAlign);
  y += 28;

  // Certificate Title (wrapped cleanly)
  const useUppercaseTitle =
    state.templateId !== 'modern-executive' &&
    state.templateId !== 'editorial-laurel' &&
    state.templateId !== 'atelier-minimal';
  const titleText = useUppercaseTitle ? (state.title || '').toUpperCase() : state.title || '';
  const titleWeight = state.templateId === 'modern-executive' ? '700' : state.templateId === 'atelier-minimal' ? '500' : '600';
  const titleColor = state.templateId === 'midnight-gala' ? state.accentColor : state.inkColor;
  const titleSize = Number(state.titleSize) || 38;
  const titleTrackingPx = Number(state.titleTracking) * titleSize;

  ctx.fillStyle = titleColor;
  ctx.font = `${titleWeight} ${titleSize}px ${state.fontTitle}`;
  const titleLines = wrapSpacedLines(ctx, titleText, maxTextW * 0.92, titleTrackingPx);
  for (const line of titleLines) {
    drawSpacedText(ctx, line, cx, y, titleTrackingPx, textAlign);
    y += titleSize * 1.16;
  }
  y += 10;

  // Title Divider Rule
  if (state.showDivider) {
    ctx.strokeStyle = state.accentColor;
    ctx.fillStyle = state.accentColor;
    if (isModernLeft) {
      ctx.fillRect(cx, y, 96, 3);
    } else if (state.templateId === 'atelier-minimal') {
      ctx.globalAlpha = 0.7;
      ctx.fillRect(cx - 32, y, 64, 1);
      ctx.globalAlpha = 1;
    } else {
      const dw = state.templateId === 'editorial-laurel' ? 180 : 240;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.moveTo(cx - dw / 2, y + 4);
      ctx.lineTo(cx - 14, y + 4);
      ctx.moveTo(cx + 14, y + 4);
      ctx.lineTo(cx + dw / 2, y + 4);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(cx, y + 4);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-4, -4, 8, 8);
      ctx.restore();
    }
    y += 18;
  }

  // Footer anchor height so body band centers cleanly between header and footer
  const metaH = state.showMeta ? 30 : 0;
  const footerTop = fy + fh - innerPadY - metaH - 102;
  const bodyCenterY = (y + footerTop) / 2;

  // Compute Body Band Metrics
  const bodySize = Number(state.bodySize) || 18;
  const nameSize = Number(state.nameSize) || 64;
  ctx.font = `400 ${bodySize}px ${state.fontBody}`;
  const descLines = wrapSpacedLines(
    ctx,
    state.description || '',
    Math.min(maxTextW, isModernLeft ? 680 : paper.isPortrait ? 560 : 650),
    0
  );
  const totalBodyH = bodySize * 1.2 + 12 + nameSize * 1.15 + 14 + descLines.length * (bodySize * 1.58);
  let by = Math.max(y + 10, bodyCenterY - totalBodyH / 2);

  // Subtitle
  ctx.fillStyle = state.mutedColor;
  ctx.font = `italic 400 ${Math.round(bodySize * 0.94)}px ${state.fontBody}`;
  drawSpacedText(ctx, state.subtitle || '', cx, by, 0.5, textAlign);
  by += bodySize * 1.2 + 12;

  // Recipient Name + Underline
  const recipientItalic = state.templateId === 'editorial-laurel' ? 'italic ' : '';
  ctx.fillStyle = state.inkColor;
  ctx.font = `${recipientItalic}600 ${nameSize}px ${state.fontName}`;
  const recText = state.recipient || '';
  const recW = ctx.measureText(recText).width;
  drawSpacedText(ctx, recText, cx, by, 0.3, textAlign);

  const lineStart = isModernLeft ? cx : cx - Math.max(recW + 36, paper.isPortrait ? 260 : 340) / 2;
  const lineW = isModernLeft ? Math.max(recW, 240) : Math.max(recW + 36, paper.isPortrait ? 260 : 340);
  ctx.fillStyle = state.templateId === 'atelier-minimal' ? accentSoft : state.accentColor;
  ctx.fillRect(lineStart, by + nameSize * 1.08, lineW, isModernLeft ? 2 : 1.3);
  by += nameSize * 1.15 + 22;

  // Citation / Description
  ctx.fillStyle = state.mutedColor;
  ctx.font = `400 ${bodySize}px ${state.fontBody}`;
  for (const line of descLines) {
    drawSpacedText(ctx, line, cx, by, 0, textAlign);
    by += bodySize * 1.58;
  }

  // 8. Footer: Signatures & Seal
  const contentLeft = fx + innerPadX;
  const contentRight = fx + fw - innerPadX;
  const contentWidth = contentRight - contentLeft;
  const sealSlotW = 112;
  const sigColW = (contentWidth - sealSlotW - 64) / 2;
  const sigLineY = footerTop + 52;

  // Signature 1
  await drawSignatureBlock(
    ctx,
    contentLeft,
    sigColW,
    sigLineY,
    state.sig1Name,
    state.sig1Title,
    state.sig1DataUrl,
    state.showScriptSig,
    state,
    isModernLeft ? 'left' : 'center'
  );

  // Center Seal SVG
  if (state.showSeal && state.sealStyle !== 'none') {
    const svgString = buildSealSvg(
      state.sealStyle,
      state.sealText,
      state.accentColor,
      state.bgColor,
      state.inkColor
    );
    if (svgString) {
      const sealDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`;
      const sealImg = await loadImage(sealDataUrl);
      if (sealImg) {
        const size = paper.isPortrait ? 82 : 96;
        ctx.drawImage(sealImg, W / 2 - size / 2, sigLineY - size + 36, size, size);
      }
    }
  }

  // Signature 2
  if (state.showSig2) {
    const sig2Left = contentRight - sigColW;
    await drawSignatureBlock(
      ctx,
      sig2Left,
      sigColW,
      sigLineY,
      state.sig2Name,
      state.sig2Title,
      state.sig2DataUrl,
      state.showScriptSig,
      state,
      isModernLeft ? 'left' : 'center'
    );
  }

  // 9. Date & Certificate ID Metadata Strip
  if (state.showMeta) {
    const metaY = fy + fh - innerPadY - 12;
    const metaStr = `ISSUED ${(state.date || '').toUpperCase()}   ·   ID ${(state.certId || '').toUpperCase()}`;
    ctx.fillStyle = state.mutedColor;
    ctx.globalAlpha = 0.85;
    ctx.font = `500 11px 'DM Sans', sans-serif`;
    drawSpacedText(ctx, metaStr, cx, metaY, 1.0, textAlign);
    ctx.globalAlpha = 1;
  }

  return canvas;
}

async function drawSignatureBlock(ctx, left, colW, lineY, name, title, dataUrl, showScript, state, align) {
  const lineW = Math.min(colW, 210);
  const lx = align === 'left' ? left : left + (colW - lineW) / 2;
  const tx = align === 'left' ? left : left + colW / 2;

  // Signature image or script text
  if (dataUrl) {
    const img = await loadImage(dataUrl);
    if (img) {
      const ratio = Math.min(160 / img.width, 42 / img.height, 1);
      const iw = img.width * ratio;
      const ih = img.height * ratio;
      const ix = align === 'left' ? lx : tx - iw / 2;
      ctx.drawImage(img, ix, lineY - ih - 4, iw, ih);
    }
  } else if (showScript && name) {
    ctx.save();
    ctx.fillStyle = state.inkColor;
    ctx.globalAlpha = 0.9;
    ctx.font = `400 32px 'Pinyon Script', cursive`;
    ctx.textAlign = align;
    ctx.textBaseline = 'bottom';
    ctx.fillText(name, tx, lineY - 4);
    ctx.restore();
  }

  // Rule
  ctx.save();
  ctx.fillStyle = state.accentColor;
  ctx.globalAlpha = 0.78;
  ctx.fillRect(lx, lineY, lineW, 1);
  ctx.restore();

  // Name & Title
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillStyle = state.inkColor;
  ctx.font = `600 13px ${state.fontTitle}`;
  drawSpacedText(ctx, name || '', tx, lineY + 8, 0.9, align);

  ctx.fillStyle = state.mutedColor;
  ctx.font = `400 12px ${state.fontBody}`;
  drawSpacedText(ctx, title || '', tx, lineY + 26, 0.2, align);
}

function drawPaperTexture(ctx, texture, W, H) {
  if (texture === 'parchment') {
    const g1 = ctx.createRadialGradient(W * 0.2, H * 0.15, 0, W * 0.2, H * 0.15, W * 0.55);
    g1.addColorStop(0, 'rgba(168, 138, 88, 0.075)');
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.85, H * 0.88, 0, W * 0.85, H * 0.88, W * 0.55);
    g2.addColorStop(0, 'rgba(154, 123, 62, 0.085)');
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  } else if (texture === 'linen') {
    ctx.fillStyle = 'rgba(120, 110, 92, 0.024)';
    for (let y = 0; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1);
    }
    for (let x = 0; x < W; x += 5) {
      ctx.fillRect(x, 0, 1, H);
    }
  } else if (texture === 'cotton') {
    ctx.fillStyle = 'rgba(120, 108, 84, 0.03)';
    for (let y = 0; y < H; y += 14) {
      for (let x = 0; x < W; x += 14) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }
  }
}

function drawTemplateBackdrop(ctx, state, W, H) {
  if (state.templateId === 'academic-honor') {
    ctx.save();
    ctx.strokeStyle = state.accentColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.strokeRect(12, 12, W - 24, H - 24);
    ctx.restore();
  } else if (state.templateId === 'modern-executive') {
    ctx.fillStyle = state.accentColor;
    ctx.fillRect(0, 0, 24, H);
    ctx.fillRect(W - 140, 0, 140, 8);
  } else if (state.templateId === 'midnight-gala') {
    const topGlow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.55);
    topGlow.addColorStop(0, 'rgba(212, 175, 106, 0.14)');
    topGlow.addColorStop(1, 'transparent');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, W, H);
  } else if (state.templateId === 'atelier-minimal') {
    ctx.fillStyle = state.accentColor;
    ctx.fillRect(40, H - 46, W - 80, 6);
  } else if (state.templateId === 'artisan-guild') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, 'rgba(145, 75, 42, 0.05)');
    g.addColorStop(0.5, 'transparent');
    g.addColorStop(1, 'rgba(145, 75, 42, 0.06)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawBorderFrame(ctx, style, thickness, x, y, w, h, color, softColor) {
  const bw = Number(thickness) || 2;
  ctx.save();
  ctx.strokeStyle = color;

  if (style === 'hairline') {
    ctx.lineWidth = bw;
    ctx.strokeRect(x, y, w, h);
  } else if (style === 'double') {
    ctx.lineWidth = bw * 1.4;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);
  } else if (style === 'ornate') {
    ctx.lineWidth = bw;
    ctx.strokeRect(x, y, w, h);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 8, y + 8, w - 16, h - 16);
    ctx.setLineDash([4, 4]);
    ctx.globalAlpha = 0.45;
    ctx.strokeRect(x + 14, y + 14, w - 28, h - 28);
  } else if (style === 'band') {
    ctx.lineWidth = bw * 3.5;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = softColor;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
  } else if (style === 'arch') {
    ctx.lineWidth = bw * 1.1;
    roundRectPath(ctx, x, y, w, h, 16);
    ctx.stroke();
    ctx.lineWidth = 1;
    roundRectPath(ctx, x + 8, y + 8, w - 16, h - 16, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawCornerOrnaments(ctx, x, y, w, h, color) {
  const configs = [
    { cx: x, cy: y, sx: 1, sy: 1 },
    { cx: x + w, cy: y, sx: -1, sy: 1 },
    { cx: x, cy: y + h, sx: 1, sy: -1 },
    { cx: x + w, cy: y + h, sx: -1, sy: -1 },
  ];
  for (const cfg of configs) {
    ctx.save();
    ctx.translate(cfg.cx, cfg.cy);
    ctx.scale(cfg.sx * 0.9, cfg.sy * 0.9);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(4, 58);
    ctx.lineTo(4, 14);
    ctx.quadraticCurveTo(4, 4, 14, 4);
    ctx.lineTo(58, 4);
    ctx.stroke();

    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.moveTo(12, 46);
    ctx.lineTo(12, 20);
    ctx.quadraticCurveTo(12, 12, 20, 12);
    ctx.lineTo(46, 12);
    ctx.stroke();

    ctx.globalAlpha = 0.25;
    ctx.save();
    ctx.translate(8, 8);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(14, 14, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function measureSpacedText(ctx, text, spacing) {
  if (!text) return 0;
  if (!spacing) return ctx.measureText(text).width;
  let width = 0;
  for (let i = 0; i < text.length; i++) {
    width += ctx.measureText(text[i]).width;
    if (i < text.length - 1) width += spacing;
  }
  return width;
}

function drawSpacedText(ctx, text, x, y, spacing, align = 'center') {
  if (!text) return;
  if (!spacing || Math.abs(spacing) < 0.05) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }
  const totalW = measureSpacedText(ctx, text, spacing);
  let cursor = align === 'center' ? x - totalW / 2 : align === 'right' ? x - totalW : x;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cursor, y);
    cursor += ctx.measureText(text[i]).width + spacing;
  }
}

function wrapSpacedLines(ctx, text, maxWidth, spacing) {
  const paragraphs = String(text).split('\n');
  const lines = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (measureSpacedText(ctx, test, spacing) <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/* --------------------------------------------------------------------------
   Standards-Compliant Pure JS PDF-1.4 Builder (embeds JPEG at exact pt size)
   -------------------------------------------------------------------------- */
function dataUrlToBytes(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function buildPdfFromJpeg(jpegBytes, imgPxW, imgPxH, pagePtW, pagePtH) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0];
  let byteLength = 0;

  const pushStr = (s) => {
    const b = enc.encode(s);
    chunks.push(b);
    byteLength += b.length;
  };

  const pushBytes = (b) => {
    chunks.push(b);
    byteLength += b.length;
  };

  const startObj = (num) => {
    offsets[num] = byteLength;
    pushStr(`${num} 0 obj\n`);
  };

  const ptW = pagePtW.toFixed(2);
  const ptH = pagePtH.toFixed(2);

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1. Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2. Pages
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3. Page
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4. Image XObject (JPEG DCTDecode)
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgPxW} /Height ${imgPxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // 5. Content Stream (draw full-bleed image)
  const streamContent = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${streamContent.length} >>\nstream\n${streamContent}endstream\nendobj\n`);

  // Cross-reference table
  const xrefPos = byteLength;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const out = new Uint8Array(byteLength);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}
