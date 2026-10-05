/* ==========================================================================
 * VIVALDI CUSTOM.JS - ULTIMATE ZEN & APPLE EDITION (PERFORMANCE PATCHED)
 * Optimizado para máximo rendimiento, sin conflictos de CSS y un solo Observer.
 * ========================================================================== */

// =========================================================================
// 0. NÚCLEO COMPARTIDO + CONFIG
// =========================================================================
(() => {
  'use strict';

  const CONFIG = {
    globalMediaControls: true, 
    monochromeIcons: true,      
    monochromeExtras: true,     
    startPageFocus: true,       
    focusFloat: true,           
    duolingo: true,             
    quotes: true,               
    tabsStyle: true,            
    activeGroupPopup: true,     
    urlBarButton: true,         
    zoomLens: true,             
    tabsToggle: true,           
    webPanelsGlass: true,       
    appleAnimations: true,      
    fileDropFix: false,         
  };

  const subs = [];
  let timer = 0;
  const cssMap = new Map(); 

  const schedule = (delay) => {
    if (!timer) timer = setTimeout(flush, delay);
  };

  function flush() {
    timer = 0;
    const now = performance.now();
    let wait = Infinity;
    for (const s of subs) {
      if (!s.dirty) continue;
      const remaining = s.last + s.every - now;
      if (remaining <= 0) {
        s.dirty = false;
        s.last = now;
        try { s.fn(); } catch (e) { console.error('[VM]', e); }
      } else {
        wait = Math.min(wait, remaining);
      }
    }
    if (wait !== Infinity) schedule(wait);
  }

  new MutationObserver(() => {
    for (const s of subs) s.dirty = true;
    schedule(0);
  }).observe(document.documentElement, { childList: true, subtree: true });

  const spHandlers = [];
  const spDone = new WeakMap();

  function scanStartPages() {
    if (!spHandlers.length) return;
    document.querySelectorAll('.startpage').forEach((node) => {
      let done = spDone.get(node);
      if (!done) { done = new Set(); spDone.set(node, done); }
      for (const h of spHandlers) {
        if (done.has(h)) continue;
        done.add(h);
        try { h(node); } catch (e) { console.error('[VM]', e); }
      }
    });
  }

  const VM = window.__VM = {
    on: (key) => !!CONFIG[key],

    css(id, text) {
      cssMap.set(id, text);
      let s = document.getElementById('vm-master-css');
      if (!s) {
        s = document.createElement('style');
        s.id = 'vm-master-css';
        document.head.appendChild(s);
      }
      s.textContent = Array.from(cssMap.entries()).map(([k, v]) => `/* --- Modulo: ${k} --- */\n${v}`).join('\n\n');
    },

    onDom(fn, every = 300) {
      subs.push({ fn, every, last: -Infinity, dirty: true });
      schedule(0);
    },

    onStartPage(fn) {
      spHandlers.push(fn);
      scanStartPages();
    },

    ready(selector, cb) {
      const t = setInterval(() => {
        const el = document.querySelector(selector);
        if (el) { clearInterval(t); cb(el); }
      }, 250);
    },

    h(tag, cls, text) {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (text != null) el.textContent = text;
      return el;
    },
  };

  // OPTIMIZACIÓN: Intervalo cambiado de 50ms a 500ms para no saturar la CPU
  subs.push({ fn: scanStartPages, every: 500, last: -Infinity, dirty: true });

  // CSS GLOBAL FIX: Ocultar widgets de inicio en apps integradas
  VM.css('startpage-bugfix', `
    .startpage:is(:has(.calendar-app), :has(.mail-app), :has(.contacts-app), :has(.tasks-app), :has(.notes-app), :has(.manager), :has(.history)) .vm-widget {
        display: none !important;
    }
    .startpage:has(.startpage-navigation .active:not([data-id="bookmarks"]):not([data-id="speeddials"])) .vm-widget {
        display: none !important;
    }
  `);

  // CSS GLOBAL: LAYOUT ZEN (Bordes redondeados y paneles unificados)
  VM.css('zen-layout', `
    /* 1. Redondear la vista de las páginas web (Arriba-Izquierda y Arriba-Derecha) */
    #webview-container {
      border-radius: 14px 14px 0 0 !important;
      overflow: hidden !important;
      /* Leve sombra para destacar el borde redondeado contra el fondo */
      box-shadow: 0px -4px 15px rgba(0, 0, 0, 0.15) !important;
    }
    .webpageview {
      border-radius: 14px 14px 0 0 !important;
      overflow: hidden !important;
    }
    
    /* 2. Seamless UI: Eliminar bordes para unificar Panel Izquierdo con la Barra Superior */
    .toolbar-mainbar, #header, #switch, #panels-container, #panel-divider, .inner, #tabs-tabbar-container, .panel-group {
      border: none !important;
      border-bottom: none !important;
      border-right: none !important;
      border-left: none !important;
      box-shadow: none !important;
    }
    
    /* Vivaldi dibuja las lineas divisorias con seudo-elementos. Aquí los matamos: */
    .toolbar-mainbar::after, .toolbar-mainbar::before,
    #header::after, #header::before,
    #switch::after, #switch::before,
    #panels-container::after, #panels-container::before,
    .inner::after, .inner::before,
    #tabs-tabbar-container::after, #tabs-tabbar-container::before {
      display: none !important;
      box-shadow: none !important;
      background: transparent !important;
    }
  `);
})();

