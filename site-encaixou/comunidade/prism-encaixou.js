/* Adaptadores da Comunidade Encaixada para os Web Components oficiais do ZeroWing Prism
   (vendor/prism/*.js, baixados de https://zerowing.in/prism/dl/prism.zip).
   Os arquivos originais permanecem intactos; aqui estendemos PillMode, PillSearch,
   PillCopy e PillShare para usar rótulos em português, callbacks reais, acessibilidade,
   tema claro/escuro e respeito a prefers-reduced-motion. */

import {
  CX,
  CY,
  clamp,
  lerp,
  seg,
  ease,
  smoothstep,
  sdCapsuleH,
  sdCircle,
  sdRoundBox,
  smin,
  animateSparkles,
} from './vendor/prism/goo-engine.js';
import { PillMode } from './vendor/prism/mode.js';
import { PillCopy } from './vendor/prism/copy.js';
import { PillShare } from './vendor/prism/share.js';
import { PillSearch } from './vendor/prism/search.js';

function semMovimento() {
  try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

function copiarReal(texto, aoOk) {
  function fallback() {
    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch { /* ok */ }
    ta.remove();
    if (aoOk) aoOk();
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(() => aoOk && aoOk(), fallback);
  } else {
    fallback();
  }
}

function textoCurto(url, fallback) {
  if (!url) return fallback || 'encaixou.ia.br';
  try {
    const u = new URL(url, location.href);
    const host = u.hostname.replace(/^www\./, '');
    const path = u.pathname === '/' ? '' : u.pathname;
    const raw = (host + path).replace(/\/$/, '');
    return raw.length > 20 ? raw.slice(0, 19) + '…' : raw;
  } catch {
    return String(url).slice(0, 20);
  }
}

function aplicarTemaClaroNoGlass(el, claro) {
  const stops = el.shadowRoot && el.shadowRoot.querySelectorAll('linearGradient[id$="-glass-body"] stop');
  if (!stops || stops.length < 3) return;
  if (claro) {
    stops[0].setAttribute('stop-color', '#1E335A');
    stops[0].setAttribute('stop-opacity', '0.95');
    stops[1].setAttribute('stop-color', '#142546');
    stops[1].setAttribute('stop-opacity', '0.97');
    stops[2].setAttribute('stop-color', '#0D1A35');
    stops[2].setAttribute('stop-opacity', '0.99');
  } else {
    stops[0].setAttribute('stop-color', '#1D222E');
    stops[0].setAttribute('stop-opacity', '0.92');
    stops[1].setAttribute('stop-color', '#13161F');
    stops[1].setAttribute('stop-opacity', '0.94');
    stops[2].setAttribute('stop-color', '#0D0F16');
    stops[2].setAttribute('stop-opacity', '0.97');
  }
}

/* ===== 1. Theme Switch real do Prism (estende PillMode) ===== */
export class EncaixadaTheme extends PillMode {
  constructor() {
    super();
    this.hintText = '';
    this._onChange = null;
  }

  connectedCallback() {
    this.isDark = this.getAttribute('theme') !== 'claro';
    super.connectedCallback();
    if (this.svg) {
      this.svg.setAttribute('viewBox', '120 98 180 84');
      this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      this.svg.style.overflow = 'visible';
    }
    const hint = this.q('.t-hint');
    if (hint) hint.style.display = 'none';
    const tel = this.q('.tel');
    if (tel) tel.style.display = 'none';
    const lTxt = this.q('.light-details text');
    if (lTxt) {
      lTxt.textContent = 'Claro';
      lTxt.setAttribute('x', String(CX + 35));
      lTxt.setAttribute('y', String(CY + 5.5));
      lTxt.style.fontSize = '15px';
      lTxt.style.fontWeight = '700';
      lTxt.style.letterSpacing = '0.01em';
    }
    const dTxt = this.q('.dark-details text');
    if (dTxt) {
      dTxt.textContent = 'Escuro';
      dTxt.setAttribute('x', String(CX - 33));
      dTxt.setAttribute('y', String(CY + 5.5));
      dTxt.style.fontSize = '14.5px';
      dTxt.style.fontWeight = '700';
      dTxt.style.letterSpacing = '0.005em';
    }
    const startVal = this.isDark ? 1 : 0;
    this.posSpr.set(startVal);
    this.scaleSpr.set(1);
    aplicarTemaClaroNoGlass(this, !this.isDark);
    this.stepFrame(0.016);
    this.setAttribute('aria-hidden', 'true');
  }

  _setDark(dark) {
    const mudou = this.isDark !== dark;
    this.isDark = dark;
    this.posSpr.target = dark ? 1 : 0;
    aplicarTemaClaroNoGlass(this, !dark);
    if (semMovimento()) {
      this.posSpr.set(this.posSpr.target);
      this.scaleSpr.set(1);
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
    if (mudou) {
      this.dispatchEvent(new CustomEvent('ce-theme-change', {
        bubbles: true,
        detail: { dark: this.isDark },
      }));
      if (typeof this._onChange === 'function') this._onChange(this.isDark);
    }
  }

  setDark(dark, silent = true) {
    this.isDark = !!dark;
    this.posSpr.target = this.isDark ? 1 : 0;
    aplicarTemaClaroNoGlass(this, !this.isDark);
    if (semMovimento()) {
      this.posSpr.set(this.posSpr.target);
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
    if (!silent) {
      this.dispatchEvent(new CustomEvent('ce-theme-change', {
        bubbles: true,
        detail: { dark: this.isDark },
      }));
    }
  }

  stepFrame(dt) {
    const busy = super.stepFrame(dt);
    const p = clamp(this.posSpr.v);
    const tel = this.q('.tel');
    if (tel) tel.setAttribute('opacity', '0');
    this.setAttribute('data-theme', p >= 0.5 ? 'escuro' : 'claro');
    return semMovimento() ? false : busy;
  }
}
if (!customElements.get('encaixada-theme')) {
  customElements.define('encaixada-theme', EncaixadaTheme);
}

/* ===== 2. Liquid Copy real do Prism (estende PillCopy) ===== */
const COPY_PILL_Y = CY + 22;
const COPY_BASE_W = 216;
const COPY_BASE_H = 52;
const COPY_DONE_W = 148;
const COPY_ICON_X = 132;

export class EncaixadaCopy extends PillCopy {
  constructor() {
    super();
    this.hintText = '';
    this._value = '';
    this._label = 'Copiar link';
    this._chipLabel = 'encaixou.ia.br';
    this._copiedLabel = 'Copiado';
    this._resetTimer = 0;
    this.wSpr.set(COPY_BASE_W);
  }

  connectedCallback() {
    this._value = this.getAttribute('value') || location.href;
    this._label = this.getAttribute('label') || 'Copiar link';
    this._copiedLabel = this.getAttribute('copied-label') || 'Copiado';
    this._chipLabel = this.getAttribute('chip-text') || textoCurto(this._value, 'encaixou.ia.br');
    super.connectedCallback();
    if (this.svg) {
      this.svg.setAttribute('viewBox', '96 130 228 66');
      this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      this.svg.style.overflow = 'visible';
    }
    const hint = this.q('.t-hint');
    if (hint) hint.style.display = 'none';
    const seam = this.q('.seam');
    if (seam) {
      seam.setAttribute('x1', '156');
      seam.setAttribute('x2', '156');
    }
    const iconG = this.q('.icon-g');
    if (iconG) iconG.setAttribute('transform', `translate(${COPY_ICON_X}, ${COPY_PILL_Y})`);
    const lblMain = this.q('.lbl-main');
    if (lblMain) {
      lblMain.textContent = this._label;
      lblMain.setAttribute('x', '234');
      lblMain.style.fontSize = '15px';
      lblMain.style.fontWeight = '600';
    }
    const chipTxt = this.q('.chip-inner text');
    if (chipTxt) chipTxt.textContent = this._chipLabel;
    const lblDone = this.q('.lbl-done');
    if (lblDone) lblDone.textContent = this._copiedLabel;
    const tel = this.q('.tel');
    if (tel) tel.textContent = 'Link copiado';
    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');
    this.setAttribute('aria-label', this._label);
    aplicarTemaClaroNoGlass(this, document.documentElement.getAttribute('data-tema') === 'claro');
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.trigger();
      }
    });
    this.stepFrame(0.016);
  }

  disconnectedCallback() {
    clearTimeout(this._resetTimer);
    super.disconnectedCallback();
  }

  setup() {
    this.sparks = this.qa('.glass-spark');
    const hit = this.glassEls.body;
    hit.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.mode === 'idle') {
        this.scaleSpr.target = 0.96;
        this.kick();
      }
    });
    hit.addEventListener('pointerup', (e) => {
      e.stopPropagation();
      this.scaleSpr.target = 1;
      this.trigger();
    });
  }

  trigger() {
    copiarReal(this._value, () => {
      this.dispatchEvent(new CustomEvent('ce-copy', { bubbles: true, detail: { value: this._value } }));
    });
    clearTimeout(this._resetTimer);
    if (semMovimento()) {
      this.mode = 'done';
      this.t = 2.6;
      this.wSpr.set(COPY_DONE_W);
      this.q('.lbl-main').setAttribute('opacity', '0');
      this.q('.seam').setAttribute('opacity', '0');
      this.q('.done-ic').setAttribute('opacity', '1');
      this.q('.copy-ic').setAttribute('opacity', '0');
      this.q('.lbl-done').setAttribute('opacity', '1');
      this.q('.lbl-done').setAttribute('x', String(CX - 22));
      this.q('.done-clip-rect').setAttribute('x', String(CX - 26));
      this.q('.done-clip-rect').setAttribute('width', '96');
      this.q('.icon-g').setAttribute('transform', `translate(${CX - 36}, ${COPY_PILL_Y})`);
      this.setAttribute('aria-label', this._copiedLabel);
      this.stepFrame(0.016);
      this._resetTimer = setTimeout(() => this.reset(), 2200);
      return;
    }
    this.play();
    this.setAttribute('aria-label', this._copiedLabel);
    this._resetTimer = setTimeout(() => {
      if (this.isConnected && this.mode === 'done') this.reset();
    }, 3400);
  }

  reset() {
    clearTimeout(this._resetTimer);
    super.reset();
    this.wSpr.target = COPY_BASE_W;
    const iconG = this.q('.icon-g');
    if (iconG) iconG.setAttribute('transform', `translate(${COPY_ICON_X}, ${COPY_PILL_Y})`);
    this.setAttribute('aria-label', this._label);
    const lblMain = this.q('.lbl-main');
    if (lblMain) lblMain.textContent = this._label;
  }

  stepFrame(dt) {
    if (this.mode === 'idle') {
      const w = this.wSpr.step(dt);
      const sc = this.scaleSpr.step(dt);
      this.q('.scale-wrap').setAttribute('transform', `translate(${CX},${COPY_PILL_Y}) scale(${sc.toFixed(4)})`);
      const sdf = (px, py) => sdCapsuleH(px, py, CX, COPY_PILL_Y, w, COPY_BASE_H);
      this.applyGlass(sdf, { x0: CX - w * 0.5 - 24, x1: CX + w * 0.5 + 24, y0: COPY_PILL_Y - 40, y1: COPY_PILL_Y + 46 });
      return !this.wSpr.settled() || !this.scaleSpr.settled(0.002);
    }
    const busy = super.stepFrame(dt);
    return semMovimento() ? false : busy;
  }
}
if (!customElements.get('encaixada-copy')) {
  customElements.define('encaixada-copy', EncaixadaCopy);
}

