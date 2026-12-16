(() => {
'use strict';
/* ───────────────────────── Cerium · core: constants, helpers, capture ───────────────────────── */
const SVGNS = 'http://www.w3.org/2000/svg';
const MAX_NODES = 3000;
const SKIP_TAGS = new Set(['script', 'style', 'link', 'meta', 'noscript', 'template', 'head', 'title', 'base', 'track', 'param', 'datalist']);

const INHERITED = new Set(['color', 'font-family', 'font-size', 'font-style', 'font-weight', 'font-variant-caps', 'line-height', 'letter-spacing', 'word-spacing',
  'text-align', 'text-transform', 'text-indent', 'white-space', 'word-break', 'overflow-wrap', 'visibility', 'cursor', 'list-style-type', 'list-style-position',
  'text-shadow', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity',
  'fill-rule', 'clip-rule', 'text-anchor', 'dominant-baseline', 'pointer-events', 'border-collapse', 'border-spacing', '-webkit-text-fill-color', 'direction',
  'text-underline-offset', 'quotes', 'caption-side', 'empty-cells']);

const SIDES = ['top', 'right', 'bottom', 'left'];
const CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];
const HTML_PROPS = [
  'display', 'position', 'top', 'right', 'bottom', 'left', 'z-index', 'float', 'clear', 'box-sizing', 'overflow-x', 'overflow-y', 'visibility', 'opacity',
  'min-width', 'max-width', 'min-height', 'max-height', 'aspect-ratio',
  ...SIDES.map((s) => `margin-${s}`), ...SIDES.map((s) => `padding-${s}`),
  ...SIDES.flatMap((s) => [`border-${s}-width`, `border-${s}-style`, `border-${s}-color`]),
  ...CORNERS.map((c) => `border-${c}-radius`),
  'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'order', 'justify-content', 'align-items', 'align-content', 'align-self', 'justify-items', 'justify-self', 'row-gap', 'column-gap',
  'grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows', 'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
  'color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-caps', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform',
  'text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'text-underline-offset', 'text-indent', 'text-overflow', 'white-space', 'word-break', 'overflow-wrap',
  'vertical-align', 'text-shadow', 'list-style-type', 'list-style-position', '-webkit-line-clamp', '-webkit-box-orient', '-webkit-text-fill-color', 'direction',
  'background-color', 'background-image', 'background-size', 'background-position-x', 'background-position-y', 'background-repeat', 'background-origin', 'background-clip',
  'box-shadow', 'filter', 'backdrop-filter', 'mix-blend-mode', 'transform', 'transform-origin', 'translate', 'rotate', 'scale', 'clip-path',
  'mask-image', 'mask-size', 'mask-repeat', 'mask-position', 'cursor', 'pointer-events', 'object-fit', 'object-position', 'user-select', 'resize', 'appearance',
  'outline-width', 'outline-style', 'outline-color', 'outline-offset',
  'transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay',
  'animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay', 'animation-iteration-count', 'animation-direction', 'animation-fill-mode',
  'border-collapse', 'border-spacing', 'table-layout', 'caption-side', 'empty-cells',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity', 'fill-rule', 'clip-rule',
  'text-anchor', 'dominant-baseline',
];
const SVG_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity', 'fill-rule', 'clip-rule',
  'opacity', 'color', 'visibility', 'transform', 'stop-color', 'stop-opacity', 'text-anchor', 'dominant-baseline', 'font-family', 'font-size', 'font-weight', 'letter-spacing',
  'cursor', 'pointer-events', 'mix-blend-mode', 'filter', 'clip-path', 'mask-image',
  'transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay',
  'animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay', 'animation-iteration-count', 'animation-direction', 'animation-fill-mode'];
const SKIP_ALWAYS = new Set(['transform-origin']); // handled manually
const UA_FORCE_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'b', 'strong', 'em', 'i', 'a', 'code', 'kbd', 'samp', 'pre', 'small', 'big', 'sub', 'sup', 'button', 'input', 'select', 'textarea', 'th', 'mark', 'u', 's', 'del', 'ins', 'address', 'cite', 'dfn', 'var', 'tt', 'summary', 'legend', 'caption', 'label', 'option', 'optgroup']);
const UA_FORCE_PROPS = new Set(['font-size', 'font-weight', 'font-style', 'font-family', 'color', 'text-decoration-line', 'text-align', 'line-height', 'letter-spacing', 'cursor', 'white-space']);

