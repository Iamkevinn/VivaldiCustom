/*
 * Global Media Controls Panel
 * Written by Tam710562
 * Enhanced Features added successfully.
 */

(() => {
  'use strict';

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
      if (typeof options === 'undefined') options = {};
      if (typeof options.isPrepend === 'undefined') options.isPrepend = false;
      const el = document.createElement(tagName);
      if (!!attribute && typeof attribute === 'object') {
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
        return [(116 * y) - 16, 500 * (x - y), 200 * (y - z)]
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
        const deltaLKlsl = deltaL / (1.0);
        const deltaCkcsc = deltaC / (sc);
        const deltaHkhsh = deltaH / (sh);
        const i = deltaLKlsl * deltaLKlsl + deltaCkcsc * deltaCkcsc + deltaHkhsh * deltaHkhsh;
        return i < 0 ? 0 : Math.sqrt(i);
      },
      getLuminance(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; },
      isLight(r, g, b) { return this.getLuminance(r, g, b) < 156; },
      shadeColor(r, g, b, percent) {
        const t = percent < 0 ? 0 : 255 * percent;
        const p = percent < 0 ? 1 + percent : 1 - percent;
        return {
          r: Math.round(parseInt(r) * p + t),
          g: Math.round(parseInt(g) * p + t),
          b: Math.round(parseInt(b) * p + t),
        };
      },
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
        return str.normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // Versión limpia y nativa de JS
      },
    },
    addStyle(css, id, isNotMin) {
      this.styles = this.styles || {};
      if (Array.isArray(css)) css = css.join(isNotMin === true ? '\n' : '');
      id = id || this.uuid.generate(Object.keys(this.styles));
      this.styles[id] = this.createElement('style', {
        html: css || '',
        'data-id': id,
      }, document.head);
      return this.styles[id];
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
      function stop() { if (timeOutId) clearTimeout(timeOutId); }
      return { stop };
    },
    observeDOM(obj, callback, config) {
      const obs = new MutationObserver((mutations, observer) => {
        if (config || (mutations[0].addedNodes.length || mutations[0].removedNodes.length)) callback(mutations, observer);
      });
      obs.observe(obj, config || { childList: true, subtree: true });
    },
    uuid: {
      generate(ids) {
        let d = Date.now() + performance.now();
        let r;
        const id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          r = (d + Math.random() * 16) % 16 | 0;
          d = Math.floor(d / 16);
          return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
        });
        if (Array.isArray(ids) && ids.includes(id)) return this.generate(ids);
        return id;
      },
    },
  };

  const tabs = {};

  const name = 'Global Media Controls';
  const messageType = 'global-media-controls';
  const nameAttribute = 'global-media-controls';
  const code = 'data:text/html,' + encodeURIComponent('<title>' + name + '</title>');
  const webPanelId = 'WEBPANEL_c650d566-8020-4841-8a5d-1555b86da114';
  const colorLoaded = {};
  const buttonBadges = [];
  let dragSource = null;
  let lucidModeVideo = false;

  // --- INSERCIONES DE MEJORA ---
  let autoPauseEnabled = false;
  let compactMode = false;
  let volumeMemory = {};
  const speedOptions = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  let panelHovered = false;
  // -----------------------------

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
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,11H11V17H19V11M23,19V5C23,3.88 22.1,3 21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19M21,19H3V4.97H21V19Z"/></svg>'
    },
    tab: {
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M21,3H3A2,2 0 0,0 1,5V19A2,2 0 0,0 3,21H21A2,2 0 0,0 23,19V5A2,2 0 0,0 21,3M21,19H3V5H13V9H21V19Z"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M1,9H3V7H1V9M1,13H3V11H1V13M1,5H3V3A2,2 0 0,0 1,5M9,21H11V19H9V21M1,17H3V15H1V17M3,21V19H1A2,2 0 0,0 3,21M21,3H13V9H23V5A2,2 0 0,0 21,3M21,17H23V15H21V17M9,5H11V3H9V5M5,21H7V19H5V21M5,5H7V3H5V5M21,21A2,2 0 0,0 23,19H21V21M21,13H23V11H21V13M13,21H15V19H13V21M17,21H19V19H17V21Z"/></svg>'
    },
    volume: {
      high: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M14,3.23V5.29C16.89,6.15 19,8.83 19,12C19,15.17 16.89,17.84 14,18.7V20.77C18,19.86 21,16.28 21,12C21,7.72 18,4.14 14,3.23M16.5,12C16.5,10.23 15.5,8.71 14,7.97V16C15.5,15.29 16.5,13.76 16.5,12M3,9V15H7L12,20V4L7,9H3Z"/></svg>',
      medium: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M5,9V15H9L14,20V4L9,9M18.5,12C18.5,10.23 17.5,8.71 16,7.97V16C17.5,15.29 18.5,13.76 18.5,12Z"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z"/></svg>'
    },
    lucidModeVideo: {
      on: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M19,1L17.74,3.75L15,5L17.74,6.26L19,9L20.25,6.26L23,5L20.25,3.75M9,4L6.5,9.5L1,12L6.5,14.5L9,20L11.5,14.5L17,12L11.5,9.5M19,15L17.74,17.74L15,19L17.74,20.25L19,23L20.25,20.25L23,19L20.25,17.74"/></svg>',
      off: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M9 4L11.5 9.5L17 12L11.5 14.5L9 20L6.5 14.5L1 12L6.5 9.5L9 4M9 8.83L8 11L5.83 12L8 13L9 15.17L10 13L12.17 12L10 11L9 8.83M19 9L17.74 6.26L15 5L17.74 3.75L19 1L20.25 3.75L23 5L20.25 6.26L19 9M19 23L17.74 20.26L15 19L17.74 17.75L19 15L20.25 17.75L23 19L20.25 20.26L19 23Z"/></svg>',
    },
    sidebar: {
      left: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M20 4H4A2 2 0 0 0 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V6A2 2 0 0 0 20 4M20 18H9V6H20Z"/></svg>',
      right: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M20 4H4A2 2 0 0 0 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V6A2 2 0 0 0 20 4M15 18H4V6H15Z"/></svg>',
    },
    // --- INSERCIONES DE MEJORA ---
    previous: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6,18V6H8V18H6M9.5,12L18,6V18L9.5,12Z"/></svg>',
    next: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M16,18H18V6H16M6,18L14.5,12L6,6V18Z"/></svg>',
    autoPause: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z"/></svg>',
    compact: {
      on: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3,5H21V7H3V5M3,9H21V11H3V9M3,13H21V15H3V13M3,17H21V19H3V17Z"/></svg>',
      off: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3,3H21V7H3V3M3,10H21V14H3V10M3,17H21V21H3V17Z"/></svg>'
    },
    // -----------------------------
  };

  icons.dataURLs = {
    playlistMusic: 'data:image/svg+xml, ' + icons.playlistMusic,
  };

  const buttons = {
    pause: {
      icon: icons.pause,
      disabled: true,
      click(event) {
        event.preventDefault();
        for (const key in tabs) {
          const tab = tabs[key];
          if (!tab.paused) {
            tab.buttonControl.click();
          }
        }
      }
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
            if (tab.muted || tab.volume === 0) {
              tab.buttonVolume.click();
            }
          } else if (!tab.muted && tab.volume !== 0) {
            tab.buttonVolume.click();
          }
        }
      }
    },
    lucidModeVideo: {
      icon: icons.lucidModeVideo.off,
      disabled: true,
      click(event) {
        event.preventDefault();
        lucidModeVideo = !lucidModeVideo;
        chrome.storage.local.set({
          LUCID_MODE_VIDEO: lucidModeVideo,
        });
      }
    },
    // --- INSERCIONES DE MEJORA ---
    autoPause: {
      icon: icons.autoPause,
      disabled: false,
      click(event) {
        event.preventDefault();
        autoPauseEnabled = !autoPauseEnabled;
        chrome.storage.local.set({ AUTO_PAUSE: autoPauseEnabled });
        if (buttons.autoPause.buttonEl) {
          if (autoPauseEnabled) buttons.autoPause.buttonEl.classList.add('button-pressed');
          else buttons.autoPause.buttonEl.classList.remove('button-pressed');
        }
      }
    },
    compact: {
      icon: icons.compact.off,
      disabled: false,
      click(event) {
        event.preventDefault();
        compactMode = !compactMode;
        chrome.storage.local.set({ COMPACT_MODE: compactMode });
        if (compactMode) panelContent.classList.add('compact');
        else panelContent.classList.remove('compact');
        if (buttons.compact.buttonEl) {
          if (compactMode) buttons.compact.buttonEl.classList.add('button-pressed');
          else buttons.compact.buttonEl.classList.remove('button-pressed');
          buttons.compact.iconEL.innerHTML = compactMode ? icons.compact.on : icons.compact.off;
        }
      }
    }
    // -----------------------------
  };

  const panelContent = gnoh.createElement('div', {
    class: 'global-media-controls-content'
  });

  // --- INSERCIONES DE MEJORA ---
  panelContent.addEventListener('mouseenter', () => panelHovered = true);
  panelContent.addEventListener('mouseleave', () => panelHovered = false);
  document.addEventListener('keydown', (e) => {
    if (!panelHovered) return;
    let activeItemInfo = null;
    for (const key in tabs) {
      if (!tabs[key].paused) { activeItemInfo = tabs[key]; break; }
    }
    if (!activeItemInfo && Object.keys(tabs).length > 0) activeItemInfo = tabs[Object.keys(tabs)[0]];
    if (!activeItemInfo) return;

    if (e.key === ' ') {
      e.preventDefault();
      activeItemInfo.buttonControl.click();
    } else if (e.key.toLowerCase() === 'm') {
      e.preventDefault();
      activeItemInfo.buttonVolume.click();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (activeItemInfo.buttonPrevious) activeItemInfo.buttonPrevious.click();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      if (activeItemInfo.buttonNext) activeItemInfo.buttonNext.click();
    }
  });
  // -----------------------------

  function inject(messageType) {
    if (window.globalMediaControls) {
      return;
    } else {
      window.globalMediaControls = true;
    }

    chrome.runtime.onMessage.addListener((info, sender, sendResponse) => {
      if (info.type === messageType) {
        function awaitSendResponse(event) {
          if (
            event?.data
            && event.data.type === messageType + '-internal'
            && event.data.data && event.data.data.action === info.action + '-end'
          ) {
            window.removeEventListener('message', awaitSendResponse);
            if (event.data.data.hasSendResponse) {
              sendResponse();
            }
          }
        }
        window.addEventListener('message', awaitSendResponse);
        window.postMessage({
          type: messageType + '-internal',
          data: info,
        });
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
    if (window.globalMediaControlsMain) {
      return;
    } else {
      window.globalMediaControlsMain = true;
    }
    let currentVideo;

    const playVideoOriginal = HTMLVideoElement.prototype.play;
    HTMLVideoElement.prototype.play = function () {
      if (!this.globalMediaControls) {
        addEventListeners(this);
      }
      return playVideoOriginal.apply(this, arguments);
    };

    const playAudioOriginal = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function () {
      if (!this.globalMediaControls) {
        addEventListeners(this);
      }
      return playAudioOriginal.apply(this, arguments);
    };

    const addEventListenerVideoOriginal = HTMLVideoElement.prototype.addEventListener;
    HTMLVideoElement.prototype.addEventListener = function () {
      if (!this.globalMediaControls) {
        addEventListeners(this);
      }
      return addEventListenerVideoOriginal.apply(this, arguments);
    };

    const addEventListenerAudioOriginal = HTMLAudioElement.prototype.addEventListener;
    HTMLAudioElement.prototype.addEventListener = function () {
      if (!this.globalMediaControls) {
        addEventListeners(this);
      }
      addEventListenerAudioOriginal.apply(this, arguments);
    };

    window.addEventListener('message', (event) => {
      if (
        !event?.data
        || event.data.type !== messageType + '-internal'
        || !event.data.data?.action
        || event.data.data.action.endsWith('-end')
      ) {
        return;
      }

      const info = event.data.data;
      let hasSendResponse = false;

      switch (info.action) {
        case 'play':
        case 'pause':
          if (currentVideo) {
            currentVideo[info.action]();
          }
          break;
        case 'muted':
          if (currentVideo) {
            if (currentVideo.volume === 0) {
              currentVideo[info.action] = false;
              currentVideo.volume = 1;
            } else {
              currentVideo[info.action] = !currentVideo[info.action];
            }
          }
          break;
        case 'volume':
          if (currentVideo) {
            currentVideo[info.action] = info.volume;
            currentVideo.muted = false;
          }
          break;
        // --- INSERCIONES DE MEJORA ---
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
        // -----------------------------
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
              document.documentElement.scrollIntoView({
                behavior: 'auto',
                block: 'center',
                inline: 'center',
              });
            }
            currentVideo.scrollIntoView({
              behavior: 'auto',
              block: 'center',
              inline: 'center',
            });
            if (document.pictureInPictureEnabled && document.pictureInPictureElement) {
              document.exitPictureInPicture();
            }
          }
          break;
        case 'close':
          if (document.pictureInPictureEnabled && document.pictureInPictureElement) {
            document.exitPictureInPicture();
          }
          currentVideo.setAttribute(nameAttribute, '');
          currentVideo.removeEventListener('pause', pauseVideo);
          currentVideo.addEventListener('pause', () => {
            currentVideo.addEventListener('pause', pauseVideo);
            currentVideo = null;
          }, { once: true });
          currentVideo.pause();
          hasSendResponse = true;
          break;
      }
      event.source.postMessage({
        type: messageType + '-internal',
        data: {
          action: info.action + '-end',
          hasSendResponse,
        }
      });
    });

    function isPlaying(video) {
      return !video.paused && !video.ended && video.webkitAudioDecodedByteCount && video.getAttribute(nameAttribute);
    }

    function getImage(video) {
      let image = null;
      if (video.poster) {
        image = video.poster;
      } else if (navigator.mediaSession.metadata?.artwork?.[0]) {
        image = navigator.mediaSession.metadata.artwork[0].src;
      }
      return image;
    }

    function getTitle() {
      let title = null;
      if (navigator.mediaSession.metadata?.title) {
        title = navigator.mediaSession.metadata.title;
      }
      return title;
    }

    function getArtist() {
      let artist = null;
      if (navigator.mediaSession.metadata?.artist) {
        artist = navigator.mediaSession.metadata.artist;
      }
      return artist;
    }

    function hasVideoPlaying() {
      return Array.from(document.querySelectorAll('video, audio')).find((video) => isPlaying(video));
    }

    function getDataControl(video) {
      return {
        type: messageType,
        image: getImage(video),
        title: getTitle(),
        artist: getArtist(),
        paused: video.paused,
        audio: !video.webkitVideoDecodedByteCount || video.disablePictureInPicture,
        pictureInPicture: !!document.pictureInPictureElement,
        volume: video.volume,
        muted: video.muted,
        duration: video.duration,
        currentTime: video.currentTime,
      };
    }

    function timeupdateVideo(event) {
      let enable = event.target.getAttribute(nameAttribute);
      if (!event.target.muted) {
        enable = 'on';
        event.target.setAttribute(nameAttribute, enable);
      }
      if (enable) {
        if (event.target.paused && !event.target.webkitAudioDecodedByteCount && !event.target.webkitVideoDecodedByteCount) {
          endedVideo(event);
        } else if (!event.target.paused) {
          currentVideo = event.target;
          window.postMessage({
            type: messageType,
            data: getDataControl(currentVideo),
            eventType: event.type,
          });
        }
      }
    }

    function pauseVideo(event) {
      const enable = event.target.getAttribute(nameAttribute);
      if (enable) {
        if (!event.target.webkitAudioDecodedByteCount && !event.target.webkitVideoDecodedByteCount) {
          endedVideo(event);
        } else if (!hasVideoPlaying()) {
          currentVideo = event.target;
          window.postMessage({
            type: messageType,
            data: getDataControl(currentVideo),
            eventType: event.type,
          });
        }
      }
    }

    function volumechangeVideo(event) {
      if (currentVideo === event.target) {
        window.postMessage({
          type: messageType,
          data: getDataControl(currentVideo),
          eventType: event.type,
        });
      }
    }

    function endedVideo(event) {
      const enable = event.target.getAttribute(nameAttribute);
      if (enable) {
        if (!hasVideoPlaying()) {
          currentVideo = null;
          window.postMessage({
            type: messageType,
            data: {
              type: messageType,
              ended: true,
            },
            eventType: event.type,
          });
        }
      }
    }

    function enterpictureinpictureVideo(event) {
      if (currentVideo === event.target) {
        window.postMessage({
          type: messageType,
          data: getDataControl(currentVideo),
          eventType: event.type,
        });
      }
    }

    function leavepictureinpictureVideo(event) {
      if (currentVideo === event.target) {
        window.postMessage({
          type: messageType,
          data: getDataControl(currentVideo),
          eventType: event.type,
        });
      }
    }

    function addEventListeners(video) {
      if (video.globalMediaControls) {
        return;
      } else {
        video.globalMediaControls = true;
      }

      video.setAttribute(nameAttribute, '');
      addEventListenerAudioOriginal.apply(video, ['play', timeupdateVideo]);
      addEventListenerAudioOriginal.apply(video, ['timeupdate', timeupdateVideo]);
      addEventListenerAudioOriginal.apply(video, ['volumechange', volumechangeVideo]);
      addEventListenerAudioOriginal.apply(video, ['playing', timeupdateVideo]);
      addEventListenerAudioOriginal.apply(video, ['pause', pauseVideo]);
      addEventListenerAudioOriginal.apply(video, ['ended', endedVideo]);
      addEventListenerAudioOriginal.apply(video, ['error', endedVideo]);
      addEventListenerAudioOriginal.apply(video, ['enterpictureinpicture', enterpictureinpictureVideo]);
      addEventListenerAudioOriginal.apply(video, ['leavepictureinpicture', leavepictureinpictureVideo]);
    }

    function observeDOM(obj, callback) {
      const obs = new MutationObserver((mutations, observer) => {
        if (mutations[0].addedNodes.length || mutations[0].removedNodes.length) {
          callback(mutations, observer);
        }
      });
      obs.observe(obj, {
        childList: true,
        subtree: true,
      });
    }

    function injectVideo() {
      const videos = document.querySelectorAll('video:not([global-media-controls]), audio:not([global-media-controls])');

      videos.forEach((video) => {
        addEventListeners(video);
      });
    }

    injectVideo();
    observeDOM(document, () => injectVideo());
  }

  function syncData(keyStorage) {
    chrome.storage.local.get(keyStorage, (result) => {
      for (const key in result[keyStorage]) {
        if (!tabs[key]) {
          createItem(result[keyStorage][key], result[keyStorage][key]);
        }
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
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.drawImage(image, (canvas.width - (image.width * scale)) * 0.5, (canvas.height - (image.height * scale)) * 0.5);

    if (!colorLoaded[image.src]) {
      const data = ctx.getImageData(0, 0, width, height).data;
      const blockSize = hasCanvas ? canvas.width : 6;
      const colors = {};

      let i = 0;
      const length = data.length;

      while (i < length) {
        const rgb = {
          r: data[i],
          g: data[i + 1],
          b: data[i + 2],
          a: data[i + 3],
        };
        i += blockSize * 4;
        if (rgb.a < 255) {
          continue;
        }

        let colorKey = Object.keys(colors).find(c => {
          const [r, g, b] = c.split(',');
          return gnoh.color.deltaE(rgb, { r: +r, g: +g, b: +b }) <= 2;
        })
        if (!colorKey) {
          colorKey = [rgb.r, rgb.g, rgb.b].join(',');
          colors[colorKey] = {
            rgb,
            count: 0
          };
        }
        colors[colorKey].count++;
      }

      const entryColors = Object.entries(colors).sort((a, b) => b[1].count - a[1].count);
      let filterEntryColors = entryColors.filter((entryColor) => {
        const luminance = gnoh.color.getLuminance(entryColor[1].rgb.r, entryColor[1].rgb.g, entryColor[1].rgb.b);
        return luminance >= 30 && luminance <= 200;
      });

      let rgbMax = { r: 0, g: 0, b: 0 };
      if (filterEntryColors.length > 0) {
        rgbMax = filterEntryColors[0][1].rgb;
      } else {
        filterEntryColors = entryColors.filter((entryColor) => {
          const [r, g, b] = entryColor[0].split(',');
          return gnoh.color.deltaE({ r: 0, g: 0, b: 0 }, { r: +r, g: +g, b: +b }) > 2
            && gnoh.color.deltaE({ r: 255, g: 255, b: 255 }, { r: +r, g: +g, b: +b }) > 2;
        });
        if (filterEntryColors.length > 0) {
          rgbMax = filterEntryColors[0][1].rgb;
        } else if (entryColors.length > 0) {
          rgbMax = entryColors[0][1].rgb;
        }
      }

      const isLightBg = gnoh.color.isLight(rgbMax.r, rgbMax.g, rgbMax.b);
      const rgbProgressBar = gnoh.color.shadeColor(rgbMax.r, rgbMax.g, rgbMax.b, isLightBg ? 0.4 : -0.4);

      colorLoaded[image.src] = {
        backgroundColor: gnoh.color.rgbToHex(rgbMax.r, rgbMax.g, rgbMax.b),
        color: isLightBg ? '#f6f6f6' : '#111111',
        progressBarBackgroundColor: gnoh.color.rgbToHex(rgbProgressBar.r, rgbProgressBar.g, rgbProgressBar.b),
      };
    }

    itemInfo.isLight = colorLoaded[image.src].isLight;
    itemInfo.backgroundColor = colorLoaded[image.src].backgroundColor;
    itemInfo.color = colorLoaded[image.src].color;
    
    // --- SOLUCIÓN AL ERROR DE CONSOLA (Verificar que exista primero) ---
    if (itemInfo.item) {
      itemInfo.item.style.setProperty('--colorGMCBg', colorLoaded[image.src].backgroundColor);
      itemInfo.item.style.setProperty('--colorGMCFg', colorLoaded[image.src].color);
      itemInfo.item.style.setProperty('--colorGMCProgressBarBg', colorLoaded[image.src].progressBarBackgroundColor);
    }
    // -------------------------------------------------------------------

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

  function createItem(tab, info) {
    const itemInfo = {
      tabId: tab.id || tab.tabId,
      frameId: info.frameId,
      windowId: tab.windowId,
      webPanelId: tab.vivExtData?.panelId?.split('_').slice(0, 2).join('_'),
      setTitle(title) {
        if (title != null && itemInfo.title !== title) {
          itemInfo.title = title;
          itemInfo.titleItem.title = itemInfo.title;
          itemInfo.titleItem.textContent = itemInfo.title;
        }
      },
      setArtist(artist) {
        if (artist != null && itemInfo.artist !== artist) {
          itemInfo.artist = artist;
          itemInfo.domainItem.textContent = itemInfo.artist;
        }
      },
      setUrl(url) {
        if (url == null || url === itemInfo.url) {
          return;
        }
        itemInfo.url = url;
        try {
          const urlObject = new URL(url);
          itemInfo.hostname = urlObject.hostname;
          itemInfo.defaultImage = 'chrome://favicon/' + urlObject.origin;
        } catch(e) {}
        if (itemInfo.artist == null) {
          itemInfo.domainItem.textContent = itemInfo.hostname;
        }
      },
      setImage(src) {
        if (itemInfo.image !== undefined && (src == null || src === itemInfo.image)) {
          return;
        }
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
              if (e.target.src !== itemInfo.defaultImage) {
                e.target.src = itemInfo.defaultImage;
              }
            }
          }
        });
      },
      setPaused(paused) {
        if (paused != null && itemInfo.paused !== paused) {
          itemInfo.paused = paused;
          itemInfo.buttonControl.innerHTML = itemInfo.paused ? icons.play : icons.pause;
          // --- INSERCIONES DE MEJORA ---
          if (itemInfo.item) {
            if (itemInfo.paused) itemInfo.item.classList.remove('playing');
            else itemInfo.item.classList.add('playing');
          }
          // -----------------------------
        }
      },
      setPictureInPicture(pictureInPicture) {
        if (pictureInPicture != null && itemInfo.pictureInPicture !== pictureInPicture) {
          itemInfo.pictureInPicture = pictureInPicture;
          itemInfo.buttonPictureInPicture.innerHTML = itemInfo.pictureInPicture ? icons.pictureInPicture.on : icons.pictureInPicture.off;
          if (itemInfo.pictureInPicture) {
            itemInfo.buttonPictureInPicture.classList.add('active');
          } else {
            itemInfo.buttonPictureInPicture.classList.remove('active');
          }
        }
      },
      setActive(active) {
        if (active != null && itemInfo.active !== active) {
          itemInfo.active = active;
          if (itemInfo.webPanelId) {
            itemInfo.buttonTab.innerHTML = icons.sidebar.left;
          } else {
            itemInfo.buttonTab.innerHTML = itemInfo.active ? icons.tab.on : icons.tab.off;
            if (active) {
              itemInfo.buttonTab.classList.add('active');
            } else {
              itemInfo.buttonTab.classList.remove('active');
            }
          }
        }
      },
      setAudio(audio) {
        if (audio != null && itemInfo.audio !== audio) {
          itemInfo.audio = audio;
          if (itemInfo.audio) {
            itemInfo.buttonPictureInPicture.style.display = 'none';
          } else {
            itemInfo.buttonPictureInPicture.style.display = '';
          }
        }
      },
      setVolume(volume) {
        if (volume != null && itemInfo.volume !== volume) {
          itemInfo.volume = volume;
          itemInfo.muted = false;
          if (itemInfo.volume === 0) {
            itemInfo.buttonVolume.innerHTML = icons.volume.off;
            itemInfo.rangeVolume.value = 0;
            itemInfo.rangeVolume.setAttribute('value', 0);
          } else if (itemInfo.volume <= 0.5) {
            itemInfo.buttonVolume.innerHTML = icons.volume.medium;
            itemInfo.rangeVolume.value = itemInfo.volume;
            itemInfo.rangeVolume.setAttribute('value', itemInfo.volume);
          } else {
            itemInfo.buttonVolume.innerHTML = icons.volume.high;
            itemInfo.rangeVolume.value = itemInfo.volume;
            itemInfo.rangeVolume.setAttribute('value', itemInfo.volume);
          }
        }
      },
      setMuted(muted) {
        if (muted != null && itemInfo.muted !== muted) {
          itemInfo.muted = muted;
          if (itemInfo.muted) {
            itemInfo.buttonVolume.innerHTML = icons.volume.off;
            itemInfo.rangeVolume.value = 0;
          } else if (itemInfo.volume === 0) {
            itemInfo.muted = false;
            itemInfo.buttonVolume.innerHTML = icons.volume.high;
            itemInfo.rangeVolume.value = itemInfo.volume;
            itemInfo.rangeVolume.setAttribute('value', itemInfo.volume);
          } else if (itemInfo.volume <= 0.5) {
            itemInfo.buttonVolume.innerHTML = icons.volume.medium;
            itemInfo.rangeVolume.value = itemInfo.volume;
            itemInfo.rangeVolume.setAttribute('value', itemInfo.volume);
          } else {
            itemInfo.buttonVolume.innerHTML = icons.volume.high;
            itemInfo.rangeVolume.value = itemInfo.volume;
            itemInfo.rangeVolume.setAttribute('value', itemInfo.volume);
          }
        }
      },
      // --- INSERCIONES DE MEJORA ---
      setProgress(duration, currentTime) {
        if (duration != null && itemInfo.duration !== duration || currentTime != null && itemInfo.currentTime !== currentTime) {
          itemInfo.duration = duration;
          itemInfo.currentTime = currentTime;
          if (isNaN(itemInfo.duration) || itemInfo.duration === Infinity) {
             itemInfo.durationStr = '0:00';
             itemInfo.currentTimeStr = '0:00';
             if (itemInfo.item) itemInfo.item.style.setProperty('--colorGMCProgressBarValue', '0%');
          } else {
             itemInfo.durationStr = toHHMMSS(itemInfo.duration);
             itemInfo.currentTimeStr = toHHMMSS(itemInfo.currentTime);
             if (!itemInfo.isDraggingProgress && itemInfo.item) {
               itemInfo.item.style.setProperty('--colorGMCProgressBarValue', (itemInfo.currentTime / itemInfo.duration * 100) + '%');
               if (itemInfo.rangeProgress) itemInfo.rangeProgress.value = itemInfo.currentTime / itemInfo.duration;
             }
          }
          if (itemInfo.currentTimeDuration) itemInfo.currentTimeDuration.textContent = itemInfo.currentTimeStr + ' / ' + itemInfo.durationStr;
        }
      },
      speed: 1,
      setSpeed(speed) {
        if (speed != null && itemInfo.speed !== speed) {
          itemInfo.speed = speed;
          if (itemInfo.buttonSpeed) itemInfo.buttonSpeed.textContent = speed + 'x';
        }
      },
      // -----------------------------
    };
    
    itemInfo.domainItem = gnoh.createElement('div', { class: 'domain' });
    itemInfo.setArtist(info.artist);
    itemInfo.setUrl(tab?.url);
    itemInfo.imageItem = gnoh.createElement('canvas', { width: 100, height: 100, style: { display: 'none' } });
    
    itemInfo.buttonClose = gnoh.createElement('button', {
      type: 'button',
      class: 'close-button',
      html: icons.close,
      tabindex: -1,
      draggable: true,
      events: {
        dragstart(e) {
          e.preventDefault();
          e.stopPropagation();
        },
        async click(event) {
          event.preventDefault();
          try {
            chrome.tabs.sendMessage(itemInfo.tabId, {
              type: messageType, tabId: itemInfo.tabId, frameId: itemInfo.frameId, action: 'close'
            }, { frameId: itemInfo.frameId }, () => {
              if (chrome.runtime.lastError) console.warn(chrome.runtime.lastError);
              deleteItem(itemInfo.tabId);
            });
          } catch(e) { deleteItem(itemInfo.tabId); }
        },
      },
    });
    
    itemInfo.titleItem = gnoh.createElement('div', { class: 'title' });
    itemInfo.setTitle(info.title || tab.title);
    
    // --- INSERCIONES DE MEJORA ---
    itemInfo.buttonPrevious = gnoh.createElement('button', {
      type: 'button', tabindex: -1, draggable: true, html: icons.previous,
      events: {
        dragstart(e) { e.preventDefault(); e.stopPropagation(); },
        click(event) {
          event.preventDefault();
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'previous', tabId: itemInfo.tabId, frameId: itemInfo.frameId }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
        }
      }
    });
    itemInfo.buttonNext = gnoh.createElement('button', {
      type: 'button', tabindex: -1, draggable: true, html: icons.next,
      events: {
        dragstart(e) { e.preventDefault(); e.stopPropagation(); },
        click(event) {
          event.preventDefault();
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'next', tabId: itemInfo.tabId, frameId: itemInfo.frameId }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
        }
      }
    });
    // -----------------------------
    
    itemInfo.buttonControl = gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      draggable: true,
      events: {
        dragstart(e) { e.preventDefault(); e.stopPropagation(); },
        click(event) {
          event.preventDefault();
          const request = { type: messageType, tabId: itemInfo.tabId, frameId: itemInfo.frameId };
          if (itemInfo.paused) request.action = 'play';
          else request.action = 'pause';
          itemInfo.setPaused(!itemInfo.paused);
          try { chrome.tabs.sendMessage(itemInfo.tabId, request, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
        },
      },
    });
    itemInfo.setPaused(info.paused);
    
    itemInfo.buttonPictureInPicture = gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      draggable: true,
      events: {
        dragstart(e) { e.preventDefault(); e.stopPropagation(); },
        click(event) {
          event.preventDefault();
          if (!itemInfo.audio) {
            try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'picture-in-picture', tabId: itemInfo.tabId, frameId: itemInfo.frameId }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
          }
        },
      },
    });
    itemInfo.setPictureInPicture(info.pictureInPicture);
    itemInfo.setAudio(info.audio);
    
    itemInfo.buttonTab = gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      draggable: true,
      events: {
        dragstart(e) { e.preventDefault(); e.stopPropagation(); },
        click(event) {
          event.preventDefault();
          if (!itemInfo.active) {
            if (itemInfo.webPanelId) {
              if (itemInfo.windowId === vivaldiWindowId) {
                simulateWebviewButtonClick({ webPanelId: itemInfo.webPanelId, openOnly: true });
              } else {
                chrome.windows.update(itemInfo.windowId, { focused: true });
                chrome.runtime.sendMessage({ type: messageType, action: 'open-webpanel', windowId: itemInfo.windowId, webPanelId: itemInfo.webPanelId });
              }
            } else {
              chrome.tabs.update(itemInfo.tabId, { active: true }, () => { chrome.windows.update(itemInfo.windowId, { focused: true }); });
            }
          }
          if (!itemInfo.audio) {
            try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'scroll-into-view', tabId: itemInfo.tabId, frameId: itemInfo.frameId }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
          }
          activeItem(itemInfo.tabId);
        },
      },
    });
    itemInfo.setActive(info.active || false);
    
    itemInfo.volumeControl = gnoh.createElement('div', {
      className: 'volume-control',
      draggable: true,
      events: { dragstart(e) { e.preventDefault(); e.stopPropagation(); } },
    });
    
    itemInfo.buttonVolume = gnoh.createElement('button', {
      type: 'button',
      tabindex: -1,
      events: {
        click(event) {
          event.preventDefault();
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'muted', tabId: itemInfo.tabId, frameId: itemInfo.frameId }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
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
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'volume', tabId: itemInfo.tabId, frameId: itemInfo.frameId, volume: event.target.value }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
          // --- INSERCIONES DE MEJORA ---
          try {
            const host = new URL(itemInfo.url).hostname;
            volumeMemory[host] = event.target.value;
            chrome.storage.local.set({ VOLUME_MEMORY: volumeMemory });
          } catch(e) {}
          // -----------------------------
        },
      },
    }, itemInfo.volumeControl);
    itemInfo.setVolume(info.volume);
    itemInfo.setMuted(info.muted);
    
    // --- INSERCIONES DE MEJORA ---
    itemInfo.buttonSpeed = gnoh.createElement('button', {
      type: 'button', tabindex: -1, class: 'speed-button', text: '1x',
      events: {
        click(event) {
          event.preventDefault();
          const currentIndex = speedOptions.indexOf(itemInfo.speed || 1);
          const nextSpeed = speedOptions[(currentIndex + 1) % speedOptions.length];
          itemInfo.setSpeed(nextSpeed);
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'speed', tabId: itemInfo.tabId, frameId: itemInfo.frameId, speed: nextSpeed }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
        }
      }
    });
    // -----------------------------
    
    itemInfo.currentTimeDuration = gnoh.createElement('div', {
      className: 'current-time-duration',
      draggable: true,
      events: { dragstart(e) { e.preventDefault(); e.stopPropagation(); } },
    });
    
    itemInfo.actionItem = gnoh.createElement('div', { class: 'action' }, null, [itemInfo.buttonPrevious, itemInfo.buttonControl, itemInfo.buttonNext, itemInfo.buttonPictureInPicture, itemInfo.buttonTab, itemInfo.volumeControl, itemInfo.buttonSpeed, itemInfo.currentTimeDuration]);
    itemInfo.contentItem = gnoh.createElement('div', { class: 'content' }, null, [itemInfo.titleItem, itemInfo.domainItem, itemInfo.actionItem]);
    
    // --- INSERCIONES DE MEJORA (Barra de progreso) ---
    itemInfo.progressContainer = gnoh.createElement('div', { class: 'progress-container' });
    itemInfo.progressFill = gnoh.createElement('div', { class: 'progress-fill' }, itemInfo.progressContainer);
    itemInfo.rangeProgress = gnoh.createElement('input', {
      type: 'range', class: 'range-progress', min: 0, max: 1, step: 0.001, value: 0,
      events: {
        mousedown() { itemInfo.isDraggingProgress = true; },
        mouseup() { itemInfo.isDraggingProgress = false; },
        input(e) {
          if (itemInfo.item) itemInfo.item.style.setProperty('--colorGMCProgressBarValue', (e.target.value * 100) + '%');
        },
        change(e) {
          itemInfo.isDraggingProgress = false;
          if (!itemInfo.duration) return;
          const seekTime = parseFloat(e.target.value) * itemInfo.duration;
          try { chrome.tabs.sendMessage(itemInfo.tabId, { type: messageType, action: 'seek', tabId: itemInfo.tabId, frameId: itemInfo.frameId, currentTime: seekTime }, { frameId: itemInfo.frameId }, () => { if (chrome.runtime.lastError) {} }); } catch(e){}
        }
      }
    }, itemInfo.progressContainer);
    // -----------------------------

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
          if (target === dragSource) return;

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
        dragenter(e) { this.classList.add('dragover'); },
        dragleave(e) {
          this.classList.remove('dragover', 'dragover-top');
          if (this.nextSibling) this.nextSibling.classList.remove('dragover-top');
          else this.classList.remove('dragover-bottom');
        },
        drop(e) {
          e.preventDefault();
          const target = e.target.closest('.item');
          if (target.classList.contains('dragover-top')) {
            target.classList.remove('dragover-top');
            target.parentNode.insertBefore(dragSource, target);
          } else {
            if (target.nextSibling) target.nextSibling.classList.remove('dragover-top');
            else target.classList.remove('dragover-bottom');
            target.parentNode.insertBefore(dragSource, target.nextSibling);
          }
        },
        dragend(e) {
          this.classList.remove('dragstart');
          for (const key in tabs) tabs[key].item.classList.remove('dragover');
        },
      },
    }, panelContent, [itemInfo.contentItem, itemInfo.imageItem, itemInfo.buttonClose, itemInfo.progressContainer]);
    
    // --- ESTA ES LA CLAVE PARA QUE NO COLAPSE AL CARGAR LA IMAGEN MUY RÁPIDO ---
    itemInfo.setProgress(info.duration, info.currentTime);
    itemInfo.setImage(info.image); // MOVIDO AL FINAL DESPUÉS DE CREAR EL NODO
    // ---------------------------------------------------------------------------

    tabs[itemInfo.tabId] = itemInfo;

    const index = Object.keys(tabs).indexOf(itemInfo.tabId + '');
    gnoh.element.appendAtIndex(itemInfo.item, panelContent, index);
    
    // --- INSERCIONES DE MEJORA ---
    try {
      if (itemInfo.url) {
        const host = new URL(itemInfo.url).hostname;
        if (volumeMemory[host] !== undefined) {
          setTimeout(() => {
            if (tabs[itemInfo.tabId] && itemInfo.rangeVolume) {
              itemInfo.rangeVolume.value = volumeMemory[host];
              itemInfo.rangeVolume.dispatchEvent(new Event('input'));
            }
          }, 500);
        }
      }
    } catch(e) {}
    // -----------------------------

    return itemInfo;
  }

  function deleteItem(tabId) {
    if (tabs[tabId]) {
      tabs[tabId].item.remove();
      delete tabs[tabId];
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
      for (const key in tabs) {
        const tab = tabs[key];
        tab.setActive(key === tabId + '');
      }
    }
  }

  async function updateItem(tab, info) {
    const tabId = tab?.id || tab?.tabId || info.tabId;
    let tabInfo = tab || {};
    try {
      const resultTab = await chrome.tabs.get(tabId);
      tabInfo = { ...resultTab, ...tabInfo };
    } catch (e) {
      // Ignorar si la tab ya no existe.
    }
    tabInfo.vivExtData = tabInfo.vivExtData ? (typeof tabInfo.vivExtData === 'string' ? JSON.parse(tabInfo.vivExtData) : tabInfo.vivExtData) : {};
    
    if (info.paused !== undefined) {
      if (!tabs[tabId]) {
        createItem(tabInfo, info);
        if (tabInfo.active && tabInfo.windowId === vivaldiWindowId) {
          activeItem(tabId);
        }
      } else {
        tabs[tabId].tabId = tabId;
        tabs[tabId].windowId = tabInfo?.windowId;
        tabs[tabId].frameId = info.frameId;
        tabs[tabId].setTitle(info.title || tabInfo.title);
        tabs[tabId].setArtist(info.artist);
        tabs[tabId].setUrl(tabInfo?.url);
        tabs[tabId].setImage(info.image);
        tabs[tabId].setPaused(info.paused);
        tabs[tabId].setPictureInPicture(info.pictureInPicture);
        tabs[tabId].setAudio(info.audio);
        tabs[tabId].setVolume(info.volume);
        tabs[tabId].setMuted(info.muted);
        tabs[tabId].setProgress(info.duration, info.currentTime);
      }

      updateButtonToolbar();
      updateNumberOfItems();
    } else if (info.ended) {
      deleteItem(tabId);
    }
  }

  function updateButtonToolbar() {
    if (lucidModeVideo) {
      buttons.lucidModeVideo.pressed = true;
      if (buttons.lucidModeVideo.iconEL) {
        buttons.lucidModeVideo.iconEL.innerHTML = icons.lucidModeVideo.on;
      }
      if (buttons.lucidModeVideo.buttonEl) {
        buttons.lucidModeVideo.buttonEl.classList.add('button-pressed');
      }
    } else {
      buttons.lucidModeVideo.pressed = false;
      if (buttons.lucidModeVideo.iconEL) {
        buttons.lucidModeVideo.iconEL.innerHTML = icons.lucidModeVideo.off;
      }
      if (buttons.lucidModeVideo.buttonEl) {
        buttons.lucidModeVideo.buttonEl.classList.remove('button-pressed');
      }
    }

    if (buttons.lucidModeVideo.disabled) {
      buttons.lucidModeVideo.disabled = false;
      if (buttons.lucidModeVideo.buttonEl) {
        buttons.lucidModeVideo.buttonEl.disabled = false;
      }
    }

    if (Object.keys(tabs).length === 0) {
      if (buttons.volume.iconEL && buttons.volume.muted) {
        buttons.volume.iconEL.innerHTML = icons.volume.high;
      }
      if (buttons.volume.buttonEl && !buttons.volume.buttonEl.disabled) {
        buttons.volume.disabled = true;
        buttons.volume.buttonEl.disabled = true;
      }
      buttons.volume.muted = false;
      buttons.volume.icon = icons.volume.high;

      if (buttons.pause.buttonEl && !buttons.pause.buttonEl.disabled) {
        buttons.pause.disabled = true;
        buttons.pause.buttonEl.disabled = true;
      }
    } else {
      let iconMute = icons.volume.off;
      let muted = true;

      let pauseDisabled = true;

      for (const key in tabs) {
        const tab = tabs[key];
        if (!tab.muted && tab.volume !== 0) {
          iconMute = icons.volume.high;
          muted = false;
        }

        if (!tab.paused) {
          pauseDisabled = false;
        }
      }

      if (buttons.volume.iconEL && buttons.volume.muted !== muted) {
        buttons.volume.iconEL.innerHTML = iconMute;
      }
      if (buttons.volume.buttonEl?.disabled) {
        buttons.volume.disabled = false;
        buttons.volume.buttonEl.disabled = false;
      }
      buttons.volume.icon = iconMute;
      buttons.volume.muted = muted;

      if (buttons.pause.buttonEl && buttons.pause.buttonEl.disabled !== pauseDisabled) {
        buttons.pause.disabled = pauseDisabled;
        buttons.pause.buttonEl.disabled = pauseDisabled;
      }
    }
  }

  function updateNumberOfItems() {
    buttonBadges.forEach((buttonBadge) => {
      if (!buttonBadge) {
        return;
      }
      const numberOfItems = Object.keys(tabs).length;

      if (numberOfItems > 0) {
        if (Number(buttonBadge.textContent) !== numberOfItems) {
          buttonBadge.textContent = numberOfItems;
        }
        buttonBadge.style.display = '';
      } else {
        buttonBadge.style.display = 'none';
      }
    });
  }

  function simulateWebviewButtonClick({ webPanelId, webviewButton, openOnly }) {
    if (webPanelId) {
      webviewButton = document.querySelector('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]');
    }

    if (openOnly && webviewButton.parentNode?.classList.contains('active')) {
      return;
    }

    const pointerDown = new PointerEvent('pointerdown', {
      view: window,
      bubbles: true,
      cancelable: true,
      buttons: 0,
      pointerType: 'mouse',
    });
    pointerDown.persist = () => { };
    gnoh.getReactProps(webviewButton)?.onPointerDown(pointerDown);

    webviewButton.dispatchEvent(new PointerEvent('pointerup', {
      view: window,
      bubbles: true,
      cancelable: true,
      buttons: 0,
      pointerType: 'mouse',
    }));
  }

  async function createPanelCustom(panel, webviewButton) {
    if (!chrome.extension.inIncognitoContext) {
      if (panel.dataset.globalMediaControls) {
        return;
      }
      panel.dataset.globalMediaControls = true;

      let [showCloseButton, autoClose, asOverlayEnabled] = await Promise.all([
        vivaldi.prefs.get('vivaldi.panels.show_close_button'),
        vivaldi.prefs.get('vivaldi.panels.as_overlay.auto_close'),
        vivaldi.prefs.get('vivaldi.panels.as_overlay.enabled'),
      ]);

      const buttonClose = gnoh.createElement('button', {
        class: 'close transparent',
        title: langs.closePanel,
        style: {
          display: showCloseButton.value && asOverlayEnabled.value && autoClose.value || !showCloseButton.value ? 'none' : 'flex',
        },
        events: {
          click() {
            simulateWebviewButtonClick({ webviewButton });
          },
        },
      });

      vivaldi.prefs.onChanged.addListener((path, value) => {
        switch (path) {
          case 'vivaldi.panels.show_close_button':
            showCloseButton = value;
            break;
          case 'vivaldi.panels.as_overlay.auto_close':
            autoClose = value;
            break;
          case 'vivaldi.panels.as_overlay.enabled':
            asOverlayEnabled = value;
            break;
        }
        buttonClose.style.display = showCloseButton.value && asOverlayEnabled.value && autoClose.value || !showCloseButton.value ? 'none' : 'flex';
      });

      gnoh.createElement('span', {
        class: 'VivaldiSvgIcon',
        style: {
          '--IconSize': 16,
        },
        html: icons.closePanel
      }, buttonClose);
      const title = gnoh.createElement('h1', {
        html: '<span>' + name + '</span>',
      }, null, buttonClose);

      const inputSearch = gnoh.createElement('input', {
        type: 'search',
        placeholder: langs.search,
        events: {
          input(e) {
            for (const key in tabs) {
              const tab = tabs[key];
              const value = e.target.value.trim().toLowerCase().replace(/\s\s+/g, ' ');
              const title = tab.title.trim().toLowerCase().replace(/\s\s+/g, ' ');
              const hostname = tab.hostname.trim().toLowerCase().replace(/\s\s+/g, ' ');

              if (
                title.match(value)
                || gnoh.string.removeDiacritics(title).match(value)
                || hostname.match(value)
              ) {
                tab.item.style.display = '';
              } else {
                tab.item.style.display = 'none';
              }
            }
          },
        },
      });

      const toolbarGroup = gnoh.createElement('div', {
        class: 'toolbar-group',
      });

      for (const key in buttons) {
        const button = buttons[key];
        const iconEl = gnoh.createElement('span', {
          html: button.icon,
        });
        const buttonEl = gnoh.createElement('button', {
          tabindex: '-1',
          class: ('ToolbarButton-Button' + (button.pressed ? ' button-pressed' : '')),
          disabled: button.disabled,
          events: {
            click: button.click,
          },
        }, null, iconEl);
        const buttonToolbar = gnoh.createElement('div', {
          class: 'button-toolbar',
        }, toolbarGroup, buttonEl);
        button.iconEL = iconEl;
        button.buttonEl = buttonEl;
      }

      const toolbar = gnoh.createElement('div', {
        class: 'toolbar',
      }, null, toolbarGroup);
      const toolbarWrap = gnoh.createElement('div', {
        class: 'toolbar toolbar-default toolbar-medium toolbar-wrap',
      }, null, [inputSearch, toolbar]);

      const panelHeader = gnoh.createElement('header', null, panel, [title, toolbarWrap]);
      panel.append(panelContent);

      // --- INSERCIONES DE MEJORA ---
      if (compactMode && buttons.compact.buttonEl) {
        buttons.compact.buttonEl.classList.add('button-pressed');
        buttons.compact.iconEL.innerHTML = icons.compact.on;
      }
      if (autoPauseEnabled && buttons.autoPause.buttonEl) {
        buttons.autoPause.buttonEl.classList.add('button-pressed');
      }
      // -----------------------------

    } else if (webviewButton) {
      if (panel.dataset.globalMediaControls) {
        return;
      }
      panel.dataset.globalMediaControls = true;
      if (panel.classList.contains('visible')) {
        simulateWebviewButtonClick({ webviewButton });
      }
    }
  }

  const style = !chrome.extension.inIncognitoContext ? [
    '#panels-container.left #panels .webpanel-stack [data-global-media-controls] header { padding-left: 9px; }',
    '#panels-container.right #panels .webpanel-stack [data-global-media-controls] header { padding-left: 12px; }',
    '#panels-container #panels .webpanel-stack [data-global-media-controls] header { padding-right: var(--scrollbarWidth); padding-top: 12px; }',
    '#panels-container #panels .webpanel-stack [data-global-media-controls] header.webpanel-header { display: none; }',
    '#panels-container #panels .webpanel-stack [data-global-media-controls] .webpanel-content { display: none; }',
    '.global-media-controls-content { display: flex; flex-direction: column; overflow: auto; }',
    '.global-media-controls-content .item { position: relative; display: flex; overflow: hidden; min-height: 100px; background-color: var(--colorGMCBg); color: var(--colorGMCFg); }',
    // --- INSERCIONES DE MEJORA (CSS) ---
    '.global-media-controls-content .item .progress-container { position: absolute; bottom: 0; left: 0; right: 0; height: 4px; z-index: 2; transition: height 0.15s ease; }',
    '.global-media-controls-content .item:hover .progress-container { height: 6px; }',
    '.global-media-controls-content .item .progress-fill { height: 100%; width: var(--colorGMCProgressBarValue, 0%); background-color: var(--colorGMCProgressBarBg); pointer-events: none; }',
    '.global-media-controls-content .item .range-progress { position: absolute; top: -5px; left: 0; width: 100%; height: 14px; opacity: 0; cursor: pointer; margin: 0; padding: 0; z-index: 1; -webkit-appearance: none; }',
    '.global-media-controls-content .item .content .action .speed-button { width: auto; padding: 0 5px; font-size: 11px; font-weight: bold; line-height: 28px; }',
    '@keyframes gmcSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }',
    '.global-media-controls-content .item.playing canvas { animation: gmcSpin 8s linear infinite; border-radius: 50%; }',
    '.global-media-controls-content.compact .item { min-height: 60px; }',
    '.global-media-controls-content.compact .item canvas { display: none !important; }',
    '.global-media-controls-content.compact .item .content .domain { display: none; }',
    '.global-media-controls-content.compact .item .content .action .current-time-duration { display: none; }',
    '.global-media-controls-content.compact .item .content .action .speed-button { display: none; }',
    '.global-media-controls-content.compact .item .content .action { bottom: 6px; }',
    // ------------------------------------
    '.global-media-controls-content .item .content { display: inline-grid; grid-template-rows: auto 1fr auto; flex: 1; padding: 10px; z-index: 1; box-shadow: var(--colorGMCBg) 0px 0px 15px 15px; }',
    '.global-media-controls-content .item .content .title { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.global-media-controls-content .item .content .action { display: flex; align-items: center; margin-top: auto; position: absolute; bottom: 10px; }',
    '.global-media-controls-content .item .content .action button { margin-right: 5px; flex: 1 0 auto; }',
    '.global-media-controls-content .item button { background-color: var(--colorBgLightIntense); color: var(--colorFg); padding: 0; width: 28px; height: 28px; border-radius: 14px; border: 0; }',
    '.global-media-controls-content .item button:hover { background-color: var(--colorBg); }',
    '.global-media-controls-content .item button:active { background-color: var(--colorBgDark); }',
    '.global-media-controls-content .item button.active { background-color: var(--colorHighlightBg); color: var(--colorHighlightFg); }',
    '.global-media-controls-content .item button.disabled { pointer-events: none; }',
    '.global-media-controls-content .item button svg { width: 16px; height: 16px; top: 2px; position: relative; }',
    '.global-media-controls-content .item button.close-button { position: absolute; top: 6px; right: 6px; display: none; z-index: 1; }',
    '.global-media-controls-content .item .content .action .volume-control { background-color: var(--colorBgLightIntense); color: var(--colorFg); padding: 0; width: 28px; height: 28px; border-radius: 14px; margin-right: 10px; overflow: hidden; padding-right: 10px; flex: 1 0 auto; }',
    '.global-media-controls-content .item .content .action .volume-control:hover { width: auto; display: flex; flex-direction: row; align-items: center; }',
    '.global-media-controls-content .item .content .action .volume-control button { margin-right: 0; }',
    '.global-media-controls-content .item .content .action .volume-control .range-volume { width: 80px; display: none; }',
    '.global-media-controls-content .item .content .action .volume-control:hover .range-volume { display: block; }',
    '.global-media-controls-content .item .content .action .current-time-duration { background-color: var(--colorBgLightIntense); color: var(--colorFg); padding: 0; height: 28px; line-height: 28px; border-radius: 14px; margin-right: 10px; overflow: hidden; padding: 0 10px; flex: 1 0 auto; }',
    '.global-media-controls-content .item:hover button.close-button { display: block; }',
    '.global-media-controls-content .item.dragstart { opacity: 0.4; }',
    '.global-media-controls-content .item.dragover-top::before { content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0; box-shadow: 0 2px var(--colorHighlightBg) inset, 0 -2px var(--colorHighlightBg); pointer-events: none; z-index: 2; }',
    '.global-media-controls-content .item.dragover-bottom::before { content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0; box-shadow: 0 -2px var(--colorHighlightBg) inset, 0 2px var(--colorHighlightBg); pointer-events: none; z-index: 2; }',
    'button[data-name="' + webPanelId + '"] > img { display:none; }',
    'button[data-name="' + webPanelId + '"]:before { width: 16px; height: 16px; content: ""; background-color: var(--colorFg); -webkit-mask-box-image: url(' + JSON.stringify(icons.dataURLs.playlistMusic) + '); }',
    '.color-behind-tabs-off .toolbar-mainbar button[data-name="' + webPanelId + '"]:before { background-color: var(--colorAccentFg); }',
    '.button-toolbar:active button[data-name="' + webPanelId + '"]:before { transform: scale(0.9); }',
  ] : [
    '.button-toolbar:has(button[data-name="' + webPanelId + '"]) { display:none !important; }',
    '.draggable-button:has(button[data-name="' + webPanelId + '"]) { display:none !important; }',
  ];

  gnoh.addStyle(style, nameAttribute);

  function updateIconAndTitle() {
    const webviewButtons = Array.from(document.querySelectorAll('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]'));

    const webPanelStack = gnoh.getReactProps('.panel-group .webpanel-stack')?.children?.filter(webPanel => webPanel) ?? [];
    const webPanelIndex = webPanelStack.findIndex(webPanel => webPanel.key === webPanelId) + 1;
    const panel = document.querySelector('.panel-group .webpanel-stack .panel.webpanel:nth-child(' + webPanelIndex + ')');

    if (panel && webviewButtons.length) {
      createPanelCustom(panel, webviewButtons[0]);
    }

    webviewButtons.forEach((wvb) => {
      if (!chrome.extension.inIncognitoContext) {
        if (wvb.dataset.globalMediaControls) {
          return;
        }

        wvb.dataset.globalMediaControls = true;

        const buttonBadge = gnoh.createElement('span', {
          class: 'button-badge',
          style: {
            display: 'none',
          },
        });

        buttonBadges.push(buttonBadge);

        wvb.append(buttonBadge);
      }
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

        vivaldi.prefs.set({
          path: 'vivaldi.panels.web.elements',
          value: elements.value,
        });
      }

      Promise.all(
        [
          'vivaldi.toolbars.panel',
          'vivaldi.toolbars.navigation',
          'vivaldi.toolbars.status',
          'vivaldi.toolbars.mail',
          'vivaldi.toolbars.mail_message',
          'vivaldi.toolbars.mail_composer',
        ].map((path) => vivaldi.prefs.get(path))
      ).then((toolbars) => {
        const hasGlobalMediaControl = toolbars.some((toolbar) => toolbar.value?.some((p) => p === webPanelId));

        if (!hasGlobalMediaControl) {
          const panels = toolbars[0];

          const panelIndex = panels.value.findIndex(panel => panel.startsWith('WEBPANEL_'));
          panels.value.splice(panelIndex, 0, webPanelId);

          vivaldi.prefs.set({
            path: 'vivaldi.toolbars.panel',
            value: panels.value,
          });
        }
      });
    });
  }

  vivaldi.windowPrivate.onActivated.addListener((windowId, active) => {
    if (active) {
      chrome.tabs.query({ active: true, windowId: windowId }, (tabs) => {
        const tab = tabs[0];
        if (tab) {
          activeItem(tab.id);
        }
      });
    }
  });

  // Función auxiliar para determinar inyección segura
  function isInjectable(url) {
    if (!url) return false;
    return !url.startsWith('chrome://') && !url.startsWith('vivaldi://') && !url.startsWith('devtools://');
  }

  if (!chrome.extension.inIncognitoContext) {
    chrome.tabs.onActivated.addListener((activeInfo) => {
      activeItem(activeInfo.tabId);
      // --- INSERCIONES DE MEJORA ---
      if (autoPauseEnabled) {
        for (const key in tabs) {
          if (key !== String(activeInfo.tabId) && !tabs[key].paused) {
            tabs[key].buttonControl.click();
          }
        }
      }
      // -----------------------------
    });

    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'loading') {
        deleteItem(tabId);
      }
    });

    chrome.tabs.onReplaced.addListener((addedTabId, removedTabId) => {
      replaceItem(addedTabId, removedTabId);
    });

    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
      deleteItem(tabId);
    });

    chrome.windows.getAll({ windowTypes: ['normal'] }, (windows) => {
      const windowNotIncognitos = windows.filter((w) => !w.incognito);
      if (windowNotIncognitos.length < 2) {
        chrome.storage.local.remove('GLOBAL_MEDIA_CONTROLS');
      } else {
        syncData('GLOBAL_MEDIA_CONTROLS');
      }
    });

    chrome.runtime.onMessage.addListener(async (info, sender, sendResponse) => {
      if (info.type === messageType && (!sender.tab || (sender.tab && !sender.tab.incognito))) {
        switch (info.action) {
          case 'open-webpanel':
            if (info.windowId === vivaldiWindowId) {
              simulateWebviewButtonClick({ webPanelId: info.webPanelId, openOnly: true });
            }
            break;
          default:
            info.frameId = sender.frameId;
            await updateItem(sender.tab, info);
            // Evitamos guardar elementos DOM para prevenir errores de clonado de datos internamente.
            const serializableTabs = {};
            for (const key in tabs) {
              const t = tabs[key];
              serializableTabs[key] = { 
                tabId: t.tabId, windowId: t.windowId, frameId: t.frameId, title: t.title, 
                artist: t.artist, url: t.url, image: t.image, paused: t.paused, 
                pictureInPicture: t.pictureInPicture, audio: t.audio, volume: t.volume, 
                muted: t.muted, duration: t.duration, currentTime: t.currentTime 
              };
            }
            chrome.storage.local.set({ GLOBAL_MEDIA_CONTROLS: serializableTabs });
            break;
        }
      }
    });

    gnoh.timeOut(() => {
      chrome.tabs.query({ windowId: window.vivaldiWindowId, windowType: 'normal' }, (tabsQuery) => {
        tabsQuery.forEach((tab) => {
          if (!tab.incognito && isInjectable(tab.url)) {
            try {
              chrome.scripting.executeScript({
                target: { tabId: tab.id, allFrames: true },
                func: injectMain, world: 'MAIN', args: [messageType, nameAttribute],
              }).catch(() => {});
              chrome.scripting.executeScript({
                target: { tabId: tab.id, allFrames: true },
                func: inject, args: [messageType],
              }).catch(() => {});
            } catch(e) {}
          }
        });
      });

      chrome.webNavigation.onCommitted.addListener((details) => {
        if (isInjectable(details.url)) {
          try {
            chrome.scripting.executeScript({
              target: { tabId: details.tabId, frameIds: [details.frameId] },
              func: injectMain, world: 'MAIN', args: [messageType, nameAttribute],
            }).catch(() => {});
            chrome.scripting.executeScript({
              target: { tabId: details.tabId, frameIds: [details.frameId] },
              func: inject, args: [messageType],
            }).catch(() => {});
          } catch(e) {}
        }
      });
    }, () => window.vivaldiWindowId != null);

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
      chrome.tabs.query({ windowType: 'normal' }, (tabsQuery) => {
        tabsQuery.forEach((tab) => {
          if (isInjectable(tab.url)) {
            try {
              chrome.scripting.executeScript({
                target: { tabId: tab.id, allFrames: true },
                func: injectToggleLucidModeVideo, args: [lucidModeVideo],
              }).catch(() => {});
            } catch(e) {}
          }
        });
      });
    }

    // --- MODIFICADO PARA MEJORA ---
    chrome.storage.local.get({
      LUCID_MODE_VIDEO: false,
      AUTO_PAUSE: false,
      COMPACT_MODE: false,
      VOLUME_MEMORY: {}
    }, (result) => {
      lucidModeVideo = result.LUCID_MODE_VIDEO;
      autoPauseEnabled = result.AUTO_PAUSE;
      compactMode = result.COMPACT_MODE;
      volumeMemory = result.VOLUME_MEMORY;

      if (compactMode) panelContent.classList.add('compact');

      toggleLucidModeVideo();

      chrome.webNavigation.onCommitted.addListener((details) => {
        if (isInjectable(details.url)) {
          try {
            chrome.scripting.executeScript({
              target: { tabId: details.tabId, frameIds: [details.frameId] },
              func: injectToggleLucidModeVideo, args: [lucidModeVideo],
            }).catch(() => {});
          } catch(e) {}
        }
      });
    });

    chrome.storage.local.onChanged.addListener((changes, namespace) => {
      if (changes.LUCID_MODE_VIDEO) {
        lucidModeVideo = changes.LUCID_MODE_VIDEO.newValue;
        toggleLucidModeVideo();
      }
      if (changes.AUTO_PAUSE) {
        autoPauseEnabled = changes.AUTO_PAUSE.newValue;
      }
      if (changes.COMPACT_MODE) {
        compactMode = changes.COMPACT_MODE.newValue;
        if (compactMode) panelContent.classList.add('compact');
        else panelContent.classList.remove('compact');
      }
      if (changes.VOLUME_MEMORY) {
        volumeMemory = changes.VOLUME_MEMORY.newValue;
      }
    });
    // -----------------------------
  }

  gnoh.timeOut(() => {
    const webviewButtons = Array.from(document.querySelectorAll('.toolbar > .button-toolbar > .ToolbarButton-Button[data-name*="' + webPanelId + '"]'));
    if (webviewButtons.length) {
      updateIconAndTitle();
    } else {
      createWebPanel();
    }
  }, '#browser');

  gnoh.observeDOM(document, () => {
    updateIconAndTitle();
  });
})();
// Monochrome icons
// version 2026.2.1
// https://forum.vivaldi.net/post/791344
// Makes web panel thumbnails monochrome depending on theme colors.