// =========================================================================
// 1. GLOBAL MEDIA CONTROLS (panel de medios)
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('globalMediaControls')) return;

  const gnoh = {
    i18n: {
      getMessageName(message, type) {
        message = (type ? type + '\x04' : '') + message;
        return message.replace(/[^a-z0-9]/g, (i) => '_' + i.codePointAt(0) + '_') + '0';
      },
      getMessage(message, type) {
        return chrome.i18n.getMessage(this.getMessageName(message, type)) || message;
      },
    },
    createElement(tagName, attribute, parent, inner, options) {
      if (typeof tagName === 'undefined') return;
      options = options || {};
      const el = document.createElement(tagName);
      if (attribute && typeof attribute === 'object') {
        for (const key in attribute) {
          if (key === 'text') {
            el.textContent = attribute[key];
          } else if (key === 'html') {
            el.innerHTML = attribute[key];
          } else if (key === 'style' && typeof attribute[key] === 'object') {
            for (const css in attribute.style) el.style.setProperty(css, attribute.style[css]);
          } else if (key === 'events' && typeof attribute[key] === 'object') {
            for (const event in attribute.events) {
              if (typeof attribute.events[event] === 'function') el.addEventListener(event, attribute.events[event]);
            }
          } else if (typeof el[key] !== 'undefined') {
            el[key] = attribute[key];
          } else {
            if (typeof attribute[key] === 'object') attribute[key] = JSON.stringify(attribute[key]);
            el.setAttribute(key, attribute[key]);
          }
        }
      }
      if (inner) {
        if (!Array.isArray(inner)) inner = [inner];
        for (const element of inner) {
          if (element.nodeName) el.append(element);
          else el.append(this.createElementFromHTML(element));
        }
      }
      if (typeof parent === 'string') parent = document.querySelector(parent);
      if (parent) {
        if (options.isPrepend) parent.prepend(el);
        else parent.append(el);
      }
      return el;
    },
    createElementFromHTML(html) {
      return this.createElement('template', { html: (html || '').trim() }).content;
    },
    color: {
      rgbToHex(r, g, b) {
        return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
      },
      rgb2lab(rgb) {
        let r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255, x, y, z;
        r = (r > 0.04045) ? Math.pow((r + 0.055) / 1.055, 2.4) : r / 12.92;
        g = (g > 0.04045) ? Math.pow((g + 0.055) / 1.055, 2.4) : g / 12.92;
        b = (b > 0.04045) ? Math.pow((b + 0.055) / 1.055, 2.4) : b / 12.92;
        x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047;
        y = (r * 0.2126 + g * 0.7152 + b * 0.0722) / 1.00000;
        z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883;
        x = (x > 0.008856) ? Math.pow(x, 1 / 3) : (7.787 * x) + 16 / 116;
        y = (y > 0.008856) ? Math.pow(y, 1 / 3) : (7.787 * y) + 16 / 116;
        z = (z > 0.008856) ? Math.pow(z, 1 / 3) : (7.787 * z) + 16 / 116;
        return [(116 * y) - 16, 500 * (x - y), 200 * (y - z)];
      },
      deltaE(rgbA, rgbB) {
        const labA = this.rgb2lab(rgbA);
        const labB = this.rgb2lab(rgbB);
        const deltaL = labA[0] - labB[0];
        const deltaA = labA[1] - labB[1];
        const deltaB = labA[2] - labB[2];
        const c1 = Math.sqrt(labA[1] * labA[1] + labA[2] * labA[2]);
        const c2 = Math.sqrt(labB[1] * labB[1] + labB[2] * labB[2]);
        const deltaC = c1 - c2;
        let deltaH = deltaA * deltaA + deltaB * deltaB - deltaC * deltaC;
        deltaH = deltaH < 0 ? 0 : Math.sqrt(deltaH);
        const sc = 1.0 + 0.045 * c1;
        const sh = 1.0 + 0.015 * c1;
        const i = deltaL * deltaL + (deltaC / sc) * (deltaC / sc) + (deltaH / sh) * (deltaH / sh);
        return i < 0 ? 0 : Math.sqrt(i);
      },
      getLuminance(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; },
      isLight(r, g, b) { return this.getLuminance(r, g, b) < 156; },
    },
    element: {
      appendAtIndex(element, parentElement, index) {
        if (index >= parentElement.children.length) parentElement.append(element);
        else parentElement.insertBefore(element, parentElement.children[index]);
      },
    },
    getReactProps(element) {
      if (typeof element === 'string') element = document.querySelector(element);
      if (!element || element.ownerDocument !== document) return;
      if (!this.reactPropsKey) {
        this.reactPropsKey = Object.keys(element).find((key) => key.startsWith('__reactProps'));
      }
      return element[this.reactPropsKey];
    },
    string: {
      removeDiacritics(str) {
        return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      },
    },
    timeOut(callback, condition, timeOut = 300) {
      let timeOutId = setTimeout(function wait() {
        let result;
        if (!condition) result = document.getElementById('browser');
        else if (typeof condition === 'string') result = document.querySelector(condition);
        else if (typeof condition === 'function') result = condition();
        else return;

        if (result) callback(result);
        else timeOutId = setTimeout(wait, timeOut);
      }, timeOut);
      return { stop() { if (timeOutId) clearTimeout(timeOutId); } };
    },
  };

  const tabs = {};

  const name = 'Global Media Controls';
  const messageType = 'global-media-controls';
  const nameAttribute = 'global-media-controls';
  const code = 'data:text/html,' + encodeURIComponent('<title>' + name + '</title>');
  const webPanelId = 'WEBPANEL_c650d566-8020-4841-8a5d-1555b86da114';
  const colorLoaded = {};
  let buttonBadges = [];
  let dragSource = null;

  let lucidModeVideo = false;
  let autoPauseEnabled = false;
  let compactMode = false;
  let volumeMemory = {};
  let panelHovered = false;
  const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

  const langs = {
    search: gnoh.i18n.getMessage('Search', 'verb'),
    closePanel: gnoh.i18n.getMessage('Close Panel'),
  };

  const icons = {
    playlistMusic: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M12 13c0 1.105-1.12 2-2.5 2S7 14.105 7 13s1.12-2 2.5-2s2.5.895 2.5 2z"/><path fill-rule="evenodd" d="M12 3v10h-1V3h1z"/><path d="M11 2.82a1 1 0 0 1 .804-.98l3-.6A1 1 0 0 1 16 2.22V4l-5 1V2.82z"/><path fill-rule="evenodd" d="M0 11.5a.5.5 0 0 1 .5-.5H4a.5.5 0 0 1 0 1H.5a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 .5 7H8a.5.5 0 0 1 0 1H.5a.5.5 0 0 1-.5-.5zm0-4A.5.5 0 0 1 .5 3H8a.5.5 0 0 1 0 1H.5a.5.5 0 0 1-.5-.5z"/></svg>',
    play: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M8,5.14V19.14L19,12.14L8,5.14Z"/></svg>',
    pause: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M14,19H18V5H14M6,19H10V5H6V19Z"/></svg>',
    close: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg>',
    closePanel: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><path d="m12.5 5-1.4-1.4-3.1 3-3.1-3L3.5 5l3.1 3.1-3 2.9 1.5 1.4L8 9.5l2.9 2.9 1.5-1.4-3-2.9"/></svg>',
    pictureInPicture: {
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,11H11V17H19V11M17,15H13V13H17V15M21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19V5C23,3.88 22.1,3 21,3M21,19H3V4.97H21V19Z"/></svg>',
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,11H11V17H19V11M23,19V5C23,3.88 22.1,3 21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19M21,19H3V4.97H21V19Z"/></svg>',
    },
    tab: {
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19V5A2,2 0 0,0 21,3M21,19H3V5H13V9H21V19Z"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M1,9H3V7H1V9M1,13H3V11H1V13M1,5H3V3A2,2 0 0,0 1,5M9,21H11V19H9V21M1,17H3V15H1V17M3,21V19H1A2,2 0 0,0 3,21M21,3H13V9H23V5A2,2 0 0,0 21,3M21,17H23V15H21V17M9,5H11V3H9V5M5,21H7V19H5V21M5,5H7V3H5V5M21,21A2,2 0 0,0 23,19H21V21M21,13H23V11H21V13M13,21H15V19H13V21M17,21H19V19H17V21Z"/></svg>',
    },
    volume: {
      high: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z"/></svg>',
      medium: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M5,9V15H9L14,20V4L9,9M18.5,12C18.5,10.23 17.5,8.71 16,7.97V16C17.5,15.29 18.5,13.76 18.5,12Z"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z"/></svg>',
    },
    lucidModeVideo: {
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,1L17.74,3.75L15,5L17.74,6.26L19,9L20.25,6.26L23,5L20.25,3.75M9,4L6.5,9.5L1,12L6.5,14.5L9,20L11.5,14.5L17,12L11.5,9.5M19,15L17.74,17.74L15,19L17.74,20.25L19,23L20.25,20.25L23,19L20.25,17.74"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M9 4L11.5 9.5L17 12L11.5 14.5L9 20L6.5 14.5L1 12L6.5 9.5L9 4M9 8.83L8 11L5.83 12L8 13L9 15.17L10 13L12.17 12L10 11L9 8.83M19 9L17.74 6.26L15 5L17.74 3.75L19 1L20.25 3.75L23 5L20.25 6.26L19 9M19 23L17.74 20.26L15 19L17.74 17.75L19 15L20.25 17.75L23 19L20.25 20.26L19 23Z"/></svg>',
    },
    sidebar: {
      left: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M20 4H4A2 2 0 0 0 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V6A2 2 0 0 0 20 4M20 18H9V6H20Z"/></svg>',
    },
    previous: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16,18H18V6H16M6,18L14.5,12L6,6V18Z"/></svg>',
    autoPause: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>',
    compact: {
      on: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3,5H21V7H3V5M3,9H21V11H3V9M3,13H21V15H3V13M3,17H21V19H3V17Z"/></svg>',
      off: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3,3H21V7H3V3M3,10H21V14H3V10M3,17H21V21H3V17Z"/></svg>',
    },
  };

  icons.dataURLs = {
    playlistMusic: 'data:image/svg+xml, ' + icons.playlistMusic,
  };

  const panelContent = gnoh.createElement('div', { class: 'global-media-controls-content' });

  const buttons = {
    pause: {
      icon: icons.pause,
      disabled: true,
      click(event) {
        event.preventDefault();
        for (const key in tabs) {
          if (!tabs[key].paused) tabs[key].buttonControl.click();
        }
      },
    },
    volume: {
      icon: icons.volume.high,
      disabled: true,
      muted: false,
      click(event) {
        event.preventDefault();
        for (const key in tabs) {
          const tab = tabs[key];
          if (buttons.volume.muted) {
            if (tab.muted || tab.volume === 0) tab.buttonVolume.click();
          } else if (!tab.muted && tab.volume !== 0) {
            tab.buttonVolume.click();
          }
        }
      },
    },
    lucidModeVideo: {
      icon: icons.lucidModeVideo.off,
      disabled: false,
      click(event) {
        event.preventDefault();
        chrome.storage.local.set({ LUCID_MODE_VIDEO: !lucidModeVideo });
      },
    },
    autoPause: {
      icon: icons.autoPause,
      disabled: false,
      click(event) {
        event.preventDefault();
        chrome.storage.local.set({ AUTO_PAUSE: !autoPauseEnabled });
      },
    },
    compact: {
      icon: icons.compact.off,
      disabled: false,
      click(event) {
        event.preventDefault();
        chrome.storage.local.set({ COMPACT_MODE: !compactMode });
      },
    },
  };

  function refreshToggles() {
    panelContent.classList.toggle('compact', compactMode);
    const set = (b, on, pair) => {
      if (!b.buttonEl) return;
      b.buttonEl.classList.toggle('button-pressed', on);
      if (pair && b.iconEL) b.iconEL.innerHTML = on ? pair.on : pair.off;
    };
    set(buttons.autoPause, autoPauseEnabled);
    set(buttons.compact, compactMode, icons.compact);
    set(buttons.lucidModeVideo, lucidModeVideo, icons.lucidModeVideo);
  }

  panelContent.addEventListener('mouseenter', () => { panelHovered = true; });
  panelContent.addEventListener('mouseleave', () => { panelHovered = false; });
  document.addEventListener('keydown', (e) => {
    if (!panelHovered) return;
    if (e.target?.closest?.('input, textarea')) return;

    let active = null;
    for (const key in tabs) {
      if (!tabs[key].paused) { active = tabs[key]; break; }
    }
    if (!active) {
      const first = Object.keys(tabs)[0];
      if (first !== undefined) active = tabs[first];
    }
    if (!active) return;

    if (e.key === ' ') {
      e.preventDefault();
      active.buttonControl.click();
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      active.buttonVolume.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      active.buttonPrevious?.click();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      active.buttonNext?.click();
    }
  });

  function inject(messageType) {
    if (window.globalMediaControls) return;
    window.globalMediaControls = true;

    chrome.runtime.onMessage.addListener((info, sender, sendResponse) => {
      if (info.type === messageType) {
        function awaitSendResponse(event) {
          if (
            event?.data
            && event.data.type === messageType + '-internal'
            && event.data.data && event.data.data.action === info.action + '-end'
          ) {
            window.removeEventListener('message', awaitSendResponse);
            if (event.data.data.hasSendResponse) sendResponse();
          }
        }
        window.addEventListener('message', awaitSendResponse);
        window.postMessage({ type: messageType + '-internal', data: info });
        return true;
      }
    });

    window.addEventListener('message', (event) => {
      if (event?.data && event.data.type === messageType) {
        chrome.runtime.sendMessage(event.data.data);
      }
    });
  }

  function injectMain(messageType, nameAttribute) {
    if (window.globalMediaControlsMain) return;
    window.globalMediaControlsMain = true;
    let currentVideo;
    let lastPost = 0;

    const playVideoOriginal = HTMLVideoElement.prototype.play;
    HTMLVideoElement.prototype.play = function () {
      if (!this.globalMediaControls) addEventListeners(this);
      return playVideoOriginal.apply(this, arguments);
    };

    const playAudioOriginal = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function () {
      if (!this.globalMediaControls) addEventListeners(this);
      return playAudioOriginal.apply(this, arguments);
    };

    const addEventListenerVideoOriginal = HTMLVideoElement.prototype.addEventListener;
    HTMLVideoElement.prototype.addEventListener = function () {
      if (!this.globalMediaControls) addEventListeners(this);
      return addEventListenerVideoOriginal.apply(this, arguments);
    };

    const addEventListenerAudioOriginal = HTMLAudioElement.prototype.addEventListener;
    HTMLAudioElement.prototype.addEventListener = function () {
      if (!this.globalMediaControls) addEventListeners(this);
      return addEventListenerAudioOriginal.apply(this, arguments);
    };

    window.addEventListener('message', (event) => {
      if (
        !event?.data
        || event.data.type !== messageType + '-internal'
        || !event.data.data?.action
        || event.data.data.action.endsWith('-end')
      ) return;

      const info = event.data.data;
      let hasSendResponse = false;

      switch (info.action) {
        case 'play':
        case 'pause':
          if (currentVideo) currentVideo[info.action]();
          break;
        case 'muted':
          if (currentVideo) {
            if (currentVideo.volume === 0) {
              currentVideo.muted = false;
              currentVideo.volume = 1;
            } else {
              currentVideo.muted = !currentVideo.muted;
            }
          }
          break;
        case 'volume':
          if (currentVideo) {
            currentVideo.volume = info.volume;
            currentVideo.muted = false;
          }
          break;
        case 'seek':
          if (currentVideo) currentVideo.currentTime = info.currentTime;
          break;
        case 'previous':
          if (currentVideo) currentVideo.currentTime = Math.max(0, currentVideo.currentTime - 10);
          break;
        case 'next':
          if (currentVideo) currentVideo.currentTime = Math.min(currentVideo.duration || 0, currentVideo.currentTime + 10);
          break;
        case 'speed':
          if (currentVideo) currentVideo.playbackRate = info.speed;
          break;
        case 'picture-in-picture':
          if (document.pictureInPictureEnabled) {
            if (document.pictureInPictureElement) {
              document.exitPictureInPicture();
            } else if (
              currentVideo
              && !currentVideo.disablePictureInPicture
              && currentVideo.webkitAudioDecodedByteCount
              && currentVideo.webkitVideoDecodedByteCount
            ) {
              currentVideo.requestPictureInPicture();
            }
          }
          break;
        case 'scroll-into-view':
          if (currentVideo) {
            if (info.frameId !== 0) {
              document.documentElement.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' });
            }
            currentVideo.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' });
            if (document.pictureInPictureEnabled && document.pictureInPictureElement) {
              document.exitPictureInPicture();
            }
          }
          break;
        case 'close':
          if (document.pictureInPictureEnabled && document.pictureInPictureElement) {
            document.exitPictureInPicture();
          }
          if (currentVideo) {
            const video = currentVideo;
            video.setAttribute(nameAttribute, '');
            video.removeEventListener('pause', pauseVideo);
            video.addEventListener('pause', () => {
              video.addEventListener('pause', pauseVideo);
              currentVideo = null;
            }, { once: true });
            video.pause();
          }
          hasSendResponse = true;
          break;
      }
      event.source.postMessage({
        type: messageType + '-internal',
        data: { action: info.action + '-end', hasSendResponse },
      });
    });

    function isPlaying(video) {
      return !video.paused && !video.ended && video.webkitAudioDecodedByteCount && video.getAttribute(nameAttribute);
    }

    function getImage(video) {
      if (video.poster) return video.poster;
      return navigator.mediaSession.metadata?.artwork?.[0]?.src || null;
    }

    function hasVideoPlaying() {
      return Array.from(document.querySelectorAll('video, audio')).find((video) => isPlaying(video));
    }

    function getDataControl(video) {
      return {
        type: messageType,
        image: getImage(video),
        title: navigator.mediaSession.metadata?.title || null,
        artist: navigator.mediaSession.metadata?.artist || null,
        paused: video.paused,
        audio: !video.webkitVideoDecodedByteCount || video.disablePictureInPicture,
        pictureInPicture: !!document.pictureInPictureElement,
        volume: video.volume,
        muted: video.muted,
        duration: video.duration,
        currentTime: video.currentTime,
      };
    }

    const post = (event) => {
      window.postMessage({
        type: messageType,
        data: getDataControl(currentVideo),
        eventType: event.type,
      });
    };

    function timeupdateVideo(event) {
      let enable = event.target.getAttribute(nameAttribute);
      if (!event.target.muted) {
        enable = 'on';
        event.target.setAttribute(nameAttribute, enable);
      }
      if (!enable) return;

      if (event.target.paused && !event.target.webkitAudioDecodedByteCount && !event.target.webkitVideoDecodedByteCount) {
        endedVideo(event);
      } else if (!event.target.paused) {
        currentVideo = event.target;
        const now = performance.now();
        if (event.type === 'timeupdate' && now - lastPost < 1000) return;
        lastPost = now;
        post(event);
      }
    }

    function pauseVideo(event) {
      if (!event.target.getAttribute(nameAttribute)) return;
      if (!event.target.webkitAudioDecodedByteCount && !event.target.webkitVideoDecodedByteCount) {
        endedVideo(event);
      } else if (!hasVideoPlaying()) {
        currentVideo = event.target;
        post(event);
      }
    }

    function volumechangeVideo(event) {
      if (currentVideo === event.target) post(event);
    }

    function endedVideo(event) {
      if (!event.target.getAttribute(nameAttribute)) return;
      if (!hasVideoPlaying()) {
        currentVideo = null;
        window.postMessage({
          type: messageType,
          data: { type: messageType, ended: true },
          eventType: event.type,
        });
      }
    }

    function pipVideo(event) {
      if (currentVideo === event.target) post(event);
    }

    function addEventListeners(video) {
      if (video.globalMediaControls) return;
      video.globalMediaControls = true;

      video.setAttribute(nameAttribute, '');
      const add = (type, fn) => addEventListenerAudioOriginal.apply(video, [type, fn]);
      add('play', timeupdateVideo);
      add('timeupdate', timeupdateVideo);
      add('volumechange', volumechangeVideo);
      add('playing', timeupdateVideo);
      add('pause', pauseVideo);
      add('ended', endedVideo);
      add('error', endedVideo);
      add('enterpictureinpicture', pipVideo);
      add('leavepictureinpicture', pipVideo);
    }

    function injectVideo() {
      document
        .querySelectorAll('video:not([global-media-controls]), audio:not([global-media-controls])')
        .forEach(addEventListeners);
    }

    let scheduled = false;
    function scheduleInject() {
      if (scheduled) return;
      scheduled = true;
      setTimeout(() => { scheduled = false; injectVideo(); }, 500);
    }

    injectVideo();
    new MutationObserver(scheduleInject).observe(document, { childList: true, subtree: true });
  }

  const isInjectable = (url) => !!url && !/^(chrome|vivaldi|devtools|about):/.test(url);

  function injectInto(tabId, frameIds, url) {
    if (!isInjectable(url)) return;
    const target = frameIds ? { tabId, frameIds } : { tabId, allFrames: true };
    const run = (opts) => chrome.scripting.executeScript({ target, ...opts }).catch(() => {});
    run({ func: injectMain, world: 'MAIN', args: [messageType, nameAttribute] });
    run({ func: inject, args: [messageType] });
    if (lucidModeVideo) run({ func: injectToggleLucidModeVideo, args: [true] });
  }

  function injectToggleLucidModeVideo(enable) {
    let style = document.querySelector('style[lucid-mode-video]');
    if (style && !enable) {
      style.remove();
    } else if (!style && enable) {
      style = document.createElement('style');
      style.setAttribute('lucid-mode-video', '');
      style.innerHTML = 'video { filter: url(\'data:image/svg+xml, <svg xmlns="http://www.w3.org/2000/svg"> <filter id="sharpen"> <feConvolveMatrix order="3" preserveAlpha="true" kernelMatrix="1 -1 1 -1 -1 -1 1 -1 1"/> </filter> </svg>#sharpen\'); }';
      document.head.append(style);
    }
  }

  function toggleLucidModeVideo() {
    updateButtonToolbar();
    chrome.tabs.query({ windowType: 'normal' }, (list) => {
      list.forEach((tab) => {
        if (isInjectable(tab.url)) {
          chrome.scripting.executeScript({
            target: { tabId: tab.id, allFrames: true },
            func: injectToggleLucidModeVideo,
            args: [lucidModeVideo],
          }).catch(() => {});
        }
      });
    });
  }

  function syncData(keyStorage) {
    chrome.storage.local.get(keyStorage, (result) => {
      for (const key in result[keyStorage]) {
        if (!tabs[key]) createItem(result[keyStorage][key], result[keyStorage][key]);
      }
    });
  }

  function resizeCrop(image, width, height, itemInfo, canvas) {
    const crop = width === 0 || height === 0;
    const hasCanvas = !!canvas;

    if (image.width <= width && height === 0) {
      width = image.width;
      height = image.height;
    }
    if (image.width > width && height === 0) {
      height = image.height * (width / image.width);
    }

    const xScale = width / image.width;
    const yScale = height / image.height;
    const scale = crop ? Math.min(xScale, yScale) : Math.max(xScale, yScale);

    canvas = hasCanvas ? canvas : gnoh.createElement('canvas');
    canvas.width = width || Math.round(image.width * scale);
    canvas.height = height || Math.round(image.height * scale);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.scale(scale, scale);
    ctx.drawImage(image, (canvas.width - (image.width * scale)) * 0.5, (canvas.height - (image.height * scale)) * 0.5);

    if (!colorLoaded[image.src]) {
      try {
        const data = ctx.getImageData(0, 0, width, height).data;
        const blockSize = hasCanvas ? canvas.width : 6;
        const colors = {};

        for (let i = 0; i < data.length; i += blockSize * 4) {
          const rgb = { r: data[i], g: data[i + 1], b: data[i + 2], a: data[i + 3] };
          if (rgb.a < 255) continue;

          let colorKey = Object.keys(colors).find((c) => {
            const [r, g, b] = c.split(',');
            return gnoh.color.deltaE(rgb, { r: +r, g: +g, b: +b }) <= 2;
          });
          if (!colorKey) {
            colorKey = [rgb.r, rgb.g, rgb.b].join(',');
            colors[colorKey] = { rgb, count: 0 };
          }
          colors[colorKey].count++;
        }

        const entryColors = Object.entries(colors).sort((a, b) => b[1].count - a[1].count);
        let filtered = entryColors.filter((e) => {
          const l = gnoh.color.getLuminance(e[1].rgb.r, e[1].rgb.g, e[1].rgb.b);
          return l >= 30 && l <= 200;
        });

        let rgbMax = { r: 0, g: 0, b: 0 };
        if (filtered.length > 0) {
          rgbMax = filtered[0][1].rgb;
        } else {
          filtered = entryColors.filter((e) => {
            const [r, g, b] = e[0].split(',');
            return gnoh.color.deltaE({ r: 0, g: 0, b: 0 }, { r: +r, g: +g, b: +b }) > 2
              && gnoh.color.deltaE({ r: 255, g: 255, b: 255 }, { r: +r, g: +g, b: +b }) > 2;
          });
          if (filtered.length > 0) rgbMax = filtered[0][1].rgb;
          else if (entryColors.length > 0) rgbMax = entryColors[0][1].rgb;
        }

        colorLoaded[image.src] = {
          backgroundColor: gnoh.color.rgbToHex(rgbMax.r, rgbMax.g, rgbMax.b),
          color: gnoh.color.isLight(rgbMax.r, rgbMax.g, rgbMax.b) ? '#f6f6f6' : '#111111',
        };
      } catch (e) {
        colorLoaded[image.src] = { backgroundColor: '#555555', color: '#f6f6f6' };
      }
    }

    const loaded = colorLoaded[image.src];
    itemInfo.backgroundColor = loaded.backgroundColor;
    itemInfo.color = loaded.color;
    if (itemInfo.item) {
      itemInfo.item.style.setProperty('--colorGMCBg', loaded.backgroundColor);
      itemInfo.item.style.setProperty('--colorGMCFg', loaded.color);
    }
    return canvas;
  }

  function toHHMMSS(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return [
      h,
      m > 9 ? m : (h ? '0' + m : m || '0'),
      s > 9 ? s : '0' + s,
    ].filter(Boolean).join(':');
  }

  const stopDrag = (e) => { e.preventDefault(); e.stopPropagation(); };

  let saveTimer = 0;
  function saveTabs() {
    if (saveTimer) return;
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      const out = {};
      for (const key in tabs) {
        const t = tabs[key];
        out[key] = {
          tabId: t.tabId, windowId: t.windowId, frameId: t.frameId, title: t.title,
          artist: t.artist, url: t.url, image: t.image, paused: t.paused,
          pictureInPicture: t.pictureInPicture, audio: t.audio, volume: t.volume,
          muted: t.muted, duration: t.duration, currentTime: t.currentTime,
        };
      }
      chrome.storage.local.set({ GLOBAL_MEDIA_CONTROLS: out });
    }, 1000);
  }

  function createItem(tab, info) {
    const itemInfo = {
      tabId: tab.id || tab.tabId,
      frameId: info.frameId,
      windowId: tab.windowId,
      webPanelId: tab.vivExtData?.panelId?.split('_').slice(0, 2).join('_'),
      speed: 1,

      setTitle(title) {
        if (title != null && itemInfo.title !== title) {
          itemInfo.title = title;
          itemInfo.titleItem.title = title;
          itemInfo.titleItem.textContent = title;
        }
      },
      setArtist(artist) {
        if (artist != null && itemInfo.artist !== artist) {
          itemInfo.artist = artist;
          itemInfo.domainItem.textContent = artist;
        }
      },
      setUrl(url) {
        if (url == null || url === itemInfo.url) return;
        itemInfo.url = url;
        try {
          const urlObject = new URL(url);
          itemInfo.hostname = urlObject.hostname;
          itemInfo.defaultImage = 'chrome://favicon/' + urlObject.origin;
        } catch (e) {}
        if (itemInfo.artist == null) itemInfo.domainItem.textContent = itemInfo.hostname || '';
      },
      setImage(src) {
        if (itemInfo.image !== undefined && (src == null || src === itemInfo.image)) return;
        itemInfo.image = src;
        gnoh.createElement('img', {
          src: itemInfo.image || itemInfo.defaultImage,
          crossOrigin: 'Anonymous',
          events: {
            load(e) {
              if (e.target.src === itemInfo.defaultImage) {
                itemInfo.hasImage = false;
                resizeCrop(e.target, 100, 100, itemInfo);
              } else {
                itemInfo.hasImage = true;
                if (itemInfo.imageItem) itemInfo.imageItem.style.display = '';
                resizeCrop(e.target, 100, 100, itemInfo, itemInfo.imageItem);
              }
            },
            error(e) {
              if (itemInfo.defaultImage && e.target.src !== itemInfo.defaultImage) {
                e.target.src = itemInfo.defaultImage;
              }
            },
          },
        });
      },
      setPaused(paused) {
        if (paused != null && itemInfo.paused !== paused) {
          itemInfo.paused = paused;
          itemInfo.buttonControl.innerHTML = paused ? icons.play : icons.pause;
        }
      },
      setPictureInPicture(pip) {
        if (pip != null && itemInfo.pictureInPicture !== pip) {
          itemInfo.pictureInPicture = pip;
          itemInfo.buttonPictureInPicture.innerHTML = pip ? icons.pictureInPicture.on : icons.pictureInPicture.off;
          itemInfo.buttonPictureInPicture.classList.toggle('active', pip);
        }
      },
      setActive(active) {
        if (active != null && itemInfo.active !== active) {
          itemInfo.active = active;
          if (itemInfo.webPanelId) {
            itemInfo.buttonTab.innerHTML = icons.sidebar.left;
          } else {
            itemInfo.buttonTab.innerHTML = active ? icons.tab.on : icons.tab.off;
            itemInfo.buttonTab.classList.toggle('active', active);
          }
        }
      },
      setAudio(audio) {
        if (audio != null && itemInfo.audio !== audio) {
          itemInfo.audio = audio;
          itemInfo.buttonPictureInPicture.style.display = audio ? 'none' : '';
        }
      },
      renderVolume() {
        const v = itemInfo.muted ? 0 : itemInfo.volume;
        itemInfo.buttonVolume.innerHTML = v === 0 ? icons.volume.off : v <= 0.5 ? icons.volume.medium : icons.volume.high;
        itemInfo.rangeVolume.value = v;
        itemInfo.rangeVolume.setAttribute('value', v);
      },
      setVolume(volume) {
        if (volume != null && itemInfo.volume !== volume) {
          itemInfo.volume = volume;
          itemInfo.muted = false;
          itemInfo.renderVolume();
        }
      },
      setMuted(muted) {
        if (muted != null && itemInfo.muted !== muted) {
          itemInfo.muted = muted;
          itemInfo.renderVolume();
        }
      },
      setProgress(duration, currentTime) {
        if (duration === itemInfo.duration && currentTime === itemInfo.currentTime) return;
        itemInfo.duration = duration;
        itemInfo.currentTime = currentTime;
        const valid = Number.isFinite(duration) && duration > 0;
        itemInfo.currentTimeDuration.textContent = valid
          ? toHHMMSS(currentTime) + ' / ' + toHHMMSS(duration)
          : toHHMMSS(currentTime || 0);
        if (!itemInfo.isDraggingProgress) {
          const pct = valid ? currentTime / duration : 0;
          itemInfo.item.style.setProperty('--colorGMCProgressBarValue', (pct * 100) + '%');
          itemInfo.rangeProgress.value = pct;
        }
      },
      setSpeed(speed) {
        if (speed != null && itemInfo.speed !== speed) {
          itemInfo.speed = speed;
          itemInfo.buttonSpeed.textContent = speed + 'x';
        }
      },
    };

    const send = (action, extra, cb) => {
      try {
        chrome.tabs.sendMessage(
          itemInfo.tabId,
          { type: messageType, action, tabId: itemInfo.tabId, frameId: itemInfo.frameId, ...extra },
          { frameId: itemInfo.frameId },
          () => { void chrome.runtime.lastError; if (cb) cb(); }
        );
      } catch (e) { if (cb) cb(); }
    };

    const btn = (html, onClick, attrs) => gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      draggable: true,
      html: html || '',
      ...attrs,
      events: { dragstart: stopDrag, click(e) { e.preventDefault(); onClick(e); } },
    });

    itemInfo.domainItem = gnoh.createElement('div', { class: 'domain' });
    itemInfo.setArtist(info.artist);
    itemInfo.setUrl(tab?.url);
    itemInfo.imageItem = gnoh.createElement('canvas', { width: 100, height: 100, style: { display: 'none' } });

    itemInfo.buttonClose = btn(icons.close, () => {
      send('close', null, () => deleteItem(itemInfo.tabId));
    }, { class: 'close-button' });

    itemInfo.titleItem = gnoh.createElement('div', { class: 'title' });
    itemInfo.setTitle(info.title || tab.title);

    itemInfo.buttonPrevious = btn(icons.previous, () => send('previous'));
    itemInfo.buttonNext = btn(icons.next, () => send('next'));

    itemInfo.buttonControl = btn('', () => {
      const action = itemInfo.paused ? 'play' : 'pause';
      itemInfo.setPaused(!itemInfo.paused);
      send(action);
    });
    itemInfo.setPaused(info.paused);

    itemInfo.buttonPictureInPicture = btn('', () => {
      if (!itemInfo.audio) send('picture-in-picture');
    });
    itemInfo.setPictureInPicture(info.pictureInPicture);
    itemInfo.setAudio(info.audio);

    itemInfo.buttonTab = btn('', () => {
      if (!itemInfo.active) {
        if (itemInfo.webPanelId) {
          if (itemInfo.windowId === vivaldiWindowId) {
            simulateWebviewButtonClick({ webPanelId: itemInfo.webPanelId, openOnly: true });
          } else {
            chrome.windows.update(itemInfo.windowId, { focused: true });
            chrome.runtime.sendMessage({ type: messageType, action: 'open-webpanel', windowId: itemInfo.windowId, webPanelId: itemInfo.webPanelId });
          }
        } else {
          chrome.tabs.update(itemInfo.tabId, { active: true }, () => {
            chrome.windows.update(itemInfo.windowId, { focused: true });
          });
        }
      }
      if (!itemInfo.audio) send('scroll-into-view');
      activeItem(itemInfo.tabId);
    });
    itemInfo.setActive(info.active || false);

    itemInfo.volumeControl = gnoh.createElement('div', {
      className: 'volume-control',
      draggable: true,
      events: { dragstart: stopDrag },
    });
    itemInfo.buttonVolume = gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      events: {
        click(event) {
          event.preventDefault();
          send('muted');
          itemInfo.setMuted(!itemInfo.muted);
        },
      },
    }, itemInfo.volumeControl);
    itemInfo.rangeVolume = gnoh.createElement('input', {
      type: 'range',
      tabindex: -1,
      className: 'range-volume',
      min: 0,
      max: 1,
      step: 0.01,
      events: {
        input(event) {
          event.preventDefault();
          event.target.setAttribute('value', event.target.value);
          send('volume', { volume: event.target.value });
          try {
            volumeMemory[new URL(itemInfo.url).hostname] = event.target.value;
            saveVolumeMemory();
          } catch (e) {}
        },
      },
    }, itemInfo.volumeControl);
    itemInfo.setVolume(info.volume);
    itemInfo.setMuted(info.muted);

    itemInfo.buttonSpeed = btn('', () => {
      const idx = speedOptions.indexOf(itemInfo.speed || 1);
      const next = speedOptions[(idx + 1) % speedOptions.length];
      itemInfo.setSpeed(next);
      send('speed', { speed: next });
    }, { class: 'speed-button', text: '1x' });

    itemInfo.currentTimeDuration = gnoh.createElement('div', {
      className: 'current-time-duration',
      draggable: true,
      events: { dragstart: stopDrag },
    });

    itemInfo.actionItem = gnoh.createElement('div', { class: 'action' }, null, [
      itemInfo.buttonPrevious, itemInfo.buttonControl, itemInfo.buttonNext,
      itemInfo.buttonPictureInPicture, itemInfo.buttonTab, itemInfo.volumeControl,
      itemInfo.buttonSpeed, itemInfo.currentTimeDuration,
    ]);
    itemInfo.contentItem = gnoh.createElement('div', { class: 'content' }, null, [
      itemInfo.titleItem, itemInfo.domainItem, itemInfo.actionItem,
    ]);

    itemInfo.progressContainer = gnoh.createElement('div', { class: 'progress-container' });
    gnoh.createElement('div', { class: 'progress-fill' }, itemInfo.progressContainer);
    itemInfo.rangeProgress = gnoh.createElement('input', {
      type: 'range', class: 'range-progress', min: 0, max: 1, step: 0.001, value: 0,
      events: {
        mousedown() { itemInfo.isDraggingProgress = true; },
        mouseup() { itemInfo.isDraggingProgress = false; },
        input(e) {
          itemInfo.item.style.setProperty('--colorGMCProgressBarValue', (e.target.value * 100) + '%');
        },
        change(e) {
          itemInfo.isDraggingProgress = false;
          if (!itemInfo.duration) return;
          send('seek', { currentTime: parseFloat(e.target.value) * itemInfo.duration });
        },
      },
    }, itemInfo.progressContainer);

    itemInfo.item = gnoh.createElement('div', {
      class: 'item',
      'data-tab-id': itemInfo.tabId,
      draggable: true,
      events: {
        dragstart(e) {
          this.classList.add('dragstart');
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', itemInfo.tabId);
          dragSource = this;
        },
        dragover(e) {
          const target = e.target.closest('.item');
          if (!target || target === dragSource) return;

          const bounding = target.getBoundingClientRect();
          const offset = bounding.y + (bounding.height / 2);
          if (e.clientY - offset > 0) {
            if (target.nextSibling) {
              if (target.nextSibling === dragSource) return;
              target.nextSibling.classList.add('dragover-top');
            } else {
              target.classList.add('dragover-bottom');
            }
            target.classList.remove('dragover-top');
          } else {
            if (target.previousSibling === dragSource) return;
            if (target.nextSibling) target.nextSibling.classList.remove('dragover-top');
            else target.classList.remove('dragover-bottom');
            target.classList.add('dragover-top');
          }
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
        },
        dragenter() { this.classList.add('dragover'); },
        dragleave() {
          this.classList.remove('dragover', 'dragover-top');
          if (this.nextSibling) this.nextSibling.classList.remove('dragover-top');
          else this.classList.remove('dragover-bottom');
        },
        drop(e) {
          e.preventDefault();
          const target = e.target.closest('.item');
          if (!target || !dragSource) return;
          if (target.classList.contains('dragover-top')) {
            target.classList.remove('dragover-top');
            target.parentNode.insertBefore(dragSource, target);
          } else {
            if (target.nextSibling) target.nextSibling.classList.remove('dragover-top');
            else target.classList.remove('dragover-bottom');
            target.parentNode.insertBefore(dragSource, target.nextSibling);
          }
        },
        dragend() {
          this.classList.remove('dragstart');
          for (const key in tabs) {
            tabs[key].item.classList.remove('dragover', 'dragover-top', 'dragover-bottom');
          }
        },
      },
    }, panelContent, [itemInfo.contentItem, itemInfo.imageItem, itemInfo.buttonClose, itemInfo.progressContainer]);

    itemInfo.setProgress(info.duration, info.currentTime);
    itemInfo.setImage(info.image);

    tabs[itemInfo.tabId] = itemInfo;
    gnoh.element.appendAtIndex(itemInfo.item, panelContent, Object.keys(tabs).indexOf(itemInfo.tabId + ''));

    try {
      if (itemInfo.url) {
        const host = new URL(itemInfo.url).hostname;
        if (volumeMemory[host] !== undefined) {
          setTimeout(() => {
            if (tabs[itemInfo.tabId]) {
              itemInfo.rangeVolume.value = volumeMemory[host];
              itemInfo.rangeVolume.dispatchEvent(new Event('input'));
            }
          }, 500);
        }
      }
    } catch (e) {}

    return itemInfo;
  }

  let volTimer = 0;
  function saveVolumeMemory() {
    clearTimeout(volTimer);
    volTimer = setTimeout(() => chrome.storage.local.set({ VOLUME_MEMORY: volumeMemory }), 500);
  }

  function deleteItem(tabId) {
    if (tabs[tabId]) {
      tabs[tabId].item.remove();
      delete tabs[tabId];
      saveTabs();
    }
    updateButtonToolbar();
    updateNumberOfItems();
  }

  function replaceItem(addedTabId, removedTabId) {
    if (tabs[removedTabId]) {
      tabs[addedTabId] = tabs[removedTabId];
      delete tabs[removedTabId];
    }
  }

  function activeItem(tabId) {
    if (!tabs[tabId]?.webPanelId && !tabs[tabId]?.active) {
      for (const key in tabs) tabs[key].setActive(key === tabId + '');
    }
  }

  async function updateItem(tab, info) {
    const tabId = tab?.id || tab?.tabId || info.tabId;

    if (info.ended) {
      deleteItem(tabId);
      return;
    }
    if (info.paused === undefined) return;

    const item = tabs[tabId];
    if (!item) {
      let tabInfo = tab || {};
      try { tabInfo = { ...(await chrome.tabs.get(tabId)), ...tabInfo }; } catch (e) {}
      tabInfo.vivExtData = tabInfo.vivExtData
        ? (typeof tabInfo.vivExtData === 'string' ? JSON.parse(tabInfo.vivExtData) : tabInfo.vivExtData)
        : {};
      createItem(tabInfo, info);
      if (tabInfo.active && tabInfo.windowId === vivaldiWindowId) activeItem(tabId);
    } else {
      item.tabId = tabId;
      item.windowId = tab?.windowId ?? item.windowId;
      item.frameId = info.frameId;
      item.setTitle(info.title || tab?.title);
      item.setArtist(info.artist);
      item.setUrl(tab?.url);
      item.setImage(info.image);
      item.setPaused(info.paused);
      item.setPictureInPicture(info.pictureInPicture);
      item.setAudio(info.audio);
      item.setVolume(info.volume);
      item.setMuted(info.muted);
      item.setProgress(info.duration, info.currentTime);
    }

    updateButtonToolbar();
    updateNumberOfItems();
  }

  function updateButtonToolbar() {
    refreshToggles();

    const list = Object.values(tabs);
    const has = list.length > 0;
    const anyAudible = list.some((t) => !t.muted && t.volume !== 0);
    const anyPlaying = list.some((t) => !t.paused);

    buttons.volume.muted = has ? !anyAudible : false;
    buttons.volume.icon = has && !anyAudible ? icons.volume.off : icons.volume.high;
    buttons.volume.disabled = !has;
    if (buttons.volume.iconEL) buttons.volume.iconEL.innerHTML = buttons.volume.icon;
    if (buttons.volume.buttonEl) buttons.volume.buttonEl.disabled = !has;

    buttons.pause.disabled = !anyPlaying;
    if (buttons.pause.buttonEl) buttons.pause.buttonEl.disabled = !anyPlaying;
  }

  function updateNumberOfItems() {
    buttonBadges = buttonBadges.filter((b) => b.isConnected);
    const n = Object.keys(tabs).length;
    buttonBadges.forEach((badge) => {
      if (n > 0) {
        if (Number(badge.textContent) !== n) badge.textContent = n;
        badge.style.display = '';
      } else {
        badge.style.display = 'none';
      }
    });
  }

  function simulateWebviewButtonClick({ webPanelId, webviewButton, openOnly }) {
    if (webPanelId) {
      webviewButton = document.querySelector('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]');
    }
    if (!webviewButton) return;
    if (openOnly && webviewButton.parentNode?.classList.contains('active')) return;

    const pointerDown = new PointerEvent('pointerdown', {
      view: window, bubbles: true, cancelable: true, buttons: 0, pointerType: 'mouse',
    });
    pointerDown.persist = () => { };
    gnoh.getReactProps(webviewButton)?.onPointerDown(pointerDown);

    webviewButton.dispatchEvent(new PointerEvent('pointerup', {
      view: window, bubbles: true, cancelable: true, buttons: 0, pointerType: 'mouse',
    }));
  }

  async function createPanelCustom(panel, webviewButton) {
    if (panel.dataset.globalMediaControls) return;
    panel.dataset.globalMediaControls = true;

    if (chrome.extension.inIncognitoContext) {
      if (webviewButton && panel.classList.contains('visible')) {
        simulateWebviewButtonClick({ webviewButton });
      }
      return;
    }

    let [showCloseButton, autoClose, asOverlayEnabled] = await Promise.all([
      vivaldi.prefs.get('vivaldi.panels.show_close_button'),
      vivaldi.prefs.get('vivaldi.panels.as_overlay.auto_close'),
      vivaldi.prefs.get('vivaldi.panels.as_overlay.enabled'),
    ]);

    const closeDisplay = () =>
      (showCloseButton.value && asOverlayEnabled.value && autoClose.value) || !showCloseButton.value ? 'none' : 'flex';

    const buttonClose = gnoh.createElement('button', {
      class: 'close transparent',
      title: langs.closePanel,
      style: { display: closeDisplay() },
      events: { click() { simulateWebviewButtonClick({ webviewButton }); } },
    });

    vivaldi.prefs.onChanged.addListener((path, value) => {
      if (path === 'vivaldi.panels.show_close_button') showCloseButton = value;
      else if (path === 'vivaldi.panels.as_overlay.auto_close') autoClose = value;
      else if (path === 'vivaldi.panels.as_overlay.enabled') asOverlayEnabled = value;
      else return;
      buttonClose.style.display = closeDisplay();
    });

    gnoh.createElement('span', {
      class: 'VivaldiSvgIcon',
      style: { '--IconSize': 16 },
      html: icons.closePanel,
    }, buttonClose);
    const title = gnoh.createElement('h1', { html: '<span>' + name + '</span>' }, null, buttonClose);

    const norm = (s) => (s || '').trim().toLowerCase().replace(/\s\s+/g, ' ');
    const inputSearch = gnoh.createElement('input', {
      type: 'search',
      placeholder: langs.search,
      events: {
        input(e) {
          const q = norm(e.target.value);
          const qPlain = gnoh.string.removeDiacritics(q);
          for (const key in tabs) {
            const tab = tabs[key];
            const t = norm(tab.title);
            const h = norm(tab.hostname);
            const visible = !q || t.includes(q) || gnoh.string.removeDiacritics(t).includes(qPlain) || h.includes(q);
            tab.item.style.display = visible ? '' : 'none';
          }
        },
      },
    });

    const toolbarGroup = gnoh.createElement('div', { class: 'toolbar-group' });
    for (const key in buttons) {
      const button = buttons[key];
      const iconEl = gnoh.createElement('span', { html: button.icon });
      const buttonEl = gnoh.createElement('button', {
        tabindex: '-1',
        class: 'ToolbarButton-Button',
        disabled: button.disabled,
        events: { click: button.click },
      }, null, iconEl);
      gnoh.createElement('div', { class: 'button-toolbar' }, toolbarGroup, buttonEl);
      button.iconEL = iconEl;
      button.buttonEl = buttonEl;
    }

    const toolbar = gnoh.createElement('div', { class: 'toolbar' }, null, toolbarGroup);
    const toolbarWrap = gnoh.createElement('div', {
      class: 'toolbar toolbar-default toolbar-medium toolbar-wrap',
    }, null, [inputSearch, toolbar]);

    gnoh.createElement('header', null, panel, [title, toolbarWrap]);
    panel.append(panelContent);

    updateButtonToolbar();
  }

  const css = !chrome.extension.inIncognitoContext ? `
    #panels-container.left #panels .webpanel-stack [data-global-media-controls] header { padding-left: 9px; }
    #panels-container.right #panels .webpanel-stack [data-global-media-controls] header { padding-left: 12px; }
    #panels-container #panels .webpanel-stack [data-global-media-controls] header { padding-right: var(--scrollbarWidth); padding-top: 12px; }
    #panels-container #panels .webpanel-stack [data-global-media-controls] header.webpanel-header,
    #panels-container #panels .webpanel-stack [data-global-media-controls] .webpanel-content { display: none; }

    .global-media-controls-content { display: flex; flex-direction: column; overflow: auto; padding: 16px !important; gap: 16px !important; background: transparent !important; container: gmc / inline-size; }

    .global-media-controls-content .item {
      position: relative; color: var(--colorGMCFg);
      background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, rgba(0,0,0,0.15) 100%), var(--colorGMCBg) !important;
      border: 1px solid rgba(255,255,255,0.15) !important; border-radius: 18px !important;
      padding: 16px !important; margin-bottom: 0 !important;
      display: grid !important; grid-template-columns: 72px 1fr !important;
      grid-template-areas: "art info" "prog prog" !important;
      gap: 12px 16px !important; align-items: center !important;
      box-shadow: 0 10px 30px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.1) !important;
      min-height: auto !important; overflow: visible !important;
    }
    .global-media-controls-content .item canvas {
      grid-area: art !important; width: 72px !important; height: 72px !important;
      border-radius: 12px !important; box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
      position: relative; z-index: 2;
    }
    .global-media-controls-content .item .content {
      grid-area: info; display: flex; flex-direction: column; justify-content: center;
      padding: 0; background: transparent; z-index: 1; min-width: 0;
    }
    .global-media-controls-content .item .content .title {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      font-size: 15px; font-weight: 700; letter-spacing: -0.3px; margin-bottom: 2px;
      text-shadow: 0 1px 3px rgba(0,0,0,0.2);
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
    }
    .global-media-controls-content .item .content .domain {
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif;
      font-size: 13px; font-weight: 400; opacity: 0.75; margin-bottom: 12px; display: block;
    }
    .global-media-controls-content .item .content .action { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
    .global-media-controls-content .item .content .action button { margin-right: 0; flex: 0 0 auto; }

    .global-media-controls-content .item button {
      padding: 0; width: 28px; height: 28px; border-radius: 14px;
      background-color: rgba(255,255,255,0.15) !important;
      border: 1px solid rgba(255,255,255,0.1) !important;
      color: var(--colorGMCFg) !important;
      box-shadow: 0 2px 6px rgba(0,0,0,0.1) !important;
      transition: transform 0.2s cubic-bezier(0.25, 1, 0.5, 1), background-color 0.2s !important;
    }
    .global-media-controls-content .item button:hover { background-color: rgba(255,255,255,0.25) !important; transform: scale(1.08) !important; }
    .global-media-controls-content .item button:active { transform: scale(0.95) !important; }
    .global-media-controls-content .item button.active { background-color: rgba(255,255,255,0.4) !important; }
    .global-media-controls-content .item button.disabled { pointer-events: none; }
    .global-media-controls-content .item button svg { width: 16px; height: 16px; top: 2px; position: relative; }
    .global-media-controls-content .item .content .action button:nth-child(2) { width: 32px; height: 32px; border-radius: 16px; background-color: rgba(255,255,255,0.2) !important; }
    .global-media-controls-content .item .content .action .speed-button { width: auto; padding: 0 5px; font-size: 11px; font-weight: bold; line-height: 28px; }

    .global-media-controls-content .item button.close-button {
      position: absolute; top: -8px; right: -8px; width: 24px; height: 24px; display: none; z-index: 10;
      background-color: rgba(0,0,0,0.6) !important; color: #fff !important;
      border: 2px solid var(--colorBg) !important; box-shadow: 0 4px 10px rgba(0,0,0,0.4) !important;
    }
    .global-media-controls-content .item:hover button.close-button { display: block; }

    .global-media-controls-content .item .content .action .volume-control {
      background: transparent !important; color: var(--colorFg); padding: 0 10px 0 0;
      width: 28px; height: 28px; border-radius: 14px; margin-right: 0; overflow: hidden; flex: 0 0 auto; max-width: 100%;
      transition: background-color 0.2s;
    }
    .global-media-controls-content .item .content .action .volume-control:hover { width: auto; display: flex; flex-direction: row; align-items: center; background-color: rgba(255,255,255,0.15) !important; }
    .global-media-controls-content .item .content .action .volume-control button { margin-right: 0; }
    .global-media-controls-content .item .content .action .volume-control .range-volume { width: 80px; display: none; }
    .global-media-controls-content .item .content .action .volume-control:hover .range-volume { display: block; }
    .global-media-controls-content .item .content .action .current-time-duration {
      background-color: var(--colorBgLightIntense); color: var(--colorFg);
      height: 28px; line-height: 28px; border-radius: 14px; margin-right: 0; overflow: hidden; padding: 0 10px; flex: 0 1 auto; white-space: nowrap;
    }

    .global-media-controls-content .item .progress-container {
      grid-area: prog; position: relative; height: 6px; border-radius: 4px; margin-top: 4px; z-index: 2;
      background-color: rgba(0,0,0,0.25); box-shadow: inset 0 1px 2px rgba(0,0,0,0.3);
      overflow: hidden; transition: height 0.2s ease;
    }
    .global-media-controls-content .item:hover .progress-container { height: 8px; }
    .global-media-controls-content .item .progress-fill { height: 100%; width: var(--colorGMCProgressBarValue, 0%); background-color: var(--colorGMCFg, #fff); border-radius: 4px; opacity: 0.9; pointer-events: none; }
    .global-media-controls-content .item .range-progress { position: absolute; top: -4px; left: 0; width: 100%; height: 14px; opacity: 0; cursor: pointer; margin: 0; padding: 0; z-index: 1; -webkit-appearance: none; }

    .global-media-controls-content.compact .item { grid-template-columns: 1fr !important; grid-template-areas: "info" "prog" !important; padding: 12px 16px !important; }
    .global-media-controls-content.compact .item canvas,
    .global-media-controls-content.compact .item .content .domain,
    .global-media-controls-content.compact .item .content .action .current-time-duration,
    .global-media-controls-content.compact .item .content .action .speed-button { display: none !important; }

    @container gmc (max-width: 340px) {
      .global-media-controls-content .item { grid-template-columns: 56px 1fr !important; gap: 10px 12px !important; padding: 12px !important; }
      .global-media-controls-content .item canvas { width: 56px !important; height: 56px !important; }
      .global-media-controls-content .item .content .domain { margin-bottom: 8px; }
      .global-media-controls-content .item .content .action .current-time-duration { display: none; }
    }
    @container gmc (max-width: 240px) {
      .global-media-controls-content .item { grid-template-columns: 1fr !important; grid-template-areas: "info" "prog" !important; padding: 10px !important; }
      .global-media-controls-content .item canvas,
      .global-media-controls-content .item .content .domain,
      .global-media-controls-content .item .content .action .speed-button { display: none !important; }
      .global-media-controls-content .item .content .title { text-align: center; }
      .global-media-controls-content .item .content .action { justify-content: center; }
    }

    [data-global-media-controls] header .toolbar-wrap { flex-wrap: wrap; row-gap: 6px; }
    [data-global-media-controls] header input[type="search"] { min-width: 0; flex: 1 1 120px; }
    [data-global-media-controls] header .toolbar-group { flex-wrap: wrap; }

    .global-media-controls-content .item.dragstart { opacity: 0.4; }
    .global-media-controls-content .item.dragover-top::before { content: ""; position: absolute; inset: 0; box-shadow: 0 2px var(--colorHighlightBg) inset, 0 -2px var(--colorHighlightBg); pointer-events: none; z-index: 2; }
    .global-media-controls-content .item.dragover-bottom::before { content: ""; position: absolute; inset: 0; box-shadow: 0 -2px var(--colorHighlightBg) inset, 0 2px var(--colorHighlightBg); pointer-events: none; z-index: 2; }

    button[data-name="${webPanelId}"] > img { display: none; }
    button[data-name="${webPanelId}"]:before { width: 16px; height: 16px; content: ""; background-color: var(--colorFg); -webkit-mask-box-image: url(${JSON.stringify(icons.dataURLs.playlistMusic)}); }
    .color-behind-tabs-off .toolbar-mainbar button[data-name="${webPanelId}"]:before { background-color: var(--colorAccentFg); }
    .button-toolbar:active button[data-name="${webPanelId}"]:before { transform: scale(0.9); }
  ` : `
    .button-toolbar:has(button[data-name="${webPanelId}"]) { display: none !important; }
    .draggable-button:has(button[data-name="${webPanelId}"]) { display: none !important; }
  `;

  VM.css('gmc', css);

  function updateIconAndTitle() {
    const webviewButtons = Array.from(document.querySelectorAll('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]'));

    const webPanelStack = gnoh.getReactProps('.panel-group .webpanel-stack')?.children?.filter((p) => p) ?? [];
    const webPanelIndex = webPanelStack.findIndex((p) => p.key === webPanelId) + 1;
    const panel = document.querySelector('.panel-group .webpanel-stack .panel.webpanel:nth-child(' + webPanelIndex + ')');

    if (panel && webviewButtons.length) createPanelCustom(panel, webviewButtons[0]);

    if (chrome.extension.inIncognitoContext) return;
    webviewButtons.forEach((wvb) => {
      if (wvb.dataset.globalMediaControls) return;
      wvb.dataset.globalMediaControls = true;
      const badge = gnoh.createElement('span', { class: 'button-badge', style: { display: 'none' } });
      buttonBadges.push(badge);
      wvb.append(badge);
      updateNumberOfItems();
    });
  }

  function createWebPanel() {
    vivaldi.prefs.get('vivaldi.panels.web.elements', (elements) => {
      let element = elements.value.find((e) => e.id === webPanelId);
      if (!element) {
        element = {
          activeUrl: code,
          faviconUrl: icons.dataURLs.playlistMusic,
          faviconUrlValid: true,
          id: webPanelId,
          mobileMode: true,
          origin: 'user',
          resizable: false,
          title: name,
          url: 'chrome://' + nameAttribute,
          width: -1,
          zoom: 1,
        };
        elements.value.unshift(element);
        vivaldi.prefs.set({ path: 'vivaldi.panels.web.elements', value: elements.value });
      }

      Promise.all([
        'vivaldi.toolbars.panel',
        'vivaldi.toolbars.navigation',
        'vivaldi.toolbars.status',
        'vivaldi.toolbars.mail',
        'vivaldi.toolbars.mail_message',
        'vivaldi.toolbars.mail_composer',
      ].map((path) => vivaldi.prefs.get(path))).then((toolbars) => {
        const has = toolbars.some((tb) => tb.value?.some((p) => p === webPanelId));
        if (!has) {
          const panels = toolbars[0];
          const panelIndex = panels.value.findIndex((p) => p.startsWith('WEBPANEL_'));
          panels.value.splice(panelIndex, 0, webPanelId);
          vivaldi.prefs.set({ path: 'vivaldi.toolbars.panel', value: panels.value });
        }
      });
    });
  }

  vivaldi.windowPrivate.onActivated.addListener((windowId, active) => {
    if (!active) return;
    chrome.tabs.query({ active: true, windowId }, (list) => {
      if (list[0]) activeItem(list[0].id);
    });
  });

  if (!chrome.extension.inIncognitoContext) {
    chrome.tabs.onActivated.addListener((activeInfo) => {
      activeItem(activeInfo.tabId);
      if (autoPauseEnabled) {
        for (const key in tabs) {
          if (key !== String(activeInfo.tabId) && !tabs[key].paused) tabs[key].buttonControl.click();
        }
      }
      chrome.tabs.get(activeInfo.tabId, (tab) => {
         if (tab && !tab.incognito) injectInto(tab.id, null, tab.url);
      });
    });

    chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
      if (changeInfo.status === 'loading') deleteItem(tabId);
    });
    chrome.tabs.onReplaced.addListener(replaceItem);
    chrome.tabs.onRemoved.addListener((tabId) => deleteItem(tabId));

    chrome.windows.getAll({ windowTypes: ['normal'] }, (windows) => {
      const nonIncognito = windows.filter((w) => !w.incognito);
      if (nonIncognito.length < 2) chrome.storage.local.remove('GLOBAL_MEDIA_CONTROLS');
      else syncData('GLOBAL_MEDIA_CONTROLS');
    });

    chrome.runtime.onMessage.addListener(async (info, sender) => {
      if (info.type !== messageType || (sender.tab && sender.tab.incognito)) return;
      if (info.action === 'open-webpanel') {
        if (info.windowId === vivaldiWindowId) {
          simulateWebviewButtonClick({ webPanelId: info.webPanelId, openOnly: true });
        }
        return;
      }
      info.frameId = sender.frameId;
      await updateItem(sender.tab, info);
      saveTabs();
    });

    gnoh.timeOut(() => {
      chrome.tabs.query({ windowId: window.vivaldiWindowId, active: true, windowType: 'normal' }, (list) => {
        list.forEach((tab) => { if (!tab.incognito) injectInto(tab.id, null, tab.url); });
      });
      chrome.webNavigation.onCommitted.addListener((d) => injectInto(d.tabId, [d.frameId], d.url));
    }, () => window.vivaldiWindowId != null);

    chrome.storage.local.get({
      LUCID_MODE_VIDEO: false,
      AUTO_PAUSE: false,
      COMPACT_MODE: false,
      VOLUME_MEMORY: {},
    }, (result) => {
      lucidModeVideo = result.LUCID_MODE_VIDEO;
      autoPauseEnabled = result.AUTO_PAUSE;
      compactMode = result.COMPACT_MODE;
      volumeMemory = result.VOLUME_MEMORY;
      refreshToggles();
      if (lucidModeVideo) toggleLucidModeVideo();
    });

    chrome.storage.local.onChanged.addListener((changes) => {
      if (changes.LUCID_MODE_VIDEO) {
        lucidModeVideo = changes.LUCID_MODE_VIDEO.newValue;
        toggleLucidModeVideo();
      }
      if (changes.AUTO_PAUSE) autoPauseEnabled = changes.AUTO_PAUSE.newValue;
      if (changes.COMPACT_MODE) compactMode = changes.COMPACT_MODE.newValue;
      if (changes.VOLUME_MEMORY) volumeMemory = changes.VOLUME_MEMORY.newValue;
      if (changes.AUTO_PAUSE || changes.COMPACT_MODE) refreshToggles();
    });
  }

  gnoh.timeOut(() => {
    const has = document.querySelector('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]');
    if (has) updateIconAndTitle();
    else createWebPanel();
  }, '#browser');

  VM.onDom(updateIconAndTitle, 300);
})();