/* ───────── helpers ───────── */
const absUrl = (u) => {
  if (u == null) return u;
  const t = String(u).trim();
  if (/^javascript:/i.test(t)) return '#';
  if (/^(data:|blob:|mailto:|tel:)/i.test(t)) return t;
  try { return new URL(t, document.baseURI).href; } catch { return t; }
};
function splitTop(str, sep = ',') {
  const out = []; let depth = 0, q = null, cur = '';
  for (const ch of str) {
    if (q) { cur += ch; if (ch === q) q = null; continue; }
    if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
    if (ch === '(') depth++; if (ch === ')') depth--;
    if (ch === sep && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
const kebab = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
const pascal = (s) => {
  let p = String(s).replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  if (!p) p = 'Component';
  if (/^\d/.test(p)) p = 'C' + p;
  return p;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ───────── default (UA) styles per tag ───────── */
let defFrame = null;
const DEF_CACHE = new Map();
function getDefaults(tag, isSvg, props, type) {
  const key = (isSvg ? 'svg:' : '') + tag + (type ? '[' + type + ']' : '');
  if (DEF_CACHE.has(key)) return DEF_CACHE.get(key);
  const out = {};
  try {
    if (!defFrame) {
      defFrame = document.createElement('iframe');
      defFrame.style.cssText = 'position:fixed;left:-99999px;top:0;width:1200px;height:800px;border:0;visibility:hidden;pointer-events:none';
      document.documentElement.appendChild(defFrame);
      const d = defFrame.contentDocument;
      d.open(); d.write('<!DOCTYPE html><html><head></head><body></body></html>'); d.close();
    }
    const d = defFrame.contentDocument, w = defFrame.contentWindow;
    const el = isSvg ? d.createElementNS(SVGNS, tag) : d.createElement(tag);
    if (type) el.setAttribute('type', type);
    d.body.appendChild(el);
    const cs = w.getComputedStyle(el);
    for (const p of props) out[p] = cs.getPropertyValue(p);
    d.body.removeChild(el);
  } catch { /* leave empty: everything gets emitted */ }
  DEF_CACHE.set(key, out);
  return out;
}
function cleanupFrame() { defFrame?.remove(); defFrame = null; DEF_CACHE.clear(); }

/* ───────── style sheets (hover, fonts, keyframes) ───────── */
async function loadSheets() {
  const out = [];
  const cross = [];
  const add = (sheet, base) => out.push({ sheet, base });
  for (const s of document.styleSheets) {
    try { void s.cssRules.length; add(s, s.href || document.baseURI); }
    catch { if (s.href) cross.push(s.href); }
  }
  try { for (const s of document.adoptedStyleSheets || []) add(s, document.baseURI); } catch { /* ignore */ }
  await Promise.all([...new Set(cross)].slice(0, 25).map(async (href) => {
    try {
      const r = await chrome.runtime.sendMessage({ type: 'fetchText', url: href });
      if (!r?.ok) return;
      const sh = new CSSStyleSheet();
      sh.replaceSync(r.text.replace(/@import[^;]*;/g, ''));
      add(sh, href);
    } catch { /* ignore */ }
  }));
  return out;
}
function* iterRules(rules) {
  for (const r of rules) {
    if (r.cssRules && (r instanceof CSSMediaRule)) {
      let ok = true; try { ok = matchMedia(r.conditionText || r.media.mediaText).matches; } catch { /* ignore */ }
      if (ok) yield* iterRules(r.cssRules);
    } else if (r.cssRules && (r instanceof CSSSupportsRule || (typeof CSSLayerBlockRule !== 'undefined' && r instanceof CSSLayerBlockRule))) {
      yield* iterRules(r.cssRules);
    } else yield r;
  }
}
function parseDeclText(text) {
  const out = [];
  for (const d of splitTop(text, ';')) {
    const i = d.indexOf(':');
    if (i < 1) continue;
    const name = d.slice(0, i).trim().toLowerCase();
    let value = d.slice(i + 1).trim().replace(/\s*!important\s*$/i, '');
    if (name && value) out.push([name, value]);
  }
  return out;
}
function resolveVars(value, cs) {
  let v = value, guard = 0;
  while (/var\(/.test(v) && guard++ < 6) {
    v = v.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\)[^()]*)*))?\)/g, (_, name, fb) => {
      const got = cs.getPropertyValue(name).trim();
      return got || (fb ? fb.trim() : '');
    });
  }
  return v;
}
function collectHoverRules(sheets) {
  const list = [];
  for (const { sheet } of sheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const r of iterRules(rules)) {
      if (!(r instanceof CSSStyleRule) || !r.selectorText.includes(':hover')) continue;
      for (const sel of splitTop(r.selectorText)) {
        if (!sel.includes(':hover') || sel.includes('::') || /:hover[^\s>+~]*:(before|after)/.test(sel)) continue;
        const m = sel.match(/^(.*?)([^\s>+~]*)$/);
        const last = m ? m[2] : sel;
        const head = sel.slice(0, sel.length - last.length);
        if (head.includes(':hover') || !last.includes(':hover')) continue;
        const base = sel.replace(/:hover/g, '') || '*';
        list.push({ base: base.trim() || '*', text: r.style.cssText });
      }
    }
  }
  return list;
}
function collectAtRules(sheets, usedFamilies, usedAnims) {
  const fonts = [], keyframes = [], seenF = new Set(), seenK = new Set();
  for (const { sheet, base } of sheets) {
    let rules; try { rules = sheet.cssRules; } catch { continue; }
    for (const r of iterRules(rules)) {
      if (r instanceof CSSFontFaceRule) {
        const fam = r.style.getPropertyValue('font-family').replace(/['"]/g, '').trim().toLowerCase();
        if (!usedFamilies.has(fam)) continue;
        const text = r.cssText.replace(/url\(\s*(['"]?)(.*?)\1\s*\)/g, (_, q, u) => {
          if (/^data:/i.test(u)) return `url(${q}${u}${q})`;
          try { return `url("${new URL(u, base).href}")`; } catch { return `url(${q}${u}${q})`; }
        });
        if (!seenF.has(text)) { seenF.add(text); fonts.push(text); }
      } else if (r instanceof CSSKeyframesRule && usedAnims.has(r.name) && !seenK.has(r.name)) {
        seenK.add(r.name); keyframes.push(r.cssText);
      }
    }
  }
  return { fonts, keyframes };
}

/* ───────── style diff + shorthand collapse ───────── */
function snapshot(cs, props) { const o = {}; for (const p of props) o[p] = cs.getPropertyValue(p); return o; }

const ROOT_FORCE = new Set(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-transform', 'white-space']);
function rawDiff(S, D, parentS, tag, DS) {
  const raw = {};
  for (const p of Object.keys(S)) {
    const v = S[p];
    if (v === '' || v == null || SKIP_ALWAYS.has(p)) continue;
    const inh = INHERITED.has(p);
    const base = inh ? (parentS ? parentS[p] : D[p]) : D[p];
    let emit = v !== base;
    if (!parentS && DS !== null && ROOT_FORCE.has(p)) emit = true;
    if (inh && DS && UA_FORCE_TAGS.has(tag) && UA_FORCE_PROPS.has(p) && D[p] !== DS[p] && v !== D[p]) emit = true;
    if (/^(margin|padding)-/.test(p)) emit = v !== '0px' || (D[p] !== undefined && D[p] !== '0px');
    if (emit) raw[p] = v;
  }
  return raw;
}

const px0 = (v) => v === '0px' || v === '0';
function boxShorthand(S, prefix) {
  const [t, r, b, l] = SIDES.map((s) => S[`${prefix}-${s}`]);
  if (t === r && r === b && b === l) return t;
  if (t === b && r === l) return `${t} ${r}`;
  if (r === l) return `${t} ${r} ${b}`;
  return `${t} ${r} ${b} ${l}`;
}

function finalizeDecls(raw, S, D, o) {
  const out = new Map();
  const R = (p) => Object.prototype.hasOwnProperty.call(raw, p);
  const any = (list) => list.some(R);
  const copy = (list) => { for (const p of list) if (R(p)) out.set(p, raw[p]); };

  // layout
  copy(['display', 'position']);
  const pos = S.position;
  if (pos === 'absolute' || pos === 'fixed') {
    const keep = o.sides || ['top', 'left'];
    for (const sd of ['top', 'right', 'bottom', 'left']) if (keep.includes(sd) && R(sd)) out.set(sd, raw[sd]);
  } else if (pos === 'sticky') { for (const sd of ['top', 'right', 'bottom', 'left']) if (R(sd) && raw[sd] !== '0px') out.set(sd, raw[sd]); }
  else if (pos === 'relative') { for (const sd of ['top', 'right', 'bottom', 'left']) if (R(sd) && raw[sd] !== '0px' && raw[sd] !== 'auto') out.set(sd, raw[sd]); }
  copy(['z-index', 'float', 'clear', 'box-sizing']);
  // flex / grid
  copy(['flex-direction', 'flex-wrap', 'order', 'justify-content', 'align-items', 'align-content', 'align-self', 'justify-items', 'justify-self']);
  if (any(['flex-grow', 'flex-shrink', 'flex-basis'])) out.set('flex', `${S['flex-grow']} ${S['flex-shrink']} ${S['flex-basis']}`);
  if (any(['row-gap', 'column-gap'])) { const r = S['row-gap'], c = S['column-gap']; out.set('gap', r === c ? r : `${r} ${c}`); }
  copy(['grid-template-columns', 'grid-template-rows', 'grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows']);
  if (any(['grid-column-start', 'grid-column-end'])) { const s = S['grid-column-start'], e = S['grid-column-end']; out.set('grid-column', e === 'auto' ? s : `${s} / ${e}`); }
  if (any(['grid-row-start', 'grid-row-end'])) { const s = S['grid-row-start'], e = S['grid-row-end']; out.set('grid-row', e === 'auto' ? s : `${s} / ${e}`); }
  // sizing (explicit sizes found by the auto-size probe)
  if (o.width) out.set('width', o.width);
  if (o.height) out.set('height', o.height);
  copy(['max-width', 'max-height', 'aspect-ratio']);
  for (const p of ['min-width', 'min-height']) if (R(p) && raw[p] !== 'auto') out.set(p, raw[p]);
  // spacing
  if (any(SIDES.map((s) => `margin-${s}`))) {
    const M = { ...S }; if (o.autoX) { M['margin-left'] = 'auto'; M['margin-right'] = 'auto'; }
    out.set('margin', boxShorthand(M, 'margin'));
  }
  if (any(SIDES.map((s) => `padding-${s}`))) out.set('padding', boxShorthand(S, 'padding'));
  // border
  const sideVal = {};
  if (S['border-top-width'] !== undefined) for (const s of SIDES) {
    const keys = [`border-${s}-width`, `border-${s}-style`, `border-${s}-color`];
    const w = S[keys[0]], st = S[keys[1]], c = S[keys[2]];
    const visible = st !== 'none' && st !== 'hidden' && !px0(w);
    const defVisible = D[keys[1]] && D[keys[1]] !== 'none' && !px0(D[keys[0]] || '0px');
    if (keys.some(R) && (visible || defVisible)) sideVal[s] = visible ? `${w} ${st} ${c}` : 'none';
    else if (visible) sideVal[s] = `${w} ${st} ${c}`;
  }
  const sv = SIDES.map((s) => sideVal[s]);
  if (sv.every(Boolean) && sv.every((v) => v === sv[0])) out.set('border', sv[0]);
  else for (const s of SIDES) if (sideVal[s]) out.set(`border-${s}`, sideVal[s]);
  // radius
  if (any(CORNERS.map((c) => `border-${c}-radius`))) {
    const rv = CORNERS.map((c) => S[`border-${c}-radius`]);
    if (rv.every((v) => v === rv[0])) out.set('border-radius', rv[0]);
    else if (rv.every((v) => !/\s/.test(v))) out.set('border-radius', rv.join(' '));
    else CORNERS.forEach((c, i) => out.set(`border-${c}-radius`, rv[i]));
  }
  // outline
  if (S['outline-style'] !== 'none' && S['outline-style'] && !px0(S['outline-width'])) {
    if (any(['outline-width', 'outline-style', 'outline-color'])) out.set('outline', `${S['outline-width']} ${S['outline-style']} ${S['outline-color']}`);
    if (R('outline-offset')) out.set('outline-offset', raw['outline-offset']);
  } else if (D['outline-style'] && D['outline-style'] !== 'none' && R('outline-style')) out.set('outline', 'none');
  // overflow / visibility / opacity
  if (any(['overflow-x', 'overflow-y'])) { const x = S['overflow-x'], y = S['overflow-y']; out.set('overflow', x === y ? x : `${x} ${y}`); }
  copy(['visibility', 'opacity']);
  // typography
  copy(['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'font-variant-caps', 'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform']);
  if (S['text-decoration-line'] && S['text-decoration-line'] !== 'none') {
    if (any(['text-decoration-line', 'text-decoration-style', 'text-decoration-color'])) out.set('text-decoration', `${S['text-decoration-line']} ${S['text-decoration-style']} ${S['text-decoration-color']}`);
  } else if (R('text-decoration-line')) out.set('text-decoration', 'none');
  copy(['text-underline-offset', 'text-indent', 'text-overflow', 'white-space', 'word-break', 'overflow-wrap', 'vertical-align', 'text-shadow', 'list-style-type', 'list-style-position', '-webkit-line-clamp', '-webkit-box-orient', 'direction']);
  if (R('-webkit-text-fill-color') && S['-webkit-text-fill-color'] !== S.color) out.set('-webkit-text-fill-color', S['-webkit-text-fill-color']);
  // background
  copy(['background-color']);
  const hasImg = S['background-image'] && S['background-image'] !== 'none';
  if (hasImg) {
    out.set('background-image', S['background-image']);
    if (S['background-size'] !== 'auto') out.set('background-size', S['background-size']);
    const pos = `${S['background-position-x']} ${S['background-position-y']}`;
    if (pos !== '0% 0%') out.set('background-position', pos);
    if (S['background-repeat'] !== 'repeat') out.set('background-repeat', S['background-repeat']);
    if (S['background-origin'] !== 'padding-box') out.set('background-origin', S['background-origin']);
  }
  if (S['background-clip'] && S['background-clip'] !== 'border-box') {
    if (S['background-clip'] === 'text') { out.set('-webkit-background-clip', 'text'); out.set('background-clip', 'text'); }
    else out.set('background-clip', S['background-clip']);
  }
  // effects
  copy(['box-shadow', 'filter', 'backdrop-filter', 'mix-blend-mode']);
  if (S.transform && S.transform !== 'none') { out.set('transform', S.transform); if (S['transform-origin']) out.set('transform-origin', S['transform-origin']); }
  copy(['translate', 'rotate', 'scale', 'clip-path', 'mask-image', 'mask-size', 'mask-repeat', 'mask-position', 'cursor', 'pointer-events', 'object-fit', 'object-position', 'user-select', 'resize', 'appearance']);
  copy(['border-collapse', 'border-spacing', 'table-layout', 'caption-side', 'empty-cells']);
  // transition / animation
  const durs = splitTop(S['transition-duration'] || '');
  if (durs.some((d) => parseFloat(d) > 0)) {
    const props = splitTop(S['transition-property']), fns = splitTop(S['transition-timing-function']), dl = splitTop(S['transition-delay']);
    out.set('transition', props.map((p, i) => `${p} ${durs[i % durs.length]} ${fns[i % fns.length]} ${dl[i % dl.length]}`).join(', '));
  }
  if (S['animation-name'] && S['animation-name'] !== 'none') {
    const names = splitTop(S['animation-name']);
    const g = (k, i) => { const l = splitTop(S[k]); return l[i % l.length]; };
    out.set('animation', names.map((n, i) => `${n} ${g('animation-duration', i)} ${g('animation-timing-function', i)} ${g('animation-delay', i)} ${g('animation-iteration-count', i)} ${g('animation-direction', i)} ${g('animation-fill-mode', i)}`).join(', '));
    o.anims && names.forEach((n) => o.anims.add(n));
  }
  // svg paint
  copy(['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'fill-opacity', 'fill-rule', 'clip-rule', 'stop-color', 'stop-opacity', 'text-anchor', 'dominant-baseline']);
  return out;
}

/* ───────── attributes ───────── */
const DROP_ATTRS = new Set(['class', 'style', 'nonce', 'integrity', 'loading', 'decoding', 'fetchpriority', 'crossorigin', 'referrerpolicy', 'autofocus', 'contenteditable', 'spellcheck',
  'jsaction', 'jscontroller', 'jsname', 'is', 'slot', 'part', 'xmlns', 'xmlns:xlink', 'srcset', 'sizes', 'data-src', 'data-srcset', 'draggable', 'inert', 'role-description']);
const URL_ATTRS = new Set(['src', 'href', 'poster', 'action', 'data', 'xlink:href', 'cite', 'formaction']);
function scanRefs(root) {
  const ids = new Set();
  const add = (v) => String(v || '').split(/\s+/).forEach((x) => x && ids.add(x));
  for (const el of [root, ...root.querySelectorAll('*')]) {
    for (const a of ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'list', 'form']) if (el.hasAttribute(a)) add(el.getAttribute(a));
    for (const a of ['href', 'xlink:href']) { const v = el.getAttribute(a); if (v && v[0] === '#' && v.length > 1) ids.add(v.slice(1)); }
    for (const a of el.attributes) { const m = /url\(#([^)]+)\)/.exec(a.value); if (m) ids.add(m[1]); }
  }
  return ids;
}
function buildAttrs(el, tag, isSvg, keepIds, root) {
  const attrs = [];
  for (const a of el.attributes) {
    let n = a.name, v = a.value;
    const ln = n.toLowerCase();
    if (DROP_ATTRS.has(ln)) continue;
    if (/^on/i.test(ln) || ln.startsWith('data-') || /^(ng-|_ng|v-|x-|@|:|\*ng)/.test(ln)) continue;
    if (ln === 'id' && !(isSvg || keepIds.has(v))) continue;
    if (URL_ATTRS.has(ln)) {
      if ((ln === 'href' || ln === 'xlink:href') && v[0] === '#') { /* keep local refs */ }
      else v = absUrl(v);
    }
    attrs.push([n, v]);
  }
  return attrs;
}

/* ───────── DOM → tree ───────── */
async function capture(rootEl, onProgress) {
  const sheets = await loadSheets();
  const hoverRules = collectHoverRules(sheets);
  const usedFamilies = new Set(), usedAnims = new Set();
  const keepIds = scanRefs(rootEl);
  let count = 0;

  function autoSizeExplicit(el, dim) {
    const st = el.style;
    const prev = st.getPropertyValue(dim), prio = st.getPropertyPriority(dim);
    const before = el.getBoundingClientRect()[dim];
    st.setProperty(dim, 'auto', 'important');
    const after = el.getBoundingClientRect()[dim];
    prev ? st.setProperty(dim, prev, prio) : st.removeProperty(dim);
    return Math.abs(before - after) > 0.5;
  }

  const rectKey = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((n) => Math.round(n * 10)).join(','); };
  function probeSides(el) {
    const keep = ['top', 'right', 'bottom', 'left'];
    const base = rectKey(el), st = el.style, saved = {};
    for (const sd of keep) saved[sd] = [st.getPropertyValue(sd), st.getPropertyPriority(sd)];
    for (const sd of ['right', 'bottom', 'left', 'top']) {
      if (keep.length <= 1) break;
      const [pv, pp] = saved[sd];
      st.setProperty(sd, 'auto', 'important');
      if (rectKey(el) === base) keep.splice(keep.indexOf(sd), 1);
      else pv ? st.setProperty(sd, pv, pp) : st.removeProperty(sd);
    }
    for (const sd of ['top', 'right', 'bottom', 'left']) { const [pv, pp] = saved[sd]; pv ? st.setProperty(sd, pv, pp) : st.removeProperty(sd); }
    return keep;
  }
  function probeAutoX(el) {
    const st = el.style, base = rectKey(el);
    const pl = st.getPropertyValue('margin-left'), pr = st.getPropertyValue('margin-right');
    st.setProperty('margin-left', 'auto', 'important'); st.setProperty('margin-right', 'auto', 'important');
    const same = rectKey(el) === base;
    pl ? st.setProperty('margin-left', pl) : st.removeProperty('margin-left'); pr ? st.setProperty('margin-right', pr) : st.removeProperty('margin-right');
    return same;
  }

  function textKids(el) {
    if (el.shadowRoot) return [...el.shadowRoot.childNodes];
    if (el.localName === 'slot') { const a = el.assignedNodes?.({ flatten: true }) || []; return a.length ? a : [...el.childNodes]; }
    return [...el.childNodes];
  }

  function pseudoOf(el, which, S, parentTag) {
    let ps; try { ps = getComputedStyle(el, which); } catch { return null; }
    const content = ps.getPropertyValue('content');
    if (!content || content === 'none' || content === 'normal') return null;
    const PS = snapshot(ps, HTML_PROPS);
    const D = getDefaults('span', false, HTML_PROPS);
    const raw = rawDiff(PS, D, S, 'span', null);
    const o = { anims: usedAnims };
    const inlineish = PS.display === 'inline';
    if (!inlineish && content === '""') {
      if (/px$/.test(ps.width) && ps.width !== 'auto') o.width = ps.width;
      if (/px$/.test(ps.height) && ps.height !== 'auto') o.height = ps.height;
    }
    const decls = finalizeDecls(raw, PS, D, o);
    const visual = o.width || o.height || [...decls.keys()].some((k) => /^(background|border|box-shadow)/.test(k));
    if (content === '""' && !visual) return null;
    const res = new Map([['content', content]]);
    for (const [k, v] of decls) res.set(k, v);
    collectFamilies(res.get('font-family'));
    return res;
  }

  function collectFamilies(ff) { if (!ff) return; for (const f of splitTop(ff)) usedFamilies.add(f.replace(/['"]/g, '').trim().toLowerCase()); }

  function walk(el, parentS, isRoot, inSvg) {
    const isSvg = el.namespaceURI === SVGNS;
    const tag = el.localName;
    if (!isSvg && SKIP_TAGS.has(tag)) return null;
    if (!isSvg && tag === 'source' && el.parentElement?.localName === 'picture') return null;
    const cs = getComputedStyle(el);
    const svgChild = isSvg && tag !== 'svg';
    if (!svgChild && cs.display === 'none') return null;
    if (++count > MAX_NODES) throw new Error(`TOO_BIG:${count}`);

    let outTag = tag;
    if (!isSvg && tag.includes('-')) outTag = 'div';
    if (!isSvg && tag === 'canvas') outTag = 'img';
    const props = svgChild ? SVG_PROPS : HTML_PROPS;
    const S = snapshot(cs, props);
    const D = getDefaults(outTag, isSvg, props, tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : '');
    const DS = isSvg ? null : getDefaults('span', false, props);
    let raw = rawDiff(S, D, isRoot ? null : parentS, outTag, DS);
    if (svgChild) { for (const k of Object.keys(raw)) if (el.hasAttribute(k)) delete raw[k]; }

    const o = { anims: usedAnims };
    if (!svgChild) {
      const rect = el.getBoundingClientRect();
      const repl = /^(img|svg|video|canvas|iframe|audio|embed|object)$/.test(tag);
      if (/px$/.test(cs.width) && rect.width > 0 && (repl || autoSizeExplicit(el, 'width'))) o.width = cs.width;
      if (/px$/.test(cs.height) && rect.height > 0 && (repl || autoSizeExplicit(el, 'height'))) o.height = cs.height;
    }
    if (!svgChild) {
      const abs = S.position === 'absolute' || S.position === 'fixed';
      if (abs && !isRoot) o.sides = probeSides(el);
      else if (!abs && o.width && S['margin-left'] === S['margin-right'] && S['margin-left'] !== '0px' && /^(block|flex|grid|table)$/.test(S.display)) o.autoX = probeAutoX(el);
    }
    let decls = finalizeDecls(raw, S, D, o);
    if (outTag === 'option' || outTag === 'optgroup') decls = new Map();
    if (isRoot && (S.position === 'absolute' || S.position === 'fixed')) {
      decls.set('position', 'relative');
      for (const sd of ['top', 'right', 'bottom', 'left', 'inset']) decls.delete(sd);
    }
    collectFamilies(decls.get('font-family'));

    const node = { type: 'el', tag: outTag, svg: isSvg, attrs: buildAttrs(el, tag, isSvg || inSvg, keepIds, rootEl), decls, before: null, after: null, hover: null, children: [], cls: '', owner: false, inline: /^inline/.test(S.display || '') && tag !== 'br', _el: el, _cs: cs };

    if (!svgChild) {
      node.before = pseudoOf(el, '::before', S, outTag);
      node.after = pseudoOf(el, '::after', S, outTag);
    }

    // tag specific attributes / content
    if (tag === 'img') {
      let src = el.currentSrc || el.getAttribute('src') || '';
      if ((!src || /^data:image\/(gif|svg)/.test(src) && el.dataset?.src) && (el.dataset?.src || el.dataset?.original)) src = el.dataset.src || el.dataset.original;
      node.attrs = node.attrs.filter(([n]) => n !== 'src');
      node.attrs.unshift(['src', absUrl(src)]);
    }
    if (tag === 'canvas') {
      let url = ''; try { url = el.toDataURL('image/png'); } catch { /* tainted */ }
      node.attrs = [['src', url || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='], ['alt', 'canvas']];
    }
    if (tag === 'input') {
      node.attrs = node.attrs.filter(([n]) => n !== 'checked' && n !== 'value');
      if (el.type === 'checkbox' || el.type === 'radio') { if (el.checked) node.attrs.push(['checked', '']); }
      else if (el.type !== 'file' && el.type !== 'password' && el.value !== '') node.attrs.push(['value', el.value]);
    }
    if (tag === 'textarea') { node.children.push({ type: 'text', text: el.value, pre: true, raw: true }); }
    if (tag === 'select') { node.attrs = node.attrs.filter(([n]) => n !== 'value'); const sel = el.options?.[el.selectedIndex]; if (sel) node.selectedValue = sel.value; }
    if (tag === 'option') { node.attrs = node.attrs.filter(([n]) => n !== 'selected'); }
    if (tag === 'video' || tag === 'audio') { node.attrs = node.attrs.filter(([n]) => n !== 'autoplay'); }
    if (tag === 'iframe') node.attrs = node.attrs.filter(([n]) => n !== 'srcdoc');

    if (VOID_TAGS.has(outTag) || tag === 'textarea' || tag === 'canvas' || tag === 'iframe') return finishNode(node, cs, S);

    // children
    const items = [];
    for (const k of textKids(el)) {
      if (k.nodeType === 3) { items.push({ kind: 'text', raw: k.data }); }
      else if (k.nodeType === 1) {
        const child = walk(k, S, false, inSvg || tag === 'svg');
        if (child) items.push({ kind: 'node', node: child });
      }
    }
    // svg: pull in referenced defs that live outside the picked element
    if (tag === 'svg') appendExternalDefs(el, node, items);

    const pre = /^pre/.test(S['white-space'] || '');
    const flexGrid = /(flex|grid)$/.test(S.display || '') || /^(flex|grid|inline-flex|inline-grid)$/.test(S.display || '');
    node.children = normalizeItems(items, pre, flexGrid, isSvg);
    return finishNode(node, cs, S);
  }

  function finishNode(node, cs, S) { node._S = S; return node; }

  function appendExternalDefs(svgEl, node, items) {
    const wanted = new Set();
    for (const el of [svgEl, ...svgEl.querySelectorAll('*')]) {
      for (const a of el.attributes) {
        const m1 = /url\(#([^)]+)\)/.exec(a.value); if (m1) wanted.add(m1[1]);
        if ((a.name === 'href' || a.name === 'xlink:href') && a.value[0] === '#') wanted.add(a.value.slice(1));
      }
    }
    const present = new Set([...svgEl.querySelectorAll('[id]')].map((e) => e.id));
    const extra = [];
    for (const id of wanted) {
      if (present.has(id)) continue;
      const target = document.getElementById(id);
      if (!target || svgEl.contains(target)) continue;
      extra.push(target.outerHTML);
    }
    if (extra.length) items.unshift({ kind: 'node', node: { type: 'rawsvg', html: `<defs>${extra.join('')}</defs>`, inline: false } });
  }

  function normalizeItems(items, pre, flexGrid, isSvg) {
    // merge adjacent text
    const merged = [];
    for (const it of items) {
      const last = merged[merged.length - 1];
      if (it.kind === 'text' && last && last.kind === 'text') last.raw += it.raw; else merged.push({ ...it });
    }
    const out = [];
    merged.forEach((it, i) => {
      if (it.kind === 'node') { out.push(it.node); return; }
      if (pre) { if (it.raw) out.push({ type: 'text', text: it.raw, pre: true }); return; }
      let s = it.raw.replace(/[ \t\r\n\f]+/g, ' ');
      const prev = merged[i - 1], next = merged[i + 1];
      const inl = (x) => x && (x.kind === 'text' || x.node.inline);
      if (flexGrid || isSvg || !inl(prev)) s = s.replace(/^ /, '');
      if (flexGrid || isSvg || !inl(next)) s = s.replace(/ $/, '');
      if (s) out.push({ type: 'text', text: s, pre: false });
    });
    return out;
  }

  const rootS = null;
  const tree = walk(rootEl, rootS, true, false);

  // hover rules
  if (hoverRules.length) {
    (function visit(n) {
      if (n.type !== 'el') return;
      for (const h of hoverRules) {
        let ok = false; try { ok = n._el.matches(h.base); } catch { ok = false; }
        if (!ok) continue;
        n.hover = n.hover || new Map();
        for (const [name, val] of parseDeclText(h.text)) n.hover.set(name, resolveVars(val, n._cs));
      }
      n.children.forEach(visit);
    })(tree);
  }

  const { fonts, keyframes } = collectAtRules(sheets, usedFamilies, usedAnims);
  // preview backdrop colour
  let bg = '#ffffff';
  for (let e = rootEl; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent') { bg = c; break; }
  }
  const rect = rootEl.getBoundingClientRect();
  return { tree, count, fonts, keyframes, bg, width: Math.round(rect.width), height: Math.round(rect.height), el: rootEl };
}

const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

function suggestName(el) {
  const label = el.getAttribute('aria-label') || el.getAttribute('alt') || el.id || '';
  const bad = /^(css|sc|jsx|svelte|js|_|[a-z]{1,2}\d)|\d{3,}|^(flex|grid|block|inline|hidden|relative|absolute|container|wrapper|row|col|w|h|p|m|px|py|mx|my|text|bg|font|border|rounded|gap|items|justify|space|overflow|z|top|left|right|bottom|shadow|opacity|transition|transform|cursor|select|ring|sr|is|has)(-|$)/i;
  const cands = [label, ...[...el.classList]].filter(Boolean).filter((t) => t.length > 2 && t.length < 28 && !bad.test(t) && /^[A-Za-z][\w-]*$/.test(t));
  if (cands.length) return pascal(cands[0].replace(/[_-]+/g, ' '));
  const map = { nav: 'Navbar', header: 'Header', footer: 'Footer', section: 'Section', article: 'Article', aside: 'Sidebar', form: 'Form', button: 'Button', ul: 'List', ol: 'List', li: 'ListItem', a: 'Link', img: 'Image', table: 'Table', main: 'Main', h1: 'Heading', h2: 'Heading', h3: 'Heading', p: 'Text', svg: 'Icon', input: 'Input', div: 'Block' };
  return map[el.localName] || 'Component';
}
/* ───────────────────────── Cerium · generators ───────────────────────── */
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s) => esc(s).replace(/"/g, '&quot;');
const BOOL_ATTRS = new Set(['disabled', 'checked', 'readonly', 'required', 'multiple', 'hidden', 'controls', 'autoplay', 'loop', 'muted', 'selected', 'open', 'novalidate', 'playsinline', 'reversed', 'default', 'async', 'defer', 'ismap', 'nomodule', 'allowfullscreen', 'formnovalidate', 'inert']);
const JSX_RENAME = { class: 'className', for: 'htmlFor', tabindex: 'tabIndex', colspan: 'colSpan', rowspan: 'rowSpan', readonly: 'readOnly', maxlength: 'maxLength', minlength: 'minLength',
  autocomplete: 'autoComplete', autoplay: 'autoPlay', crossorigin: 'crossOrigin', srcset: 'srcSet', enctype: 'encType', cellpadding: 'cellPadding', cellspacing: 'cellSpacing',
  usemap: 'useMap', frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', novalidate: 'noValidate', datetime: 'dateTime', hreflang: 'hrefLang', srclang: 'srcLang',
  playsinline: 'playsInline', accesskey: 'accessKey', charset: 'charSet', contenteditable: 'contentEditable', formaction: 'formAction', formnovalidate: 'formNoValidate',
  inputmode: 'inputMode', itemprop: 'itemProp', itemscope: 'itemScope', itemtype: 'itemType', 'accept-charset': 'acceptCharset', 'http-equiv': 'httpEquiv', rowspan_: 'rowSpan', nomodule: 'noModule', ismap: 'isMap', controlslist: 'controlsList', srcdoc: 'srcDoc' };

/* ───── class names + dedupe ───── */
function assignClasses(tree, base) {
  const map = new Map(), counters = {};
  (function v(n, isRoot) {
    if (n.type !== 'el') return;
    const has = n.decls.size || n.before || n.after || (n.hover && n.hover.size);
    const key = JSON.stringify([[...n.decls], n.before ? [...n.before] : 0, n.after ? [...n.after] : 0, n.hover ? [...n.hover] : 0]);
    if (isRoot) { n.cls = has ? base : ''; n.owner = !!has; }
    else if (!has) { n.cls = ''; n.owner = false; }
    else if (map.has(key)) { n.cls = map.get(key); n.owner = false; }
    else { counters[n.tag] = (counters[n.tag] || 0) + 1; n.cls = `${base}__${n.tag}-${counters[n.tag]}`; n.owner = true; map.set(key, n.cls); }
    n.children.forEach((c) => v(c, false));
  })(tree, true);
}

const fmtDecls = (map, ind = '  ') => [...map].map(([k, v]) => `${ind}${k}: ${v};`).join('\n');

function genCSS(res, o) {
  const rules = [], seen = new Set();
  (function v(n) {
    if (n.type !== 'el') return;
    if (n.owner && n.cls && !seen.has(n.cls)) {
      seen.add(n.cls);
      const s = '.' + n.cls;
      if (n.decls.size) rules.push(`${s} {\n${fmtDecls(n.decls)}\n}`);
      if (n.before) rules.push(`${s}::before {\n${fmtDecls(n.before)}\n}`);
      if (n.after) rules.push(`${s}::after {\n${fmtDecls(n.after)}\n}`);
      if (o.hover && n.hover && n.hover.size) rules.push(`${s}:hover {\n${fmtDecls(n.hover)}\n}`);
    }
    n.children.forEach(v);
  })(res.tree);
  const parts = [];
  if (o.fonts && res.fonts.length) parts.push(res.fonts.join('\n\n'));
  if (res.keyframes.length) parts.push(res.keyframes.join('\n\n'));
  parts.push(...rules);
  return parts.join('\n\n') + '\n';
}

/* ───── HTML ───── */
function htmlAttrs(n) {
  let a = n.cls ? ` class="${n.cls}"` : '';
  for (const [k, v] of n.attrs) a += v === '' && BOOL_ATTRS.has(k.toLowerCase()) ? ` ${k}` : ` ${k}="${escAttr(v)}"`;
  return a;
}
function htmlInline(n) {
  if (n.type === 'text') return esc(n.text);
  if (n.type === 'rawsvg') return n.html;
  const open = `<${n.tag}${htmlAttrs(n)}`;
  if (VOID_TAGS.has(n.tag)) return `${open}>`;
  return `${open}>${n.children.map(htmlInline).join('')}</${n.tag}>`;
}
function htmlBlock(n, ind) {
  const pad = '  '.repeat(ind);
  if (n.type === 'text') return pad + esc(n.text);
  if (n.type === 'rawsvg') return pad + n.html;
  const open = `<${n.tag}${htmlAttrs(n)}`;
  if (VOID_TAGS.has(n.tag)) return `${pad}${open}>`;
  if (!n.children.length) return `${pad}${open}></${n.tag}>`;
  const blocky = n.children.every((c) => c.type === 'rawsvg' || (c.type === 'el' && !c.inline));
  if (!blocky) return pad + htmlInline(n);
  return `${pad}${open}>\n${n.children.map((c) => htmlBlock(c, ind + 1)).join('\n')}\n${pad}</${n.tag}>`;
}
function genMarkup(res) { return htmlBlock(res.tree, 0) + '\n'; }
function genFullPage(res, o, css, markup) {
  const indent = (s, n) => s.trim().split('\n').map((l) => '  '.repeat(n) + l).join('\n');
  return `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>${esc(o.name)}</title>\n  <style>\n${indent(css, 2)}\n  </style>\n</head>\n<body>\n${indent(markup, 1)}\n</body>\n</html>\n`;
}

/* ───── JSX ───── */
const camelStyle = (p) => (p.startsWith('--') ? `'${p}'` : p.replace(/^-ms-/, 'ms-').replace(/^-/, '').replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace(/^(webkit|moz)/, (m) => m[0].toUpperCase() + m.slice(1)));
const jsStr = (v) => `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
function styleObj(map) { return '{{ ' + [...map].map(([k, v]) => `${camelStyle(k)}: ${jsStr(v)}`).join(', ') + ' }}'; }
const escTpl = (s) => s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
function jsxName(k, svg) {
  const l = k.toLowerCase();
  if (l === 'xlink:href') return 'xlinkHref';
  if (l === 'xml:space') return 'xmlSpace';
  if (l === 'xml:lang') return 'xmlLang';
  if (l.startsWith('aria-') || l.startsWith('data-')) return l;
  if (svg) return k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  return JSX_RENAME[l] || k;
}
const jsxVal = (v) => (/["&\n\r{}\\]/.test(v) ? `{${JSON.stringify(v)}}` : `"${v}"`);

const TW_STATIC = {
  'display:flex': 'flex', 'display:grid': 'grid', 'display:block': 'block', 'display:inline-block': 'inline-block', 'display:inline': 'inline', 'display:inline-flex': 'inline-flex',
  'display:inline-grid': 'inline-grid', 'display:none': 'hidden', 'display:table': 'table', 'display:contents': 'contents', 'display:list-item': 'list-item',
  'position:relative': 'relative', 'position:absolute': 'absolute', 'position:fixed': 'fixed', 'position:sticky': 'sticky',
  'flex-direction:column': 'flex-col', 'flex-direction:row': 'flex-row', 'flex-direction:column-reverse': 'flex-col-reverse', 'flex-direction:row-reverse': 'flex-row-reverse',
  'flex-wrap:wrap': 'flex-wrap', 'flex-wrap:nowrap': 'flex-nowrap',
  'align-items:center': 'items-center', 'align-items:flex-start': 'items-start', 'align-items:flex-end': 'items-end', 'align-items:baseline': 'items-baseline', 'align-items:stretch': 'items-stretch',
  'justify-content:center': 'justify-center', 'justify-content:space-between': 'justify-between', 'justify-content:flex-end': 'justify-end', 'justify-content:flex-start': 'justify-start', 'justify-content:space-around': 'justify-around',
  'text-align:center': 'text-center', 'text-align:left': 'text-left', 'text-align:right': 'text-right',
  'font-weight:700': 'font-bold', 'font-weight:600': 'font-semibold', 'font-weight:500': 'font-medium', 'font-weight:400': 'font-normal', 'font-weight:300': 'font-light',
  'font-style:italic': 'italic', 'text-transform:uppercase': 'uppercase', 'text-transform:capitalize': 'capitalize', 'text-transform:lowercase': 'lowercase',
  'overflow:hidden': 'overflow-hidden', 'overflow:auto': 'overflow-auto', 'overflow:scroll': 'overflow-scroll', 'cursor:pointer': 'cursor-pointer',
  'box-sizing:border-box': 'box-border', 'white-space:nowrap': 'whitespace-nowrap', 'visibility:hidden': 'invisible', 'pointer-events:none': 'pointer-events-none',
  'object-fit:cover': 'object-cover', 'object-fit:contain': 'object-contain', 'text-overflow:ellipsis': 'text-ellipsis',
};
const twVal = (v) => String(v).replace(/_/g, '\\_').replace(/\s+/g, '_').replace(/"/g, "'");
function twTokens(map, variant) {
  const out = [];
  for (const [k, v] of map) {
    const t = (k === 'content' && variant) ? `content-[${twVal(v)}]` : (TW_STATIC[`${k}:${v}`] || `[${k}:${twVal(v)}]`);
    out.push(variant ? `${variant}:${t}` : t);
  }
  return out;
}
function twClass(n) {
  const t = twTokens(n.decls, '');
  if (n.before) t.push(...twTokens(n.before, 'before'));
  if (n.after) t.push(...twTokens(n.after, 'after'));
  if (n.hover) t.push(...twTokens(n.hover, 'hover'));
  return t.join(' ');
}

const jsxUnsafe = (s) => /[{}<>]|&[#\w]+;/.test(s);
function jsxRun(n, ind, mode) {
  // inline text + inline single-line elements on one line, so spaces stay where they were
  const parts = [];
  for (let i = 0; i < n.children.length; i++) {
    const c = n.children[i];
    if (c.type === 'text') {
      if (c.pre || jsxUnsafe(c.text)) parts.push(`{${JSON.stringify(c.text)}}`);
      else {
        let t = c.text;
        if (i === 0 && t.startsWith(' ')) { parts.push('{" "}'); t = t.slice(1); }
        const trail = i === n.children.length - 1 && t.endsWith(' ');
        if (trail) t = t.slice(0, -1);
        parts.push(t); if (trail) parts.push('{" "}');
      }
    } else { const l = jsxNode(c, 0, mode); if (l.length !== 1) return null; parts.push(l[0]); }
  }
  const line = parts.join('');
  return line.length > 400 ? null : ['  '.repeat(ind) + line];
}
function jsxText(t) {
  if (t.pre) return [`{${JSON.stringify(t.text)}}`];
  if (t.text === ' ') return ['{" "}'];
  const lead = t.text.startsWith(' '), trail = t.text.length > 1 && t.text.endsWith(' ');
  const core = t.text.trim();
  const lines = [];
  if (lead) lines.push('{" "}');
  if (core) lines.push(jsxUnsafe(core) ? `{${JSON.stringify(core)}}` : core);
  if (trail) lines.push('{" "}');
  return lines;
}
function jsxAttrs(n, mode) {
  const parts = [];
  if (mode === 'tailwind') { const c = twClass(n); if (c) parts.push(`className=${jsxVal(c)}`); }
  else if (mode === 'inline') { if (n.decls.size) parts.push(`style=${styleObj(n.decls)}`); }
  else if (n.cls) parts.push(`className="${n.cls}"`);
  for (const [k0, v] of n.attrs) {
    let k = k0, val = v;
    const l = k.toLowerCase();
    if (n.tag === 'input' && l === 'value') k = 'defaultValue';
    else if (n.tag === 'input' && l === 'checked') k = 'defaultChecked';
    const name = k === 'defaultValue' || k === 'defaultChecked' ? k : jsxName(k, n.svg);
    if (BOOL_ATTRS.has(l) && (val === '' || val.toLowerCase() === l)) parts.push(name);
    else parts.push(`${name}=${jsxVal(val)}`);
  }
  if (n.tag === 'select' && n.selectedValue != null) parts.push(`defaultValue=${jsxVal(n.selectedValue)}`);
  if (n.tag === 'textarea') { const t = n.children.find((c) => c.type === 'text'); parts.push(`defaultValue=${jsxVal(t ? t.text : '')}`); }
  return parts.length ? ' ' + parts.join(' ') : '';
}
function jsxNode(n, ind, mode) {
  const pad = '  '.repeat(ind);
  if (n.type === 'rawsvg') return [`${pad}<defs dangerouslySetInnerHTML={{ __html: ${JSON.stringify(n.html.replace(/^<defs>|<\/defs>$/g, ''))} }} />`];
  const attrs = jsxAttrs(n, mode);
  const open = `<${n.tag}${attrs}`;
  const kids = n.tag === 'textarea' ? [] : n.children;
  if (VOID_TAGS.has(n.tag) || !kids.length) return [`${pad}${open} />`];
  if (kids.length === 1 && kids[0].type === 'text') {
    const tl = jsxText(kids[0]);
    if (tl.length === 1 && tl[0].length < 70 && !/^\{" "\}$/.test(tl[0])) return [`${pad}${open}>${tl[0]}</${n.tag}>`];
  }
  const hasText = kids.some((c) => c.type === 'text');
  if (hasText && kids.every((c) => c.type === 'text' || (c.type === 'el' && c.inline))) {
    const run = jsxRun(n, ind + 1, mode);
    if (run) return [`${pad}${open}>`, ...run, `${pad}</${n.tag}>`];
  }
  const lines = [`${pad}${open}>`];
  for (const c of kids) {
    if (c.type === 'text') jsxText(c).forEach((l) => lines.push('  '.repeat(ind + 1) + l));
    else lines.push(...jsxNode(c, ind + 1, mode));
  }
  lines.push(`${pad}</${n.tag}>`);
  return lines;
}
function hasExtras(tree) {
  let x = false;
  (function v(n) { if (n.type !== 'el') return; if (n.before || n.after || (n.hover && n.hover.size)) x = true; n.children.forEach(v); })(tree);
  return x;
}
function jsxFile(res, o, mode, css) {
  const L = [`// Copied from ${location.hostname} with Cerium`];
  if (mode === 'inline' && hasExtras(res.tree)) L.push('// Note: hover and ::before / ::after styles are not possible with inline styles. Use "Single file" or "Separate CSS" to keep them.');
  if (mode === 'css') L.push(`import "./${o.name}.css";`);
  let extra = '';
  if (mode === 'tailwind') extra = [o.fonts ? res.fonts.join('\n\n') : '', res.keyframes.join('\n\n')].filter(Boolean).join('\n\n');
  if (mode === 'single') L.push('', 'const css = `' + escTpl(css.trim()) + '\n`;');
  if (mode === 'tailwind' && extra) L.push('', 'const css = `' + escTpl(extra) + '\n`;');
  L.push('', `export default function ${o.name}() {`, '  return (');
  const wrap = mode === 'single' || (mode === 'tailwind' && extra);
  if (wrap) { L.push('    <>', '      <style>{css}</style>', ...jsxNode(res.tree, 3, mode), '    </>'); }
  else L.push(...jsxNode(res.tree, 2, mode));
  L.push('  );', '}', '');
  return L.join('\n');
}

/* ───── entry ───── */
function generate(res, o) {
  assignClasses(res.tree, kebab(o.name) || 'component');
  const css = genCSS(res, o);
  const markup = genMarkup(res);
  const files = [];
  if (o.format === 'react') {
    if (o.styleMode === 'css') { files.push({ name: `${o.name}.jsx`, text: jsxFile(res, o, 'css', css) }, { name: `${o.name}.css`, text: css }); }
    else if (o.styleMode === 'inline') files.push({ name: `${o.name}.jsx`, text: jsxFile(res, o, 'inline', css) });
    else files.push({ name: `${o.name}.jsx`, text: jsxFile(res, o, 'single', css) });
  } else if (o.format === 'tailwind') {
    files.push({ name: `${o.name}.jsx`, text: jsxFile(res, o, 'tailwind', css) });
  } else {
    files.push({ name: 'index.html', text: genFullPage(res, o, css, markup) }, { name: 'markup.html', text: markup }, { name: 'styles.css', text: css });
  }
  return { files, css, markup };
}
/* ───────────────────────── Cerium · picker + panel ───────────────────────── */
const DEFAULTS = { format: 'react', styleMode: 'single', hover: true, fonts: false, autoCopy: true };
const PICK_CSS = `:host{all:initial}
.box{position:fixed;pointer-events:none;border:2px solid #0071e3;background:rgba(0,113,227,.12);border-radius:4px;z-index:2147483646;transition:all .06s ease-out;box-sizing:border-box}
.tag{position:fixed;pointer-events:none;z-index:2147483647;background:#1d1d1f;color:#fff;font:500 11px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;padding:5px 8px;border-radius:6px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.hint{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);pointer-events:none;z-index:2147483647;background:rgba(29,29,31,.88);color:#f5f5f7;font:500 12px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;padding:10px 16px;border-radius:999px;backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:0 6px 24px rgba(0,0,0,.3)}
.hint b{color:#fff;font-weight:600}`;

const PANEL_CSS = `
:host{all:initial}
*{box-sizing:border-box}
.card{--bg:rgba(255,255,255,.82);--fg:#1d1d1f;--mut:#6e6e73;--line:rgba(0,0,0,.1);--fill:rgba(120,120,128,.12);--code:#fbfbfd;--acc:#0071e3;
 position:fixed;right:20px;top:20px;width:460px;max-width:calc(100vw - 24px);max-height:calc(100vh - 40px);z-index:2147483647;display:flex;flex-direction:column;
 background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.28),0 2px 8px rgba(0,0,0,.08);
 backdrop-filter:saturate(180%) blur(28px);-webkit-backdrop-filter:saturate(180%) blur(28px);
 font:13px/1.4 -apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",system-ui,sans-serif;-webkit-font-smoothing:antialiased;overflow:hidden}
@media (prefers-color-scheme:dark){.card{--bg:rgba(30,30,32,.82);--fg:#f5f5f7;--mut:#98989d;--line:rgba(255,255,255,.12);--fill:rgba(120,120,128,.28);--code:#161618;--acc:#0a84ff}}
.hd{display:flex;align-items:center;gap:10px;padding:14px 14px 10px 16px;cursor:grab;user-select:none}
.hd:active{cursor:grabbing}
.logo{width:22px;height:22px;border-radius:6px;display:block}
.ttl{font-weight:600;font-size:14px;letter-spacing:-.01em;flex:1}
.sub{color:var(--mut);font-weight:400;font-size:12px;margin-left:6px}
.x{all:unset;cursor:pointer;width:24px;height:24px;border-radius:50%;background:var(--fill);color:var(--mut);display:grid;place-items:center;font-size:14px;line-height:1}
.x:hover{color:var(--fg)}
.bd{padding:0 16px 16px;display:flex;flex-direction:column;gap:12px;overflow:auto;min-height:0}
.row{display:flex;align-items:center;gap:10px}
.lbl{color:var(--mut);font-size:12px;width:62px;flex:none}
input.name{flex:1;min-width:0;font:500 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--fg);background:var(--fill);border:1px solid transparent;border-radius:9px;padding:8px 10px;outline:none}
input.name:focus{border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 25%,transparent)}
.seg{display:flex;flex:1;background:var(--fill);border-radius:9px;padding:2px;gap:2px}
.seg button{all:unset;flex:1;text-align:center;padding:6px 4px;border-radius:7px;font-size:12px;font-weight:500;color:var(--fg);cursor:pointer}
.seg button[aria-pressed=true]{background:#fff;color:#1d1d1f;box-shadow:0 1px 3px rgba(0,0,0,.18)}
@media (prefers-color-scheme:dark){.seg button[aria-pressed=true]{background:#636366;color:#fff}}
.sw{display:flex;align-items:center;gap:7px;cursor:pointer;color:var(--fg);font-size:12px;user-select:none}
.sw input{display:none}
.sw i{width:30px;height:18px;border-radius:99px;background:var(--fill);position:relative;transition:.15s;flex:none}
.sw i::after{content:"";position:absolute;left:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:.15s}
.sw input:checked+i{background:#34c759}
.sw input:checked+i::after{left:14px}
.opts{display:flex;gap:16px;flex-wrap:wrap}
.tabs{display:flex;gap:2px;border-bottom:1px solid var(--line)}
.tabs button{all:unset;cursor:pointer;padding:7px 10px;font-size:12px;color:var(--mut);border-bottom:2px solid transparent;margin-bottom:-1px;font-weight:500}
.tabs button[aria-selected=true]{color:var(--fg);border-bottom-color:var(--acc)}
.tabs .sp{flex:1}
.code{margin:0;background:var(--code);border:1px solid var(--line);border-radius:12px;padding:12px;height:300px;overflow:auto;font:11.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:pre;color:var(--fg);tab-size:2}
.prev{height:300px;border:1px solid var(--line);border-radius:12px;overflow:auto;position:relative;background:#fff}
.stage{position:absolute;left:0;top:0;transform-origin:0 0;padding:0}
.meta{color:var(--mut);font-size:11px;display:flex;justify-content:space-between;gap:8px}
.warn{font-size:11.5px;color:#b25000;background:rgba(255,159,10,.14);border-radius:9px;padding:7px 10px}
.btns{display:flex;gap:8px}
.btn{all:unset;cursor:pointer;text-align:center;border-radius:11px;padding:10px 14px;font-weight:600;font-size:13px;background:var(--fill);color:var(--fg)}
.btn:hover{filter:brightness(.96)}
.btn.pri{background:var(--acc);color:#fff;flex:1}
.btn.pri:hover{filter:brightness(1.08)}
.btn.ok{background:#34c759!important}
.load{padding:36px 16px 40px;text-align:center;color:var(--mut)}
.spin{width:22px;height:22px;border:2.5px solid var(--fill);border-top-color:var(--acc);border-radius:50%;margin:0 auto 12px;animation:r .8s linear infinite}
@keyframes r{to{transform:rotate(360deg)}}
.err{padding:20px 16px 22px;color:var(--fg)}
.err b{display:block;margin-bottom:6px}
.toast{position:absolute;left:50%;bottom:74px;transform:translateX(-50%);background:#1d1d1f;color:#fff;padding:7px 13px;border-radius:99px;font-size:12px;opacity:0;pointer-events:none;transition:opacity .2s}
.toast.on{opacity:1}
`;

let ST = null; // current state of the running session

function loadSettings() { return chrome.storage.local.get('cerium_settings').then((r) => ({ ...DEFAULTS, ...(r.cerium_settings || {}) })).catch(() => ({ ...DEFAULTS })); }
function saveSettings(s) { chrome.storage.local.set({ cerium_settings: s }).catch(() => {}); }
async function pushHistory(entry) {
  try {
    const r = await chrome.storage.local.get('cerium_history');
    const h = [entry, ...(r.cerium_history || [])].slice(0, 10);
    await chrome.storage.local.set({ cerium_history: h });
  } catch { /* ignore */ }
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fallback */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.documentElement.appendChild(ta); ta.focus(); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}

const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
};

/* ───── picker ───── */
function startPicker() {
  stopAll();
  const host = document.createElement('cerium-pick');
  host.style.cssText = 'all:initial;position:fixed;inset:0;pointer-events:auto;cursor:crosshair;z-index:2147483646';
  const root = host.attachShadow({ mode: 'open' });
  const sh = new CSSStyleSheet(); sh.replaceSync(PICK_CSS); root.adoptedStyleSheets = [sh];
  const box = h('div', { class: 'box' }), tag = h('div', { class: 'tag' }), hint = h('div', { class: 'hint' });
  hint.innerHTML = '<b>Click</b> to copy &nbsp;·&nbsp; <b>↑ ↓</b> parent / child &nbsp;·&nbsp; <b>Esc</b> cancel';
  box.hidden = tag.hidden = true;
  root.append(box, tag, hint);
  document.documentElement.appendChild(host);

  let cur = null; const chain = [];
  const isOurs = (e) => e && (e.localName === 'cerium-pick' || e.localName === 'cerium-host');
  const draw = () => {
    if (!cur) { box.hidden = tag.hidden = true; return; }
    const r = cur.getBoundingClientRect();
    Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const cls = cur.classList[0] ? '.' + cur.classList[0] : '';
    tag.textContent = `${cur.localName}${cls}  ${Math.round(r.width)} × ${Math.round(r.height)}`;
    tag.style.left = Math.max(4, Math.min(innerWidth - 160, r.left)) + 'px';
    tag.style.top = (r.top > 30 ? r.top - 26 : r.bottom + 6) + 'px';
    box.hidden = tag.hidden = false;
  };
  const deep = (x, y) => {
    // the shield sits on top, so the page never sees :hover; look underneath it
    let list = document.elementsFromPoint(x, y).filter((e) => !isOurs(e));
    let el = list[0];
    while (el && el.shadowRoot) { const inner = el.shadowRoot.elementsFromPoint(x, y).filter((e) => !isOurs(e) && e !== el)[0]; if (!inner || inner === el) break; el = inner; }
    return el;
  };
  const block = (e) => { e.stopPropagation(); e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  let lx = -1, ly = -1;
  const onMove = (e) => { if (e.clientX === lx && e.clientY === ly) return; lx = e.clientX; ly = e.clientY; const el = deep(e.clientX, e.clientY); if (!el || isOurs(el) || el === document.documentElement && false) return; if (el !== cur) { cur = el; chain.length = 0; } draw(); };
  const onClick = (e) => {
    block(e);
    if (!cur) return;
    const el = cur; cleanup();
    run(el);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') { block(e); cleanup(); return; }
    if (e.key === 'ArrowUp' && cur) { block(e); const p = cur.parentElement || (cur.getRootNode() instanceof ShadowRoot ? cur.getRootNode().host : null); if (p && p !== document.documentElement) { chain.push(cur); cur = p; draw(); } }
    if (e.key === 'ArrowDown' && cur) { block(e); const c = chain.pop() || cur.firstElementChild; if (c) { cur = c; draw(); } }
  };
  const quiet = ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'dblclick', 'contextmenu', 'auxclick', 'touchstart', 'touchend', 'submit'];
  const cleanup = () => {
    window.removeEventListener('mousemove', onMove, true); window.removeEventListener('click', onClick, true);
    window.removeEventListener('keydown', onKey, true); quiet.forEach((n) => window.removeEventListener(n, block, true));
    host.remove(); if (ST) ST.picker = null;
  };
  window.addEventListener('mousemove', onMove, true); window.addEventListener('click', onClick, true);
  window.addEventListener('keydown', onKey, true); quiet.forEach((n) => window.addEventListener(n, block, true));
  ST = { ...(ST || {}), picker: { cleanup } };
}
function stopAll() {
  if (ST?.picker) ST.picker.cleanup();
  document.querySelectorAll('cerium-host,cerium-pick').forEach((n) => n.remove());
  cleanupFrame(); ST = null;
}

/* ───── panel ───── */
async function run(el) {
  const settings = await loadSettings();
  const host = document.createElement('cerium-host');
  host.style.cssText = 'all:initial';
  const root = host.attachShadow({ mode: 'open' });
  const sh = new CSSStyleSheet(); sh.replaceSync(PANEL_CSS); root.adoptedStyleSheets = [sh];
  const card = h('div', { class: 'card' });
  const body = h('div', { class: 'bd' });
  let logoUrl = ''; try { logoUrl = chrome.runtime.getURL('icons/icon48.png'); } catch { /* ignore */ }
  const closeBtn = h('button', { class: 'x', title: 'Close (Esc)', onclick: () => stopAll() }, '×');
  const hd = h('div', { class: 'hd' }, logoUrl ? h('img', { class: 'logo', src: logoUrl, alt: '' }) : null, h('div', { class: 'ttl' }, 'Cerium', h('span', { class: 'sub' }, 'Component copier')), closeBtn);
  card.append(hd, body);
  root.append(card);
  document.documentElement.appendChild(host);
  ST = { host, settings };
  body.append(h('div', { class: 'load' }, h('div', { class: 'spin' }), 'Reading styles…'));
  // drag
  hd.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.x')) return;
    const r = card.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const mv = (m) => { card.style.left = Math.max(0, Math.min(innerWidth - 80, m.clientX - dx)) + 'px'; card.style.top = Math.max(0, Math.min(innerHeight - 40, m.clientY - dy)) + 'px'; card.style.right = 'auto'; };
    const up = () => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
  });
  const esc = (e) => { if (e.key === 'Escape') { stopAll(); removeEventListener('keydown', esc, true); } };
  addEventListener('keydown', esc, true);

  await sleep(30);
  let res;
  try { res = await capture(el); }
  catch (e) {
    body.replaceChildren(h('div', { class: 'err' }, h('b', {}, String(e.message).startsWith('TOO_BIG') ? 'That selection is too large' : 'Couldn’t read that element'),
      String(e.message).startsWith('TOO_BIG') ? 'Pick a smaller part (try ↓ to select a child). Limit is 3,000 elements.' : String(e.message || e)),
      h('div', { class: 'btns', style: 'padding:0 16px 16px' }, h('button', { class: 'btn pri', onclick: () => { stopAll(); startPicker(); } }, 'Pick again')));
    return;
  }
  cleanupFrame();

  const opts = { ...settings, name: suggestName(el) };
  let out = null, fileIdx = 0, view = 'code', copied = false;
  const hostName = location.hostname;

  const nameIn = h('input', { class: 'name', value: opts.name, spellcheck: 'false', 'aria-label': 'Component name' });
  const mkSeg = (items, get, set) => {
    const seg = h('div', { class: 'seg' });
    items.forEach(([v, label]) => { const b = h('button', { 'aria-pressed': String(get() === v), onclick: () => { set(v); persist(); update(); } }, label); b.dataset.v = v; seg.append(b); });
    return seg;
  };
  const persist = () => saveSettings({ format: opts.format, styleMode: opts.styleMode, hover: opts.hover, fonts: opts.fonts, autoCopy: opts.autoCopy });
  const fmtSeg = mkSeg([['react', 'React'], ['html', 'HTML + CSS'], ['tailwind', 'Tailwind']], () => opts.format, (v) => { opts.format = v; fileIdx = 0; });
  const styleSeg = mkSeg([['single', 'Single file'], ['css', 'CSS file'], ['inline', 'Inline']], () => opts.styleMode, (v) => { opts.styleMode = v; fileIdx = 0; });
  const styleRow = h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'Styles'), styleSeg);
  const sw = (key, label) => { const i = h('input', { type: 'checkbox', ...(opts[key] ? { checked: '' } : {}) }); i.checked = !!opts[key]; i.addEventListener('change', () => { opts[key] = i.checked; persist(); update(); }); return h('label', { class: 'sw' }, i, h('i'), label); };
  const optsRow = h('div', { class: 'opts' }, sw('hover', 'Hover styles'), sw('fonts', 'Include @font-face'), sw('autoCopy', 'Auto-copy on pick'));
  const tabs = h('div', { class: 'tabs' });
  const viewBox = h('div');
  const meta = h('div', { class: 'meta' });
  const warn = h('div', { class: 'warn', hidden: '' });
  const toast = h('div', { class: 'toast' });
  const copyBtn = h('button', { class: 'btn pri', onclick: () => doCopy(true) }, 'Copy code');
  const btns = h('div', { class: 'btns' }, copyBtn, h('button', { class: 'btn', onclick: () => { stopAll(); startPicker(); } }, 'Pick another'));

  body.replaceChildren(
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'Name'), nameIn),
    h('div', { class: 'row' }, h('span', { class: 'lbl' }, 'Format'), fmtSeg),
    styleRow, optsRow, tabs, viewBox, meta, warn, btns);
  card.append(toast);

  const showToast = (t) => { toast.textContent = t; toast.classList.add('on'); setTimeout(() => toast.classList.remove('on'), 1600); };
  const currentText = () => out.files[fileIdx]?.text || '';
  async function doCopy(manual) {
    const f = out.files[fileIdx];
    const ok = await copyText(f.text);
    if (ok) { copyBtn.textContent = 'Copied ✓'; copyBtn.classList.add('ok'); copied = true; showToast(`${f.name} copied`); setTimeout(() => { copyBtn.textContent = 'Copy code'; copyBtn.classList.remove('ok'); }, 1800); }
    else if (manual) showToast('Copy blocked — select the code and press Ctrl+C');
    return ok;
  }
  function renderTabs() {
    tabs.replaceChildren();
    const mk = (label, sel, fn) => tabs.append(h('button', { role: 'tab', 'aria-selected': String(sel), onclick: fn }, label));
    if (view === 'code') out.files.forEach((f, i) => mk(f.name, i === fileIdx, () => { fileIdx = i; update(); }));
    else mk('Preview', true, () => {});
    tabs.append(h('span', { class: 'sp' }));
    mk('Code', view === 'code', () => { view = 'code'; update(); });
    mk('Preview', view === 'preview', () => { view = 'preview'; update(); });
    // ensure Code/Preview tabs don't duplicate the lone "Preview" label
    if (view === 'preview') tabs.firstElementChild.remove();
  }
  function renderView() {
    viewBox.replaceChildren();
    if (view === 'code') { viewBox.append(h('pre', { class: 'code' }, currentText())); return; }
    const prev = h('div', { class: 'prev' });
    const stage = h('div', { class: 'stage' });
    const pr = stage.attachShadow({ mode: 'open' });
    const st = h('style'); st.textContent = ':host{display:block}*{box-sizing:border-box}' + out.css + (opts.fonts ? '' : ''); // preview always includes cascaded css
    const wrap = h('div'); wrap.innerHTML = out.markup;
    wrap.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
    wrap.querySelectorAll('script').forEach((s) => s.remove());
    pr.append(st, wrap);
    prev.style.background = res.bg;
    prev.append(stage); viewBox.append(prev);
    requestAnimationFrame(() => {
      const pad = 12, aw = prev.clientWidth - pad * 2, w = Math.max(res.width, stage.scrollWidth);
      const k = w > aw ? aw / w : 1;
      stage.style.left = pad + 'px'; stage.style.top = pad + 'px'; stage.style.transform = k < 1 ? `scale(${k})` : 'none';
    });
  }
  function update() {
    opts.name = pascal(nameIn.value || opts.name);
    out = generate(res, opts);
    if (fileIdx >= out.files.length) fileIdx = 0;
    fmtSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === opts.format)));
    styleSeg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === opts.styleMode)));
    styleRow.hidden = opts.format !== 'react';
    const t = currentText();
    meta.replaceChildren(h('span', {}, `${res.count} elements · ${res.width}×${res.height}px`), h('span', {}, `${t.split('\n').length} lines · ${(t.length / 1024).toFixed(1)} KB`));
    const notes = [];
    if (opts.format === 'react' && opts.styleMode === 'inline' && hasExtras(res.tree)) notes.push('Inline styles can’t hold hover or ::before/::after — switch to “Single file” to keep them.');
    if (opts.format === 'tailwind') notes.push('Tailwind output uses arbitrary-value classes (needs Tailwind v3.1+).');
    warn.hidden = !notes.length; warn.textContent = notes.join(' ');
    renderTabs(); renderView();
    copyBtn.textContent = out.files.length > 1 ? `Copy ${out.files[fileIdx].name}` : 'Copy code';
  }
  nameIn.addEventListener('change', () => { nameIn.value = pascal(nameIn.value); update(); });
  nameIn.addEventListener('keydown', (e) => e.stopPropagation());
  update();

  // history (always as React single-file so the popup can copy it)
  try {
    const rr = generate(res, { ...opts, format: 'react', styleMode: 'single' });
    pushHistory({ name: opts.name, host: hostName, ts: Date.now(), react: rr.files[0].text });
    update();
  } catch { /* ignore */ }
  ST.res = res; ST.opts = opts;
  if (opts.autoCopy) { const ok = await doCopy(false); if (!ok) showToast('Click “Copy code” to copy'); }
}

/* ───── boot ───── */
if (window.__cerium) { window.__cerium.start(); }
else { window.__cerium = { start: startPicker, stop: stopAll, _capture: capture, _generate: generate }; startPicker(); }
})();