/* ===== 3. Share Bloom real do Prism (estende PillShare, só links reais) ===== */
const SHARE_PILL_Y = CY + 24;
const SHARE_BASE_W = 186;
const SHARE_BASE_H = 52;
const SHARE_DONE_W = 156;

const ORBS_REAIS = {
  link: {
    doneLabel: 'Link copiado',
    tip: 'Copiar',
    color: '#A5B4FC',
    icon: `<path d="M-4.5 1.5 L-1.5 4.5 a3.2 3.2 0 0 0 4.5 0 L5.5 2 a3.2 3.2 0 0 0 0 -4.5 M4.5 -1.5 L1.5 -4.5 a3.2 3.2 0 0 0 -4.5 0 L-5.5 -2 a3.2 3.2 0 0 0 0 4.5"/>`,
  },
  wa: {
    doneLabel: 'WhatsApp',
    tip: 'WhatsApp',
    color: '#6EE7B7',
    icon: `<path d="M-6.2 -4.8 H6.2 a1.6 1.6 0 0 1 1.6 1.6 V2.4 a1.6 1.6 0 0 1 -1.6 1.6 H-1.4 L-5.2 6.8 V4 H-6.2 a1.6 1.6 0 0 1 -1.6 -1.6 V-3.2 a1.6 1.6 0 0 1 1.6 -1.6 Z"/>`,
  },
  ext: {
    doneLabel: 'Fonte aberta',
    tip: 'Fonte',
    color: '#7DD3FC',
    icon: `<path d="M-5.2 5.2 L5.2 -5.2 M-1.2 -5.2 H5.2 V1.2"/>`,
  },
};