// =========================================================================
// 2. ICONOS DE PANELES WEB MONOCROMÁTICOS
// =========================================================================
(async () => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('monochromeIcons')) return;

  const browser = await new Promise((resolve) => VM.ready('#browser', resolve));

  const style = document.createElement('style');
  style.id = 'vm-mi-style';
  document.head.appendChild(style);

  function theme() {
    const color = document.getElementById('main');
    if (!color) return;
    color.style = 'color: color-mix(in oklch, var(--colorBg) 80%, var(--colorHighlightBg));';
    const oklch = getComputedStyle(color).getPropertyValue('color');
    color.removeAttribute('style');

    const match = oklch.match(/-?\d+(\.\d+)?/g);
    const hue = match ? (Number(match[2]) - 50).toFixed(2) : NaN;
    const filter = !isNaN(hue) ? `sepia(1) hue-rotate(${hue}deg)` : 'grayscale(1)';
    style.textContent = `
      .button-toolbar-webpanel img { filter: brightness(0.77) ${filter}; }
      #browser.isblurred.dim-blurred .button-toolbar-webpanel img { filter: brightness(0.77) ${filter} opacity(0.65) !important; }
    `;
  }

  theme();
  const opts = { attributes: true, attributeFilter: ['style'] };
  const obs = new MutationObserver(() => {
    obs.disconnect();
    setTimeout(() => { theme(); obs.observe(browser, opts); }, 300);
  });
  obs.observe(browser, opts);
})();