(async function monochrome_icons() {
  "use strict";

  function theme(css) {
    const color = document.getElementById("main");
    color.style =
      "color: color-mix(in oklch, var(--colorBg) 80%, var(--colorHighlightBg));";
    const oklch = getComputedStyle(color).getPropertyValue("color");
    color.removeAttribute("style");
    // get hue from oklch, rotate to counteract sepia filter
    const hue = (Number(oklch.match(/-?\d+(\.\d+)?/g)[2]) - 50).toFixed(2);
    let filter;
    if (!isNaN(hue)) {
      console.info(`monochrome-icons hue-change: ${hue}°`);
      filter = `sepia(1) hue-rotate(${hue}deg)`;
    } else {
      console.info("monochrome-icons grayscale mode");
      filter = "grayscale(1)";
    }
    css.innerHTML = `
      .button-toolbar-webpanel img {
        filter: brightness(0.77) ${filter};
      }
      #browser.isblurred.dim-blurred .button-toolbar-webpanel img {
        filter: brightness(0.77) ${filter} opacity(0.65) !important;
      }
    `;
  }

  const add_style = (id) => {
    const style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.id = id;
    document.head.appendChild(style);
    return document.getElementById(id);
  };

  const wait = () => {
    return new Promise((resolve) => {
      const check = document.getElementById("browser");
      if (check) return resolve(check);
      else {
        const startup = new MutationObserver(() => {
          const el = document.getElementById("browser");
          if (el) {
            startup.disconnect();
            resolve(el);
          }
        });
        startup.observe(document.body, { childList: true, subtree: true });
      }
    });
  };

  const lazy = (el, observer) => {
    observer.observe(el, { attributes: true, attributeFilter: ["style"] });
  };

  await wait().then((browser) => {
    const css = add_style("vm-mi-style");
    theme(css);
    const lazy_obs = new MutationObserver(() => {
      lazy_obs.disconnect();
      setTimeout(() => {
        theme(css);
        lazy(browser, lazy_obs);
      }, 300);
    });
    lazy(browser, lazy_obs);
  });
})();