export class EncaixadaShare extends PillShare {
  constructor() {
    super();
    this.hintText = '';
    this._actions = [];
    this._resetTimer = 0;
    this.wSpr.set(SHARE_BASE_W);
  }

  setConfig({ titulo, interno, externo }) {
    const alvo = interno || externo || location.href;
    const acts = [
      { id: 'link', href: alvo, ...ORBS_REAIS.link },
      { id: 'wa', href: 'https://wa.me/?text=' + encodeURIComponent((titulo ? titulo + ' ' : '') + alvo), ...ORBS_REAIS.wa },
    ];
    if (externo) acts.push({ id: 'ext', href: externo, ...ORBS_REAIS.ext });
    this._actions = acts;
  }

  _orbPositions() {
    const n = this._actions.length;
    if (n === 2) {
      return [
        { ax: CX - 52, ay: SHARE_PILL_Y - 76 },
        { ax: CX + 52, ay: SHARE_PILL_Y - 76 },
      ];
    }
    return [
      { ax: CX - 82, ay: SHARE_PILL_Y - 68 },
      { ax: CX,      ay: SHARE_PILL_Y - 94 },
      { ax: CX + 82, ay: SHARE_PILL_Y - 68 },
    ];
  }

  extraCss() {
    return `
      .orb-tip {
        font-size: 11.5px; font-weight: 700; fill: #F3F7FF; text-anchor: middle;
        paint-order: stroke; stroke: rgba(5, 10, 24, 0.92); stroke-width: 3.5px; stroke-linejoin: round;
        pointer-events: none;
      }
    `;
  }

