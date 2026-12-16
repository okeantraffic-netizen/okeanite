/* Okeanite · вкладка «Полезное» */
(function () {
  const D = window.OKT; if (!D) return;
  const root = document.getElementById('tlroot'); if (!root) return;
  const T = s => (typeof window.__tr === 'function' ? window.__tr(s) : s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const api = () => window.oknApi || null;
  const track = d => document.dispatchEvent(new CustomEvent('okn:tool', { detail: d }));
  const FMT = { 'рилс': 'рилс', 'сторис': 'сторис', 'пост': 'пост', 'карусель': 'карусель' };
  const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
  const MONG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MON = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const GOALS_B = [['lead', 'Заявки'], ['aware', 'Узнаваемость'], ['promo', 'Акция']];
  const GOALS_L = [['reach', 'Охваты'], ['subs', 'Подписчики'], ['sale', 'Продать продукт']];
  const PRODS = ['Консультация', 'Курс', 'Гайд', 'Услуга'];

  let st = { scr: 'home', who: 'biz', niche: 'salon', goal: 'lead', p: '', c: '', blog: 'expert', theme: '', bgoal: 'sale', prod: 'Консультация', week: 0, plan: null, remind: true, hour: 10, sent: false, hn: 0, sit: 'empty', stage: 'warm', vx: 0 };
  try { Object.assign(st, JSON.parse(localStorage.getItem('okn_tools') || '{}'), { scr: 'home', plan: null, sent: false }); } catch (_) {}
  const save = () => { try { const { scr, plan, sent, ...k } = st; localStorage.setItem('okn_tools', JSON.stringify(k)); } catch (_) {} };

  const chips = (list, cur, attr) => list.map(([k, n]) => `<button type="button" class="tch${k === cur ? ' on' : ''}" data-${attr}="${esc(k)}">${esc(T(n))}</button>`).join('');
  const NICHES = Object.entries(D.N).map(([k, v]) => [k, v.n]).concat([['other', 'Другой бизнес']]);
  const BLOGS = Object.entries(D.B).map(([k, v]) => [k, v.n]);
  const vars = () => ({ p: st.p.trim() || 'ваш продукт', c: st.c.trim() || 'ваши клиенты', t: st.theme.trim() || 'ваша тема', 'p2': st.prod });
  const nicheName = () => st.niche === 'other' ? (st.p.trim() || 'Другой бизнес') : D.N[st.niche].n;
  const whoSw = () => `<div class="tsw"><button type="button" data-who="biz" class="${st.who === 'biz' ? 'on' : ''}">${T('Бизнес')}</button><button type="button" data-who="blog" class="${st.who === 'blog' ? 'on' : ''}">${T('Блог')}</button></div>`;
  const back = `<button type="button" class="tback" data-scr="home">← ${T('Полезное')}</button>`;
  const otherInputs = () => st.niche === 'other' ? `<div class="tlab">${T('Что вы продаёте')}</div><input class="tin" data-k="p" maxlength="60" placeholder="${T('например, керамика ручной работы')}" value="${esc(st.p)}"><div class="tlab">${T('Кто ваш клиент')}</div><input class="tin" data-k="c" maxlength="60" placeholder="${T('например, туристы, ищут подарок')}" value="${esc(st.c)}">` : '';
  const blogTheme = () => `<div class="tlab">${T('Ваша тема')}</div><input class="tin" data-k="theme" maxlength="60" placeholder="${T('например, стилист, капсульный гардероб')}" value="${esc(st.theme)}">`;

  /* ---------- генерация плана ---------- */
  function mix(arrs) { const out = []; let i = 0; while (arrs.some(a => a.length)) { const a = arrs[i % arrs.length]; if (a.length) out.push(a.shift()); i++; } return out; }
  function buildPlan() {
    const m = vars(); let items;
    if (st.who === 'biz') {
      const base = st.niche === 'other' ? D.O.t : D.N[st.niche].t;
      const others = GOALS_B.map(g => g[0]).filter(g => g !== st.goal);
      items = mix([base.slice(), D.G[st.goal].slice(), D.G[others[0]].slice(0, 4).concat(D.G[others[1]].slice(0, 4))]);
    } else {
      const B = D.B[st.blog];
      if (st.bgoal === 'sale') items = D.BS.intro.concat(B.t.slice(0, 4), D.BS.value.slice(0, 4), D.BS.warm, D.BS.sale);
      else items = mix([B.t.slice(), D.BS.value.slice(), D.BS.engage.slice(), D.BS.intro.slice(0, 6)]);
    }
    const mm = Object.assign({}, m, st.who === 'blog' ? D.PF[st.prod] : {});
    const start = new Date(); start.setDate(start.getDate() + 1);
    const days = items.slice(0, 30).map((x, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return { n: d.getDate(), w: WD[d.getDay()], f: x[0], t: D.fill(x[1], mm), h: D.fill(x[2], mm) }; });
    const title = st.who === 'biz' ? `${nicheName()} · ${GOALS_B.find(g => g[0] === st.goal)[1].toLowerCase()}` : `${T('Блог')} · ${D.B[st.blog].n.toLowerCase()} · ${GOALS_L.find(g => g[0] === st.bgoal)[1].toLowerCase()}`;
    const sale = st.who === 'blog' && st.bgoal === 'sale';
    const weeks = sale ? ['знакомство', 'польза', 'прогрев', 'продажа'] : null, sizes = sale ? [7, 8, 8, 7] : [8, 8, 7, 7];
    const end = new Date(start); end.setDate(start.getDate() + days.length - 1);
    const fd = d => d.getDate() + ' ' + MONG[d.getMonth()];
    return { title, range: fd(start) + ' — ' + fd(end), days, weeks, sizes };
  }
  const planText = pl => `Контент-план · ${pl.title}\n\n` + pl.days.map(d => `${d.n} ${d.w} — ${d.f}: ${d.t}\n   ${d.h}`).join('\n') + '\n\nСоставлено в Okeanite';

  /* ---------- экраны ---------- */
  function home() {
    return `<h2 class="t">${T('Полезное')}</h2><p class="tsub">${T('Бесплатные инструменты для бизнеса и блога. Без регистрации и звонков.')}</p>
<button type="button" class="tcard" data-scr="plan"><span class="tic">▤</span><span><b>${T('Контент-план на месяц')}</b><small>${T('30 тем под вашу нишу или блог — в чат и с напоминаниями')}</small></span><i>›</i></button>
<button type="button" class="tcard" data-scr="hooks"><span class="tic">“</span><span><b>${T('Хуки для рилс')}</b><small>${T('первые фразы, после которых досматривают')}</small></span><i>›</i></button>
<button type="button" class="tcard" data-scr="texts"><span class="tic">%</span><span><b>${T('Тексты акций и прогрева')}</b><small>${T('пустые окна, низкий сезон, анонс запуска')}</small></span><i>›</i></button>
<div class="tlab" style="margin-top:22px">${T('Скоро')}</div>
<div class="tcard soon"><span class="tic">⌁</span><span><b>${T('Калькулятор комиссий')}</b><small>${T('сколько вы отдаёте посредникам')}</small></span><em>${T('скоро')}</em></div>`;
  }
  function planForm() {
    let h = `${back}<div class="tk">${T('Контент-план на месяц')}</div><h2 class="t tt">${T('Для кого составляем?')}</h2>${whoSw()}`;
    if (st.who === 'biz') h += `<div class="tlab">${T('Ниша')}</div><div class="tchs">${chips(NICHES, st.niche, 'niche')}</div>${otherInputs()}<div class="tlab">${T('Цель')}</div><div class="tchs">${chips(GOALS_B, st.goal, 'goal')}</div>`;
    else h += `<div class="tlab">${T('О чём ваш блог')}</div><div class="tchs">${chips(BLOGS, st.blog, 'blog')}</div>${blogTheme()}<div class="tlab">${T('Цель')}</div><div class="tchs">${chips(GOALS_L, st.bgoal, 'bgoal')}</div>` + (st.bgoal === 'sale' ? `<div class="tlab">${T('Что продаёте')}</div><div class="tchs">${chips(PRODS.map(x => [x, x]), st.prod, 'prod')}</div>` : '');
    return h + `<button type="button" class="btn tgo" data-make>${T('Составить план')}</button>`;
  }
  function planView() {
    const pl = st.plan, wk = st.week, sz = pl.sizes || [8, 8, 7, 7], nW = sz.length, from = sz.slice(0, wk).reduce((a, b) => a + b, 0);
    const tabs = Array.from({ length: nW }, (_, i) => `<button type="button" class="tch${i === wk ? ' on' : ''}" data-week="${i}">${T('Неделя')} ${i + 1}${pl.weeks && pl.weeks[i] ? ' · ' + T(pl.weeks[i]) : ''}</button>`).join('');
    const list = pl.days.slice(from, from + sz[wk]).map(d => `<div class="tday"><div class="tdn"><b>${d.n}</b><small>${d.w}</small></div><div><b>${esc(d.t)}</b><small><i>${esc(d.f)}</i>${esc(d.h)}</small></div></div>`).join('');
    const live = api() && api().tg();
    const send = st.sent ? `<div class="tok">${T('План отправлен вам в Telegram ✓')}${st.remind ? ' ' + T('Напоминания включены.') : ''}</div>`
      : live ? `<button type="button" class="btn tgo" data-send>${T('Отправить план мне в Telegram')}</button>
<label class="ttog"><span><b>${T('Напоминать каждый день')}</b><small>${T('утром — тема дня и что снять')}</small></span><input type="checkbox" data-remind ${st.remind ? 'checked' : ''}><i></i></label>
<div class="ttime">${T('Время')} ${[8, 10, 12, 18].map(x => `<button type="button" class="tch${st.hour === x ? ' on' : ''}" data-hour="${x}">${x}:00</button>`).join('')}</div>`
      : `<p class="tnote">${T('Откройте Okeanite в Telegram — план придёт в чат, и бот будет напоминать каждый день.')}</p>`;
    return `<button type="button" class="tback" data-scr="plan">← ${T('Изменить')}</button><div class="tk">${esc(pl.title)}</div><h2 class="t tt">${T('План на 30 дней')}</h2><p class="tsub" style="margin-top:-8px">${esc(pl.range)}</p>
<div class="tchs tweeks">${tabs}</div><div class="tdays">${list}</div>${send}
<button type="button" class="btn o tgo2" data-copyplan>${T('Скопировать весь план')}</button>
<div class="tup"><b>${T('Не хотите делать сами?')}</b><small>${T('Ведение соцсетей — от $1 000 в месяц')}</small><button type="button" class="btn" data-go="start">${T('Отдать ведение')}</button></div>`;
  }
  function hooks() {
    const m = vars(); let list;
    if (st.who === 'biz') list = (st.niche === 'other' ? D.O.h : D.N[st.niche].h);
    else list = D.B[st.blog].h;
    const n = list.length, k = st.hn % n, show = list.slice(k).concat(list.slice(0, k)).slice(0, 6).map(x => D.fill(x, m));
    let h = `${back}<div class="tk">${T('Хуки для рилс')}</div><h2 class="t tt">${T('Первая фраза решает, досмотрят ли')}</h2>${whoSw()}`;
    h += st.who === 'biz' ? `<div class="tchs">${chips(NICHES, st.niche, 'niche')}</div>${otherInputs()}` : `<div class="tchs">${chips(BLOGS, st.blog, 'blog')}</div>${blogTheme()}`;
    h += `<div class="thks">${show.map((x, i) => `<div class="thk"><i>${i + 1}</i><span>${esc(x)}</span><button type="button" data-copy="${esc(x)}">${T('Копировать')}</button></div>`).join('')}</div>`;
    return h + `<button type="button" class="btn o tgo2" data-more>${T('Другие хуки')}</button>`;
  }
  function texts() {
    let h = `${back}<div class="tk">${T('Тексты')}</div><h2 class="t tt">${T('Готовый текст за 1 нажатие')}</h2>${whoSw()}`;
    let txt;
    if (st.who === 'biz') {
      const nk = st.niche === 'other' ? 'shop' : st.niche;
      h += `<div class="tlab">${T('Ниша')}</div><div class="tchs">${chips(NICHES, st.niche, 'niche')}</div><div class="tlab">${T('Ситуация')}</div><div class="tchs">${chips(Object.entries(D.PROMO).map(([k, v]) => [k, v.n]), st.sit, 'sit')}</div>`;
      const x = D.PROMO[st.sit].x; txt = D.fill(x[st.vx % x.length], D.N[nk].v);
    } else {
      h += blogTheme() + `<div class="tlab">${T('Что продаёте')}</div><div class="tchs">${chips(PRODS.map(x => [x, x]), st.prod, 'prod')}</div><div class="tlab">${T('Этап')}</div><div class="tchs">${chips(Object.entries(D.BT).map(([k, v]) => [k, v.n]), st.stage, 'stage')}</div>`;
      const x = D.BT[st.stage].x; txt = D.fill(x[st.vx % x.length], Object.assign({ t: vars().t }, D.PF[st.prod]));
    }
    h += `<div class="ttx">${esc(txt).replace(/\n/g, '<br>')}</div><div class="trow"><button type="button" class="btn" data-copy="${esc(txt)}">${T('Копировать')}</button><button type="button" class="btn o" data-vx>${T('Другой вариант')}</button></div>`;
    h += st.who === 'biz' ? `<p class="tnote">${T('Слова в тексте поменяйте под себя. В своём приложении такой текст уходит пушем сразу всем клиентам.')}</p>` : `<p class="tnote">${T('Замените [в скобках] на свои цифры и слова — шаблон подсказывает, где они нужны.')}</p>`;
    return h;
  }
  function render() {
    const f = { home, plan: planForm, view: planView, hooks, texts }[st.scr] || home;
    root.innerHTML = f();
    const v = document.getElementById('v-tools'); if (v && render.scroll) { v.scrollTop = 0; render.scroll = false; }
  }
  const go = scr => { st.scr = scr; render.scroll = true; render(); };

  function copy(text, btn) {
    const done = () => { if (!btn) return; const o = btn.textContent; btn.textContent = T('Скопировано ✓'); setTimeout(() => { btn.textContent = o; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fb); else fb();
    function fb() { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (_) {} t.remove(); done(); }
  }

  root.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.k; if (k) { st[k] = e.target.value; save(); } });
  root.addEventListener('change', e => { if (e.target.matches('[data-k]') && (st.scr === 'hooks' || st.scr === 'texts')) render(); });
  root.addEventListener('click', async e => {
    const b = e.target.closest('button,input,label'); if (!b) return;
    const d = b.dataset || {};
    if (d.scr) { go(d.scr); if (d.scr !== 'home' && d.scr !== 'view') track({ k: 'o' + d.scr }); return; }
    if (d.who) { st.who = d.who; st.vx = 0; save(); render(); return; }
    for (const k of ['niche', 'goal', 'blog', 'bgoal', 'prod', 'sit', 'stage']) if (d[k] != null) { st[k] = d[k]; st.vx = 0; st.hn = 0; save(); render(); return; }
    if (d.week != null) { st.week = +d.week; render(); return; }
    if (d.hour != null) { st.hour = +d.hour; save(); render(); return; }
    if (b.matches('[data-remind]')) { st.remind = b.checked; save(); return; }
    if (b.matches('[data-make]')) { st.plan = buildPlan(); st.week = 0; st.sent = false; save(); go('view'); track({ k: 'plan', who: st.who, n: st.who === 'biz' ? nicheName() : D.B[st.blog].n, g: (st.who === 'biz' ? GOALS_B.find(x => x[0] === st.goal) : GOALS_L.find(x => x[0] === st.bgoal))[1] }); return; }
    if (b.matches('[data-more]')) { st.hn += 6; render(); return; }
    if (b.matches('[data-vx]')) { st.vx++; render(); track({ k: 'text', s: st.who === 'biz' ? st.sit : st.stage }); return; }
    if (b.matches('[data-copyplan]')) { copy(planText(st.plan), b); track({ k: 'copyplan' }); return; }
    if (d.copy != null) { copy(d.copy, b); track({ k: 'copy', s: st.scr }); return; }
    if (b.matches('[data-send]') && api()) {
      b.disabled = true; b.textContent = T('Отправляю…');
      const r = await api().post('tool', { a: 'plan', title: st.plan.title, days: st.plan.days, remind: !!st.remind, hour: st.hour, tz: -new Date().getTimezoneOffset() });
      if (r && r.ok) { st.sent = true; render(); } else { b.disabled = false; b.textContent = T('Не получилось — попробовать ещё раз'); }
      return;
    }
  });
  const sync = () => { if (location.hash === '#tools' && st.scr !== 'home' && !root.innerHTML) render(); };
  render(); addEventListener('hashchange', sync);
  window.addEventListener('okn:lang', render);
})();
