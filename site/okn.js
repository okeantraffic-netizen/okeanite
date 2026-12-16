/* Okeanite: учёт действий клиентов + админка (видна только админу). Без сервера ничего не делает. */
(() => {
  const API = '/api/';
  const T = x => (window.__tr ? window.__tr(x) : x);
  const tgw = () => (window.Telegram && window.Telegram.WebApp) || null;
  const init = () => { const w = tgw(); return (w && w.initData) || ''; };
  let sid = '';
  try { sid = localStorage.getItem('okn_sid') || ''; if (!sid) { sid = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); localStorage.setItem('okn_sid', sid); } } catch (_) { sid = Math.random().toString(36).slice(2, 14); }
  let apiOk = location.protocol.startsWith('http') && !/claude\.(ai|site)|claudeusercontent/.test(location.hostname);
  const q = [];
  const now = () => Math.floor(Date.now() / 1000);
  const ev = (t, d) => { if (!apiOk) return; q.push({ t, d: d || {}, ts: now() }); if (q.length > 30) flush(); };
  const post = (path, body) => fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ init: init(), sid }, body)) })
    .then(r => r.ok ? r.json() : { ok: false }).catch(() => ({ ok: false }));
  window.oknApi = { post: (p, b) => post(p, b), ev: (t, d) => ev(t, d), tg: () => !!init() && apiOk, live: () => apiOk };
  document.addEventListener('okn:tool', e => ev('tool', e.detail || {}));
  function flush(beacon) {
    if (!apiOk || !q.length) return;
    const evs = q.splice(0, 40), body = JSON.stringify({ init: init(), sid, evs });
    if (beacon && navigator.sendBeacon) { navigator.sendBeacon(API + 'ev', new Blob([body], { type: 'application/json' })); return; }
    fetch(API + 'ev', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then(r => { if (r.status === 404 || r.status === 405) apiOk = false; }).catch(() => {});
  }
  setInterval(() => flush(), 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); });
  setInterval(() => { if (!document.hidden) ev('ping', { s: 15 }); }, 15000);

  { const st0 = document.createElement('style'); st0.textContent = '.oksent{padding:14px 2px}.oksent b{display:block!important;font-size:17px;margin-bottom:4px;text-transform:none!important;letter-spacing:0!important}.oksent span{display:block!important;font-size:13.5px;color:var(--mut)}'; document.head.appendChild(st0); }
  /* --- откуда пришёл --- */
  const w0 = tgw(); try { w0 && w0.ready && w0.ready(); w0 && w0.expand && w0.expand(); } catch (_) {}
  const sp = new URLSearchParams(location.search);
  const src = (w0 && w0.initDataUnsafe && w0.initDataUnsafe.start_param) || sp.get('src') || sp.get('utm_source') || (document.referrer ? new URL(document.referrer).hostname : '');
  ev('open', { src });

  /* --- вкладки --- */
  const VN = { home: 'Главная', demo: 'Приложения', why: 'Функции', tools: 'Полезное', build: 'Цена', svc: 'Реклама', start: 'Кабинет', bonus: 'Бонусы', admin: 'Админка' };
  let lastView = '';
  const onView = () => { const v = (location.hash || '#home').slice(1).split('=')[0] || 'home'; if (v !== lastView && VN[v] && v !== 'admin') { lastView = v; ev('view', { v, name: VN[v] }); } };
  addEventListener('hashchange', onView);

  /* --- примеры приложений: что открыл и сколько смотрел --- */
  const ov = document.getElementById('appov'), an = document.getElementById('appName');
  let curApp = null, appT0 = 0;
  const endApp = () => { if (curApp) { ev('app', { name: curApp, sec: Math.max(1, now() - appT0) }); curApp = null; } };
  if (ov && an) {
    new MutationObserver(() => {
      const open = ov.classList.contains('on'), name = (an.textContent || '').split('·')[0].trim();
      if (!open) { endApp(); return; }
      if (name && name !== curApp) { endApp(); curApp = name; appT0 = now(); }
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(() => { if (ov.classList.contains('on')) { const name = (an.textContent || '').split('·')[0].trim(); if (name && name !== curApp) { endApp(); curApp = name; appT0 = now(); } } })
      .observe(an, { childList: true, characterData: true, subtree: true });
  }

  /* --- калькулятор цены --- */
  let calcT = null, lastCalc = '';
  const calcSnap = () => {
    const pkg = (document.getElementById('pkg') || {}).textContent || '';
    const price = ((document.getElementById('price') || {}).textContent || '').replace(/под ключ|turnkey/i, '').trim();
    const feats = [...document.querySelectorAll('#feats .tgl.on span')].map(x => x.textContent.trim());
    return { pkg, price, feats };
  };
  const onCalc = () => { clearTimeout(calcT); calcT = setTimeout(() => { const s = calcSnap(), k = JSON.stringify(s); if (k !== lastCalc && s.price) { lastCalc = k; ev('calc', s); } }, 2500); };
  document.addEventListener('click', e => { if (e.target.closest('#feats .tgl, #pres button, #qz button, [data-qz]')) onCalc(); });
  document.addEventListener('change', e => { if (e.target.id === 'niche') onCalc(); });

  /* --- конструктор --- */
  let genT = null, lastGen = '', lastTpl = null;
  document.addEventListener('okn:genopen', () => ev('genopen'));
  document.addEventListener('okn:gen', e => {
    const s = e.detail || {};
    const send = () => { const k = JSON.stringify(s); if (k !== lastGen) { lastGen = k; ev('gen', s); } };
    clearTimeout(genT);
    if (lastTpl !== null && s.t !== lastTpl) send(); else genT = setTimeout(send, 2500);
    lastTpl = s.t;
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'gphotos' && e.target.files) ev('photos', { n: Math.min(5, e.target.files.length) });
    if (e.target.id === 'glogo' && e.target.files && e.target.files[0]) ev('logo');
  });
  const unsent = box => { if (!box) return; [...box.children].forEach(ch => { if (ch.classList.contains('oksent')) ch.remove(); else ch.style.display = ''; }); };
  const sent = box => { if (!box) return; unsent(box); [...box.children].forEach(ch => ch.style.display = 'none'); const d = document.createElement('div'); d.className = 'oksent'; d.innerHTML = '<b>' + T('Заявка отправлена ✓') + '</b><span>' + T('Я напишу вам в Telegram в ближайшее время') + '</span>'; box.appendChild(d); };
  document.addEventListener('okn:want', e => {
    unsent(document.getElementById('gdone')); flush();
    if (!apiOk) return;
    post('lead', { kind: 'constructor', d: e.detail || {} }).then(r => { if (r.ok) { sent(document.getElementById('gdone')); dropGift(); } });
  });

  /* --- форма «Покажу концепт» --- */
  const form = document.getElementById('lead');
  if (form) form.addEventListener('submit', () => {
    const v = id => ((document.getElementById(id) || {}).value || '').trim();
    if (!v('f-name') || !v('f-biz') || !apiOk) return;
    const budget = (document.querySelector('[data-q="bd"] button.on') || {}).textContent || '';
    unsent(document.getElementById('done')); flush();
    post('lead', { kind: 'form', d: { name: v('f-name'), biz: v('f-biz'), link: v('f-link'), want: v('f-want'), budget, feats: calcSnap().feats } })
      .then(r => { if (r.ok) { setTimeout(() => sent(document.getElementById('done')), 30); dropGift(); } });
  });

  /* --- заметные кнопки --- */
  document.addEventListener('click', e => {
    const b = e.target.closest('button.btn, a.btn, [data-gen], [data-cabgo]');
    if (!b || b.closest('#oknA,#gen,#lead,#v-bonus,#v-tools') || b.matches('[data-gen],[data-go]')) return;
    const label = (b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
    if (label) ev('click', { label });
  }, true);


  /* ================= БОНУСЫ (рекомендации) ================= */
  const $ = id => document.getElementById(id);
  const usd = n => '$' + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  /* друг пришёл по ссылке r_<код>: подарок −5% сверху витрины, пока не оставил заявку */
  let refIn = /^r_[a-z0-9]{4,20}$/.test(src || '') ? src : '';
  try { if (refIn) localStorage.setItem('okn_ref', refIn); else refIn = localStorage.getItem('okn_ref') || ''; } catch (_) {}
  function gift() {
    if (!refIn || $('bnGift')) return;
    const home = $('v-home'); if (!home) return;
    const g = document.createElement('div'); g.className = 'bn-gift'; g.id = 'bnGift';
    g.innerHTML = '<b>' + T('Вам подарок −5%') + '</b><small>' + T('Вас пригласил клиент Okeanite. Скидка применится к первому заказу') + '</small><div><span>' + T('Приложение') + '</span><span>' + T('от $2 600') + ' → <b style="display:inline;font-size:12.5px">$2 470</b></span></div><div><span>' + T('Таргет') + '</span><span>' + T('от $1 000') + ' → <b style="display:inline;font-size:12.5px">$950</b></span></div>';
    home.prepend(g);
  }
  gift();
  const dropGift = () => { try { localStorage.removeItem('okn_ref'); } catch (_) {} const g = $('bnGift'); if (g) g.remove(); refIn = ''; };

  let bnData = null, bnSent = '';
  function bnDraw() {
    const r = bnData; if (!r || !r.ok) return;
    const lk = $('bnLink'), cp = $('bnCopy'), sh = $('bnShare');
    if (r.link) { lk.textContent = r.link.replace('https://', ''); lk.className = ''; cp.hidden = false; sh.hidden = false; }
    $('bnMine').hidden = !r.opened;
    if (!r.opened) return;
    $('bnO').textContent = r.opened; $('bnL').textContent = r.leads; $('bnE').textContent = usd(r.earned);
    $('bnList').innerHTML = r.friends.map(f => `<div class="bn-f"><i>${esc((f.name || 'Г')[0].toUpperCase())}</i><span><b>${esc(T(f.name))}</b><small>${esc(T(f.txt))}</small></span><em class="${f.s === 'due' || f.s === 'paid' ? 'ok' : ''}">${f.s === 'due' ? '+' + usd(f.amt) : f.s === 'paid' ? T('выплачено') : f.s === 'lead' ? T('в работе') : T('смотрит')}</em></div>`).join('');
    $('bnOut').innerHTML = bnSent ? `<p>${T('Запрос отправлен ✓ Я свяжусь с вами в Telegram')}</p>`
      : r.due > 0 ? `<div class="bn-lab">${T('Вывод бонуса')}</div><button type="button" class="btn" data-bn="cash">${T('Получить')} ${usd(r.due)}</button><button type="button" class="btn o" data-bn="svc">${T('Зачесть в мои услуги')}</button>`
      : `<p>${T('Имена друзей видны после их заявки. Бонус начисляется после оплаты заказа.')}</p>`;
  }
  async function bnLoad() { if (!apiOk || !init()) return; const r = await post('ref', { a: 'me' }); if (r.ok) { bnData = r; bnDraw(); } }
  addEventListener('hashchange', () => { if (location.hash === '#bonus') bnLoad(); });
  if (location.hash === '#bonus') bnLoad();
  document.addEventListener('click', async e => {
    if (!bnData || !bnData.link) return;
    if (e.target.closest('#bnCopy')) {
      const b = $('bnCopy');
      try { await navigator.clipboard.writeText(bnData.link); } catch (_) { const t = document.createElement('textarea'); t.value = bnData.link; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (__) {} t.remove(); }
      b.textContent = T('Скопировано ✓'); setTimeout(() => { b.textContent = T('Копировать'); }, 1800); ev('click', { label: 'Бонусы: копировать ссылку' });
    }
    if (e.target.closest('#bnShare')) {
      const url = 'https://t.me/share/url?url=' + encodeURIComponent(bnData.link) + '&text=' + encodeURIComponent(T('Посмотри Okeanite — Telegram-приложения и реклама для бизнеса. По моей ссылке скидка 5% на первый заказ'));
      const w = tgw(); if (w && w.openTelegramLink) w.openTelegramLink(url); else window.open(url, '_blank', 'noopener');
      ev('click', { label: 'Бонусы: отправить другу' });
    }
    const pb = e.target.closest('[data-bn]');
    if (pb) { pb.disabled = true; const r = await post('ref', { a: 'payout', how: pb.dataset.bn === 'cash' ? 'cash' : 'svc' }); if (r.ok) { bnSent = '1'; bnDraw(); } else pb.disabled = false; }
  });

  /* ================= АДМИНКА ================= */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hm = ts => { const d = new Date(ts * 1000); return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); };
  const ago = ts => { const s = now() - ts; if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' мин'; if (s < 86400) return Math.round(s / 3600) + ' ч'; const d = new Date(ts * 1000); return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }); };
  const day = ts => new Date(ts * 1000).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  const mmss = s => s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : s + ' сек';
  const ST = { new: ['Новая', 'nw'], work: ['В работе', 'wk'], client: ['Клиент', 'ok'], none: ['—', 'wk'] };
  const SRC = s => !s ? '' : /^r_/.test(s) ? 'по рекомендации' : (/^(ig|insta|reels?|рилс)/i.test(s) ? 'из рилса' : s);
  let busy = false, flt = 'all', list = null, cur = null, ctab = 'act', amode = 'cl';

  function css() {
    const st = document.createElement('style');
    st.textContent = `#v-admin .in{max-width:640px;margin:0 auto;padding:22px 16px 140px}
#oknA h2{font-weight:300;font-size:30px;letter-spacing:-.02em;margin:0 0 14px}
#oknA .kp{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}#oknA .kp div{border:1px solid var(--line);border-radius:14px;padding:10px 11px}#oknA .kp b{display:block;font-size:22px;font-weight:300}#oknA .kp small{font-size:11px;color:var(--mut)}
#oknA .ch{display:flex;gap:6px;margin-bottom:8px;overflow-x:auto;scrollbar-width:none}#oknA .ch button{flex:none;padding:8px 13px;border-radius:99px;border:1px solid var(--line);background:none;color:var(--mut);font:600 12.5px var(--fb);cursor:pointer}#oknA .ch button.on{background:var(--ink);color:#0a0a0a;border-color:var(--ink)}
#oknA .ld{display:flex;gap:11px;align-items:center;padding:12px 2px;border-bottom:1px solid var(--line);cursor:pointer;width:100%;background:none;border-left:0;border-right:0;border-top:0;color:inherit;text-align:left;font:inherit}
#oknA .av{width:40px;height:40px;border-radius:50%;background:#1d1d1d;display:grid;place-items:center;font-weight:700;font-size:14px;flex:none}
#oknA .ld>span.x{flex:1;min-width:0}#oknA .ld b{font-size:14.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#oknA .ld small{font-size:12px;color:var(--mut);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#oknA .tm{font-size:11px;color:#666;font-weight:500;margin-left:6px}
#oknA .st{font-size:10.5px;font-weight:700;padding:4px 9px;border-radius:99px;flex:none}#oknA .nw{background:var(--ink);color:#000}#oknA .wk{border:1px solid #3a3a3a;color:#bbb}#oknA .ok{background:#1f3a2e;color:#9be0bd}
#oknA .back{background:none;border:0;color:var(--mut);font:600 13px var(--fb);padding:0;margin-bottom:14px;cursor:pointer}
#oknA .top{display:flex;gap:12px;align-items:center;margin-bottom:12px}#oknA .top .av{width:52px;height:52px;font-size:18px}#oknA .top b{font-size:19px;display:block}#oknA .top small{font-size:12px;color:var(--mut)}
#oknA .sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:12px}#oknA .sum div{border:1px solid var(--line);border-radius:12px;padding:9px 10px}#oknA .sum b{display:block;font-size:17px;font-weight:400}#oknA .sum small{font-size:10.5px;color:var(--mut)}
#oknA .tb{display:flex;gap:6px;margin-bottom:12px}#oknA .tb button{flex:1;padding:9px 0;border-radius:99px;border:1px solid var(--line);background:none;color:var(--mut);font:600 12.5px var(--fb);cursor:pointer}#oknA .tb button.on{background:var(--ink);color:#000;border-color:var(--ink)}
#oknA .ody{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--mut);font-weight:700;margin:12px 0 4px}
#oknA .otl{position:relative;padding-left:18px}#oknA .otl:before{content:"";position:absolute;left:4px;top:8px;bottom:8px;width:1px;background:#2a2a2a}
#oknA .oe{position:relative;padding:6px 0 9px}#oknA .oe:before{content:"";position:absolute;left:-17px;top:12px;width:7px;height:7px;border-radius:50%;background:#555}#oknA .oe.hot:before{background:var(--ink);box-shadow:0 0 0 3px rgba(255,255,255,.18)}
#oknA .oe b{display:block!important;float:none!important;font-size:13.5px;font-weight:600;padding-right:48px;text-align:left!important}#oknA .oe small{display:block!important;float:none!important;position:static!important;width:auto!important;text-align:left!important;font-size:12px;color:var(--mut);line-height:1.4;margin:2px 0 0!important}#oknA .oe em{position:absolute;right:0;top:7px;font-style:normal;font-size:11px;color:#666}
#oknA .bl{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:10px}#oknA .bl>div{text-align:center;border-radius:16px;padding:3px}#oknA .bl>div.sel{outline:2px solid var(--ink)}
#oknA .bl .gtel{width:100px;height:207px;border-radius:20px;border-width:4px;margin:0 auto}#oknA .bl .gscr{zoom:.3067}
#oknA .bl b{display:block;font-size:12.5px;margin-top:6px}#oknA .bl small{font-size:11px;color:var(--mut)}
#oknA .row{display:flex;justify-content:space-between;gap:14px;padding:9px 2px;border-bottom:1px solid var(--line);font-size:13.5px}#oknA .row span{color:var(--mut);flex:none}#oknA .row i{font-style:normal;text-align:right}
#oknA .nt{font-size:12px;color:var(--mut);margin:10px 2px;line-height:1.45}
#oknA .aacts{display:grid;gap:8px;margin-top:16px}#oknA .aacts .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}#oknA .aacts .btn{width:100%;height:48px;display:flex;align-items:center;justify-content:center;margin:0;padding:0 10px}
#oknA .emp{color:var(--mut);font-size:14px;padding:30px 0;text-align:center}`;
    document.head.appendChild(st);
  }
  function mount() {
    if (document.getElementById('v-admin')) return;
    css();
    const sec = document.createElement('section'); sec.className = 'view'; sec.id = 'v-admin';
    sec.innerHTML = '<div class="in" id="oknA"></div>';
    const last = [...document.querySelectorAll('section.view')].pop(); last.after(sec);
    const nav = document.querySelector('nav[aria-label]');
    if (nav) { const bb = nav.querySelector('[data-go=bonus]'); if (bb) bb.remove(); const b = document.createElement('button'); b.dataset.go = 'admin'; b.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/></svg><span>Админка</span>'; nav.appendChild(b); }
    addEventListener('hashchange', () => { if (location.hash === '#admin' && !busy) load(); });
  }
  const box = () => document.getElementById('oknA');
  async function load() {
    if (amode === 'ref') return loadRefs();
    const r = await post('admin', { a: 'list' });
    if (!r.ok) { box().innerHTML = '<div class="emp">Нет доступа</div>'; return; }
    list = r; cur = null; drawList();
  }
  function drawList() {
    const r = list, rows = r.rows.filter(x => flt === 'all' || (flt === 'new' ? x.has_lead && x.status === 'new' : flt === 'built' ? x.builds > 0 : flt === 'work' ? x.status === 'work' : x.status === 'client'));
    const nNew = r.rows.filter(x => x.has_lead && x.status === 'new').length;
    box().innerHTML = `${modeTabs()}<h2>Клиенты</h2>
<div class="kp"><div><b>${r.k.today}</b><small>зашли за сутки</small></div><div><b>${r.k.built}</b><small>собирали приложение</small></div><div><b>${r.k.leads}</b><small>заявок за сутки</small></div></div>
<div class="ch">${[['all', 'Все'], ['new', 'Новые' + (nNew ? ' · ' + nNew : '')], ['built', 'Собирали'], ['work', 'В работе'], ['client', 'Клиенты']].map(([k, l]) => `<button data-f="${k}" class="${flt === k ? 'on' : ''}">${l}</button>`).join('')}</div>
${r.hidden ? `<p class="nt" style="margin:0 2px 8px">Скрыто за сутки: ${r.hidden} — боты и гости, которые только открыли страницу в браузере</p>` : ''}${rows.length ? rows.map(x => { const s = x.has_lead || x.status !== 'new' ? ST[x.status] || ST.none : ST.none; return `<button class="ld" data-c="${esc(x.id)}"><span class="av">${esc((x.name || 'Г')[0].toUpperCase())}</span><span class="x"><b>${esc(x.name)}${x.username ? ' · @' + esc(x.username) : ''}<span class="tm">${ago(x.last_seen)}</span></b><small>${esc(x.last_action || '')}${x.builds ? ' · сборок: ' + x.builds : ''}</small></span><span class="st ${s[1]}">${s[0]}</span></button>`; }).join('') : '<div class="emp">Пока никого</div>'}`;
  }
  const modeTabs = () => `<div class="tb">${[['cl', 'Клиенты'], ['ref', 'Рекомендации']].map(([k, l]) => `<button data-m="${k}" class="${amode === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const usd2 = n => '$' + String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  async function loadRefs() {
    const r = await post('admin', { a: 'refs' });
    if (!r.ok) { box().innerHTML = '<div class="emp">Нет доступа</div>'; return; }
    cur = null;
    box().innerHTML = `${modeTabs()}<h2>Рекомендации</h2>
<div class="kp"><div><b>${r.k.opened}</b><small>пришли по ссылкам</small></div><div><b>${r.k.orders}</b><small>заказали</small></div><div><b>${usd2(r.k.due)}</b><small>к выплате</small></div></div>
${r.rows.length ? r.rows.map(x => `<button class="ld" data-c="${esc(x.id)}"><span class="av">${esc((x.name || 'Г')[0].toUpperCase())}</span><span class="x"><b>${esc(x.name)}${x.username ? ' · @' + esc(x.username) : ''}</b><small>Пригласил(а) ${x.invited} · заявок ${x.leads || 0} · заказов ${x.orders}${x.paid ? ' · выплачено ' + usd2(x.paid) : ''}</small></span><span class="st ${x.due ? 'nw' : 'wk'}">${x.due ? usd2(x.due) : '0'}</span></button>`).join('') : '<div class="emp">По ссылкам пока никто не пришёл</div>'}
<p class="nt">Бонус ${'10%'} начисляете вы: откройте друга → «Заказ оплачен». Выплату отмечаете в карточке пригласившего.</p>`;
  }
  function refBlock() {
    const r = cur.ref, m = cur.mine; let h = '';
    if (r && r.by) {
      h += `<div class="ody">Рекомендация</div><div class="row"><span>Пришёл(а) от</span><i>${esc(r.by.name)}${r.by.username ? ' · @' + esc(r.by.username) : ''}</i></div><div class="row"><span>Скидка другу</span><i>−${r.fpct}%</i></div>`;
      if (r.rw) h += `<div class="row"><span>Заказ</span><i>${usd2(r.rw.order_sum)}</i></div><div class="row"><span>Бонус пригласившему</span><i>${usd2(r.rw.amount)} · ${r.rw.status === 'paid' ? 'выплачен' : 'к выплате'}</i></div>`;
      else h += `<div class="row" style="align-items:center"><span>Сумма заказа, $</span><i><input id="okSum" inputmode="numeric" placeholder="2600" style="width:110px;background:none;border:1px solid var(--line);border-radius:10px;color:inherit;padding:7px 9px;font:inherit;text-align:right"></i></div><div class="aacts" style="margin-top:10px"><button class="btn" data-credit>Заказ оплачен → начислить ${r.pct}%</button></div>`;
    }
    if (m) {
      h += `<div class="ody">Пригласил(а)</div><div class="row"><span>Перешли / заявки</span><i>${m.opened} / ${m.leads}</i></div><div class="row"><span>К выплате</span><i>${usd2(m.due)}</i></div>${m.paid ? `<div class="row"><span>Выплачено</span><i>${usd2(m.paid)}</i></div>` : ''}`;
      if (m.due > 0) h += `<div class="aacts" style="margin-top:10px"><button class="btn o" data-paid>Бонус ${usd2(m.due)} выплачен</button></div>`;
    }
    return h;
  }
  async function openClient(id) {
    const r = await post('admin', { a: 'client', id });
    if (!r.ok) return;
    cur = r; ctab = ctab || 'act'; drawClient();
    const v = document.getElementById('v-admin'); if (v) v.scrollTop = 0;
  }
  function timeline(evs) {
    const out = []; let lastDay = '';
    const real = evs.filter(e => e.t !== 'ping');
    real.forEach((e, i) => {
      const d = e.d || {}, nx = real[i + 1];
      let t = '', s = '', hot = false;
      if (e.t === 'open') { t = 'Открыл(а) витрину'; s = d.src ? SRC(d.src) : 'по ссылке'; }
      else if (e.t === 'view') { t = 'Вкладка «' + (d.name || d.v) + '»'; if (nx && nx.ts - e.ts > 5) s = mmss(Math.min(nx.ts - e.ts, 1800)); }
      else if (e.t === 'app') { t = 'Смотрел(а) пример ' + (d.name || ''); s = d.sec ? mmss(d.sec) : ''; }
      else if (e.t === 'calc') { t = 'Калькулятор цены: ' + (d.pkg || ''); s = (d.price || '') + (d.feats && d.feats.length ? ' · ' + d.feats.slice(0, 5).join(', ') + (d.feats.length > 5 ? ' и ещё ' + (d.feats.length - 5) : '') : ''); }
      else if (e.t === 'genopen') { t = 'Открыл(а) конструктор'; }
      else if (e.t === 'gen') { t = 'Конструктор: шаблон «' + (d.tn || '') + '»'; s = [d.nn, d.name, (d.sv || []).filter(x => x[0]).map(x => x[0] + (x[1] ? ' ' + x[1] : '')).join(', ')].filter(Boolean).join(' · '); }
      else if (e.t === 'photos') { t = 'Загрузил(а) фото: ' + (d.n || 0); }
      else if (e.t === 'logo') { t = 'Загрузил(а) логотип'; }
      else if (e.t === 'click') { t = 'Нажал(а) «' + (d.label || '') + '»'; }
      else if (e.t === 'tool') { const k = d.k; t = k === 'plan' ? 'Составил(а) контент-план' : ({ oplan: 'Открыл(а) контент-план', ohooks: 'Смотрел(а) хуки для рилс', otexts: 'Смотрел(а) тексты акций', ocar: 'Открыл(а) генератор каруселей', carph: 'Загрузил(а) фото для карусели', carv: 'Листал(а) варианты карусели', cardl: 'Скачал(а) карусель', copy: 'Скопировал(а) текст', copyplan: 'Скопировал(а) контент-план', text: 'Листал(а) тексты' }[k] || 'Полезное'); s = k === 'plan' ? [d.n, d.g].filter(Boolean).join(' · ') : ''; hot = k === 'plan'; }
      else if (e.t === 'carsent') { t = 'Отправил(а) себе карусель'; s = (d.title || '') + (d.n ? ' · слайдов: ' + d.n : ''); hot = true; }
      else if (e.t === 'plansent') { t = 'Отправил(а) себе контент-план'; s = (d.title || '') + (d.remind ? ' · напоминания в ' + d.hour + ':00' : ''); hot = true; }
      else if (e.t === 'payout') { t = 'Запросил(а) бонус ' + (d.how || ''); s = d.sum ? usd2(d.sum) : ''; hot = true; }
      else if (e.t === 'lead') { t = 'Оставил(а) заявку'; s = { constructor: 'из конструктора', form: 'на концепт' }[d.kind] || ''; hot = true; }
      else return;
      const dy = day(e.ts); if (dy !== lastDay) { out.push(`<div class="ody">${dy}</div>`); lastDay = dy; }
      out.push(`<div class="oe${hot ? ' hot' : ''}"><em>${hm(e.ts)}</em><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`);
    });
    return out.length ? `<div class="otl">${out.join('')}</div>` : '<div class="emp">Действий пока нет</div>';
  }
  function builds(evs, leads) {
    const by = new Map();
    evs.filter(e => e.t === 'gen').forEach(e => by.set(String(e.d.t), e));
    const chosen = (leads.find(l => l.kind === 'constructor') || {}).d;
    const ct = chosen && chosen.s ? String(chosen.s.t) : null;
    if (!by.size) return '<div class="emp">Конструктор не открывал(а)</div>';
    const last = chosen && chosen.s ? chosen.s : [...by.values()].pop().d;
    const cells = [...by.values()].map(e => `<div class="${String(e.d.t) === ct ? 'sel' : ''}"><div class="gtel"><div class="gscr">${window.__genHTML ? window.__genHTML(String(e.d.t) === ct ? chosen.s : e.d) : ''}</div></div><b>${esc(e.d.tn || '')}${String(e.d.t) === ct ? ' ✓' : ''}</b><small>${String(e.d.t) === ct ? 'выбрал(а)' : hm(e.ts)}</small></div>`).join('');
    const sv = (last.sv || []).filter(x => x[0]).map(x => x[0] + (x[1] ? ' ' + x[1] : '')).join(' · ');
    return `<div class="bl">${cells}</div>
<div class="row" style="margin-top:12px"><span>Ниша</span><i>${esc(last.nn || '')}</i></div>${last.name ? `<div class="row"><span>Название</span><i>${esc(last.name)}</i></div>` : ''}${last.slog ? `<div class="row"><span>Слоган</span><i>${esc(last.slog)}</i></div>` : ''}${sv ? `<div class="row"><span>Услуги</span><i>${esc(sv)}</i></div>` : ''}<div class="row"><span>Фото / логотип</span><i>${last.photos || 0} / ${last.logo ? 'есть' : 'нет'}</i></div>
<p class="nt">Фото клиента остаются у него в телефоне. Здесь превью с примерными фото — свои клиент пришлёт в чате.</p>`;
  }
  function leadsTab(leads) {
    if (!leads.length) return '<div class="emp">Заявку пока не оставил(а)</div>';
    return leads.map(l => { const d = l.d || {}; const rows = l.kind === 'constructor' ? [['Откуда', 'конструктор'], ['Шаблон', d.s && d.s.tn], ['Ниша', d.s && d.s.nn], ['Название', d.s && d.s.name]] : [['Откуда', 'форма «концепт»'], ['Имя', d.name], ['Бизнес', d.biz], ['Ссылка', d.link], ['Хочет', d.want], ['Бюджет', d.budget], ['Функции', (d.feats || []).join(', ')]];
      return `<div class="ody">${day(l.ts)}, ${hm(l.ts)}</div>` + rows.filter(r => r[1]).map(r => `<div class="row"><span>${r[0]}</span><i>${esc(r[1])}</i></div>`).join(''); }).join('');
  }
  function drawClient() {
    const c = cur.c, evs = cur.evs, leads = cur.leads;
    const apps = new Set(evs.filter(e => e.t === 'app').map(e => e.d.name)).size;
    const s = ST[c.status] || ST.none;
    const write = c.username ? 'https://t.me/' + encodeURIComponent(c.username) : (c.tg_id ? 'tg://user?id=' + c.tg_id : '');
    box().innerHTML = `<button class="back" data-back>← ${amode === 'ref' ? 'Рекомендации' : 'Все клиенты'}</button>
<div class="top"><span class="av">${esc((c.name || 'Г')[0].toUpperCase())}</span><span style="flex:1;min-width:0"><b>${esc(c.name)}</b><small>${[c.username ? '@' + esc(c.username) : '', c.source ? esc(SRC(c.source)) : '', 'визитов: ' + (c.visits || 1)].filter(Boolean).join(' · ')}</small></span><span class="st ${s[1]}">${s[0]}</span></div>
<div class="sum"><div><b>${Math.max(1, Math.round((c.secs || 0) / 60))} мин</b><small>на витрине</small></div><div><b>${new Set(evs.filter(e => e.t === 'gen').map(e => e.d.t)).size}</b><small>шаблонов собрал(а)</small></div><div><b>${apps}</b><small>примеров смотрел(а)</small></div></div>
<div class="tb">${[['act', 'Действия'], ['bld', 'Сборки'], ['lead', 'Заявка']].map(([k, l]) => `<button data-t="${k}" class="${ctab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
${refBlock()}
${ctab === 'act' ? timeline(evs) : ctab === 'bld' ? builds(evs, leads) : leadsTab(leads)}
<div class="aacts">${write ? `<a class="btn" href="${write}" target="_blank" rel="noopener">Написать в Telegram</a>` : '<p class="nt">Гость открыл витрину не через бота — написать ему нельзя, пока он не оставит заявку.</p>'}<div class="two"><button class="btn o" data-s="work">В работу</button><button class="btn o" data-s="client">Клиент ✓</button></div></div>`;
  }
  document.addEventListener('click', async e => {
    const root = e.target.closest('#oknA'); if (!root) return;
    const f = e.target.closest('[data-f]'); if (f) { flt = f.dataset.f; drawList(); return; }
    const md = e.target.closest('[data-m]'); if (md) { amode = md.dataset.m; load(); return; }
    if (e.target.closest('[data-credit]') && cur) { const v = parseInt(((document.getElementById('okSum') || {}).value || '').replace(/\D/g, ''), 10); if (!v) { const i = document.getElementById('okSum'); if (i) i.focus(); return; } const r = await post('admin', { a: 'credit', id: cur.c.id, sum: v }); if (r.ok) openClient(cur.c.id); return; }
    if (e.target.closest('[data-paid]') && cur) { const r = await post('admin', { a: 'paid', id: cur.c.id }); if (r.ok) openClient(cur.c.id); return; }
    const c = e.target.closest('[data-c]'); if (c) { ctab = 'act'; openClient(c.dataset.c); return; }
    if (e.target.closest('[data-back]')) { load(); return; }
    const t = e.target.closest('[data-t]'); if (t) { ctab = t.dataset.t; drawClient(); return; }
    const s = e.target.closest('[data-s]'); if (s && cur) { await post('admin', { a: 'status', id: cur.c.id, st: s.dataset.s }); cur.c.status = s.dataset.s; drawClient(); }
    const wb = e.target.closest('a.btn[href^="tg:"],a.btn[href^="https://t.me/"]'); if (wb && tgw() && tgw().openTelegramLink && wb.href.startsWith('https://t.me/')) { e.preventDefault(); tgw().openTelegramLink(wb.href); }
  });

  /* --- проверка: админ ли это --- */
  const goAdmin = () => { if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search); location.hash = 'admin'; };
  if (apiOk && init()) {
    post('admin', { a: 'me' }).then(r => {
      if (!r.ok) return;
      mount();
      const want = sp.get('admin');
      if (want) { busy = true; goAdmin(); load().then(() => openClient(want)).finally(() => { busy = false; }); }
      else if (location.hash === '#admin') { goAdmin(); load(); }
    });
  }
})();