  connectedCallback() {
    if (!this._actions.length) {
      this.setConfig({
        titulo: this.getAttribute('title-text') || document.title,
        interno: this.getAttribute('internal-url') || location.href,
        externo: this.getAttribute('external-url') || '',
      });
    }
    super.connectedCallback();
    if (this.svg) {
      this.svg.setAttribute('viewBox', '110 132 200 64');
      this.svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      this.svg.style.overflow = 'visible';
    }
    const hint = this.q('.t-hint');
    if (hint) hint.style.display = 'none';
    const lblShare = this.q('.lbl-share');
    if (lblShare) {
      lblShare.textContent = 'Compartilhar';
      lblShare.setAttribute('x', String(CX + 12));
      lblShare.style.fontSize = '15px';
      lblShare.style.fontWeight = '600';
    }
    const shareIc = this.q('.share-ic');
    if (shareIc) shareIc.setAttribute('transform', `translate(${CX - 62}, ${SHARE_PILL_Y})`);
    const closeIc = this.q('.close-ic');
    if (closeIc) closeIc.setAttribute('transform', `translate(${CX - 34}, ${SHARE_PILL_Y})`);

    const orbsLayer = this.q('.orbs-layer');
    if (orbsLayer) {
      orbsLayer.innerHTML = this._actions.map((o, i) => `
        <g class="orb-hit clickable" data-idx="${i}" transform="translate(${CX}, ${SHARE_PILL_Y})" opacity="0" role="button" aria-label="${o.tip}">
          <circle cx="0" cy="0" r="22" fill="transparent"/>
          <g class="orb-ic" fill="none" stroke="#E2EAF8" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            ${o.icon}
          </g>
          <text class="orb-tip" x="0" y="-26" opacity="0">${o.tip}</text>
        </g>`).join('');
    }
    this.orbEls = this.qa('.orb-hit');
    const Spr = this.wSpr.constructor;
    this.orbSprs = this._actions.map(() => new Spr(0, 260, 20));
    this.orbEls.forEach((orbEl, idx) => {
      orbEl.addEventListener('pointerenter', () => { this.hovered = idx; this.kick(); });
      orbEl.addEventListener('pointerleave', () => { if (this.hovered === idx) this.hovered = -1; this.kick(); });
      orbEl.addEventListener('pointerup', (e) => {
        e.stopPropagation();
        if (this.mode === 'open') this._pickOrb(idx);
      });
    });

    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');
    this.setAttribute('aria-expanded', 'false');
    this.setAttribute('aria-label', 'Compartilhar');
    aplicarTemaClaroNoGlass(this, document.documentElement.getAttribute('data-tema') === 'claro');

    this._fora = (ev) => {
      if (this.mode === 'open' && !this.contains(ev.target)) this.reset();
    };
    this._esc = (ev) => {
      if (ev.key === 'Escape' && this.mode === 'open') {
        ev.stopPropagation();
        this.reset();
        this.focus();
      }
    };
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (this.mode === 'idle') this._open(false);
        else this.reset();
      }
    });
    this.stepFrame(0.016);
  }

  disconnectedCallback() {
    clearTimeout(this._resetTimer);
    document.removeEventListener('click', this._fora);
    document.removeEventListener('keydown', this._esc);
    super.disconnectedCallback();
  }

  _open() {
    clearTimeout(this._resetTimer);
    this.mode = 'open';
    this.autoDemo = false;
    this.openT = 0;
    this.flags = {};
    this.wSpr.target = 128;
    this.orbSprs.forEach((s) => { s.target = 1; });
    this.setAttribute('aria-expanded', 'true');
    setTimeout(() => document.addEventListener('click', this._fora), 0);
    document.addEventListener('keydown', this._esc);
    if (semMovimento()) {
      this.openT = 1;
      this.wSpr.set(128);
      this.orbSprs.forEach((s) => s.set(1));
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
  }

  _pickOrb(idx) {
    const act = this._actions[idx];
    if (!act) return;
    if (act.id === 'link') {
      copiarReal(act.href);
    } else if (act.href) {
      window.open(act.href, '_blank', 'noopener,noreferrer');
    }
    this.chosen = idx;
    this.mode = 'absorbing';
    this.absT = 0;
    this.q('.lbl-done').textContent = act.doneLabel;
    this.orbSprs.forEach((s) => { s.target = 0; });
    this.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', this._fora);
    document.removeEventListener('keydown', this._esc);
    this.kick();
    this._resetTimer = setTimeout(() => {
      if (this.isConnected && this.mode === 'done') this.reset();
    }, 2400);
  }

  reset() {
    clearTimeout(this._resetTimer);
    document.removeEventListener('click', this._fora);
    document.removeEventListener('keydown', this._esc);
    super.reset();
    this.wSpr.set(SHARE_BASE_W);
    this.orbSprs.forEach((s) => s.set(0));
    const lblShare = this.q('.lbl-share');
    if (lblShare) {
      lblShare.textContent = 'Compartilhar';
      lblShare.setAttribute('x', String(CX + 12));
    }
    this.setAttribute('aria-expanded', 'false');
    this.stepFrame(0.016);
  }

  stepFrame(dt) {
    const pos = this._orbPositions();
    if (this.mode === 'open') {
      this.openT += dt;
    } else if (this.mode === 'absorbing') {
      this.absT += dt;
      if (this.absT >= 0.42 && !this.flags.doneTrig) {
        this.flags.doneTrig = true;
        this.mode = 'done';
        this.doneT = 0;
      }
    } else if (this.mode === 'done') {
      this.doneT += dt;
    }

    const w = this.wSpr.step(dt);
    const sc = this.scaleSpr.step(dt);
    this.q('.scale-wrap').setAttribute('transform', `translate(${CX},${SHARE_PILL_Y}) scale(${sc.toFixed(4)})`);

    const orbStates = this._actions.map((o, i) => {
      const delay = i * 0.04;
      const spr = this.orbSprs[i];
      if (this.mode === 'open') spr.target = this.openT > delay ? 1 : 0;
      else if (this.mode === 'absorbing') spr.target = 0;
      const p = clamp(spr.step(dt), 0, 1.15);
      const hoverLift = this.mode === 'open' && this.hovered === i ? -4.5 : 0;
      const ox = lerp(CX, pos[i].ax, p);
      const oy = lerp(SHARE_PILL_Y, pos[i].ay + hoverLift, p);
      const r = lerp(12, this.hovered === i ? 22 : 19.5, clamp(p));
      const k = lerp(34, 10, smoothstep(seg(p, 0.45, 0.85)));
      return { p, ox, oy, r, k, color: o.color };
    });

    const hc = this.q('.hover-caustic');
    if (this.mode === 'open' && this.hovered >= 0 && orbStates[this.hovered]) {
      const os = orbStates[this.hovered];
      hc.setAttribute('opacity', '0.95');
      hc.setAttribute('cx', os.ox.toFixed(1));
      hc.setAttribute('cy', os.oy.toFixed(1));
    } else {
      hc.setAttribute('opacity', '0');
    }

    const splash = this.mode === 'absorbing' ? Math.sin(seg(this.absT, 0.14, 0.42) * Math.PI) * 6 : 0;
    const sdf = (px, py) => {
      let d = sdCapsuleH(px, py, CX, SHARE_PILL_Y, w, SHARE_BASE_H + splash * 0.4);
      for (let i = 0; i < orbStates.length; i++) {
        const os = orbStates[i];
        if (os.p > 0.03) d = smin(d, sdCircle(px, py, os.ox, os.oy, os.r), os.k);
      }
      return d;
    };
    this.applyGlass(sdf, { x0: 96, x1: 324, y0: 42, y1: SHARE_PILL_Y + 48 });

    this.orbEls.forEach((el, i) => {
      const os = orbStates[i];
      if (!os) return;
      const op = ease.outCubic(seg(os.p, 0.35, 0.78));
      el.setAttribute('opacity', op.toFixed(3));
      el.style.pointerEvents = this.mode === 'open' && os.p > 0.7 ? 'auto' : 'none';
      const icScale = lerp(0.65, this.hovered === i ? 1.1 : 1, clamp(os.p));
      el.setAttribute('transform', `translate(${os.ox.toFixed(2)}, ${os.oy.toFixed(2)}) scale(${icScale.toFixed(3)})`);
      el.querySelector('.orb-ic').setAttribute('stroke', this.hovered === i ? os.color : '#E2EAF8');
      const tip = el.querySelector('.orb-tip');
      if (tip) tip.setAttribute('opacity', this.mode === 'open' && os.p > 0.8 ? (this.hovered === i ? '1' : '0.9') : '0');
    });

    const lblShare = this.q('.lbl-share');
    if (this.mode === 'open') {
      lblShare.textContent = 'Fechar';
      lblShare.setAttribute('x', String(CX + 10));
      this.q('.share-ic').setAttribute('opacity', '0');
      this.q('.close-ic').setAttribute('opacity', '1');
    } else if (this.mode === 'idle') {
      lblShare.textContent = 'Compartilhar';
      lblShare.setAttribute('x', String(CX + 12));
      this.q('.share-ic').setAttribute('opacity', '1');
      this.q('.close-ic').setAttribute('opacity', '0');
    }

    if (this.mode === 'done') {
      const dtDone = this.doneT;
      this.q('.idle-content').setAttribute('opacity', (1 - ease.outCubic(seg(dtDone, 0, 0.22))).toFixed(3));
      const wipeP = ease.inOutCubic(seg(dtDone, 0, 0.42));
      const wr = this.q('.wipe-rect');
      wr.setAttribute('opacity', '1');
      wr.setAttribute('x', lerp(CX + 120, CX - 160, wipeP).toFixed(2));

      const lbl = this.q('.lbl-done');
      let tw = 74;
      try { const m = lbl.getComputedTextLength(); if (m > 4) tw = m; } catch {}
      const total = 15 + 7 + tw;
      const startX = CX - total * 0.5;
      const iconX = startX + 7.5;
      const textX = startX + 22;
      this.wSpr.target = Math.max(SHARE_DONE_W, Math.round(total + 46));

      const dIcon = this.q('.done-icon');
      dIcon.setAttribute('opacity', ease.outCubic(seg(dtDone, 0.16, 0.36)).toFixed(3));
      dIcon.setAttribute('transform', `translate(${iconX.toFixed(2)}, ${SHARE_PILL_Y}) scale(${lerp(0.75, 1, ease.outBack(seg(dtDone, 0.16, 0.46), 1.5)).toFixed(3)})`);
      const chk = this.q('.chk');
      chk.setAttribute('stroke-dasharray', '25');
      chk.setAttribute('stroke-dashoffset', (25 * (1 - ease.outCubic(seg(dtDone, 0.16, 0.46)))).toFixed(2));

      const tp = ease.outQuart(seg(dtDone, 0.24, 0.62));
      this.q('.done-clip-rect').setAttribute('x', (textX - 2).toFixed(2));
      this.q('.done-clip-rect').setAttribute('width', (tp * (tw + 14)).toFixed(2));
      lbl.setAttribute('x', textX.toFixed(2));
      lbl.setAttribute('opacity', clamp(tp * 1.4).toFixed(3));
      animateSparkles(this.sparks, dtDone - 0.32, CX + SHARE_DONE_W * 0.5 - 8, SHARE_PILL_Y - SHARE_BASE_H * 0.5 + 2);
    }

    if (semMovimento()) return false;
    const orbsBusy = this.orbSprs.some((s) => !s.settled(0.004));
    return (
      this.mode === 'open' ||
      this.mode === 'absorbing' ||
      (this.mode === 'done' && this.doneT < 1.9) ||
      orbsBusy ||
      !this.wSpr.settled() ||
      !this.scaleSpr.settled(0.002)
    );
  }
}
if (!customElements.get('encaixada-share')) {
  customElements.define('encaixada-share', EncaixadaShare);
}