// =========================================================================
// Mod: Enfoque Principal en la Pantalla de Inicio (Start Page Focus)
// =========================================================================

(() => {
  'use strict';

  // 1. Estilos CSS adaptados al tema nativo de Vivaldi
  const css = `
    .custom-focus-widget {
      display: flex;
      justify-content: center;
      align-items: center;
      width: 100%;
      margin: 30px 0 10px 0;
      z-index: 10;
    }
    .focus-inner {
      text-align: center;
      background: var(--colorBgAlphaBlur);
      backdrop-filter: blur(10px);
      padding: 20px 40px;
      border-radius: var(--radius);
      box-shadow: 0 4px 15px rgba(0,0,0,0.1);
      color: var(--colorFg);
      border: 1px solid var(--colorBorder);
      transition: all 0.3s ease;
      min-width: 400px;
    }
    .focus-inner h2 {
      font-size: 18px;
      font-weight: 300;
      margin: 0 0 15px 0;
      opacity: 0.8;
    }
    .focus-inner input {
      background: transparent;
      border: none;
      border-bottom: 2px solid var(--colorHighlightBgAlpha);
      color: var(--colorFg);
      font-size: 24px;
      font-weight: bold;
      text-align: center;
      width: 100%;
      max-width: 500px;
      padding: 5px;
      outline: none;
      transition: border-bottom 0.2s;
    }
    .focus-inner input:focus {
      border-bottom: 2px solid var(--colorHighlightBg);
    }
    .focus-inner input::placeholder {
      color: var(--colorFgAlpha);
      font-weight: 300;
      font-size: 18px;
    }
    .focus-task-display {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .focus-task-display p {
      font-size: 28px;
      font-weight: bold;
      margin: 0;
      color: var(--colorHighlightBg);
    }
    .focus-task-display button {
      background: transparent;
      color: var(--colorFgAlpha);
      border: 1px solid var(--colorFgAlpha);
      padding: 6px 16px;
      border-radius: 20px;
      cursor: pointer;
      font-weight: bold;
      font-size: 12px;
      margin-top: 10px;
      opacity: 0;
      transition: all 0.2s;
    }
    .custom-focus-widget:hover .focus-task-display button {
      opacity: 1;
    }
    .focus-task-display button:hover {
      background: var(--colorHighlightBg);
      color: var(--colorHighlightFg);
      border-color: var(--colorHighlightBg);
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

  // 2. Lógica para renderizar la tarjeta
  function renderWidget(container, task) {
    container.innerHTML = '';
    const inner = document.createElement('div');
    inner.className = 'focus-inner';

    if (task) {
      // Estado 2: Hay una tarea guardada
      inner.innerHTML = `
        <div class="focus-task-display">
          <h2>Tu único objetivo hoy es:</h2>
          <p>${task}</p>
          <button id="btn-complete-focus">✓ Lo logré (Borrar)</button>
        </div>
      `;
      inner.querySelector('#btn-complete-focus').addEventListener('click', () => {
        chrome.storage.local.remove('MAIN_FOCUS_TASK');
        renderWidget(container, null);
      });
    } else {
      // Estado 1: No hay tarea, preguntar
      inner.innerHTML = `
        <div class="focus-task-input">
          <h2>¿Qué tienes que hacer hoy?</h2>
          <input type="text" id="input-focus" placeholder="Escribe una sola tarea..." autocomplete="off"/>
        </div>
      `;
      const input = inner.querySelector('#input-focus');
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && input.value.trim() !== '') {
          const newTask = input.value.trim();
          chrome.storage.local.set({ MAIN_FOCUS_TASK: newTask });
          renderWidget(container, newTask);
        }
      });
    }
    container.appendChild(inner);
  }

  // 3. Inyectar en la Pantalla de Inicio (Start Page)
  function injectIntoStartPage(startPageNode) {
    // Evitar duplicados
    if (startPageNode.querySelector('.custom-focus-widget')) return;

    const widgetContainer = document.createElement('div');
    widgetContainer.className = 'custom-focus-widget';

    // Leer si ya teníamos una tarea guardada
    chrome.storage.local.get(['MAIN_FOCUS_TASK'], (result) => {
      renderWidget(widgetContainer, result.MAIN_FOCUS_TASK);
    });

    // Colocarlo arriba de los marcadores (Speed Dial)
    const dialContainer = startPageNode.querySelector('.startpage-content');
    if (dialContainer) {
      dialContainer.prepend(widgetContainer);
    } else {
      startPageNode.prepend(widgetContainer);
    }
  }

  // 4. Observador: Vivaldi crea y destruye la pantalla de inicio dinámicamente
  const observer = new MutationObserver((mutations) => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === 1) { // Si es un elemento HTML
          if (node.classList && node.classList.contains('startpage')) {
            injectIntoStartPage(node);
          } else {
            const startPages = node.querySelectorAll('.startpage');
            startPages.forEach(injectIntoStartPage);
          }
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Revisión inicial por si la página ya estaba cargada
  document.querySelectorAll('.startpage').forEach(injectIntoStartPage);

})();

// =========================================================================
// Mod: Duolingo Streak Widget en Pantalla de Inicio (Sin prompt nativo)
// =========================================================================

(() => {
  'use strict';

  // 1. Estilos CSS (Cristal esmerilado y transiciones de input)
  const css = `
    .custom-duo-wrapper {
      position: absolute;
      top: 20px;
      right: 30px;
      z-index: 100;
    }
    .custom-duo-widget, .duo-input-container {
      background: var(--colorBgAlphaBlur);
      backdrop-filter: blur(10px);
      border: 1px solid var(--colorBorder);
      padding: 8px 16px;
      border-radius: 20px;
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--colorFg);
      font-weight: bold;
      font-size: 14px;
      box-shadow: 0 4px 10px rgba(0,0,0,0.1);
    }
    .custom-duo-widget {
      cursor: pointer;
      transition: transform 0.2s ease, background 0.2s ease;
      user-select: none;
    }
    .custom-duo-widget:hover {
      transform: scale(1.05);
      background: var(--colorHighlightBgAlpha);
    }
    .duo-fire {
      font-size: 18px;
    }
    .duo-fire.active {
      text-shadow: 0 0 10px rgba(255, 150, 0, 0.8);
    }
    .duo-fire.inactive {
      filter: grayscale(100%);
      opacity: 0.5;
    }
    .duo-input-container input {
      background: transparent;
      border: none;
      color: var(--colorFg);
      outline: none;
      font-size: 14px;
      width: 180px;
      font-weight: normal;
    }
    .duo-input-container input::placeholder {
      color: var(--colorFgAlpha);
    }
    .duo-input-container button {
      background: var(--colorHighlightBg);
      color: var(--colorHighlightFg);
      border: none;
      border-radius: 12px;
      padding: 4px 10px;
      cursor: pointer;
      font-weight: bold;
      transition: opacity 0.2s;
    }
    .duo-input-container button:hover {
      opacity: 0.8;
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

  // 2. Fetch API Duolingo
  async function fetchDuolingo(username) {
    const url = `https://www.duolingo.com/2017-06-30/users?username=${username}&fields=streak,streakData%7BcurrentStreak,previousStreak%7D%7D`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('CORS fail');
      const data = await res.json();
      return calculateStreak(data);
    } catch (e) {
      const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
      const res = await fetch(proxyUrl);
      if (!res.ok) throw new Error('API caída');
      const data = await res.json();
      return calculateStreak(data);
    }
  }

  function calculateStreak(data) {
    if (!data.users || data.users.length === 0) throw new Error('No user');
    const userData = data.users[0];
    return Math.max(
      userData?.streak || 0,
      userData?.streakData?.currentStreak?.length || 0,
      userData?.streakData?.previousStreak?.length || 0
    );
  }

  // 3. Crear UI y manejar estados
  function renderDuoWidget(container) {
    if (container.querySelector('.custom-duo-wrapper')) return;

    // Crear el contenedor principal
    const wrapper = document.createElement('div');
    wrapper.className = 'custom-duo-wrapper';
    
    // Inyectar HTML del widget y del input
    wrapper.innerHTML = `
      <div class="custom-duo-widget">
        <span class="duo-fire inactive">⏳</span> Cargando...
      </div>
      <div class="duo-input-container" style="display: none;">
        <input type="text" id="duo-input" placeholder="Tu usuario (ej: Juan123)" autocomplete="off"/>
        <button id="duo-btn">Guardar</button>
      </div>
    `;
    container.appendChild(wrapper);

    const widget = wrapper.querySelector('.custom-duo-widget');
    const inputContainer = wrapper.querySelector('.duo-input-container');
    const input = wrapper.querySelector('#duo-input');
    const saveBtn = wrapper.querySelector('#duo-btn');

    // Cambiar entre modo visualización e input
    function showInput() {
      widget.style.display = 'none';
      inputContainer.style.display = 'flex';
      input.focus();
    }
    
    function hideInput() {
      widget.style.display = 'flex';
      inputContainer.style.display = 'none';
    }

    widget.addEventListener('click', showInput);

    function saveUser() {
      const newUser = input.value.trim();
      if (newUser !== '') {
        chrome.storage.local.set({ DUOLINGO_USERNAME: newUser, DUOLINGO_CACHE: null });
        hideInput();
        updateWidget(widget, newUser);
      } else {
        hideInput(); // Si le da enter vacío, solo esconde el input
      }
    }

    saveBtn.addEventListener('click', saveUser);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') saveUser();
      if (e.key === 'Escape') hideInput(); // Para cancelar presionando Escape
    });

    // Cargar datos
    chrome.storage.local.get(['DUOLINGO_USERNAME', 'DUOLINGO_CACHE'], (result) => {
      if (!result.DUOLINGO_USERNAME) {
        widget.innerHTML = '<span class="duo-fire inactive">🦉</span> Configurar Duolingo';
      } else {
        const now = Date.now();
        if (result.DUOLINGO_CACHE && (now - result.DUOLINGO_CACHE.time < 3600000)) {
           widget.innerHTML = `<span class="duo-fire active">🔥</span> ${result.DUOLINGO_CACHE.streak} Días`;
        } else {
           updateWidget(widget, result.DUOLINGO_USERNAME);
        }
      }
    });
  }

  async function updateWidget(widget, username) {
    widget.innerHTML = '<span class="duo-fire inactive">🔥</span> Sincronizando...';
    try {
      const streak = await fetchDuolingo(username);
      chrome.storage.local.set({ DUOLINGO_CACHE: { streak: streak, time: Date.now() } });
      widget.innerHTML = `<span class="duo-fire active">🔥</span> ${streak} Días`;
    } catch(err) {
      widget.innerHTML = '<span class="duo-fire inactive">❌</span> Error (Click para cambiar)';
    }
  }

  // 4. Inyectar en Vivaldi
  function injectDuolingo(startPageNode) {
    renderDuoWidget(startPageNode);
  }

  const observer = new MutationObserver((mutations) => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('startpage')) {
            injectDuolingo(node);
          } else {
            const startPages = node.querySelectorAll('.startpage');
            startPages.forEach(injectDuolingo);
          }
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });
  document.querySelectorAll('.startpage').forEach(injectDuolingo);

})();

