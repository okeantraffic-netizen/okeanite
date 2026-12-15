/* Демо-режим: интерфейс тыкается, а содержательные действия показывают плашку «Это демо». */
(function(){
  var C = window.DEMO_GUARD || {};
  var sels = C.sel || [], texts = C.text || [], msg = C.msg || 'В вашем приложении здесь откроется полный раздел';
  var css = '#dg-t{position:fixed;left:50%;top:14px;z-index:2147483647;transform:translate(-50%,-160%);width:min(360px,calc(100% - 24px));display:flex;gap:11px;align-items:center;padding:12px 14px;border-radius:18px;background:rgba(20,20,22,.94);color:#fff;font:500 13.5px/1.35 -apple-system,system-ui,Segoe UI,Roboto,sans-serif;box-shadow:0 14px 40px rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.12);transition:transform .45s cubic-bezier(.2,.9,.3,1.15);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}#dg-t.on{transform:translate(-50%,0)}#dg-t i{flex:none;width:32px;height:32px;border-radius:10px;background:#fff;color:#111;display:grid;place-items:center;font-style:normal;font-size:16px}#dg-t b{display:block;font-weight:700;font-size:14px}#dg-t small{display:block;opacity:.72;font-size:12.5px}';
  function ensure(){
    if (document.getElementById('dg-t')) return document.getElementById('dg-t');
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var t = document.createElement('div'); t.id = 'dg-t'; t.setAttribute('role','status'); t.setAttribute('aria-live','polite');
    t.innerHTML = '<i>🤍</i><div><b>Это демо-версия</b><small></small></div>'; document.body.appendChild(t); return t;
  }
  var h;
  function show(text){
    var t = ensure(); t.querySelector('small').textContent = text || msg;
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on');
    clearTimeout(h); h = setTimeout(function(){ t.classList.remove('on'); }, 2800);
  }
  window.demoNotice = show;
  function blocked(el){
    for (var i = 0; i < sels.length; i++) if (el.matches(sels[i][0])) return sels[i][1] || msg;
    var tx = (el.textContent || '').replace(/\s+/g,' ').trim();
    for (var j = 0; j < texts.length; j++) if (texts[j][0].test(tx)) return texts[j][1] || msg;
    return null;
  }
  function onEv(e){
    var el = e.target.closest && e.target.closest('button,a,[role=button],[onclick],[data-les],[data-quiz],[data-demo]');
    if (!el) return;
    var m = el.hasAttribute('data-demo') ? (el.getAttribute('data-demo') || msg) : blocked(el);
    if (!m) return;
    e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
    if (e.type === 'click') show(m);
  }
  ['pointerdown','mousedown','touchstart','click'].forEach(function(t){ document.addEventListener(t, onEv, true); });
  // сеть и внешние окна в демо не нужны
  var of = window.fetch;
  window.fetch = function(u){ var s = String(u && u.url || u);
    if (/^(https?:)?\/\//.test(s) && s.indexOf(location.origin) !== 0) { show('Здесь приложение получит данные с вашего сервера'); return Promise.reject(new Error('demo')); }
    return of.apply(this, arguments); };
  window.open = function(){ show('Здесь откроется ссылка — оплата, чат или ваш сайт'); return null; };
})();