/* ===== 4. Live Search real do Prism (estende PillSearch) ===== */
const SRCH_PILL_Y = CY + 22;
const SRCH_ORB_W = 58;
const SRCH_OPEN_W = 376;

export class EncaixadaSearch extends PillSearch {
  constructor() {
    super();
    this.hintText = '';
    this._query = '';
    this._count = 0;
  }

  connectedCallback() {
    super.connectedCallback();
    if (this.svg) {
      // viewBox ajustado exatamente ao contorno da cápsula cheia + espaço para a gota subir
      this.svg.setAttribute('viewBox', '10 66 400 130');
      this.svg.setAttribute('preserveAspectRatio', 'none');
      this.svg.style.overflow = 'visible';
    }
    const hint = this.q('.t-hint');
    if (hint) hint.style.display = 'none';
    const mag = this.q('.mag-ic');
    if (mag) mag.setAttribute('opacity', '0');
    const qg = this.q('.query-g');
    if (qg) qg.setAttribute('opacity', '0');
    const budInner = this.q('.bud-inner');
    if (budInner) {
      budInner.innerHTML = `
        <circle class="bud-dot" cx="0" cy="0" r="3.6" fill="#2DD4BF"/>
        <circle cx="-1.1" cy="-1.1" r="1.2" fill="#FFFFFF" fill-opacity="0.88"/>
        <text class="bud-txt" x="10" y="4.2" font-size="11.5" font-weight="650" fill="#CCFBF1" letter-spacing="-0.01em">0 resultados</text>
      `;
    }
    this.wSpr.set(SRCH_ORB_W);
    this.hSpr.set(SRCH_ORB_W);
    this.budSpr.set(0);
    aplicarTemaClaroNoGlass(this, document.documentElement.getAttribute('data-tema') === 'claro');
    this.stepFrame(0.016);
  }

