/* Hundredfold: install button + offline support. Loaded by index.html. */
(function () {
  'use strict';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  var KEY = 'hundredfold-install:installed';
  var ua = navigator.userAgent;
  var isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var isAndroid = /Android/.test(ua);
  function standalone() {
    return navigator.standalone === true ||
      matchMedia('(display-mode: standalone)').matches ||
      matchMedia('(display-mode: fullscreen)').matches;
  }
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} }

  if (standalone()) return;

  var prompt = null, host = null, closed = false;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    prompt = e;
    set(null); // the browser only offers this when the app is not installed
    ready(show);
  });
  window.addEventListener('appinstalled', function () { set('1'); hide(); });

  // iPhone never offers a prompt; some Android browsers don't either.
  if (isIOS) ready(show);
  else if (isAndroid && !get()) window.addEventListener('load', function () { setTimeout(show, 2500); });

  function ready(fn) {
    if (document.body && document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn, { once: true });
  }
  function hide() { closed = true; if (host) { host.remove(); host = null; } }

  function show() {
    if (host || closed || standalone()) return;
    host = document.createElement('div');
    host.id = 'hf-install';
    var root = host.attachShadow({ mode: 'open' });
    root.innerHTML =
      '<style>' +
      ':host{all:initial;position:fixed;z-index:2147483647;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex;justify-content:center;pointer-events:none}' +
      '.c{pointer-events:auto;box-sizing:border-box;width:100%;max-width:440px;background:#12100e;color:#ece4d6;border:1px solid #4a3426;border-radius:16px;padding:12px;font:15px/1.4 system-ui,-apple-system,Roboto,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.6)}' +
      '.r{display:flex;align-items:center;gap:12px}' +
      'img{width:44px;height:44px;border-radius:10px;flex:none}' +
      '.t{flex:1;min-width:0}b{display:block;font-weight:600}.s{font-size:13px;color:#b5aa99}' +
      'button{font:inherit;cursor:pointer;border:0;min-height:44px;border-radius:11px;touch-action:manipulation}' +
      '.i{background:#c27a4a;color:#120c07;font-weight:650;padding:0 18px;flex:none}' +
      '.x{background:none;color:#b5aa99;width:44px;margin:0 -6px 0 -8px;font-size:22px;line-height:1;flex:none}' +
      'button:focus-visible{outline:2px solid #ece4d6;outline-offset:2px}' +
      '.h{margin:12px 2px 2px;padding-top:12px;border-top:1px solid #33261d}.h[hidden]{display:none}' +
      '</style>' +
      '<div class="c" role="region" aria-label="Install Hundredfold"><div class="r">' +
      '<img src="icon-192.png" alt=""><div class="t"><b>Hundredfold</b><span class="s">Add it to your phone</span></div>' +
      '<button class="i" type="button">Install</button>' +
      '<button class="x" type="button" aria-label="Close">\u00d7</button></div>' +
      '<div class="h" role="status" hidden></div></div>';
    var btn = root.querySelector('.i'), help = root.querySelector('.h');
    root.querySelector('.x').onclick = hide;
    btn.onclick = function () {
      if (prompt) {
        var p = prompt; prompt = null;
        p.prompt();
        p.userChoice.then(function (c) { if (c.outcome === 'accepted') hide(); });
        return;
      }
      help.textContent = isIOS
        ? 'Tap the Share button, then \u201cAdd to Home Screen\u201d. If you don\u2019t see it, open this page in Safari first.'
        : 'Open your browser\u2019s menu (\u22ee), then tap \u201cAdd to Home screen\u201d or \u201cInstall app\u201d. If you don\u2019t see it, open this page in Chrome first.';
      help.hidden = false;
    };
    document.body.appendChild(host);
  }
})();