// =========================================================================
// 3. START PAGE: Foco del día + botón flotante
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  const useStart = VM.on('startPageFocus');
  const useFloat = VM.on('focusFloat');
  if (!useStart && !useFloat) return;

  const KEY = 'MAIN_FOCUS_TASK';

  if (useStart) {
    VM.css('focus-start', `
      .custom-focus-widget { position: absolute; top: 12vh; left: 50%; transform: translateX(-50%); display: flex; justify-content: center; align-items: center; width: 100%; z-index: 10; pointer-events: none; }
      .focus-inner { text-align: center; background: var(--colorBgAlphaBlur); backdrop-filter: blur(10px); padding: 20px 40px; border-radius: var(--radius); box-shadow: 0 4px 15px rgba(0,0,0,0.1); color: var(--colorFg); border: 1px solid var(--colorBorder); min-width: 400px; pointer-events: auto; }
      .focus-inner h2 { font-size: 18px; font-weight: 300; margin: 0 0 15px 0; opacity: 0.8; }
      .focus-inner input { background: rgba(255,255,255,0.07); border: none; border-bottom: 2px solid var(--colorFgFaded, var(--colorHighlightBgAlpha)); border-radius: 8px 8px 0 0; color: var(--colorFg); font-size: 20px; font-weight: bold; text-align: center; width: 100%; max-width: 500px; padding: 12px 16px; outline: none; transition: border-bottom-color 0.2s, background 0.2s; }
      .focus-inner input:focus { border-bottom-color: var(--colorHighlightBg); background: rgba(255,255,255,0.12); }
      .focus-inner input::placeholder { color: rgba(255, 255, 255, 0.45) !important; font-weight: 300 !important; font-size: 15px !important; letter-spacing: 0.5px !important; }
      .focus-task-display { display: flex; flex-direction: column; align-items: center; gap: 10px; }
      .focus-task-display p { font-size: 28px; font-weight: bold; margin: 0; color: var(--colorHighlightBg); }
      .focus-task-display button { background: transparent; color: var(--colorFg); border: 1px solid var(--colorFg); padding: 6px 16px; border-radius: 20px; cursor: pointer; font-weight: bold; font-size: 12px; margin-top: 10px; opacity: 0.85; transition: all 0.2s; }
      .focus-task-display button:hover { opacity: 1; background: var(--colorHighlightBg); color: var(--colorHighlightFg); border-color: var(--colorHighlightBg); }
    `);

    const renderWidget = (container, task) => {
      container.replaceChildren();
      const inner = VM.h('div', 'focus-inner');

      if (task) {
        const box = VM.h('div', 'focus-task-display');
        const done = VM.h('button', null, '✓ Lo logré (Borrar)');
        done.addEventListener('click', () => chrome.storage.local.remove(KEY));
        box.append(VM.h('h2', null, 'Tu único objetivo hoy es:'), VM.h('p', null, task), done);
        inner.append(box);
      } else {
        const box = VM.h('div', 'focus-task-input');
        const input = VM.h('input');
        input.type = 'text';
        input.placeholder = 'Escribe una sola tarea...';
        input.autocomplete = 'off';
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && input.value.trim() !== '') {
            chrome.storage.local.set({ [KEY]: input.value.trim() });
          }
        });
        box.append(VM.h('h2', null, '¿Qué tienes que hacer hoy?'), input);
        inner.append(box);
      }
      container.append(inner);
    };

    VM.onStartPage((startPage) => {
      if (startPage.querySelector('.custom-focus-widget')) return;
      const widget = VM.h('div', 'custom-focus-widget vm-widget');
      chrome.storage.local.get([KEY], (r) => renderWidget(widget, r[KEY]));
      startPage.appendChild(widget);
    });

    chrome.storage.onChanged.addListener((changes, ns) => {
      if (ns === 'local' && KEY in changes) {
        document.querySelectorAll('.custom-focus-widget').forEach((w) => renderWidget(w, changes[KEY].newValue || null));
      }
    });
  }

  if (useFloat) {
    VM.css('focus-float', `
      #vff-root { position: fixed; bottom: 20px; right: 16px; z-index: 9999; display: flex; flex-direction: column; align-items: flex-end; gap: 12px; font-family: var(--fontDefault, system-ui, -apple-system, sans-serif); }
      #vff-root.vff-empty { display: none; }
      #vff-card { background: #2b2d31 !important; border: 1px solid rgba(255,255,255,0.1) !important; border-radius: 12px !important; padding: 16px 20px !important; max-width: 290px; min-width: 180px; box-shadow: 0 10px 30px rgba(0,0,0,0.5) !important; opacity: 0; pointer-events: none; transform: translateY(5px) scale(0.98); transform-origin: bottom right; transition: opacity 0.2s ease, transform 0.2s ease; }
      #vff-root:hover #vff-card { opacity: 1; pointer-events: auto; transform: translateY(0) scale(1); }
      #vff-card-label { font-size: 11px !important; font-weight: 700 !important; letter-spacing: 0.1em !important; text-transform: uppercase !important; color: #949ba4 !important; margin-bottom: 8px !important; }
      #vff-card-task { font-size: 15px !important; font-weight: 500 !important; line-height: 1.5 !important; word-break: break-word !important; color: #ffffff !important; }
      #vff-card-sep { height: 1px !important; background: rgba(255,255,255,0.1) !important; margin: 12px 0 10px !important; }
      #vff-card-btn { font-size: 12px !important; font-weight: 600 !important; padding: 6px 12px !important; border-radius: 20px !important; border: 1px solid rgba(255,255,255,0.15) !important; background: transparent !important; color: #b5bac1 !important; cursor: pointer !important; width: 100% !important; text-align: center !important; transition: all 0.2s ease !important; }
      #vff-card-btn:hover { background: #ffffff !important; color: #000000 !important; border-color: #ffffff !important; }
      #vff-trigger { width: 36px; height: 36px; border-radius: 50%; border: none; background-color: #ffffff !important; cursor: pointer; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,0.4) !important; transition: transform 0.2s, box-shadow 0.2s; flex-shrink: 0; }
      #vff-trigger::before { content: ''; display: block; width: 16px; height: 16px; background-color: #000000 !important; -webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="black" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="black" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="black"/></svg>'); -webkit-mask-size: contain; -webkit-mask-repeat: no-repeat; -webkit-mask-position: center; }
      #vff-root:hover #vff-trigger { transform: scale(1.1); box-shadow: 0 6px 16px rgba(0,0,0,0.5) !important; }
    `);

    const root = VM.h('div');
    root.id = 'vff-root';
    root.className = 'vff-empty';

    const card = VM.h('div'); card.id = 'vff-card';
    const label = VM.h('div', null, 'Objetivo de hoy'); label.id = 'vff-card-label';
    const taskEl = VM.h('div'); taskEl.id = 'vff-card-task';
    const sep = VM.h('div'); sep.id = 'vff-card-sep';
    const doneBtn = VM.h('button', null, '✓ Lo logré · Borrar'); doneBtn.id = 'vff-card-btn';
    card.append(label, taskEl, sep, doneBtn);

    const trigger = VM.h('button'); trigger.id = 'vff-trigger'; trigger.title = 'Objetivo del día';
    root.append(card, trigger);
    document.body.appendChild(root);

    const update = (task) => {
      root.classList.toggle('vff-empty', !task);
      if (task) taskEl.textContent = task;
    };

    chrome.storage.local.get([KEY], (r) => update(r[KEY] || null));
    chrome.storage.onChanged.addListener((changes, ns) => {
      if (ns === 'local' && KEY in changes) update(changes[KEY].newValue || null);
    });
    doneBtn.addEventListener('click', () => chrome.storage.local.remove(KEY));
  }
})();

