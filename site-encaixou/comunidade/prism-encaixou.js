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
    icon: `<svg class="ce-sh-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  },
  wa: {
    doneLabel: 'WhatsApp',
    tip: 'WhatsApp',
    color: '#25D366',
    icon: `<svg class="ce-sh-ico ce-sh-wa" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#25D366"/><path fill="#FFFFFF" d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35ZM12.05 19.86h-.01a7.83 7.83 0 0 1-3.99-1.09l-.29-.17-2.96.78.79-2.89-.19-.3a7.82 7.82 0 0 1-1.2-4.17c0-4.32 3.52-7.84 7.85-7.84a7.8 7.8 0 0 1 5.54 2.3 7.79 7.79 0 0 1 2.29 5.55c0 4.32-3.52 7.83-7.83 7.83Zm6.67-14.51A9.38 9.38 0 0 0 12.05 2.6c-5.2 0-9.43 4.23-9.43 9.43 0 1.66.43 3.28 1.26 4.71L2.54 21.6l4.98-1.31a9.42 9.42 0 0 0 4.52 1.15h.01c5.2 0 9.43-4.23 9.43-9.43a9.37 9.37 0 0 0-2.76-6.66Z"/></svg>`,
  },
  ext: {
    doneLabel: 'Fonte aberta',
    tip: 'Fonte',
    color: '#7DD3FC',
    icon: `<svg class="ce-sh-ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  },
};

export class EncaixadaShare extends PillShare {
  constructor() {
    super();
    this.hintText = '';
    this._actions = [];
    this._resetTimer = 0;
    this._tray = null;
    this._trayOpen = false;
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
    return this._actions.map(() => ({ ax: CX, ay: SHARE_PILL_Y }));
  }

  extraCss() {
    return `
      :host { position: relative; overflow: visible; }
      .ce-share-tray {
        position: absolute;
        left: 50%;
        bottom: calc(100% + 16px);
        transform: translateX(-50%) translateY(8px) scale(0.96);
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px;
        border-radius: 999px;
        background: rgba(8, 18, 42, 0.98);
        border: 1px solid rgba(125, 211, 252, 0.40);
        box-shadow: 0 20px 46px -12px rgba(0, 0, 0, 0.84), 0 0 0 1px rgba(255, 255, 255, 0.08) inset;
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        opacity: 0;
        pointer-events: none;
        visibility: hidden;
        transition: opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1), visibility 180ms;
        z-index: 60;
        white-space: nowrap;
      }
      .ce-share-tray.is-open {
        opacity: 1;
        transform: translateX(-50%) translateY(0) scale(1);
        pointer-events: auto;
        visibility: visible;
      }
      :host([data-theme="claro"]) .ce-share-tray {
        background: rgba(255, 255, 255, 0.98);
        border-color: rgba(15, 42, 92, 0.18);
        box-shadow: 0 18px 38px -12px rgba(15, 36, 76, 0.28), 0 1px 0 rgba(255, 255, 255, 0.95) inset;
      }
      .ce-sh-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 0 16px;
        border-radius: 999px;
        border: 1px solid rgba(148, 184, 255, 0.26);
        background: rgba(19, 36, 74, 0.92);
        color: #f3f7ff;
        font-family: inherit;
        font-size: 14px;
        font-weight: 600;
        line-height: 1;
        text-decoration: none;
        cursor: pointer;
        transition: background-color 150ms ease, border-color 150ms ease, transform 150ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ce-sh-btn:hover {
        background: rgba(30, 58, 118, 0.96);
        border-color: rgba(56, 189, 248, 0.62);
        transform: translateY(-1px);
      }
      .ce-sh-btn:active { transform: scale(0.97); }
      .ce-sh-btn:focus-visible {
        outline: 2px solid #22d3ee;
        outline-offset: 2px;
      }
      .ce-sh-btn.is-wa {
        border-color: rgba(37, 211, 102, 0.42);
      }
      .ce-sh-btn.is-wa:hover {
        background: rgba(16, 62, 48, 0.94);
        border-color: #25D366;
      }
      :host([data-theme="claro"]) .ce-sh-btn {
        background: #f1f5fb;
        border-color: rgba(15, 42, 92, 0.16);
        color: #0b1730;
      }
      :host([data-theme="claro"]) .ce-sh-btn:hover {
        background: #e2ecfb;
        border-color: rgba(2, 132, 199, 0.50);
      }
      :host([data-theme="claro"]) .ce-sh-btn.is-wa {
        background: #effbf3;
        border-color: rgba(22, 163, 74, 0.36);
        color: #0f3d23;
      }
      :host([data-theme="claro"]) .ce-sh-btn.is-wa:hover {
        background: #dcfce7;
        border-color: #16a34a;
      }
      .ce-sh-ico {
        flex: none;
        width: 19px;
        height: 19px;
        display: block;
      }
      .ce-sh-wa {
        width: 22px;
        height: 22px;
      }
      @media (max-width: 56rem) {
        :host { position: static; }
        .ce-share-tray {
          position: absolute;
          left: 0;
          right: 0;
          bottom: calc(100% + 12px);
          transform: translateY(8px) scale(0.97);
          justify-content: center;
          flex-wrap: wrap;
          border-radius: 22px;
          padding: 10px;
          gap: 8px;
          white-space: normal;
        }
        .ce-share-tray.is-open {
          transform: translateY(0) scale(1);
        }
        .ce-sh-btn {
          flex: 1 1 auto;
          min-width: 96px;
          padding: 0 12px;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .ce-share-tray, .ce-sh-btn { transition: none !important; }
      }
    `;
  }

  _buildTray() {
    if (this._tray) this._tray.remove();
    const tray = document.createElement('div');
    tray.className = 'ce-share-tray';
    tray.setAttribute('role', 'group');
    tray.setAttribute('aria-label', 'Opções para compartilhar');
    tray.innerHTML = this._actions.map((a, i) => {
      const cls = 'ce-sh-btn' + (a.id === 'wa' ? ' is-wa' : '');
      const lbl = a.id === 'link' ? 'Copiar' : a.tip;
      if (a.id === 'link') {
        return `<button type="button" class="${cls}" data-idx="${i}" aria-label="Copiar link">${a.icon}<span>${lbl}</span></button>`;
      }
      return `<a class="${cls}" data-idx="${i}" href="${a.href}" target="_blank" rel="noopener noreferrer" aria-label="${lbl} (abre em nova aba)">${a.icon}<span>${lbl}</span></a>`;
    }).join('');
    tray.querySelectorAll('.ce-sh-btn').forEach((elBtn) => {
      elBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const idx = Number(elBtn.getAttribute('data-idx'));
        const act = this._actions[idx];
        if (!act) return;
        if (act.id === 'link') {
          e.preventDefault();
          copiarReal(act.href);
        }
        this._finishAction(idx);
      });
    });
    this.shadowRoot.appendChild(tray);
    this._tray = tray;
  }

  _positionTray() {
    if (!this._tray || window.innerWidth <= 896) {
      if (this._tray) {
        this._tray.style.left = '';
        this._tray.style.right = '';
        this._tray.style.transform = '';
      }
      return;
    }
    const bar = this.closest('.card-modal-prism-bar, .hero-acoes');
    if (bar && this.parentElement) {
      this._tray.style.left = '0';
      this._tray.style.right = 'auto';
      this._tray.style.transform = this._trayOpen ? 'translateY(0) scale(1)' : '';
    } else {
      this._tray.style.left = '50%';
      this._tray.style.right = '';
      this._tray.style.transform = this._trayOpen ? 'translateX(-50%) translateY(0) scale(1)' : '';
    }
    requestAnimationFrame(() => {
      if (!this._tray || !this._trayOpen) return;
      const r = this._tray.getBoundingClientRect();
      const pad = 16;
      const limite = this.closest('.card-modal, .hero-card') || document.documentElement;
      const lr = limite.getBoundingClientRect ? limite.getBoundingClientRect() : { left: 0, right: window.innerWidth };
      const minX = Math.max(pad, lr.left + pad);
      const maxX = Math.min(window.innerWidth - pad, lr.right - pad);
      let shift = 0;
      if (r.left < minX) shift = minX - r.left;
      else if (r.right > maxX) shift = maxX - r.right;
      if (shift !== 0) {
        const base = bar ? '' : '-50% + ';
        this._tray.style.transform = `translateX(calc(${base}${shift.toFixed(1)}px)) translateY(0) scale(1)`;
      }
    });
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
    if (orbsLayer) orbsLayer.innerHTML = '';
    this.orbEls = [];
    const Spr = this.wSpr.constructor;
    this.orbSprs = this._actions.map(() => new Spr(0, 260, 20));
    this._buildTray();

    this.setAttribute('role', 'button');
    this.setAttribute('tabindex', '0');
    this.setAttribute('aria-expanded', 'false');
    this.setAttribute('aria-label', 'Compartilhar');
    const claro = document.documentElement.getAttribute('data-tema') === 'claro';
    this.setAttribute('data-theme', claro ? 'claro' : 'escuro');
    aplicarTemaClaroNoGlass(this, claro);

    this._fora = (ev) => {
      if (this._trayOpen && !ev.composedPath().includes(this)) this.reset();
    };
    this._esc = (ev) => {
      if (ev.key === 'Escape' && this._trayOpen) {
        ev.preventDefault();
        ev.stopPropagation();
        this.reset();
        this.focus({ preventScroll: true });
      }
    };
    this.addEventListener('keydown', (e) => {
      if (e.target !== this) return;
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
    document.removeEventListener('keydown', this._esc, true);
    super.disconnectedCallback();
  }

  _open() {
    clearTimeout(this._resetTimer);
    this.mode = 'open';
    this._trayOpen = true;
    this.autoDemo = false;
    this.openT = 0;
    this.flags = {};
    this.wSpr.target = 136;
    if (this._tray) this._tray.classList.add('is-open');
    this._positionTray();
    this.setAttribute('aria-expanded', 'true');
    this.setAttribute('aria-label', 'Fechar opções de compartilhamento');
    setTimeout(() => document.addEventListener('click', this._fora), 0);
    document.addEventListener('keydown', this._esc, true);
    if (semMovimento()) {
      this.openT = 1;
      this.wSpr.set(136);
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
  }

  _finishAction(idx) {
    const act = this._actions[idx];
    if (!act) return;
    this._trayOpen = false;
    if (this._tray) this._tray.classList.remove('is-open');
    this.chosen = idx;
    this.mode = 'done';
    this.doneT = 0;
    this.q('.lbl-done').textContent = act.doneLabel;
    this.setAttribute('aria-expanded', 'false');
    this.setAttribute('aria-label', act.doneLabel);
    document.removeEventListener('click', this._fora);
    document.removeEventListener('keydown', this._esc, true);
    if (semMovimento()) {
      this.doneT = 1.2;
      this.stepFrame(0.016);
    } else {
      this.kick();
    }
    this._resetTimer = setTimeout(() => {
      if (this.isConnected && this.mode === 'done') this.reset();
    }, 2400);
  }

  _pickOrb(idx) {
    const act = this._actions[idx];
    if (!act) return;
    if (act.id === 'link') {
      copiarReal(act.href);
    } else if (act.href) {
      window.open(act.href, '_blank', 'noopener,noreferrer');
    }
    this._finishAction(idx);
  }

  reset() {
    clearTimeout(this._resetTimer);
    this._trayOpen = false;
    if (this._tray) {
      this._tray.classList.remove('is-open');
      this._tray.style.transform = '';
    }
    document.removeEventListener('click', this._fora);
    document.removeEventListener('keydown', this._esc, true);
    super.reset();
    this.wSpr.set(SHARE_BASE_W);
    this.orbSprs.forEach((s) => s.set(0));
    const lblShare = this.q('.lbl-share');
    if (lblShare) {
      lblShare.textContent = 'Compartilhar';
      lblShare.setAttribute('x', String(CX + 12));
    }
    this.setAttribute('aria-expanded', 'false');
    this.setAttribute('aria-label', 'Compartilhar');
    this.stepFrame(0.016);
  }

  stepFrame(dt) {
    if (this.mode === 'open') {
      this.openT += dt;
    } else if (this.mode === 'done') {
      this.doneT += dt;
    }

    const w = this.wSpr.step(dt);
    const sc = this.scaleSpr.step(dt);
    this.q('.scale-wrap').setAttribute('transform', `translate(${CX},${SHARE_PILL_Y}) scale(${sc.toFixed(4)})`);

    const hc = this.q('.hover-caustic');
    if (hc) hc.setAttribute('opacity', '0');

    const sdf = (px, py) => sdCapsuleH(px, py, CX, SHARE_PILL_Y, w, SHARE_BASE_H);
    this.applyGlass(sdf, { x0: 96, x1: 324, y0: SHARE_PILL_Y - 40, y1: SHARE_PILL_Y + 48 });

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
    return (
      (this.mode === 'done' && this.doneT < 1.9) ||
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
      if (el.tagName === 'ENCAIXADA-SHARE') el.setAttribute('data-theme', claro ? 'claro' : 'escuro');
      if (el.tagName.toLowerCase() === 'encaixada-theme' && typeof el.setDark === 'function') {
        el.setDark(!claro, true);
      }
    });
  },
};