// =========================================================================
// Mod: Frases Motivacionales Amables (Especial Ansiedad/TDAH/Depresión)
// =========================================================================

(() => {
  'use strict';

  // 1. Lista de frases curadas (puedes añadir o cambiar las tuyas aquí)
  const quotes = [
    "Cualquier cosa que valga la pena hacer, vale la pena hacerla mal.",
    "Un paso minúsculo sigue siendo un paso hacia adelante.",
    "El descanso no es un premio que debas ganarte, es una necesidad biológica.",
    "Está bien si lo único que hiciste hoy fue sobrevivir.",
    "No eres perezoso, estás lidiando con mucho. Sé amable contigo.",
    "Hacerlo a medias es infinitamente mejor que no hacerlo.",
    "La motivación sigue a la acción, no al revés. Empieza con algo de 2 minutos.",
    "Respira. Estás exactamente donde necesitas estar.",
    "Progreso, no perfección.",
    "No te castigues por lo que no hiciste. Celebra lo que sí lograste.",
    "Tu valor no se mide por tu productividad hoy.",
    "No tienes que ver toda la escalera, solo da el primer paso.",
    "Está permitido pedir ayuda. Está permitido descansar.",
    "El perfeccionismo es el enemigo de lo bueno.",
    "Trátate hoy con la misma paciencia que le tendrías a un buen amigo."
  ];

  // 2. Estilos CSS
  const css = `
    .custom-quote-widget {
      position: absolute;
      bottom: 30px;
      left: 50%;
      transform: translateX(-50%);
      width: 80%;
      text-align: center;
      color: var(--colorFg);
      font-size: 16px;
      font-style: italic;
      font-weight: 300;
      opacity: 0.6;
      pointer-events: none; /* Para que no estorbe si haces clic cerca */
      z-index: 10;
      text-shadow: 0 1px 4px var(--colorBgDark);
      animation: fadeInQuote 1s ease-in-out;
    }
    @keyframes fadeInQuote {
      from { opacity: 0; transform: translate(-50%, 10px); }
      to { opacity: 0.6; transform: translate(-50%, 0); }
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

  // 3. Crear el widget
  function renderQuoteWidget(container) {
    if (container.querySelector('.custom-quote-widget')) return; // Evitar duplicados

    // Seleccionar frase aleatoria
    const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];

    const quoteDiv = document.createElement('div');
    quoteDiv.className = 'custom-quote-widget';
    quoteDiv.innerHTML = `"${randomQuote}"`;

    container.appendChild(quoteDiv);
  }

  // 4. Inyectar en Vivaldi
  function injectQuote(startPageNode) {
    renderQuoteWidget(startPageNode);
  }

  const observer = new MutationObserver((mutations) => {
    mutations.forEach(mutation => {
      mutation.addedNodes.forEach(node => {
        if (node.nodeType === 1) {
          if (node.classList && node.classList.contains('startpage')) {
            injectQuote(node);
          } else {
            const startPages = node.querySelectorAll('.startpage');
            startPages.forEach(injectQuote);
          }
        }
      });
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Revisión inicial por si la página ya cargó
  document.querySelectorAll('.startpage').forEach(injectQuote);

})();

// =========================================================================
// Mod 2: Pestañas Laterales Profesionales (Accesibilidad y UX Limpia)
// =========================================================================

(() => {
  'use strict';

  const css = `
    /* Título siempre legible */
    .tab-strip .tab .title {
      color: var(--colorFg) !important;
      font-weight: 400 !important;
    }
    .tab-strip .tab.active .title {
      font-weight: 600 !important;
    }

    /* Favicon discreto en pestañas inactivas */
    .tab-strip .tab:not(.active) .favicon {
      opacity: 0.7 !important;
    }

    /* Eliminar TODOS los bordes nativos de pestañas */
    .tab-strip .tab,
    .tab-strip .tab-wrapper,
    .tab-strip .tab-header {
      border: none !important;
      outline: none !important;
      box-shadow: none !important;
      background: transparent !important;
    }

    /* Pestaña activa: fondo sutil */
    .tab-strip .tab.active {
      background: var(--colorBgIntense) !important;
      border-radius: 6px !important;
    }

    /* Hover */
    .tab-strip .tab:not(.active):hover {
      background: var(--colorBgAlpha) !important;
      border-radius: 6px !important;
    }

    /* Ocultar indicadores nativos de color de grupo */
    .tab-group-indicator,
    .tab-color-indicator,
    .tab-indicator {
      display: none !important;
    }

    /* Único borde de grupo: línea izquierda gris discreta */
    /* Único borde de grupo: línea izquierda gris visible */
    .tab-strip .tab-position.colored .tab,
    .tab-strip .tab-position.color1 .tab,
    .tab-strip .tab-position.color2 .tab,
    .tab-strip .tab-position.color3 .tab,
    .tab-strip .tab-position.color4 .tab,
    .tab-strip .tab-position.color5 .tab,
    .tab-strip .tab-position.color6 .tab,
    .tab-strip .tab-position.color7 .tab,
    .tab-strip .tab-position.color8 .tab,
    .tab-strip .tab-position.color9 .tab {
      border-left: 3px solid rgba(160,160,160,0.6) !important;
      border-radius: 2px 6px 6px 2px !important;
      padding-left: 3px !important;
    }

    /* Pestaña activa dentro del grupo: borde un poco más brillante */
    .tab-strip .tab-position.colored .tab.active,
    .tab-strip .tab-position.color1 .tab.active,
    .tab-strip .tab-position.color2 .tab.active,
    .tab-strip .tab-position.color3 .tab.active,
    .tab-strip .tab-position.color4 .tab.active,
    .tab-strip .tab-position.color5 .tab.active,
    .tab-strip .tab-position.color6 .tab.active,
    .tab-strip .tab-position.color7 .tab.active,
    .tab-strip .tab-position.color8 .tab.active,
    .tab-strip .tab-position.color9 .tab.active {
      border-left: 3px solid rgba(160,160,160,0.9) !important;
    }

    /* Neutralizar el stroke de color del SVG indicador de grupo */
    .tab-strip .tab-position.colored svg rect,
    .tab-strip .tab-position.color1 svg rect,
    .tab-strip .tab-position.color2 svg rect,
    .tab-strip .tab-position.color3 svg rect,
    .tab-strip .tab-position.color4 svg rect,
    .tab-strip .tab-position.color5 svg rect,
    .tab-strip .tab-position.color6 svg rect,
    .tab-strip .tab-position.color7 svg rect,
    .tab-strip .tab-position.color8 svg rect,
    .tab-strip .tab-position.color9 svg rect {
      stroke: rgba(160,160,160,0.4) !important;
      fill: none !important;
    }
      
    /* Badge de número: gris neutro */
    .tab-strip .tab-position .stack-counter {
      background: rgba(160,160,160,0.35) !important;
      color: var(--colorFg) !important;
      opacity: 1 !important;
    }

    /* Botón cerrar: oculto hasta hover */
    .tab-strip .tab .close {
      opacity: 0 !important;
      transition: opacity 0.15s ease-in-out !important;
    }
    .tab-strip .tab:hover .close,
    .tab-strip .tab.active .close {
      opacity: 1 !important;
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

})();

// =========================================================================
// Mod: Menú Flotante para Grupos (Dos Niveles) - Accesibilidad Máxima
// =========================================================================

(() => {
  'use strict';

  const css = `
    :root {
      --mod-menu-width: 260px; /* Ancho de ambos paneles */
      
      /* ===================================================================
         CONFIGURACIÓN DE DISTANCIA (PANEL INACTIVO - PREVIEW)
         =================================================================== */
      /* Si usas las pestañas a la DERECHA (Aumenta el número ej: 65px, 75px) */
      --acercar-inactivo-derecha: 65px; 
      
      /* Si usas las pestañas a la IZQUIERDA (Hazlo más negativo ej: -65px, -75px) */
      --acercar-inactivo-izquierda: -65px; 
    }

    /* =====================================================================
       1. CONTENEDORES PRINCIPALES (FONDO SÓLIDO Y SOMBRA)
       ===================================================================== */
       
    #tabs-subcontainer,
    div.tooltip .tab-group {
      background-color: var(--colorBg) !important;
      border: 1px solid var(--colorBorder) !important;
      border-radius: 8px !important;
      box-shadow: 0 8px 30px rgba(0,0,0,0.6) !important;
      width: var(--mod-menu-width) !important;
      padding: 6px !important;
      box-sizing: border-box !important;
      display: flex !important;
      flex-direction: column !important;
      z-index: 99999 !important;
    }

    div.tooltip {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      width: var(--mod-menu-width) !important;
      min-width: var(--mod-menu-width) !important;
      max-width: var(--mod-menu-width) !important;
    }
    
    div.tooltip .tooltip-wrap {
      background: transparent !important;
      box-shadow: none !important;
      border: none !important;
    }

    /* MATAMOS EL HUECO FANTASMA DEL PREVIEW */
    #browser.tabs-right div.tooltip { margin-left: var(--acercar-inactivo-derecha) !important; }
    #browser.tabs-left div.tooltip { margin-left: var(--acercar-inactivo-izquierda) !important; }

    /* =====================================================================
       2. DISEÑO DE LAS PESTAÑAS (IGUALAR ACTIVO Y PREVIEW)
       ===================================================================== */
       
    #tabs-subcontainer .tab,
    div.tooltip .tooltip-item {
      height: 32px !important;
      min-height: 32px !important;
      padding: 0 4px 0 8px !important; /* Menos padding derecho para hacer hueco a la X */
      margin: 1px 0 !important;
      background-color: transparent !important;
      border: none !important;
      border-radius: 4px !important;
      display: flex !important;
      align-items: center !important;
      justify-content: flex-start !important;
      cursor: pointer !important;
      width: 100% !important;
      box-sizing: border-box !important;
      transition: background-color 0.1s !important;
    }

    /* Limpieza extrema para la pestaña activa */
    #tabs-subcontainer .tab-wrapper,
    #tabs-subcontainer .tab,
    #tabs-subcontainer .tab-header {
      background: transparent !important;
      border: none !important;
      box-shadow: none !important;
      clip-path: none !important; 
    }

    #tabs-subcontainer .tab::before,
    #tabs-subcontainer .tab::after,
    #tabs-subcontainer .tab .tab-indicator,
    #tabs-subcontainer .tab .tab-selection-outline {
      display: none !important;
    }

    /* Colores al pasar el ratón (Hover) y Selección (Fondo completo) */
    #tabs-subcontainer .tab:hover,
    div.tooltip .tooltip-item:hover {
      background-color: var(--colorBgDark, var(--colorBgAlphaHeavier)) !important;
    }

    #tabs-subcontainer .tab.active,
    div.tooltip .tooltip-item.last-active,
    div.tooltip .tooltip-item.is-active {
      background-color: var(--colorHighlightBgAlpha, var(--colorBgAlphaHeavier)) !important;
    }

    /* =====================================================================
       3. TEXTOS E ICONOS (ALINEACIÓN PERFECTA)
       ===================================================================== */
       
    #tabs-subcontainer .tab-header,
    div.tooltip .thumbnail-caption {
      display: flex !important;
      flex-direction: row !important;
      flex: 1 !important;
      align-items: center !important;
      justify-content: flex-start !important;
      padding: 0 !important;
      margin: 0 !important;
      width: 100% !important;
    }

    #tabs-subcontainer .favicon,
    div.tooltip .thumbnail-buttons .favicon {
      margin: 0 8px 0 0 !important;
      width: 16px !important;
      height: 16px !important;
      flex-shrink: 0 !important;
      filter: none !important;
    }

    #tabs-subcontainer .title,
    div.tooltip .thumbnail-text .title {
      display: block !important;
      color: var(--colorFg) !important;
      font-size: 13px !important;
      font-weight: 500 !important;
      margin: 0 !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      flex: 1 !important;
      text-align: left !important;
    }

    /* =====================================================================
       4. ELIMINAR BASURA NATIVA (BOTONES, CANDADOS, ETC)
       ===================================================================== */
       
    /* Panel inactivo (Quitamos el .close de esta lista para poder usarlo) */
    div.tooltip .thumbnail-image,
    div.tooltip .info.size,
    div.tooltip .thumbnail-text .url,
    div.tooltip .tooltip-item-background {
      display: none !important;
    }

    /* Panel activo (Quitamos el .close de esta lista para poder usarlo) */
    #tabs-subcontainer .audioicon,
    #tabs-subcontainer .button-toolbar,
    #tabs-subcontainer .toolbar-tabbar,
    #tabs-subcontainer .sync-and-trash-container,
    #tabs-subcontainer .tabbar-workspace-button,
    #tabs-subcontainer .newtab {
      display: none !important;
    }

    /* =====================================================================
       5. FIX DE POSICIONAMIENTO DEL GRUPO ACTIVO
       ===================================================================== */
       
    #tabs-subcontainer {
      position: fixed !important;
      height: max-content !important;
      max-height: 85vh !important;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity 0.15s ease, visibility 0.15s !important;
    }

    #tabs-subcontainer.visible-popup {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
    }

    #tabs-subcontainer .tab-strip {
      display: flex !important;
      flex-direction: column !important;
      padding: 0 !important;
      width: 100% !important;
      height: max-content !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
    }

    #tabs-subcontainer .tab-position {
      position: relative !important;
      transform: none !important;
      top: auto !important;
      left: auto !important;
      width: 100% !important;
      height: 32px !important;
      margin: 1px 0 !important;
    }

    body.showing-active-sub div.tooltip { display: none !important; }
    #tabs-container { flex: 1 1 100% !important; max-width: 100% !important; }

    /* =====================================================================
       6. BOTÓN DE CERRAR ("X") EN PESTAÑAS (ACTIVO E INACTIVO)
       ===================================================================== */
       
    /* Mostrar y resetear el botón nativo de Vivaldi */
    #tabs-subcontainer .close,
    div.tooltip .tooltip-item .close {
      display: flex !important;
      position: relative !important;
      top: auto !important;
      right: auto !important;
      left: auto !important;
      bottom: auto !important;
      width: 24px !important;
      height: 24px !important;
      border-radius: 4px !important;
      background: transparent !important;
      margin: 0 0 0 auto !important; /* Empujarlo obligatoriamente a la derecha */
      padding: 0 !important;
      opacity: 0; /* Oculto por defecto para un look limpio */
      transition: opacity 0.15s, background-color 0.15s !important;
      z-index: 10 !important;
      align-items: center !important;
      justify-content: center !important;
      flex-shrink: 0 !important;
      color: var(--colorFg) !important;
    }

    /* Aparece (semitransparente) al pasar el ratón sobre la pestaña */
    #tabs-subcontainer .tab:hover .close,
    div.tooltip .tooltip-item:hover .close {
      opacity: 0.6;
    }

    /* Se marca por completo al pasar el ratón justo sobre la X */
    #tabs-subcontainer .close:hover,
    div.tooltip .tooltip-item .close:hover {
      opacity: 1 !important;
      background-color: var(--colorBgAlphaHeavier) !important;
    }

    /* Tamaño de la X vectorial */
    #tabs-subcontainer .close svg,
    div.tooltip .tooltip-item .close svg {
      width: 14px !important;
      height: 14px !important;
      fill: currentColor !important;
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

  // =====================================================================
  // LÓGICA JAVASCRIPT (Control de visualización)
  // =====================================================================
  
  let hideTimeout;

  function initActiveGroupHover() {
    const browser = document.getElementById('browser');
    if (!browser) return;

    browser.addEventListener('mousemove', (e) => {
      const sub = document.getElementById('tabs-subcontainer');
      if (!sub) return;

      const hoveredTab = e.target.closest('.tab-position');
      const isHoveringSubMenu = e.target.closest('#tabs-subcontainer') !== null;
      const isActiveGroup = hoveredTab && hoveredTab.classList.contains('is-substack') && hoveredTab.querySelector('.tab-wrapper.active');

      if (isActiveGroup) {
        clearTimeout(hideTimeout);
        const rect = hoveredTab.getBoundingClientRect();
        const isRightSide = browser.classList.contains('tabs-right');

        /* DISTANCIA DEL PANEL ACTIVO */
        const distanciaActivo = 5; 

        sub.style.top = rect.top + 'px';

        if (isRightSide) {
          sub.style.left = 'auto';
          sub.style.right = (window.innerWidth - rect.left + distanciaActivo) + 'px';
        } else {
          sub.style.left = (rect.right + distanciaActivo) + 'px';
          sub.style.right = 'auto';
        }

        sub.classList.add('visible-popup');
        document.body.classList.add('showing-active-sub');
        
      } else if (isHoveringSubMenu) {
        clearTimeout(hideTimeout);
      } else if (hoveredTab && !isActiveGroup) {
        clearTimeout(hideTimeout);
        sub.classList.remove('visible-popup');
        document.body.classList.remove('showing-active-sub');
      } else {
        clearTimeout(hideTimeout);
        hideTimeout = setTimeout(() => {
          sub.classList.remove('visible-popup');
          document.body.classList.remove('showing-active-sub');
        }, 150);
      }
    });
  }

  const waitForApp = setInterval(() => {
    if (document.getElementById('browser')) {
      clearInterval(waitForApp);
      initActiveGroupHover();
    }
  }, 500);

})();
// =========================================================================
// Mod: Barra de URL a Botón de Búsqueda
// Fix: Dropdown no tapa el texto al escribir
// =========================================================================

(() => {
  'use strict';

  const css = `
    /* =====================================================================
       1. ENCOGER LA BARRA Y PREPARARLA PARA EL ICONO
       ===================================================================== */

    .toolbar-mainbar .UrlBar-AddressField {
      max-width: 36px !important;
      min-width: 36px !important;
      flex-basis: 36px !important;
      border-radius: 100px !important;
      background-color: transparent !important;
      border: 1px solid transparent !important;
      box-shadow: none !important;

      /* FIX: overflow:hidden en estado expandido creaba un stacking context
         incorrecto y Vivaldi calculaba la posición del dropdown dentro de
         ese contexto, tapando el texto. Usamos clip-path para el colapso
         visual sin romper el stacking context del dropdown. */
      overflow: visible !important;

      position: relative !important;
      transition:
        max-width 0.3s cubic-bezier(0.25, 1, 0.5, 1),
        min-width 0.3s cubic-bezier(0.25, 1, 0.5, 1),
        flex-basis 0.3s cubic-bezier(0.25, 1, 0.5, 1),
        background-color 0.3s !important;
      margin: 0 4px !important;
      z-index: 10 !important;
      cursor: text !important;
    }

    /* =====================================================================
       2. OCULTAR ELEMENTOS INTERNOS (solo opacidad, sin overflow:hidden)
       ===================================================================== */

    .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .SiteInfoButton,
    .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .button-toolbar {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) .UrlBar-UrlFieldWrapper {
      opacity: 0 !important;
      pointer-events: none !important;
    }

    /* Recorte visual del contenido interno cuando está colapsado,
       sin afectar el stacking context del dropdown */
    .toolbar-mainbar .UrlBar-AddressField:not(:hover):not(:focus-within) {
      clip-path: inset(0 0 0 0 round 100px) !important;
    }

    /* =====================================================================
       3. INYECTAR LA LUPA PERMANENTE
       ===================================================================== */

    .toolbar-mainbar .UrlBar-AddressField::before {
      content: '';
      position: absolute !important;
      top: 0; left: 0; right: 0; bottom: 0;
      margin: auto !important;
      width: 14px !important;
      height: 14px !important;
      background-color: var(--colorFg) !important;
      -webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z"/></svg>') !important;
      -webkit-mask-size: contain !important;
      -webkit-mask-repeat: no-repeat !important;
      -webkit-mask-position: center !important;
      opacity: 1 !important;
      transition: opacity 0.15s !important;
      pointer-events: none !important;
      z-index: 2 !important;
    }

    /* =====================================================================
       4. ESTADO EXPANDIDO
       ===================================================================== */

    .toolbar-mainbar .UrlBar-AddressField:hover,
    .toolbar-mainbar .UrlBar-AddressField:focus-within {
      max-width: 380px !important;
      min-width: 380px !important;
      flex-basis: 380px !important;
      background-color: var(--colorBgDark, var(--colorBgAlphaHeavier)) !important;
      border: 1px solid var(--colorBorder) !important;
      clip-path: none !important;

      /* FIX: z-index solo sube cuando está activo, no crea stacking context
         permanente que confunda al motor del dropdown */
      z-index: 200 !important;
    }

    .toolbar-mainbar .UrlBar-AddressField:hover::before,
    .toolbar-mainbar .UrlBar-AddressField:focus-within::before {
      opacity: 0 !important;
    }

    .toolbar-mainbar .UrlBar-AddressField .UrlBar-UrlFieldWrapper,
    .toolbar-mainbar .UrlBar-AddressField .SiteInfoButton,
    .toolbar-mainbar .UrlBar-AddressField .button-toolbar {
      transition: opacity 0.2s ease 0.1s !important;
    }

    .toolbar-mainbar .UrlBar-AddressField:hover .UrlBar-UrlFieldWrapper,
    .toolbar-mainbar .UrlBar-AddressField:focus-within .UrlBar-UrlFieldWrapper,
    .toolbar-mainbar .UrlBar-AddressField:hover .SiteInfoButton,
    .toolbar-mainbar .UrlBar-AddressField:focus-within .SiteInfoButton,
    .toolbar-mainbar .UrlBar-AddressField:hover .button-toolbar,
    .toolbar-mainbar .UrlBar-AddressField:focus-within .button-toolbar {
      opacity: 1 !important;
      pointer-events: auto !important;
    }

    /* =====================================================================
       5. DISEÑO AL ESCRIBIR Y LIMPIEZA
       ===================================================================== */

    .toolbar-mainbar .UrlBar-AddressField:focus-within {
      border-color: var(--colorHighlightBg) !important;
      box-shadow: 0 0 0 1px var(--colorHighlightBg) !important;
    }

    .toolbar-mainbar {
      border-bottom: none !important;
      box-shadow: none !important;
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

  // =====================================================================
  // JAVASCRIPT: TIMING CORREGIDO
  //
  // El bug original: focus() se disparaba a 50ms pero la transición de
  // expansión dura 300ms. Vivaldi calculaba la posición del dropdown
  // con el bar a medio expandir → el dropdown aparecía encima del texto.
  //
  // Fix: esperar a que la animación termine (>300ms) antes de hacer
  // focus(), así Vivaldi mide el bar ya en su tamaño final (380px) y
  // posiciona el dropdown correctamente debajo.
  // =====================================================================
  document.addEventListener('mousedown', (e) => {
    const addressBar = e.target.closest('.UrlBar-AddressField');
    if (!addressBar) return;

    const input = addressBar.querySelector('input.url');
    if (!input || document.activeElement === input) return;

    // Prevenir el focus nativo inmediato para que no dispare el dropdown
    // antes de que la barra esté expandida
    e.preventDefault();

    // Esperar el final de la transición (300ms) + un pequeño margen (30ms)
    // para que Vivaldi mida el bar ya en 380px al calcular el dropdown
    setTimeout(() => {
      input.focus();
      // Mover cursor al final del texto existente
      const len = input.value.length;
      input.setSelectionRange(len, len);
    }, 330);
  });

})();

// =========================================================================
// Mod: Panel Izquierdo Oscuro Claro (SÓLIDO - Sin problemas de superposición)
// =========================================================================

(() => {
  'use strict';

  const css = `
    /* Tonos grises sólidos (Sin transparencia para evitar confusión visual) */
    #switch, #panels-container {
      --colorBg: #52565e !important; /* Gris acero mate sólido (Panel principal) */
      --colorBgAlpha: rgba(82, 86, 94, 0.6) !important; /* Solo para botones internos */
      --colorBgIntense: #41454c !important; /* Gris sólido más oscuro (Barra de iconos) */
      --colorBgDark: #484c54 !important;
      
      --colorFg: #dbdee1 !important; /* Texto/Iconos blancos perlados */
      --colorFgAlpha: rgba(219, 222, 225, 0.7) !important; 
      --colorFgFaded: #949ba4 !important; 
      
      --colorBorder: rgba(120, 125, 135, 0.4) !important; 
    }

    /* 1. Barra de iconos sólida */
    #switch {
      background-color: var(--colorBgIntense) !important;
    }

    /* 2. Contenedor principal y paneles internos sólidos */
    #panels-container,
    #panels-container .panel-group,
    #panels-container .panel {
      background-color: var(--colorBg) !important;
    }

    /* 3. Cabeceras sólidas integradas con el color del panel */
    #panels-container header.webpanel-header,
    #panels-container header.panel-header {
      background-color: var(--colorBg) !important;
      border-bottom: 1px solid var(--colorBorder) !important;
    }

    /* 4. Efecto al pasar el ratón o seleccionar un icono en la barra */
    #switch button.active, 
    #switch button:hover {
      background-color: #696e78 !important; /* Tono sólido resaltado */
    }
  `;

  const style = document.createElement('style');
  style.innerHTML = css;
  document.head.appendChild(style);

})();

// =========================================================================
// Mod: Objetivo Flotante (Focus Float)
// Complemento del mod Start Page Focus
// Muestra la tarea del día en un botón flotante siempre visible
// =========================================================================

(() => {
  'use strict';

  const STORAGE_KEY = 'MAIN_FOCUS_TASK';

  // =========================================================================
  // ESTILOS
  // =========================================================================
const css = `
    #vff-root {
      position: fixed;
      bottom: 20px;
      right: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 8px;
      font-family: var(--fontDefault, system-ui, -apple-system, sans-serif);
    }
    #vff-root.vff-empty {
      display: none;
    }
    #vff-card {
      background: var(--colorBgAlphaBlur, var(--colorBg));
      backdrop-filter: blur(12px);
      border: 1px solid var(--colorBorder);
      border-radius: 10px;
      padding: 13px 16px;
      color: var(--colorFg);
      max-width: 290px;
      min-width: 160px;
      box-shadow: 0 2px 14px rgba(0,0,0,0.10);
      opacity: 0;
      pointer-events: none;
      transform: translateY(5px) scale(0.98);
      transform-origin: bottom right;
      transition: opacity 0.2s ease, transform 0.2s ease;
    }
    #vff-root:hover #vff-card {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0) scale(1);
    }
    #vff-card-label {
      font-size: 10px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.38;
      margin-bottom: 6px;
      color: var(--colorFg);
    }
    #vff-card-task {
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.45;
      word-break: break-word;
      color: var(--colorFg);
      opacity: 0.92;
    }
    #vff-card-sep {
      height: 1px;
      background: var(--colorBorder);
      margin: 10px 0 8px;
      opacity: 0.5;
    }
    #vff-card-btn {
      font-size: 11px;
      font-weight: 500;
      padding: 4px 10px;
      border-radius: 20px;
      border: 1px solid transparent;
      background: transparent;
      color: var(--colorFg);
      opacity: 0.38;
      cursor: pointer;
      width: 100%;
      text-align: center;
      transition: opacity 0.15s, background 0.15s, color 0.15s;
    }
    #vff-card-btn:hover {
      opacity: 1;
      background: var(--colorHighlightBg);
      color: var(--colorHighlightFg);
    }
    #vff-trigger {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      border: none;
      background-color: var(--colorHighlightBg);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.35);
      transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
      flex-shrink: 0;
    }
    #vff-trigger::before {
      content: '';
      display: block;
      width: 14px;
      height: 14px;
      background-color: var(--colorAccentFg, var(--colorHighlightFg, #ffffff));
      -webkit-mask-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="none" stroke="black" stroke-width="2"/><circle cx="12" cy="12" r="6" fill="none" stroke="black" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="black"/></svg>');
      -webkit-mask-size: contain;
      -webkit-mask-repeat: no-repeat;
      -webkit-mask-position: center;
      transition: background-color 0.2s, transform 0.2s;
    }
    #vff-root:hover #vff-trigger {
      background-color: var(--colorHighlightBg);
      transform: scale(1.1);
      box-shadow: 0 3px 14px rgba(0,0,0,0.45);
    }
    #vff-root:hover #vff-trigger::before {
      background-color: var(--colorAccentFg, var(--colorHighlightFg, #ffffff));
      transform: scale(1.05);
    }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // =========================================================================
  // DOM
  // =========================================================================
  const root = document.createElement('div');
  root.id = 'vff-root';
  root.classList.add('vff-empty');

  root.innerHTML = `
    <div id="vff-card">
      <div id="vff-card-label">Objetivo de hoy</div>
      <div id="vff-card-task"></div>
      <div id="vff-card-sep"></div>
      <button id="vff-card-btn">✓ Lo logré · Borrar</button>
    </div>
    <button id="vff-trigger" title="Objetivo del día"></button>
  `;

  document.body.appendChild(root);

  const taskEl   = document.getElementById('vff-card-task');
  const doneBtn  = document.getElementById('vff-card-btn');

  // =========================================================================
  // LÓGICA
  // =========================================================================
  function updateWidget(task) {
    if (!task) {
      root.classList.add('vff-empty');
    } else {
      root.classList.remove('vff-empty');
      taskEl.textContent = task;
    }
  }

  // Carga inicial desde storage
  chrome.storage.local.get([STORAGE_KEY], (result) => {
    updateWidget(result[STORAGE_KEY] || null);
  });

  // Sincronización en tiempo real con la Start Page
  // (si el usuario pone o borra la tarea allí, el widget se actualiza solo)
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local' && STORAGE_KEY in changes) {
      updateWidget(changes[STORAGE_KEY].newValue || null);
    }
  });

  // Marcar como completada desde el widget
  doneBtn.addEventListener('click', () => {
    chrome.storage.local.remove(STORAGE_KEY);
    // El listener de onChanged llama updateWidget(null) automáticamente
  });

})();

// =========================================================================
// Mod: Lupa de Zoom en Barra Lateral
// Hover o click en el icono de lupa → slider flotante para zoom de página
// =========================================================================

(() => {
  'use strict';

  const STORAGE_KEY = 'ZOOM_MEMORY';
  const ZOOM_LEVELS = [0.5, 0.67, 0.75, 0.8, 0.9, 1.0, 1.1, 1.25, 1.5, 1.75, 2.0];
  let zoomMemory = {};
  let hideTimer = null;
  let currentTabId = null;
  let currentHostname = null;

  // =====================================================================
  // ESTILOS
  // =====================================================================
  const css = `
    #vz-btn {
      position: relative;
      width: 36px;
      height: 36px;
      margin: 2px auto;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      cursor: pointer;
      background: transparent;
      border: none;
      color: var(--colorFg);
      transition: background 0.15s;
      flex-shrink: 0;
    }
    #vz-btn:hover,
    #vz-btn.active {
      background: var(--colorHighlightBgAlpha);
      color: var(--colorHighlightFg, var(--colorFg));
    }
    #vz-btn svg {
      width: 18px;
      height: 18px;
      pointer-events: none;
    }
    #vz-panel {
      position: fixed;
      left: 56px;
      width: 220px;
      background: #1e1f24 !important;
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
      border: 1px solid rgba(255,255,255,0.15) !important;
      border-radius: 10px;
      padding: 12px 14px 10px;
      box-shadow: 0 6px 32px rgba(0,0,0,0.8) !important;
      z-index: 99999;
      opacity: 0;
      pointer-events: none;
      transform: translateY(-50%) translateX(-6px);
      transition: opacity 0.15s ease, transform 0.15s ease;
    }
    #vz-panel.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(-50%) translateX(0);
    }
    #vz-panel-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    #vz-label {
      font-size: 12px;
      font-weight: 600;
      color: rgba(255,255,255,0.55) !important;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    #vz-value {
      font-size: 13px;
      font-weight: 700;
      color: #ffffff !important;
      min-width: 40px;
      text-align: right;
    }
    #vz-slider {
      -webkit-appearance: none;
      width: 100%;
      height: 5px;
      border-radius: 3px;
      background: rgba(255,255,255,0.25);
      outline: none;
      margin: 4px 0 10px;
      cursor: pointer;
    }
    #vz-slider::-webkit-slider-runnable-track {
      height: 5px;
      border-radius: 3px;
      background: rgba(255,255,255,0.25);
    }
    #vz-slider::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      background: #ff6a00 !important;
      cursor: pointer;
      box-shadow: 0 1px 6px rgba(255,106,0,0.6) !important;
      transition: transform 0.1s;
      margin-top: -5.5px;
    }
    #vz-slider::-webkit-slider-thumb:hover {
      transform: scale(1.15);
      background: #ff8c00 !important;
    }
    #vz-footer {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    #vz-reset {
      flex: 1;
      font-size: 11px;
      padding: 4px 0;
      border-radius: 20px;
      border: 1px solid rgba(255,255,255,0.2) !important;
      background: transparent;
      color: rgba(255,255,255,0.6) !important;
      cursor: pointer;
      transition: opacity 0.15s, background 0.15s;
      text-align: center;
    }
    #vz-reset:hover {
      background: var(--colorHighlightBg);
      color: #ffffff !important;
      border-color: var(--colorHighlightBg) !important;
    }
    #vz-hostname {
      font-size: 10px;
      color: rgba(255,255,255,0.3) !important;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 120px;
    }
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // =====================================================================
  // DOM
  // =====================================================================
  const btn = document.createElement('button');
  btn.id = 'vz-btn';
  btn.title = 'Zoom de página';
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="11" cy="11" r="7"/>
    <line x1="16.5" y1="16.5" x2="22" y2="22"/>
    <line x1="11" y1="8" x2="11" y2="14"/>
    <line x1="8" y1="11" x2="14" y2="11"/>
  </svg>`;

  const panel = document.createElement('div');
  panel.id = 'vz-panel';
  panel.innerHTML = `
    <div id="vz-panel-header">
      <span id="vz-label">Zoom</span>
      <span id="vz-value">100%</span>
    </div>
    <input type="range" id="vz-slider" min="0" max="${ZOOM_LEVELS.length - 1}" step="1" value="5"/>
    <div id="vz-footer">
      <button id="vz-reset">↺ 100%</button>
      <span id="vz-hostname"></span>
    </div>
  `;
  document.body.appendChild(panel);

  const sliderEl   = panel.querySelector('#vz-slider');
  const valueEl    = panel.querySelector('#vz-value');
  const resetBtn   = panel.querySelector('#vz-reset');
  const hostnameEl = panel.querySelector('#vz-hostname');

  // =====================================================================
  // LÓGICA DE ZOOM
  // =====================================================================
  function applyZoom(zoomFactor) {
    if (!currentTabId) return;
    chrome.tabs.setZoom(currentTabId, zoomFactor, () => {
      if (chrome.runtime.lastError) return;
    });
    valueEl.textContent = Math.round(zoomFactor * 100) + '%';
    if (currentHostname) {
      zoomMemory[currentHostname] = zoomFactor;
      chrome.storage.local.set({ [STORAGE_KEY]: zoomMemory });
    }
  }

  function syncWithActiveTab() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs[0]) return;
      currentTabId = tabs[0].id;
      try {
        const url = new URL(tabs[0].url);
        currentHostname = url.hostname;
        hostnameEl.textContent = currentHostname;
      } catch(e) {
        currentHostname = null;
        hostnameEl.textContent = '';
      }
      chrome.tabs.getZoom(currentTabId, (zoom) => {
        if (chrome.runtime.lastError) return;
        const current = zoom || 1.0;
        valueEl.textContent = Math.round(current * 100) + '%';
        // Encontrar el índice más cercano en ZOOM_LEVELS
        let closest = 5;
        let minDiff = Infinity;
        ZOOM_LEVELS.forEach((z, i) => {
          const diff = Math.abs(z - current);
          if (diff < minDiff) { minDiff = diff; closest = i; }
        });
        sliderEl.value = closest;
      });
    });
  }

  // =====================================================================
  // EVENTOS DEL PANEL
  // =====================================================================
  sliderEl.addEventListener('input', () => {
    const zoom = ZOOM_LEVELS[parseInt(sliderEl.value)];
    valueEl.textContent = Math.round(zoom * 100) + '%';
    applyZoom(zoom);
  });

  resetBtn.addEventListener('click', () => {
    sliderEl.value = ZOOM_LEVELS.indexOf(1.0);
    applyZoom(1.0);
  });

  function showPanel() {
    clearTimeout(hideTimer);
    syncWithActiveTab();
    btn.classList.add('active');
    panel.classList.add('visible');
    // Posicionar verticalmente alineado al botón
    const rect = btn.getBoundingClientRect();
    panel.style.top = (rect.top + rect.height / 2) + 'px';
  }

  function scheduleHide() {
    hideTimer = setTimeout(() => {
      btn.classList.remove('active');
      panel.classList.remove('visible');
    }, 250);
  }

  btn.addEventListener('mouseenter', showPanel);
  btn.addEventListener('mouseleave', scheduleHide);
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (panel.classList.contains('visible')) {
      clearTimeout(hideTimer);
      btn.classList.remove('active');
      panel.classList.remove('visible');
    } else {
      showPanel();
    }
  });

  panel.addEventListener('mouseenter', () => clearTimeout(hideTimer));
  panel.addEventListener('mouseleave', scheduleHide);

  // Cerrar al hacer clic fuera
  document.addEventListener('click', (e) => {
    if (!btn.contains(e.target) && !panel.contains(e.target)) {
      clearTimeout(hideTimer);
      btn.classList.remove('active');
      panel.classList.remove('visible');
    }
  });

  // =====================================================================
  // SINCRONIZACIÓN CON CAMBIOS DE PESTAÑA
  // =====================================================================
  chrome.tabs.onActivated.addListener(() => {
    if (panel.classList.contains('visible')) syncWithActiveTab();
  });

  chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === 'complete' && tabId === currentTabId) {
      // Restaurar zoom guardado para este dominio
      chrome.tabs.get(tabId, (tab) => {
        if (chrome.runtime.lastError || !tab?.url) return;
        try {
          const hostname = new URL(tab.url).hostname;
          if (zoomMemory[hostname] !== undefined) {
            chrome.tabs.setZoom(tabId, zoomMemory[hostname]);
          }
        } catch(e) {}
      });
    }
  });

  // =====================================================================
  // CARGA INICIAL
  // =====================================================================
  chrome.storage.local.get([STORAGE_KEY], (result) => {
    zoomMemory = result[STORAGE_KEY] || {};
  });

  // =====================================================================
  // INYECCIÓN EN LA BARRA DE ICONOS (#switch)
  // =====================================================================
  // =====================================================================
  // POSICIÓN DEL BOTÓN EN #switch  (cambia el número para moverlo)
  // 0 = primero arriba, 1 = segundo, -1 = último abajo
  // =====================================================================
  const BUTTON_POSITION = 0; // ← ajusta esto

  function injectButton() {
    const switchBar = document.getElementById('switch');
    if (!switchBar || switchBar.querySelector('#vz-btn')) return;

    if (BUTTON_POSITION === 0 || switchBar.children.length === 0) {
      switchBar.prepend(btn);
    } else if (BUTTON_POSITION < 0 || BUTTON_POSITION >= switchBar.children.length) {
      switchBar.appendChild(btn);
    } else {
      switchBar.insertBefore(btn, switchBar.children[BUTTON_POSITION]);
    }
  }

  const waitForSwitch = setInterval(() => {
    if (document.getElementById('switch')) {
      clearInterval(waitForSwitch);
      injectButton();
    }
  }, 300);

  // Re-inyectar si Vivaldi reconstruye el DOM
  const switchObserver = new MutationObserver(() => {
    if (document.getElementById('switch') && !document.getElementById('vz-btn')) {
      injectButton();
    }
  });
  switchObserver.observe(document.body, { childList: true, subtree: true });

})();



// HTML archivo en Vivaldi

// ─── Fix: Drag & Drop de archivos locales hacia Vivaldi ───────────────────────
(function fixLocalFileDrop() {
  'use strict';

  /**
   * Convierte una ruta del sistema de archivos a URL file://
   * Soporta rutas Windows (C:\...) y Unix (/home/...)
   */
  function toFileUrl(filePath) {
    if (!filePath) return null;
    const normalized = filePath.replace(/\\/g, '/');
    // Windows: "C:/..." → "file:///C:/..."
    // Unix:    "/home/..." → "file:///home/..."
    return normalized.startsWith('/')
      ? `file://${normalized}`
      : `file:///${normalized}`;
  }

  /**
   * Abre una URL en una pestaña nueva usando la API de Vivaldi/Chrome
   */
  function openInNewTab(url) {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.create({ url });
    } else if (typeof vivaldi !== 'undefined' && vivaldi.utilities) {
      vivaldi.utilities.openUrlInNewTab(url, true);
    } else {
      console.warn('[FileDrop] No se encontró API para abrir pestañas:', url);
    }
  }

  // Intercepta dragover para habilitar el drop (captura temprana)
  document.addEventListener('dragover', (e) => {
    if (e.dataTransfer && e.dataTransfer.types.includes('Files')) {
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = 'link';
    }
  }, true);

  // Intercepta el drop antes que los handlers nativos de Vivaldi
  document.addEventListener('drop', (e) => {
    const files = e.dataTransfer && e.dataTransfer.files;
    if (!files || files.length === 0) return;

    const file = files[0];

    // `file.path` está disponible en el contexto Electron de Vivaldi
    const filePath = file.path;

    if (!filePath) {
      console.warn('[FileDrop] No se pudo obtener la ruta del archivo. ' +
                   'El contexto puede no tener acceso a file.path');
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const url = toFileUrl(filePath);
    console.log(`[FileDrop] Abriendo: ${url}`);
    openInNewTab(url);

  }, true);  // <-- `true` = fase de captura, se ejecuta ANTES que Vivaldi

  console.log('[FileDrop] Fix cargado correctamente ✓');
})();