// =========================================================================
// 4. START PAGE: Racha de Duolingo
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('duolingo')) return;

  const USE_CORS_PROXY = true;

  VM.css('duolingo', `
    .custom-duo-wrapper { position: absolute; top: 20px; left: 30px; z-index: 100; }
    .custom-duo-widget, .duo-input-container { background: var(--colorBgAlphaBlur); backdrop-filter: blur(10px); border: 1px solid var(--colorBorder); padding: 8px 16px; border-radius: 20px; display: flex; align-items: center; gap: 8px; color: var(--colorFg); font-weight: bold; font-size: 14px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
    .custom-duo-widget { cursor: pointer; transition: transform 0.2s ease, background 0.2s ease; user-select: none; }
    .custom-duo-widget:hover { transform: scale(1.05); background: var(--colorHighlightBgAlpha); }
    .duo-fire { font-size: 18px; }
    .duo-fire.active { text-shadow: 0 0 10px rgba(255,150,0,0.8); }
    .duo-fire.inactive { filter: grayscale(100%); opacity: 0.5; }
    .duo-input-container input { background: transparent; border: none; color: var(--colorFg); outline: none; font-size: 14px; width: 180px; font-weight: normal; }
    .duo-input-container input::placeholder { color: var(--colorFgAlpha); }
    .duo-input-container button { background: var(--colorHighlightBg); color: var(--colorHighlightFg); border: none; border-radius: 12px; padding: 4px 10px; cursor: pointer; font-weight: bold; transition: opacity 0.2s; }
    .duo-input-container button:hover { opacity: 0.8; }
  `);

  const streakFrom = (data) => {
    if (!data.users || data.users.length === 0) throw new Error('No user');
    const u = data.users[0];
    return Math.max(u?.streak || 0, u?.streakData?.currentStreak?.length || 0, u?.streakData?.previousStreak?.length || 0);
  };

  async function fetchDuolingo(username) {
    const url = `https://www.duolingo.com/2017-06-30/users?username=${encodeURIComponent(username)}&fields=streak,streakData%7BcurrentStreak,previousStreak%7D%7D`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('CORS fail');
      return streakFrom(await res.json());
    } catch (e) {
      if (!USE_CORS_PROXY) throw e;
      const res = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('API caída');
      return streakFrom(await res.json());
    }
  }

  const setWidget = (widget, iconCls, icon, text) => {
    widget.replaceChildren(VM.h('span', 'duo-fire ' + iconCls, icon), document.createTextNode(' ' + text));
  };

  async function updateWidget(widget, username) {
    setWidget(widget, 'inactive', '🔥', 'Sincronizando...');
    try {
      const streak = await fetchDuolingo(username);
      chrome.storage.local.set({ DUOLINGO_CACHE: { streak, time: Date.now() } });
      setWidget(widget, 'active', '🔥', `${streak} Días`);
    } catch (err) {
      setWidget(widget, 'inactive', '❌', 'Error (Click para cambiar)');
    }
  }

  VM.onStartPage((startPage) => {
    if (startPage.querySelector('.custom-duo-wrapper')) return;

    const wrapper = VM.h('div', 'custom-duo-wrapper vm-widget');
    const widget = VM.h('div', 'custom-duo-widget');
    const inputBox = VM.h('div', 'duo-input-container');
    inputBox.style.display = 'none';
    const input = VM.h('input');
    input.type = 'text';
    input.placeholder = 'Tu usuario (ej: Juan123)';
    input.autocomplete = 'off';
    const saveBtn = VM.h('button', null, 'Guardar');
    inputBox.append(input, saveBtn);
    wrapper.append(widget, inputBox);
    startPage.appendChild(wrapper);

    const showInput = () => { widget.style.display = 'none'; inputBox.style.display = 'flex'; input.focus(); };
    const hideInput = () => { widget.style.display = 'flex'; inputBox.style.display = 'none'; };

    widget.addEventListener('click', showInput);

    const saveUser = () => {
      const user = input.value.trim();
      hideInput();
      if (user) {
        chrome.storage.local.set({ DUOLINGO_USERNAME: user, DUOLINGO_CACHE: null });
        updateWidget(widget, user);
      }
    };
    saveBtn.addEventListener('click', saveUser);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveUser();
      if (e.key === 'Escape') hideInput();
    });

    chrome.storage.local.get(['DUOLINGO_USERNAME', 'DUOLINGO_CACHE'], (r) => {
      if (!r.DUOLINGO_USERNAME) {
        setWidget(widget, 'inactive', '🦉', 'Configurar Duolingo');
      } else if (r.DUOLINGO_CACHE && Date.now() - r.DUOLINGO_CACHE.time < 3600000) {
        setWidget(widget, 'active', '🔥', `${r.DUOLINGO_CACHE.streak} Días`);
      } else {
        updateWidget(widget, r.DUOLINGO_USERNAME);
      }
    });
  });
})();