  setup() {
    this.sparks = this.qa('.glass-spark');
  }

  openLive() {
    this.mode = 'live';
    this.wSpr.target = SRCH_OPEN_W;
    this.hSpr.target = 52;
    this.budSpr.target = this._query ? 1 : 0;
    if (semMovimento()) {
      this.wSpr.set(SRCH_OPEN_W);
      this.hSpr.set(52);
      this.budSpr.set(this.budSpr.target);
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
  }

  updateLive(query, count) {
    this._query = (query || '').trim();
    this._count = count || 0;
    this.mode = 'live';
    this.wSpr.target = SRCH_OPEN_W;
    this.hSpr.target = 52;
    this.budSpr.target = this._query ? 1 : 0;
    const budTxt = this.q('.bud-txt');
    if (budTxt) {
      budTxt.textContent = this._count === 0
        ? 'Nenhum'
        : this._count === 1
          ? '1 resultado'
          : this._count + ' resultados';
    }
    const dot = this.q('.bud-dot');
    if (dot) dot.setAttribute('fill', this._count > 0 ? '#2DD4BF' : '#FF8A50');
    if (semMovimento()) {
      this.wSpr.set(SRCH_OPEN_W);
      this.hSpr.set(52);
      this.budSpr.set(this.budSpr.target);
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
  }

  stepFrame(dt) {
    const w = this.wSpr.step(dt);
    const h = this.hSpr.step(dt);
    const bud = clamp(this.budSpr.step(dt), 0, 1.15);
    const budCx = CX + 110;
    const budY = lerp(SRCH_PILL_Y - 12, SRCH_PILL_Y - 62, bud);
    const budHW = lerp(28, 66, clamp(bud));
    const budHH = lerp(12, 16.5, clamp(bud));
    const budK = lerp(32, 22, smoothstep(bud));

    const budInner = this.q('.bud-inner');
    if (budInner) {
      budInner.setAttribute('opacity', ease.outCubic(seg(bud, 0.42, 0.85)).toFixed(3));
      budInner.setAttribute('transform', `translate(${(budCx - 44).toFixed(2)}, ${budY.toFixed(2)})`);
    }
    const budCaustic = this.q('.bud-caustic');
    if (budCaustic) {
      budCaustic.setAttribute('opacity', (clamp(bud) * 0.82).toFixed(3));
      budCaustic.setAttribute('cx', String(budCx));
      budCaustic.setAttribute('cy', ((SRCH_PILL_Y + budY) * 0.5).toFixed(1));
    }

    const sdf = (px, py) => {
      let d = sdCapsuleH(px, py, CX, SRCH_PILL_Y, w, h);
      if (bud > 0.03) d = smin(d, sdRoundBox(px, py, budCx, budY, budHW, budHH, budHH), budK);
      return d;
    };
    this.applyGlass(sdf, {
      x0: 12,
      x1: 408,
      y0: Math.min(SRCH_PILL_Y - 38, budY - 34),
      y1: SRCH_PILL_Y + 44,
    });
    if (semMovimento()) return false;
    return !this.wSpr.settled() || !this.hSpr.settled() || !this.budSpr.settled(0.004);
  }
}
if (!customElements.get('encaixada-search')) {
  customElements.define('encaixada-search', EncaixadaSearch);
}

window.PRISM_ENCAIXADA = {
  syncTheme(claro) {
    document.querySelectorAll('encaixada-theme, encaixada-copy, encaixada-share, encaixada-search').forEach((el) => {
      aplicarTemaClaroNoGlass(el, claro);
      if (el.tagName.toLowerCase() === 'encaixada-theme' && typeof el.setDark === 'function') {
        el.setDark(!claro, true);
      }
    });
  },
};
