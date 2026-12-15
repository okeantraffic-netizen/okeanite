/* Общий движок демо-приложений: каждое приложение задаёт window.APP и свой стиль. */
(function(){
const A = window.APP, $ = s => document.querySelector(s), esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P = {
 home:'<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
 grid:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 cal:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', user:'<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c1.2-3.6 4-5.4 7.5-5.4s6.3 1.8 7.5 5.4"/>',
 heart:'<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.6-7.5 10-7.5 10z"/>', bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
 star:'<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>', pin:'<path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 clock:'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>', bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
 chat:'<path d="M4 5.5h16v10H9l-5 4z"/>', gift:'<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M4 13h16M12 9c-2-4-6-3-5 0M12 9c2-4 6-3 5 0"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>', check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
 filter:'<path d="M4 7h16M7 12h10M10 17h4"/>', arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>', play:'<path d="M8 5v14l11-7z"/>', share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 11 7.6-3.8M8.2 13l7.6 3.8"/>',
 car:'<path d="M4 15l1.6-5A2 2 0 0 1 7.5 8.6h9a2 2 0 0 1 1.9 1.4L20 15v3H4z"/><circle cx="7.5" cy="16.5" r="1.5"/><circle cx="16.5" cy="16.5" r="1.5"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8M16 7l2 2M14 9l2 2"/>', wave:'<path d="M4 12h2l2-6 3 12 3-9 2 5 2-2h2"/>', mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4"/>',
 leaf:'<path d="M5 19c0-8 5-14 14-14 0 9-6 14-14 14z"/><path d="M5 19 13 11"/>', spark:'<path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3"/>',
 boat:'<path d="M3 16h18l-2.5 4h-13z"/><path d="M12 3v13M12 4l6 9h-6"/>', sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5"/>',
 bed:'<path d="M3 18v-7h18v7M3 14h18M6 11V8h5v3"/>', pool:'<path d="M3 17c2 0 2-1.5 4.5-1.5S10 17 12 17s2-1.5 4.5-1.5S19 17 21 17M8 14V5a2 2 0 0 1 4 0M14 14V5a2 2 0 0 1 4 0M8 9h6"/>',
 fire:'<path d="M12 21c-4 0-7-2.8-7-6.5 0-3.5 3-5.5 4-9 2 2 3 3.5 3 5 1-1 1.6-2 2-3.5 2.5 2 5 4.5 5 7.5 0 3.7-3 6.5-7 6.5z"/>', cup:'<path d="M5 8h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17M9 3v2M12 3v2"/>',
 bolt:'<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>', drop:'<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>', shield:'<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/>',
 music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', piano:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M8 5v9M12 5v9M16 5v9M8 14v5M12 14v5M16 14v5"/>',
 scissors:'<circle cx="6" cy="7" r="2.5"/><circle cx="6" cy="17" r="2.5"/><path d="M8 8.5 20 18M8 15.5 20 6"/>', hand:'<path d="M8 13V6a1.5 1.5 0 0 1 3 0v5M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.3-2L8 14"/>',
 pizza:'<path d="M12 21 3 6a14 14 0 0 1 18 0z"/><circle cx="10" cy="9" r="1"/><circle cx="14" cy="12" r="1"/><circle cx="11" cy="14" r="1"/>', fish:'<path d="M3 12c4-6 11-6 15 0-4 6-11 6-15 0z"/><path d="m18 12 3-3v6z"/>',
 map:'<path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2z"/><path d="M9 4v14M15 6v14"/>', ticket:'<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z"/><path d="M14 7v10"/>',
 heartbeat:'<path d="M3 12h4l2-5 4 10 2-5h6"/>', yoga:'<circle cx="12" cy="5" r="2"/><path d="M12 8v6M6 10l6 2 6-2M8 20l4-6 4 6"/>', ruler:'<path d="M4 16 16 4l4 4L8 20z"/><path d="m8 12 2 2M11 9l2 2M14 6l2 2"/>',
 card:'<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3 3 14 0 17M12 3.5c-3 3-3 14 0 17"/>', doc:'<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'
};
const ic = (n, cls='i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]||P.star}</svg>`;
const cur = n => { const c = A.cur||'฿'; let v = n*(A.rate||1); v = v>=1000 ? Math.round(v/10)*10 : v>=100 ? Math.round(v/5)*5 : Math.round(v); const t = v.toLocaleString('ru-RU').replace(/\s/g,' '); return ['$','€','£'].includes(c) ? c+t : t+' '+c; };
const item = id => A.items.find(x => x.id === id);
const liked = new Set(A.liked||[]);
const demo = m => window.demoNotice ? window.demoNotice(m) : alert(m);
let cart = {}, bookings = (A.bookings||[]).slice(), tab = A.nav[0].id;

function push(t, x){ const p = $('#push'); $('#pT').textContent = t; $('#pX').textContent = x; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); clearTimeout(push.h); push.h = setTimeout(()=>p.classList.remove('on'), 4200); }

function card(it, style){
 style = style || A.card || 'top';
 const like = `<span class="lk ${liked.has(it.id)?'on':''}" data-like="${it.id}" role="button" aria-label="В избранное">${ic('heart')}</span>`;
 const price = `<span class="pr">${it.from?'от ':''}${cur(it.price)}${it.unit?`<small style="font-weight:400;color:inherit;opacity:.7">${esc(it.unit)}</small>`:''}${it.old?`<s>${cur(it.old)}</s>`:''}</span>`;
 const rt = it.rating ? `<span class="rt">${ic('star','i')}${it.rating}</span>` : '';
 return `<button class="c ${style}" data-open="${it.id}"><div class="im"><img src="${it.img}" alt="${esc(it.t)}" loading="lazy">${it.badge?`<span class="badge">${esc(it.badge)}</span>`:''}${A.likes!==false?like:''}</div><div class="tx"><b>${esc(it.t)}</b><small>${esc(it.s)}</small><div style="display:flex;justify-content:space-between;align-items:center">${price}${rt}</div></div></button>`;
}
function row(it){
 return `<button class="row" data-open="${it.id}"><div class="th"><img src="${it.img}" alt="" loading="lazy"></div><div class="tx"><b>${esc(it.t)}</b><small>${esc(it.s)}</small><div class="pr">${it.from?'от ':''}${cur(it.price)}${it.unit?` <small style="display:inline;font-weight:400">${esc(it.unit)}</small>`:''}</div></div>${A.mode==='cart'?`<span class="add" data-add="${it.id}" role="button" aria-label="Добавить">${ic('plus')}</span>`:`<span class="mut">${ic('arrow')}</span>`}</button>`;
}
function ringSvg(rs){
 return `<svg viewBox="0 0 120 120">${rs.map((r,i)=>{const R=52-i*14, C=2*Math.PI*R, p=Math.min(1,r[1]/r[2]); return `<circle cx="60" cy="60" r="${R}" fill="none" stroke="${r[3]}" stroke-opacity=".22" stroke-width="11"/><circle cx="60" cy="60" r="${R}" fill="none" stroke="${r[3]}" stroke-width="11" stroke-linecap="round" stroke-dasharray="${C*p} ${C}" transform="rotate(-90 60 60)"/>`}).join('')}</svg>`;
}
function section(s){
 const head = s.title ? `<div class="sh"><h2 class="h">${esc(s.title)}</h2>${s.more?`<button data-go="${s.more}">Все</button>`:''}</div>` : '';
 switch(s.type){
  case 'hero': return `<button class="hero" ${s.open?`data-open="${s.open}"`:''} ${s.go?`data-go="${s.go}"`:''}><img src="${s.img}" alt=""><div class="ov">${s.k?`<div class="k">${esc(s.k)}</div>`:''}<div class="h">${esc(s.t)}</div>${s.s?`<p>${esc(s.s)}</p>`:''}${s.cta?`<span class="btn sm">${esc(s.cta)}</span>`:''}</div></button>`;
  case 'search': return `<button class="search" data-go="${s.go||'catalog'}">${ic('search')}<span>${esc(s.ph)}</span><i class="fbtn">${ic('filter')}</i></button>`;
  case 'chips': return `<div class="chips">${s.items.map((c,i)=>`<button class="chip ${i===0?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
  case 'icons': return `<div class="icons">${s.items.map((c,i)=>`<button class="${i===0?'on':''}" data-cat="${esc(c[1])}"><i>${ic(c[0])}</i>${esc(c[1])}</button>`).join('')}</div>`;
  case 'hcards': return `<div class="sec">${head}<div class="hcards">${s.ids.map(id=>card(item(id), s.style)).join('')}</div></div>`;
  case 'list': return `<div class="sec">${head}<div class="list">${s.ids.map(id=>row(item(id))).join('')}</div></div>`;
  case 'grid2': return `<div class="sec">${head}<div class="grid2">${s.ids.map(id=>card(item(id), s.style)).join('')}</div></div>`;
  case 'quick': return `<div class="sec">${head}<div class="quick">${s.items.map(q=>`<button ${q[2]?`data-open="${q[2]}"`:''}><img src="${q[1]}" alt="">${esc(q[0])}</button>`).join('')}</div></div>`;
  case 'promo': return `<div class="sec"><button class="promo" ${s.open?`data-open="${s.open}"`:''} ${s.push?`data-push="${esc(s.push)}"`:''}><div style="flex:1">${s.k?`<div class="k">${esc(s.k)}</div>`:''}<div class="h">${esc(s.t)}</div><p>${esc(s.s)}</p></div>${s.img?`<img src="${s.img}" alt="">`:ic(s.icon||'gift')}</button></div>`;
  case 'stories': return `<div class="stories">${s.items.map((c,i)=>`<button data-story="${esc(c[0])}" class="${i>3?'seen':''}"><i><img src="${c[1]}" alt=""></i>${esc(c[0])}</button>`).join('')}</div>`;
  case 'next': { const b = bookings[0]; if (!b) return ''; return `<div class="sec">${head}<button class="next" data-go="bookings"><div class="dt"><b>${esc(b.d)}</b><small>${esc(b.m)}</small></div><div style="flex:1"><b style="display:block;font-weight:700">${esc(b.t)}</b><small class="mut">${esc(b.w)}</small><div class="st">${esc(b.st)}</div></div>${ic('arrow')}</button></div>`; }
  case 'people': return `<div class="sec">${head}<div class="people">${s.items.map(p=>`<button class="pp" data-person="${esc(p[1])}"><i>${p[4]?`<img src="${p[4]}" alt="">`:esc(p[0])}</i><b>${esc(p[1])}</b><small>${esc(p[2])}</small><small style="color:var(--ink);font-weight:700;margin-top:4px">★ ${esc(p[3])}</small></button>`).join('')}</div></div>`;
  case 'stats': return `<div class="sec">${head}<div class="stats">${s.items.map(x=>`<div><b>${esc(x[0])}</b><small>${esc(x[1])}</small></div>`).join('')}</div></div>`;
  case 'rings': return `<div class="sec">${head}<div class="rings">${ringSvg(s.items)}<div class="lg">${s.items.map(r=>`<div><small>${esc(r[0])}</small><b style="color:${r[3]}">${r[1]}/${r[2]} ${esc(r[4]||'')}</b></div>`).join('')}</div></div></div>`;
  case 'map': return `<div class="sec">${head}<div class="map"><svg class="bg" viewBox="0 0 400 170" preserveAspectRatio="none"><rect width="400" height="170" fill="var(--mapbg,#e8eef2)"/><path d="M0 120 C80 90 140 150 220 110 S340 60 400 80 V170 H0z" fill="var(--mapsea,#cfe3ee)"/><path d="M30 20 L120 70 L200 40 L300 95 L380 30" stroke="var(--maproad,#fff)" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M60 160 L150 60 L260 140" stroke="var(--maproad,#fff)" stroke-width="4" fill="none" stroke-linecap="round"/></svg>${s.pins.map((p,i)=>`<button class="pin ${i===0?'on':''}" style="left:${p[1]}%;top:${p[2]}%" ${p[3]?`data-open="${p[3]}"`:''}>${esc(p[0])}</button>`).join('')}</div></div>`;
  case 'html': return `<div class="sec">${head}${s.html}</div>`;
 }
 return '';
}
function renderHome(){ if (!document.getElementById("t-home")) return; $('#t-home').innerHTML = (A.top ? `<div class="top" style="padding:0 0 4px">${A.top}</div>` : '') + A.home.map(section).join(''); }
let cat = 'Все';
function renderCatalog(){ if (!document.getElementById("t-catalog")) return;
 const cats = ['Все', ...new Set(A.items.map(i=>i.cat))];
 const list = A.items.filter(i => cat==='Все' || i.cat===cat);
 $('#t-catalog').innerHTML = `<h1 class="h" style="font-size:30px;margin:6px 0 4px">${esc(A.catTitle||'Каталог')}</h1><p class="mut" style="margin:0 0 6px">${list.length} ${esc(A.catWord||'позиций')}</p><div class="chips">${cats.map(c=>`<button class="chip ${c===cat?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div><div class="sec">${A.catStyle==='grid' ? `<div class="grid2">${list.map(i=>card(i, A.card)).join('')}</div>` : A.catStyle==='cards' ? `<div class="list" style="gap:18px">${list.map(i=>card(i,'wide').replace('class="c wide"','class="c wide" style="width:100%"')).join('')}</div>` : `<div class="list">${list.map(row).join('')}</div>`}</div>`;
}
function renderBookings(){ if (!document.getElementById("t-bookings")) return;
 $('#t-bookings').innerHTML = `<h1 class="h" style="font-size:30px;margin:6px 0 14px">${esc(A.bkTitle||'Мои записи')}</h1>` + (bookings.length ? bookings.map((b,i)=>`<div class="bk"><img src="${b.img}" alt=""><div class="tx"><b>${esc(b.t)}</b><small>${esc(b.w)}</small><span class="st ${b.done?'done':''}">${esc(b.st)}</span>${b.done?'':`<div class="bka"><button class="btn sm ghost" data-demo="${esc(A.moveMsg||'Здесь клиент перенесёт запись сам — без звонка')}">Перенести</button><button class="btn sm" data-demo="${esc(A.routeMsg||'Здесь откроется маршрут в картах')}">${esc(A.routeLabel||'Маршрут')}</button></div>`}</div></div>`).join('') : '<p class="mut">Пока пусто</p>');
}
function renderProfile(){ if (!document.getElementById("t-profile")) return;
 const c = A.club;
 $('#t-profile').innerHTML = `<div style="display:flex;align-items:center;gap:12px;margin:6px 0 16px"><div class="av" style="width:56px;height:56px;font-size:20px">А</div><div><b style="font-size:19px;display:block">Анна</b><small class="mut">${esc(c.since)}</small></div></div>
 <div class="club"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div><small>${esc(c.k)}</small><div class="h">${esc(c.level)}</div></div><b style="font-size:13px;letter-spacing:.2em">${esc(A.name).toUpperCase()}</b></div><div><div style="display:flex;justify-content:space-between"><b style="font-size:26px">${esc(c.pts)}</b><small style="align-self:flex-end">${esc(c.next)}</small></div><div class="bar"><i style="width:${c.pct}%"></i></div><small>${esc(c.note)}</small></div></div>
 <div class="menu">${(A.perks||[]).map(p=>`<button class="mi" data-demo="${esc(p[2]||'Раздел работает в полной версии')}">${ic(p[0])}<span>${esc(p[1])}<small>${esc(p[3]||'')}</small></span>${ic('arrow')}</button>`).join('')}</div>
 <div class="menu"><button class="mi" data-demo="Здесь будет ваша личная ссылка — друг получает скидку, вы бонусы">${ic('share')}<span>Пригласить друга<small>${esc(A.refText||'−10% другу, бонусы вам')}</small></span>${ic('arrow')}</button><button class="mi on" data-tog>${ic('bell')}<span>Уведомления<small>статусы, напоминания, акции</small></span><i class="sw"></i></button><button class="mi" data-tog>${ic('globe')}<span>English<small>язык интерфейса</small></span><i class="sw"></i></button><button class="mi" data-demo="Здесь откроется чат с менеджером в Telegram">${ic('chat')}<span>Написать менеджеру<small>ответ за 5 минут</small></span>${ic('arrow')}</button></div>`;
}
function renderFav(){ if (!document.getElementById("t-fav")) return;
 const l = A.items.filter(i=>liked.has(i.id));
 $('#t-fav').innerHTML = `<h1 class="h" style="font-size:30px;margin:6px 0 14px">Избранное</h1>` + (l.length ? `<div class="grid2">${l.map(i=>card(i)).join('')}</div>` : `<p class="mut">Нажмите ♡ на карточке — сохраним здесь и сообщим о скидке.</p>`);
}
function render(){ renderHome(); renderCatalog(); renderBookings(); renderProfile(); if ($('#t-fav')) renderFav(); updCart(); }

// --- detail sheet ---
let sel = {};
const DAYS = ['вс','пн','вт','ср','чт','пт','сб'], MON = ['янв','фев','мар','апр','мая','июн','июл','авг','сен','окт','ноя','дек'];
function openItem(id){
 const it = item(id); if (!it) return;
 sel = {id, opt:0, adds:new Set(), day:1, slot:null, from:null, to:null, qty:1};
 drawSheet();
 $('#sheet').classList.add('on');
}
function total(){
 const it = item(sel.id); let base = it.price + ((it.opts||[])[sel.opt]?.[1]||0);
 const addSum = [...sel.adds].reduce((s,i)=>s+(it.adds[i][1]||0),0);
 if (A.mode==='dates'){ const n = sel.from&&sel.to ? sel.to-sel.from : 1; return {sum:(base+addSum)*n, n}; }
 if (A.mode==='cart') return {sum:(base+addSum)*sel.qty, n:sel.qty};
 return {sum:base+addSum, n:1};
}
function drawSheet(){
 const it = item(sel.id), t = total(), now = new Date(2026,11,10);
 const gal = [it.img, ...(it.g||[])];
 let book = '';
 if (A.mode==='slots'){
  book = `<div class="lbl">${esc(A.dayLbl||'Дата')}</div><div class="days">${Array.from({length:10},(_,i)=>{const d=new Date(now);d.setDate(d.getDate()+i);return `<button class="${sel.day===i?'on':''}" data-day="${i}"><small>${i===0?'сегодня':DAYS[d.getDay()]}</small><b>${d.getDate()}</b></button>`}).join('')}</div>
  <div class="lbl">${esc(A.slotLbl||'Время')}</div><div class="slots">${(A.slots||['10:00','11:30','13:00','14:30','16:00','17:30','19:00','20:30']).map((s,i)=>`<button ${(i+sel.day)%3===1?'disabled':''} class="${sel.slot===s?'on':''}" data-slot="${s}">${s}</button>`).join('')}</div>`;
 } else if (A.mode==='dates'){
  const first = new Date(2026,11,1).getDay(), off = (first+6)%7;
  book = `<div class="lbl">Декабрь 2026 · выберите даты</div><div class="cal">${['пн','вт','ср','чт','пт','сб','вс'].map(d=>`<small>${d}</small>`).join('')}${'<span></span>'.repeat(off)}${Array.from({length:31},(_,i)=>{const d=i+1, dis=d<10||[18,19].includes(d), cls = (d===sel.from||d===sel.to)?'end':(sel.from&&sel.to&&d>sel.from&&d<sel.to)?'in':'';return `<button ${dis?'disabled':''} class="${cls}" data-date="${d}">${d}</button>`}).join('')}</div>
  <p class="mut" style="font-size:13px;margin:8px 0 0">${sel.from&&sel.to?`${sel.from}–${sel.to} декабря · ${t.n} ${A.nightWord||'ночей'}`:'Нажмите дату начала и конца'}</p>`;
 } else if (A.mode==='cart'){
  book = `<div class="lbl">Количество</div><div class="qty"><button data-q="-1" aria-label="Меньше">${ic('minus')}</button><b>${sel.qty}</b><button data-q="1" aria-label="Больше">${ic('plus')}</button></div>`;
 }
 $('#sb').innerHTML = `<button class="x" data-close aria-label="Закрыть">${ic('x')}</button><div style="position:relative"><div class="gal">${gal.map(g=>`<img src="${g}" alt="">`).join('')}</div>${gal.length>1?`<div class="gdots">${gal.map(()=>'<i></i>').join('')}</div>`:''}</div>
 <div class="sbi"><div class="mut" style="font-size:13px;font-weight:600;text-transform:uppercase;letter-spacing:.08em">${esc(it.cat)}</div><h2 class="h" style="margin:4px 0 2px">${esc(it.t)}</h2><div class="mut">${esc(it.s)}</div>
 <div class="meta">${it.rating?`<span>${ic('star')}${it.rating} · ${it.n||48} отзывов</span>`:''}${(it.tags||[]).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
 ${it.desc?`<p class="desc">${esc(it.desc)}</p>`:''}
 ${it.opts?`<div class="lbl">${esc(A.optLbl||'Вариант')}</div><div class="opts">${it.opts.map((o,i)=>`<button class="opt ${sel.opt===i?'on':''}" data-opt="${i}"><i></i><span>${esc(o[0])}</span><small>${o[1]?'+'+cur(o[1]):'включено'}</small></button>`).join('')}</div>`:''}
 ${it.adds?`<div class="lbl">${esc(A.addLbl||'Добавить')}</div><div class="opts">${it.adds.map((o,i)=>`<button class="opt tg ${sel.adds.has(i)?'on':''}" data-addon="${i}"><i></i><span>${esc(o[0])}</span><small>${o[1]?'+'+cur(o[1]):'бесплатно'}</small></button>`).join('')}</div>`:''}
 ${book}
 <div class="total"><span class="mut">${esc(A.totalLbl||'Итого')}</span><b>${cur(t.sum)}</b></div>
 <div class="cta">${A.mode==='cart'?`<button class="btn w" data-tocart="1">${esc(A.addLabel||'В корзину')} · ${cur(t.sum)}</button>`:`<button class="btn w" data-pay>Оплатить ${cur(t.sum)}</button><button class="btn w ghost" data-book>${esc(A.bookLabel||'Забронировать, оплачу на месте')}</button>`}</div></div>`;
}
function success(t, lines){
 $('#sb').innerHTML = `<div class="ok"><div class="ci">${ic('check')}</div><h2 class="h">${esc(t)}</h2><p class="mut">${esc(A.okText||'Мы прислали подтверждение в чат. Напомним заранее.')}</p><div class="sum">${lines.map(l=>`<div><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join('')}</div><button class="btn w" data-close data-go="bookings">${esc(A.okBtn||'Мои записи')}</button></div>`;
 $('#sheet').classList.add('on');
}
function updCart(){
 const n = Object.values(cart).reduce((a,b)=>a+b,0), sum = Object.entries(cart).reduce((s,[id,q])=>s+item(id).price*q,0);
 const b = $('#cartbar'); if (!b) return;
 b.classList.toggle('on', n>0); b.querySelector('span').textContent = `${n} в корзине · ${A.eta||'30–40 мин'}`; b.querySelector('b').textContent = cur(sum);
}
function go(t){ tab = t; document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on', x.id==='t-'+t)); document.querySelectorAll('nav button').forEach(n=>n.classList.toggle('on', n.dataset.go===t)); $('main').scrollTop = 0; if (t==='fav') renderFav(); }

document.addEventListener('click', e => {
 const t = e.target.closest('button,[data-like],[data-add]'); if (!t){ if (e.target.id==='sheet') $('#sheet').classList.remove('on'); return; }
 const d = t.dataset;
 if (d.like){ e.stopPropagation(); liked.has(d.like)?liked.delete(d.like):liked.add(d.like); document.querySelectorAll(`[data-like="${d.like}"]`).forEach(x=>x.classList.toggle('on', liked.has(d.like))); if (liked.has(d.like)) push(A.name, A.likeMsg||'Сохранили. Сообщим, если появится скидка'); return; }
 if (d.add){ e.stopPropagation(); cart[d.add]=(cart[d.add]||0)+1; updCart(); return; }
 if ('close' in d){ $('#sheet').classList.remove('on'); }
 if (d.go){ go(d.go); return; }
 if (d.open){ openItem(d.open); return; }
 if (d.cat !== undefined){ cat = d.cat; if (document.getElementById('t-catalog') && (A.items.some(i=>i.cat===cat) || cat==='Все')) { renderCatalog(); go('catalog'); } else { t.parentElement.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===t)); } return; }
 if (d.story){ t.classList.add('seen'); push(A.name, (A.storyMsg||'История: ')+d.story); return; }
 if (d.person){ push(d.person, A.personMsg||'Ближайшее окно — завтра в 11:00'); return; }
 if (d.push){ const [a,b] = d.push.split('|'); push(a,b); return; }
 if ('tog' in d){ t.classList.toggle('on'); return; }
 if (d.opt){ sel.opt=+d.opt; drawSheet(); return; }
 if (d.addon){ const i=+d.addon; sel.adds.has(i)?sel.adds.delete(i):sel.adds.add(i); drawSheet(); return; }
 if (d.day){ sel.day=+d.day; sel.slot=null; drawSheet(); return; }
 if (d.slot){ sel.slot=d.slot; drawSheet(); return; }
 if (d.date){ const n=+d.date; if (!sel.from || sel.to || n<=sel.from){ sel.from=n; sel.to=null; } else sel.to=n; drawSheet(); return; }
 if (d.q){ sel.qty=Math.max(1, sel.qty+(+d.q)); drawSheet(); return; }
 if ('pay' in d){ demo(A.payMsg||'Здесь будет оплата картой, по СБП или в Telegram'); return; }
 if ('book' in d){
  const it = item(sel.id), tt = total();
  if (A.mode==='slots' && !sel.slot){ push(A.name, 'Выберите время — свободные окна подсвечены'); return; }
  if (A.mode==='dates' && !(sel.from&&sel.to)){ push(A.name, 'Выберите даты заезда и выезда'); return; }
  const dd = new Date(2026,11,10+(sel.day||0));
  const when = A.mode==='slots' ? `${dd.getDate()} ${MON[dd.getMonth()]}, ${sel.slot}` : A.mode==='dates' ? `${sel.from}–${sel.to} дек` : 'сегодня';
  bookings.unshift({t:it.t, w:when+' · '+(A.place||''), st:'Подтверждено', img:it.img, d:String(A.mode==='dates'?sel.from:dd.getDate()), m:'дек'});
  renderBookings(); renderHome();
  success(A.okTitle||'Готово!', [[A.okWhat||'Что', it.t+((it.opts&&sel.opt)?' · '+it.opts[sel.opt][0]:'')],['Когда', when],['Сумма', cur(tt.sum)+(A.payLater?' · '+A.payLater:'')]]);
  setTimeout(()=>push(A.name, (A.bookPush||'Запись подтверждена: {t}').replace('{t}', it.t+', '+when)), 1600);
  return;
 }
 if (d.tocart){ cart[sel.id]=(cart[sel.id]||0)+sel.qty; updCart(); $('#sheet').classList.remove('on'); push(A.name, `${item(sel.id).t} — в корзине`); return; }
 if (t.id==='cartbar'){ const lines = Object.entries(cart).map(([id,q])=>[`${item(id).t} × ${q}`, cur(item(id).price*q)]); const sum = Object.entries(cart).reduce((s,[id,q])=>s+item(id).price*q,0);
  $('#sb').innerHTML = `<button class="x" data-close aria-label="Закрыть">${ic('x')}</button><div class="sbi" style="padding-top:64px"><h2 class="h">Ваш заказ</h2><div class="sum">${lines.map(l=>`<div><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join('')}<div><span>Доставка</span><b>${esc(A.delivery||'бесплатно')}</b></div></div><div class="lbl">Когда</div><div class="opts"><button class="opt on" data-opt2><i></i><span>Как можно скорее</span><small>${esc(A.eta||'30–40 мин')}</small></button><button class="opt" data-opt2><i></i><span>Ко времени</span><small>предзаказ</small></button></div><div class="total"><span class="mut">Итого</span><b>${cur(sum)}</b></div><div class="cta"><button class="btn w" data-pay>Оплатить ${cur(sum)}</button><button class="btn w ghost" data-order>Оплачу курьеру</button></div></div>`;
  $('#sheet').classList.add('on'); return; }
 if ('opt2' in d){ t.parentElement.querySelectorAll('.opt').forEach(x=>x.classList.toggle('on', x===t)); return; }
 if ('order' in d){ const sum = Object.entries(cart).reduce((s,[id,q])=>s+item(id).price*q,0); bookings.unshift({t:'Заказ №'+(4800+bookings.length), w:'Готовим · '+(A.eta||'30–40 мин'), st:'Готовится', img:item(Object.keys(cart)[0]).img, d:'10', m:'дек'}); cart={}; updCart(); renderBookings(); success('Заказ принят!', [['Сумма', cur(sum)],['Доставка', A.eta||'30–40 мин'],['Оплата','курьеру']]); setTimeout(()=>push(A.name, 'Повар начал готовить ваш заказ 🔥'), 1600); setTimeout(()=>push(A.name, 'Курьер в пути — будет через 12 минут'), 6500); return; }
});

const KLOGO = {
 vs:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#050505"/><text x="24" y="28" text-anchor="middle" font-family="Manrope,Arial" font-weight="200" font-size="15" letter-spacing="4" fill="#fff">VS</text><rect x="15" y="33" width="18" height="2" rx="1" fill="#ff6a2b"/></svg>',
 car:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#1f4cff"/><text x="21" y="32" text-anchor="middle" font-family="Manrope,Arial" font-weight="800" font-size="24" fill="#fff">d</text><circle cx="33" cy="30" r="3" fill="#fff"/></svg>',
 villa:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#0f766e"/><circle cx="24" cy="21" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 31c3.5 0 3.5-2 7-2s3.5 2 7 2 3.5-2 7-2 3.5 2 7 2M14 36c2.7 0 2.7-1.6 5.4-1.6S22 36 24 36s2.7-1.6 5.4-1.6S32 36 34 36" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
 tours:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#0b2545"/><path d="M24 11v20M24 12l9 15h-9z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 33h24l-3 4H15z" fill="#fff"/></svg>',
 food:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#e4572e"/><path d="M24 37c-6 0-10-4-10-9 0-5 4-8 6-13 2.5 2.5 4 4.5 4 7 1.5-1.5 2.3-3 2.8-5 3.3 2.7 7.2 6 7.2 11 0 5-4 9-10 9z" fill="#fff"/><ellipse cx="24" cy="30" rx="3" ry="4.2" fill="#e4572e"/></svg>',
 beauty:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#f3ebe2"/><text x="24" y="31" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-style="italic" font-weight="500" font-size="21" fill="#2a211c">BR</text><path d="M15 35h18" stroke="#b9a08a" stroke-width="1"/></svg>',
 clinic:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#4d6b57"/><path d="M24 12s9 9.5 9 16a9 9 0 0 1-18 0c0-6.5 9-16 9-16z" fill="none" stroke="#fff" stroke-width="2"/><path d="M24 22v13M24 28l4-3" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
 fitness:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#050505"/><circle cx="24" cy="24" r="13" fill="none" stroke="#ff2d55" stroke-width="3.5" stroke-dasharray="62 82" stroke-linecap="round" transform="rotate(-90 24 24)"/><circle cx="24" cy="24" r="8.5" fill="none" stroke="#b6f22e" stroke-width="3.5" stroke-dasharray="40 54" stroke-linecap="round" transform="rotate(-90 24 24)"/><circle cx="24" cy="24" r="4" fill="none" stroke="#64d2ff" stroke-width="3" stroke-dasharray="18 26" stroke-linecap="round" transform="rotate(-90 24 24)"/></svg>',
 music:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#c04bc9"/><g stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M13 21v6M18.5 16v16M24 12v24M29.5 17v14M35 21v6"/></g></svg>',
 aventra:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#131c33"/><path d="M14 35 24 13l10 22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/><path d="M18 28h12" stroke="#7aa2ff" stroke-width="2.4" stroke-linecap="round"/></svg>',
 karmi:'<svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#2a1840"/><path d="M28 13a11 11 0 1 0 7 19 9 9 0 0 1-7-19z" fill="#fff"/><path d="m33 14 1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z" fill="#fff"/></svg>'
};
const SLUG = (location.pathname.match(/apps\/([^/]+)\//)||[])[1];
const PICO = KLOGO[SLUG] ? KLOGO[SLUG] : esc(A.pushIcon||A.name.slice(0,2));
// --- build shell ---
document.body.insertAdjacentHTML('afterbegin', `<div id="sp"><div class="lg">${A.logo||esc(A.name)}</div><small>${esc(A.tagline||'')}</small></div>
<div class="app"><main>${A.nav.map(n=>`<section class="tab ${n.id===tab?'on':''}" id="t-${n.id}"></section>`).join('')}</main>
${A.mode==='cart'?`<button class="cartbar" id="cartbar"><span></span><b></b></button>`:''}
<nav class="${A.navStyle||''}">${A.nav.map(n=>`<button class="${n.id===tab?'on':''}" data-go="${n.id}">${ic(n.icon)}<span>${esc(n.label)}</span></button>`).join('')}</nav></div>
<div class="sheet" id="sheet"><div class="sb" id="sb"></div></div>
<div id="push" role="status"><div class="pi${KLOGO[SLUG]?' lgi':''}">${PICO}</div><div style="flex:1"><b id="pT"></b><small id="pX"></small></div><em>сейчас</em></div>`);
render();
{ const c = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); const m = c.match(/#(..)(..)(..)/); if (m && (parseInt(m[1],16)+parseInt(m[2],16)+parseInt(m[3],16)) < 200) document.body.classList.add('dark-nav'); }
{ let last = 0; $('main').addEventListener('scroll', e => { const y = e.target.scrollTop; if (y > last + 8 && y > 140) document.body.classList.add('mini'); else if (y < last - 8 || y < 60) document.body.classList.remove('mini'); last = y; }, {passive:true}); }
setTimeout(()=>$('#sp').classList.add('out'), 1300);
if (A.pushes) A.pushes.forEach((p,i)=>setTimeout(()=>push(p[0],p[1]), 3200 + i*6000));
})();