// =========================================================================
// 5. START PAGE: Frases amables
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('quotes')) return;

  const quotes = [
    'Cualquier cosa que valga la pena hacer, vale la pena hacerla mal.',
    'Un paso minúsculo sigue siendo un paso hacia adelante.',
    'El descanso no es un premio que debas ganarte, es una necesidad biológica.',
    'Está bien si lo único que hiciste hoy fue sobrevivir.',
    'No eres perezoso, estás lidiando con mucho. Sé amable contigo.',
    'Hacerlo a medias es infinitamente mejor que no hacerlo.',
    'La motivación sigue a la acción, no al revés. Empieza con algo de 2 minutos.',
    'Respira. Estás exactamente donde necesitas estar.',
    'Progreso, no perfección.',
    'No te castigues por lo que no hiciste. Celebra lo que sí lograste.',
    'Tu valor no se mide por tu productividad hoy.',
    'No tienes que ver toda la escalera, solo da el primer paso.',
    'Está permitido pedir ayuda. Está permitido descansar.',
    'El perfeccionismo es el enemigo de lo bueno.',
    'Trátate hoy con la misma paciencia que le tendrías a un buen amigo.',
  ];

  VM.css('quotes', `
    .custom-quote-widget { position: absolute; bottom: 30px; left: 50%; transform: translateX(-50%); width: 80%; text-align: center; color: var(--colorFg); font-size: 16px; font-style: italic; font-weight: 300; opacity: 0.6; pointer-events: none; z-index: 10; text-shadow: 0 1px 4px var(--colorBgDark); animation: fadeInQuote 1s ease-in-out; }
    @keyframes fadeInQuote { from { opacity: 0; transform: translate(-50%, 10px); } to { opacity: 0.6; transform: translate(-50%, 0); } }
  `);

  VM.onStartPage((startPage) => {
    if (startPage.querySelector('.custom-quote-widget')) return;
    const q = VM.h('div', 'custom-quote-widget vm-widget', `"${quotes[Math.floor(Math.random() * quotes.length)]}"`);
    startPage.appendChild(q);
  });
})();

// =========================================================================
// 6. CSS DE INTERFAZ (pestañas, barra de URL, panel web, extensiones...)
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;

  // ---- 6.1 Pestañas laterales ---------------------------------------------
  if (VM.on('tabsStyle')) VM.css('tabs-style', `
    .tab-strip .tab .title { color: var(--colorFg) !important; font-weight: 400 !important; }
    .tab-strip .tab.active .title { font-weight: 600 !important; }

    .tab-strip .tab,
    .tab-strip .tab-wrapper,
    .tab-strip .tab-header { border: none !important; outline: none !important; box-shadow: none !important; background: transparent !important; }

    .tab-strip .tab.active { background: var(--colorBgIntense) !important; border-radius: 6px !important; }
    .tab-strip .tab:not(.active):hover { background: var(--colorBgAlpha) !important; border-radius: 6px !important; }

    .tab-group-indicator, .tab-color-indicator, .tab-indicator { display: none !important; }

    .tab-strip .tab-position:is(.colored,.color1,.color2,.color3,.color4,.color5,.color6,.color7,.color8,.color9) .tab {
      border-left: 3px solid rgba(160,160,160,0.6) !important;
      border-radius: 2px 6px 6px 2px !important;
      padding-left: 3px !important;
    }
    .tab-strip .tab-position:is(.colored,.color1,.color2,.color3,.color4,.color5,.color6,.color7,.color8,.color9) .tab.active {
      border-left: 3px solid rgba(160,160,160,0.9) !important;
    }
    .tab-strip .tab-position:is(.colored,.color1,.color2,.color3,.color4,.color5,.color6,.color7,.color8,.color9) svg rect {
      stroke: rgba(160,160,160,0.4) !important; fill: none !important;
    }
    .tab-strip .tab-position .stack-counter { background: rgba(160,160,160,0.35) !important; color: var(--colorFg) !important; opacity: 1 !important; }

    .tab-strip .tab .close { opacity: 0 !important; transition: opacity 0.15s ease-in-out !important; }
    .tab-strip .tab:hover .close,
    .tab-strip .tab.active .close { opacity: 1 !important; }
  `);

  // ---- 6.2 Panel flotante del grupo activo ------------------------------------
  if (VM.on('activeGroupPopup')) {
    VM.css('group-popup', `
      :root { --mod-menu-width: 260px; }

      #tabs-subcontainer {
        background-color: var(--colorBg) !important; border: 1px solid var(--colorBorder) !important;
        border-radius: 8px !important; box-shadow: 0 8px 30px rgba(0,0,0,0.6) !important;
        width: var(--mod-menu-width) !important; padding: 6px !important; box-sizing: border-box !important;
        display: flex !important; flex-direction: column !important; z-index: 99999 !important;
        position: fixed !important; height: max-content !important; max-height: 85vh !important;
        opacity: 0; visibility: hidden; pointer-events: none;
        transition: opacity 0.15s ease, visibility 0.15s !important;
      }
      #tabs-subcontainer.visible-popup { opacity: 1; visibility: visible; pointer-events: auto; }

      #tabs-subcontainer .tab {
        height: 32px !important; min-height: 32px !important; padding: 0 4px 0 8px !important; margin: 1px 0 !important;
        background-color: transparent !important; border: none !important; border-radius: 4px !important;
        display: flex !important; align-items: center !important; justify-content: flex-start !important;
        cursor: pointer !important; width: 100% !important; box-sizing: border-box !important; transition: background-color 0.1s !important;
      }
      #tabs-subcontainer .tab-wrapper,
      #tabs-subcontainer .tab,
      #tabs-subcontainer .tab-header { background: transparent !important; border: none !important; box-shadow: none !important; clip-path: none !important; }
      #tabs-subcontainer .tab::before,
      #tabs-subcontainer .tab::after,
      #tabs-subcontainer .tab .tab-indicator,
      #tabs-subcontainer .tab .tab-selection-outline { display: none !important; }

      #tabs-subcontainer .tab:hover { background-color: var(--colorBgDark, var(--colorBgAlphaHeavier)) !important; }
      #tabs-subcontainer .tab.active { background-color: var(--colorHighlightBgAlpha, var(--colorBgAlphaHeavier)) !important; }

      #tabs-subcontainer .tab-header { display: flex !important; flex-direction: row !important; flex: 1 !important; align-items: center !important; justify-content: flex-start !important; padding: 0 !important; margin: 0 !important; width: 100% !important; }
      #tabs-subcontainer .favicon { margin: 0 8px 0 0 !important; width: 16px !important; height: 16px !important; flex-shrink: 0 !important; filter: none !important; }
      #tabs-subcontainer .title { display: block !important; color: var(--colorFg) !important; font-size: 13px !important; font-weight: 500 !important; margin: 0 !important; white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; flex: 1 !important; min-width: 0 !important; text-align: left !important; }

      #tabs-subcontainer .audioicon,
      #tabs-subcontainer .button-toolbar,
      #tabs-subcontainer .toolbar-tabbar,
      #tabs-subcontainer .sync-and-trash-container,
      #tabs-subcontainer .tabbar-workspace-button,
      #tabs-subcontainer .newtab { display: none !important; }

      #tabs-subcontainer .tab-strip { display: flex !important; flex-direction: column !important; padding: 0 !important; width: 100% !important; height: max-content !important; overflow-y: auto !important; overflow-x: hidden !important; }
      #tabs-subcontainer .tab-position { position: relative !important; transform: none !important; top: auto !important; left: auto !important; width: 100% !important; height: 32px !important; margin: 1px 0 !important; }

      body.showing-active-sub div.tooltip { display: none !important; }
      #tabs-container { flex: 1 1 100% !important; max-width: 100% !important; }

      #tabs-subcontainer .close {
        display: flex !important; position: relative !important; top: auto !important; right: auto !important; left: auto !important; bottom: auto !important;
        width: 24px !important; height: 24px !important; border-radius: 4px !important; background: transparent !important;
        margin: 0 0 0 auto !important; padding: 0 !important; z-index: 10 !important;
        align-items: center !important; justify-content: center !important; flex-shrink: 0 !important; color: var(--colorFg) !important;
        transition: opacity 0.15s, background-color 0.15s !important;
      }
      #tabs-subcontainer .close:hover { opacity: 1 !important; background-color: var(--colorBgAlphaHeavier) !important; }
      #tabs-subcontainer .close svg { width: 14px !important; height: 14px !important; fill: currentColor !important; }
    `);

    let hideTimeout;
    let raf = 0;
    let lastEvt = null;

    const handleMove = (e, browser) => {
      const sub = document.getElementById('tabs-subcontainer');
      if (!sub) return;

      const hoveredTab = e.target.closest?.('.tab-position');
      const overSub = e.target.closest?.('#tabs-subcontainer') !== null;
      const isActiveGroup = hoveredTab && hoveredTab.classList.contains('is-substack') && hoveredTab.querySelector('.tab-wrapper.active');

      const hide = () => {
        sub.classList.remove('visible-popup');
        document.body.classList.remove('showing-active-sub');
      };

      clearTimeout(hideTimeout);
      if (isActiveGroup) {
        const rect = hoveredTab.getBoundingClientRect();
        const gap = 5;
        sub.style.top = rect.top + 'px';
        if (browser.classList.contains('tabs-right')) {
          sub.style.left = 'auto';
          sub.style.right = (window.innerWidth - rect.left + gap) + 'px';
        } else {
          sub.style.left = (rect.right + gap) + 'px';
          sub.style.right = 'auto';
        }
        sub.classList.add('visible-popup');
        document.body.classList.add('showing-active-sub');
      } else if (overSub) {
        // mantener abierto
      } else if (hoveredTab) {
        hide();
      } else {
        hideTimeout = setTimeout(hide, 150);
      }
    };

    VM.ready('#browser', (browser) => {
      browser.addEventListener('mousemove', (e) => {
        lastEvt = e;
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; handleMove(lastEvt, browser); });
      }, { passive: true });
    });
  }

  // ---- 6.3 Barra de URL → botón de búsqueda ------------------------------------
  if (VM.on('urlBarButton')) {
    VM.css('urlbar', `
      .toolbar-mainbar .UrlBar-AddressField {
        max-width: 36px !important; min-width: 36px !important; flex-basis: 36px !important;
        border-radius: 100px !important; background-color: transparent !important;
        border: 1px solid transparent !important; box-shadow: none !important;
        overflow: visible !important; position: relative !important;
        transition: max-width 0.3s cubic-bezier(0.25,1,0.5,1), min-width 0.3s cubic-bezier(0.25,1,0.5,1), flex-basis 0.3s cubic-bezier(0.25,1,0.5,1), background-color 0.3s !important;
        margin: 0 4px !important; z-index: 10 !important; cursor: text !important;
      }
      .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .SiteInfoButton,
      .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .button-toolbar,
      .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .UrlBar-UrlFieldWrapper { opacity: 0 !important; pointer-events: none !important; }
      .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) { clip-path: inset(0 0 0 0 round 100px) !important; }

      .toolbar-mainbar .UrlBar-AddressField::before {
        content: ''; position: absolute !important; inset: 0; margin: auto !important; width: 14px !important; height: 14px !important;
        background-color: var(--colorFg) !important;
        -webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z"/></svg>') !important;
        -webkit-mask-size: contain !important; -webkit-mask-repeat: no-repeat !important; -webkit-mask-position: center !important;
        opacity: 1 !important; transition: opacity 0.15s !important; pointer-events: none !important; z-index: 2 !important;
      }

      .toolbar-mainbar .UrlBar-AddressField:hover,
      .toolbar-mainbar .UrlBar-AddressField:focus-within {
        max-width: 380px !important; min-width: 380px !important; flex-basis: 380px !important;
        background-color: var(--colorBgDark, var(--colorBgAlphaHeavier)) !important;
        border: 1px solid var(--colorBorder) !important; clip-path: none !important; z-index: 200 !important;
      }
      .toolbar-mainbar .UrlBar-AddressField:hover::before,
      .toolbar-mainbar .UrlBar-AddressField:focus-within::before { opacity: 0 !important; }

      .toolbar-mainbar .UrlBar-AddressField .UrlBar-UrlFieldWrapper,
      .toolbar-mainbar .UrlBar-AddressField .SiteInfoButton,
      .toolbar-mainbar .UrlBar-AddressField .button-toolbar { transition: opacity 0.2s ease 0.1s !important; }

      .toolbar-mainbar .UrlBar-AddressField:hover .UrlBar-UrlFieldWrapper,
      .toolbar-mainbar .UrlBar-AddressField:focus-within .UrlBar-UrlFieldWrapper,
      .toolbar-mainbar .UrlBar-AddressField:hover .SiteInfoButton,
      .toolbar-mainbar .UrlBar-AddressField:focus-within .SiteInfoButton,
      .toolbar-mainbar .UrlBar-AddressField:hover .button-toolbar,
      .toolbar-mainbar .UrlBar-AddressField:focus-within .button-toolbar { opacity: 1 !important; pointer-events: auto !important; }

      .toolbar-mainbar .UrlBar-AddressField:focus-within { border-color: var(--colorHighlightBg) !important; box-shadow: 0 0 0 1px var(--colorHighlightBg) !important; }
    `);

    document.addEventListener('mousedown', (e) => {
      const addressBar = e.target.closest?.('.UrlBar-AddressField');
      if (!addressBar) return;
      const input = addressBar.querySelector('input.url');
      if (!input || document.activeElement === input) return;
      e.preventDefault();
      setTimeout(() => { input.focus(); input.select(); }, 330);
    });
  }

  // ---- 6.4 Extensiones, badges y favicons monocromáticos ----------------------
  if (VM.on('monochromeExtras')) VM.css('mono-extras', `
    .toolbar-extensions .button-toolbar button:has(svg),
    .toolbar-extensions button.toggle-extensions-group,
    .toolbar-extensions button[name="Extensiones"],
    .toolbar-extensions button[name="Extensions"] { display: none !important; }

    .toolbar-extensions img { filter: grayscale(100%) opacity(0.75) !important; transition: filter 0.25s ease !important; }
    .toolbar-extensions button:hover img { filter: none !important; }

    .badge, .button-badge, .extension-badge {
      background-color: var(--colorFgFaded, #949ba4) !important; color: var(--colorBg, #2b2d31) !important;
      box-shadow: 0 1px 3px rgba(0,0,0,0.3) !important; font-weight: 700 !important;
      border-radius: 100px !important; text-shadow: none !important; border: none !important;
    }
    button:hover .badge, button.active .badge, .button-toolbar:hover .button-badge { background-color: var(--colorFg, #fff) !important; }

    .favicon { filter: grayscale(100%) opacity(0.65) !important; transition: filter 0.25s ease !important; }
    .tab.active .favicon,
    .tab:hover .favicon,
    button:hover .favicon,
    .tree-row:hover .favicon,
    .bookmarkbarItem:hover .favicon { filter: none !important; }
  `);

  // ---- 6.5 Cabeceras de paneles web: Apple Glass Fix -------------------------
  if (VM.on('webPanelsGlass')) VM.css('webpanel-glass', `
    /* 1. Fondo de cristal y borde redondeado superior */
    .panel.webpanel { background: transparent !important; }
    .webpanel-content { background: var(--colorBg) !important; border-radius: 0 0 14px 14px !important; }
    
    /* Contenedor flotante: sombra y bordes */
    #panels-container.overlay, #panels-container.icons {
      border-radius: 14px !important;
      box-shadow: 0 12px 40px rgba(0,0,0,0.4) !important; border: 1px solid rgba(255,255,255,0.08) !important;
    }
    
    /* Efecto Glass */
    .webpanel-header { 
        background: rgba(30, 30, 35, 0.5) !important; 
        backdrop-filter: blur(15px) !important; 
        -webkit-backdrop-filter: blur(15px) !important; 
        border-bottom: 1px solid rgba(255, 255, 255, 0.08) !important; 
        height: 40px !important; padding: 0 10px !important; 
        display: flex !important; align-items: center !important; justify-content: space-between !important;
        border-radius: 14px 14px 0 0 !important;
    }
    
    .webpanel-header h1, .webpanel-header span { 
        font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif !important; 
        font-weight: 500 !important; color: rgba(255, 255, 255, 0.9) !important; font-size: 13px !important; text-shadow: 0 1px 2px rgba(0,0,0,0.5) !important; 
    }
    
    /* 2. Destruir la "píldora gris" de Vivaldi (ButtonGroup) */
    .webpanel-header .ButtonGroup, .webpanel-header .toolbar, .webpanel-header .button-toolbar { 
        background: transparent !important; background-color: transparent !important; border: none !important; box-shadow: none !important; gap: 4px !important;
    }
    
    /* 3. Limpiar botones individuales */
    .webpanel-header button, .webpanel-header .ToolbarButton-Button { 
        background-color: transparent !important; border: none !important; box-shadow: none !important; border-radius: 6px !important; color: rgba(255, 255, 255, 0.6) !important; width: 26px !important; height: 26px !important; transition: all 0.2s var(--apple-ease) !important; margin: 0 !important;
    }
    .webpanel-header button::before, .webpanel-header button::after { display: none !important; }
    .webpanel-header button svg { width: 14px !important; height: 14px !important; margin: auto !important; }
    
    /* 4. Efectos Táctiles */
    .webpanel-header button:hover, .webpanel-header .ToolbarButton-Button:hover { background-color: rgba(255, 255, 255, 0.15) !important; color: #ffffff !important; transform: scale(1.05) !important; }
    .webpanel-header button:active { transform: scale(0.95) !important; background-color: rgba(255, 255, 255, 0.25) !important; }
    .webpanel-header button.active, .webpanel-header button[aria-pressed="true"], .webpanel-header button.button-pressed { background-color: rgba(255, 255, 255, 0.2) !important; color: #ffffff !important; }
  `);

  // ---- 6.6 Animaciones globales y eliminación de bordes ---------------------
  if (VM.on('appleAnimations')) VM.css('animations', `
    :root { --apple-ease: cubic-bezier(0.25, 1, 0.5, 1); }

    button, .button-toolbar > button, .ToolbarButton-Button, .tab-position .tab {
      transition: transform 0.2s var(--apple-ease), background-color 0.2s var(--apple-ease), opacity 0.2s var(--apple-ease) !important;
    }
    button:active, .button-toolbar > button:active, .ToolbarButton-Button:active { transform: scale(0.92) !important; opacity: 0.8 !important; }
    .tab-position .tab:active:not(.is-dragging) { transform: scale(0.96) !important; }

    .menu-wrapper, .Menu-Container, .dialog-custom, .bookmark-popup, .extension-popup {
      animation: appleSlideUp 0.35s var(--apple-ease) forwards !important; transform-origin: top center;
    }
    @keyframes appleSlideUp { 0% { opacity: 0; transform: translateY(8px) scale(0.97); } 100% { opacity: 1; transform: translateY(0) scale(1); } }

    .SearchField { transition: background-color 0.3s var(--apple-ease), border-color 0.3s var(--apple-ease), box-shadow 0.3s var(--apple-ease) !important; }
  `);
})();

// =========================================================================
// 7. LUPA DE ZOOM EN LA BARRA LATERAL
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('zoomLens')) return;

  const ZOOM_LEVELS = [0.5, 0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0];
  const BUTTON_POSITION = 0; 
  let hideTimer = null;
  let currentTabId = null;

  VM.css('zoom-lens', `
    #vz-btn { position: relative; width: 36px; height: 36px; margin: 2px auto; display: flex; align-items: center; justify-content: center; border-radius: 8px; cursor: pointer; background: transparent; border: none; color: var(--colorFg); transition: background 0.15s; flex-shrink: 0; }
    #vz-btn:hover, #vz-btn.active { background: var(--colorHighlightBgAlpha); color: var(--colorHighlightFg, var(--colorFg)); }
    #vz-btn svg { width: 18px; height: 18px; pointer-events: none; }
    #vz-panel { position: fixed; left: 56px; width: 220px; background: #1e1f24 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; border: 1px solid rgba(255,255,255,0.15) !important; border-radius: 10px; padding: 12px 14px 10px; box-shadow: 0 6px 32px rgba(0,0,0,0.8) !important; z-index: 99999; opacity: 0; pointer-events: none; transform: translateY(-50%) translateX(-6px); transition: opacity 0.15s ease, transform 0.15s ease; }
    #vz-panel.visible { opacity: 1; pointer-events: auto; transform: translateY(-50%) translateX(0); }
    #vz-panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
    #vz-label { font-size: 12px; font-weight: 600; color: rgba(255,255,255,0.55) !important; text-transform: uppercase; letter-spacing: 0.06em; }
    #vz-value { font-size: 13px; font-weight: 700; color: #ffffff !important; min-width: 40px; text-align: right; }
    #vz-slider { -webkit-appearance: none; width: 100%; height: 5px; border-radius: 3px; background: rgba(255,255,255,0.25); outline: none; margin: 4px 0 10px; cursor: pointer; }
    #vz-slider::-webkit-slider-runnable-track { height: 5px; border-radius: 3px; background: rgba(255,255,255,0.25); }
    #vz-slider::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #ff6a00 !important; cursor: pointer; box-shadow: 0 1px 6px rgba(255,106,0,0.6) !important; transition: transform 0.1s; margin-top: -5.5px; }
    #vz-slider::-webkit-slider-thumb:hover { transform: scale(1.15); background: #ff8c00 !important; }
    #vz-footer { display: flex; align-items: center; gap: 6px; }
    #vz-reset { flex: 1; font-size: 11px; padding: 4px 0; border-radius: 20px; border: 1px solid rgba(255,255,255,0.2) !important; background: transparent; color: rgba(255,255,255,0.6) !important; cursor: pointer; transition: opacity 0.15s, background 0.15s; text-align: center; }
    #vz-reset:hover { background: var(--colorHighlightBg); color: #ffffff !important; border-color: var(--colorHighlightBg) !important; }
    #vz-hostname { font-size: 10px; color: rgba(255,255,255,0.3) !important; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 120px; }
  `);

  const btn = document.createElement('button');
  btn.id = 'vz-btn';
  btn.title = 'Zoom de página';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="22" y2="22"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>';

  const panel = document.createElement('div');
  panel.id = 'vz-panel';
  panel.innerHTML = `
    <div id="vz-panel-header"><span id="vz-label">Zoom</span><span id="vz-value">100%</span></div>
    <input type="range" id="vz-slider" min="0" max="${ZOOM_LEVELS.length - 1}" step="1" value="5"/>
    <div id="vz-footer"><button id="vz-reset">↺ 100%</button><span id="vz-hostname"></span></div>
  `;
  document.body.appendChild(panel);

  const sliderEl = panel.querySelector('#vz-slider');
  const valueEl = panel.querySelector('#vz-value');
  const resetBtn = panel.querySelector('#vz-reset');
  const hostnameEl = panel.querySelector('#vz-hostname');

  const applyZoom = (zoom) => {
    if (!currentTabId) return;
    chrome.tabs.setZoom(currentTabId, zoom, () => { void chrome.runtime.lastError; });
    valueEl.textContent = Math.round(zoom * 100) + '%';
  };

  function syncWithActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (list) => {
      if (!list[0]) return;
      currentTabId = list[0].id;
      try { hostnameEl.textContent = new URL(list[0].url).hostname; } catch (e) { hostnameEl.textContent = ''; }
      chrome.tabs.getZoom(currentTabId, (zoom) => {
        if (chrome.runtime.lastError) return;
        const current = zoom || 1.0;
        valueEl.textContent = Math.round(current * 100) + '%';
        let closest = 5, minDiff = Infinity;
        ZOOM_LEVELS.forEach((z, i) => {
          const d = Math.abs(z - current);
          if (d < minDiff) { minDiff = d; closest = i; }
        });
        sliderEl.value = closest;
      });
    });
  }

  sliderEl.addEventListener('input', () => applyZoom(ZOOM_LEVELS[parseInt(sliderEl.value, 10)]));
  resetBtn.addEventListener('click', () => {
    sliderEl.value = ZOOM_LEVELS.indexOf(1.0);
    applyZoom(1.0);
  });

  const hidePanel = () => { btn.classList.remove('active'); panel.classList.remove('visible'); };
  const showPanel = () => {
    clearTimeout(hideTimer);
    syncWithActiveTab();
    btn.classList.add('active');
    panel.classList.add('visible');
    const rect = btn.getBoundingClientRect();
    panel.style.top = (rect.top + rect.height / 2) + 'px';
  };
  const scheduleHide = () => { hideTimer = setTimeout(hidePanel, 250); };

  btn.addEventListener('mouseenter', showPanel);
  btn.addEventListener('mouseleave', scheduleHide);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.classList.contains('visible')) { clearTimeout(hideTimer); hidePanel(); }
    else showPanel();
  });
  panel.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  panel.addEventListener('mouseleave', scheduleHide);
  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target) && !panel.contains(e.target)) { clearTimeout(hideTimer); hidePanel(); }
  });

  chrome.tabs.onActivated.addListener(() => { if (panel.classList.contains('visible')) syncWithActiveTab(); });

  VM.onDom(() => {
    const bar = document.getElementById('switch');
    if (!bar || bar.contains(btn)) return;
    if (BUTTON_POSITION === 0 || bar.children.length === 0) bar.prepend(btn);
    else if (BUTTON_POSITION < 0 || BUTTON_POSITION >= bar.children.length) bar.appendChild(btn);
    else bar.insertBefore(btn, bar.children[BUTTON_POSITION]);
  }, 300);
})();

// =========================================================================
// 8. PANEL DE PESTAÑAS VERTICAL MINIMIZABLE
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('tabsToggle')) return;

  const BUTTON_ID = 'vivaldi-tabs-toggle-button';
  const STORAGE_KEY = 'VIVALDI_TABS_MINIMIZED';
  const CLS = 'vivaldi-tabs-minimized';

  VM.css('tabs-toggle', `
    body.${CLS} .tabbar-wrapper { width: 48px !important; }
    body.${CLS} #tabs-tabbar-container { width: 100% !important; }
    body.${CLS} .tab-position, body.${CLS} .tab-wrapper, body.${CLS} .tab { width: 48px !important; min-width: 48px !important; max-width: 48px !important; }

    body.${CLS} .tab-header, body.${CLS} .workspace-popup, body.${CLS} .newtab { justify-content: center !important; padding-left: 0 !important; padding-right: 0 !important; }
    body.${CLS} .tab-header .favicon { margin-left: 0 !important; margin-right: 0 !important; }

    body.${CLS} .tab-header .title,
    body.${CLS} .tab-header .tab-audio,
    body.${CLS} .workspace-popup .button-title,
    body.${CLS} .newtab > span { display: none !important; }

    body.${CLS} .tab-header:hover .favicon { opacity: 0 !important; }
    body.${CLS} .tab-header .close { display: none !important; }
    body.${CLS} .tab-header:hover .close { display: flex !important; position: absolute !important; top: 50% !important; left: 50% !important; transform: translate(-50%, -50%) !important; margin: 0 !important; }

    .tabbar-wrapper { position: relative !important; padding-top: 38px !important; }
    #${BUTTON_ID} {
      position: absolute !important; top: 0 !important; left: 0 !important; width: 100% !important; height: 38px !important;
      padding: 0 !important; margin: 0 !important; display: flex !important; align-items: center !important; justify-content: center !important;
      box-sizing: border-box !important; background: transparent !important; border: none !important;
      border-bottom: 1px solid var(--colorBorder) !important; color: var(--colorFg) !important;
      cursor: pointer !important; opacity: 0.7 !important; z-index: 999999 !important; transition: background 0.2s, opacity 0.2s;
    }
    #${BUTTON_ID}:hover { opacity: 1 !important; background: var(--colorBgIntenser, rgba(0,0,0,0.1)) !important; }
    #${BUTTON_ID} svg { width: 18px !important; height: 18px !important; pointer-events: none !important; }
  `);

  chrome.storage.local.get([STORAGE_KEY], (r) => {
    if (r[STORAGE_KEY] === true) document.body.classList.add(CLS);
  });

  const toggle = () => {
    const minimized = document.body.classList.toggle(CLS);
    chrome.storage.local.set({ [STORAGE_KEY]: minimized });
  };

  VM.onDom(() => {
    const wrapper = document.querySelector('.tabbar-wrapper');
    if (!wrapper || document.getElementById(BUTTON_ID)) return;

    const button = document.createElement('button');
    button.id = BUTTON_ID;
    button.type = 'button';
    button.title = 'Minimizar / Expandir pestañas';
    button.setAttribute('aria-label', 'Minimizar / Expandir pestañas');
    button.innerHTML = '<svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg"><rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><line x1="5.5" y1="2.5" x2="5.5" y2="13.5" stroke="currentColor" stroke-width="1.5"/></svg>';
    button.addEventListener('click', toggle);
    wrapper.appendChild(button);
  }, 300);
})();

// =========================================================================
// 9. FIX DE DRAG & DROP DE ARCHIVOS LOCALES (DESACTIVADO por defecto)
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM.on('fileDropFix')) return;

  const toFileUrl = (p) => {
    const n = p.replace(/\\/g, '/');
    return n.startsWith('/') ? `file://${n}` : `file:///${n}`;
  };

  document.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (!file?.path) return;
    e.preventDefault();
    chrome.tabs.create({ url: toFileUrl(file.path) });
  }, true);
})();
// =========================================================================
// Mod: Anti Flash Blanco + Spinner Apple + Esquinas solo arriba
// =========================================================================
(() => {
  'use strict';
  const VM = window.__VM;
  if (!VM) return;

  VM.css('apple-loading-and-flat-ui', `
    /* 1. Área web: redondeo SOLO arriba, sin margen inferior */
    #webpage-stack,
    #webview-container,
    .webpageview,
    .webpageview webview {
      border-radius: 14px 14px 0 0 !important;
    }
    #webpage-stack {
      margin-bottom: 0 !important;
      overflow: hidden !important;
    }
    #webview-container, .webpageview { overflow: hidden !important; }

    /* Paneles y contenedores auxiliares planos (como lo tenías) */
    .inner, #panels-container, #panels-container.overlay, #panels-container.icons,
    .panel-group, .panel, .webpanel-header, .webpanel-content {
      border-radius: 0 !important;
      box-shadow: none !important;
    }
    ::-webkit-scrollbar-corner { background-color: transparent !important; }
    #panel-divider { display: none !important; }

    /* 2. Anti flash blanco */
    #webview-container { position: relative !important; background-color: var(--colorBg) !important; }
    .webpageview { background-color: var(--colorBg) !important; }
    .webpageview webview { opacity: 1; transition: opacity 0.25s ease; }
    body.vm-loading .webpageview webview { opacity: 0 !important; transition: none !important; }

    /* 3. Spinner estilo Apple */
    #webview-container::before {
      content: ''; position: absolute; top: 50%; left: 50%;
      width: 44px; height: 44px; margin: -22px 0 0 -22px;
      border: 3px solid rgba(150,150,150,0.15);
      border-top-color: var(--colorHighlightBg, #fff);
      border-radius: 50%;
      animation: appleSpinLoading 0.8s cubic-bezier(0.4,0,0.2,1) infinite;
      z-index: 9999; pointer-events: none;
      opacity: 0; visibility: hidden;
      transition: opacity 0.3s ease, visibility 0.3s ease;
    }
    body.vm-loading #webview-container::before {
      opacity: 1; visibility: visible; transition-delay: 0.1s;
    }
    @keyframes appleSpinLoading { to { transform: rotate(360deg); } }
  `);

  // Detección de carga basada en la API de Chrome (fiable)
  const MAX_WAIT = 4000; // ms: seguridad para que nunca se quede en blanco
  const loading = new Set();
  const timers = new Map();

  const refresh = () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (list) => {
      if (chrome.runtime.lastError) return;
      const id = list[0]?.id;
      document.body.classList.toggle('vm-loading', id != null && loading.has(id));
    });
  };

  const stop = (id) => {
    clearTimeout(timers.get(id));
    timers.delete(id);
    if (loading.delete(id)) setTimeout(refresh, 80); // deja pintar el primer frame
  };

  const start = (id) => {
    loading.add(id);
    clearTimeout(timers.get(id));
    timers.set(id, setTimeout(() => stop(id), MAX_WAIT));
    refresh();
  };

  chrome.tabs.onUpdated.addListener((id, info) => {
    if (info.status === 'loading') start(id);
    else if (info.status === 'complete') stop(id);
  });
  chrome.webNavigation.onDOMContentLoaded.addListener((d) => { if (d.frameId === 0) stop(d.tabId); });
  chrome.webNavigation.onErrorOccurred.addListener((d) => { if (d.frameId === 0) stop(d.tabId); });
  chrome.tabs.onActivated.addListener(refresh);
  chrome.tabs.onRemoved.addListener(stop);
})();