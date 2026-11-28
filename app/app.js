// تطبيق ويب القصر الفكتوري — نفس سيرفر تطبيق الأندرويد (Firebase)
const PROJECT = 'victorian-palace', KEY = 'AIzaSyCRUw0lnhyqfCYTTt25cPbLAR5ooxiU0JE';
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const LAT = 33.371612548828125, LNG = 44.368324279785156;
const RTL = { ar: 1, ckb: 1, fa: 1 };
const WEB = {
  ar: { install: 'ثبّت التطبيق', installTitle: 'ثبّت القصر الفكتوري على موبايلك', iosSteps: 'بالآيفون: اضغط زر المشاركة ⬆️ بالأسفل، وبعدها «إضافة إلى الشاشة الرئيسية» ➕', androidHint: 'لعروض القرب ونقاط الزيارة نزّل تطبيق الأندرويد', close: 'إغلاق', loading: 'لحظة...' },
  en: { install: 'Install app', installTitle: 'Add The Victorian Palace to your phone', iosSteps: 'On iPhone: tap Share ⬆️ at the bottom, then “Add to Home Screen” ➕', androidHint: 'For nearby offers and visit points, get the Android app', close: 'Close', loading: 'Loading...' },
};
const W = () => WEB[lang] || WEB.en;

// ---------- أدوات ----------
const $ = s => document.querySelector(s);
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(k, v); }
  kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
const f = (t, ...a) => a.reduce((r, v, i) => r.replaceAll('%' + (i + 1), v), t);
const store = { get: (k, d) => { try { const v = localStorage.getItem('vp_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('vp_' + k, JSON.stringify(v)); } catch {} } };
const sv = v => ({ stringValue: v }), iv = v => ({ integerValue: String(v) });
const fs = (fields, k) => fields?.[k]?.stringValue ?? '', fi = (fields, k) => Number(fields?.[k]?.integerValue ?? 0);
async function api(method, path, body) {
  const r = await fetch(path.startsWith('http') ? path : `${DOCS}${path}${path.includes('?') ? '&' : '?'}key=${KEY}`,
    { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
  return r.json();
}
const newId = (n = 20) => Array.from({ length: n }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 32)]).join('');

// ---------- الحالة ----------
let S = {}, lang = store.get('lang', (navigator.language || 'ar').slice(0, 2) === 'en' ? 'en' : 'ar');
let C = null, tab = 'home';
const money = v => v.toLocaleString('en-US') + (RTL[lang] ? ' د.ع' : ' IQD');
const hour = x => { x = ((x % 24) + 24) % 24; if (S.am === S.pm) return x + ' h'; return x === 0 ? '12 ' + S.midnight : x === 12 ? '12 ' + S.noon : x < 12 ? x + ' ' + S.am : (x - 12) + ' ' + S.pm; };
const isOpen = (hr, o, c) => o < c ? hr >= o && hr < c : hr >= o || hr < c;
const emo = c => ({ 'قهوة ساخنة': '☕', 'مشروبات ساخنة': '🍫', 'قهوة باردة': '🧊', 'سموذي': '🥤', 'عصائر': '🍊', 'موهيتو': '🍃', 'ميلك شيك': '🥛', 'الشاي المثلج': '🍑', 'قهوة مختصة': '🫘', 'فرابيه': '🍨', 'المخبوزات': '🥐', 'الحلويات': '🍰', 'أركيلة': '💨' })[c] || '✦';

async function loadContent() {
  try { const d = await api('GET', '/app/content'); C = JSON.parse(d.fields.json.stringValue); store.set('content', C); }
  catch { C = store.get('content', null); }
  if (!C) C = { name: 'القصر الفكتوري', openHour: 12, closeHour: 24, menu: [], news: [], whatsapp: '', phone: '', offerTitle: 'خصم 10٪', offerText: '', cinemaHalls: 4, cinemaSeats: 5, cinemaText: '', cinemaPrice: '', about: '', website: 'https://victorianpalace.net', instagram: 'https://www.instagram.com/victorian.palace.iq', reviewUrl: `https://www.google.com/maps/search/?api=1&query=${LAT},${LNG}`, happyEnabled: false };
}

// ---------- الهيكل ----------
function setLang(l) {
  lang = l; store.set('lang', l); S = window.STR[l] || window.STR.ar;
  document.documentElement.lang = l; document.documentElement.dir = RTL[l] ? 'rtl' : 'ltr'; render();
}
function header(title, sub) { return h('div', { class: 'hdr' }, h('div', { class: 'en' }, '✦  THE VICTORIAN PALACE  ✦'), h('h1', {}, title), sub ? h('p', {}, sub) : null, h('div', { class: 'bar' })); }
function nav() {
  const items = [['home', '🏠', S.home], ['menu', '🍽', S.menu], ['reels', '▶', S.reels], ['cinema', '🎬', S.cinema], ['about', 'ℹ', S.about]];
  return h('nav', {}, items.map(([k, i, t]) => h('button', { class: tab === k ? 'on' : '', onclick: () => { tab = k; render(); scrollTo(0, 0); } }, h('span', { class: 'ic' }, i), h('span', {}, t))));
}
function render() {
  const app = $('#app'); app.innerHTML = '';
  const page = { home: Home, menu: Menu, reels: Reels, cinema: Cinema, about: About }[tab]();
  app.append(h('main', { class: tab === 'reels' ? 'reelsmain' : '' }, page), nav());
}

// ---------- التثبيت ----------
let deferred = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; render(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function installCard() {
  if (standalone()) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return h('div', { class: 'card install' }, h('b', {}, '📲 ' + W().installTitle),
    ios ? h('p', {}, W().iosSteps) : null,
    !ios ? h('button', { class: 'btn gold', onclick: async () => { if (deferred) { deferred.prompt(); deferred = null; } else alert(W().iosSteps); } }, W().install) : null);
}

// ---------- الرئيسية ----------
function Home() {
  const hr = new Date().getHours(), open = isOpen(hr, C.openHour, C.closeHour);
  const happy = C.happyEnabled && hr >= C.happyFrom && hr < C.happyTo;
  const hello = hr >= 5 && hr <= 11 ? S.morning : hr <= 16 ? S.day : S.evening;
  const langSel = h('select', { class: 'lang', onchange: e => setLang(e.target.value) },
    [['ar', 'العربية'], ['en', 'English'], ['ckb', 'کوردی'], ['tr', 'Türkçe'], ['fa', 'فارسی'], ['fr', 'Français']].map(([c, n]) => h('option', { value: c, selected: c === lang ? '' : false }, n)));
  return h('div', {},
    h('div', { class: 'hero' }, h('div', { class: 'row' }, h('span', { class: 'muted' }, hello), langSel),
      h('h1', {}, C.name), h('div', { class: 'en' }, 'COFFEE HOUSE · PRIVATE CINEMA'),
      h('div', { class: 'pill' }, h('i', { class: open ? 'dot on' : 'dot' }), open ? f(S.openUntil, hour(C.closeHour)) : f(S.closedOpens, hour(C.openHour)))),
    h('div', { class: 'pad up' },
      h('div', { class: 'card vid', html: '<div class="crownbox"><svg viewBox="0 0 200 160" width="110"><defs><linearGradient id="cgw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset="1" stop-color="#b8862b"/></linearGradient></defs><path d="M20 130 L35 50 L70 95 L100 25 L130 95 L165 50 L180 130 Z" fill="url(#cgw)"/><rect x="18" y="133" width="164" height="18" rx="4" fill="url(#cgw)"/><circle cx="100" cy="108" r="10" fill="#8c1c33"/></svg><b>القصر الفكتوري</b><span>COFFEE HOUSE · CINEMA</span></div>' }),
      happy ? h('div', { class: 'card happy' }, h('b', {}, '✨ ' + S.happyNow), h('p', {}, C.happyText)) : null,
      h('div', { class: 'card offer' }, h('div', {}, h('small', {}, S.offerLabel), h('h2', {}, C.offerTitle), h('p', {}, C.offerText)), h('span', { class: 'big' }, '☕')),
      installCard(),
      h('div', { class: 'tiles' },
        tile('🍽', S.menu, () => { tab = 'menu'; render(); }), tile('▶', S.reels, () => { tab = 'reels'; render(); }),
        tile('🎬', S.cinema, () => { tab = 'cinema'; render(); }), tile('📍', S.directions, () => open_(`https://www.google.com/maps/search/?api=1&query=${LAT},${LNG}`))),
      C.news?.length ? h('h3', {}, S.news) : null,
      ...(C.news || []).map(n => h('div', { class: 'card news' }, h('div', { class: 'row' }, h('b', {}, '📣 ' + n.t), h('small', {}, n.d || '')), n.b ? h('p', {}, n.b) : null)),
      C.phone ? h('a', { class: 'btn outline', href: 'tel:' + C.phone }, '📞 ' + S.call) : null,
      h('p', { class: 'muted center' }, '🤖 ' + W().androidHint)));
}
const tile = (i, t, fn) => h('button', { class: 'tile', onclick: fn }, h('span', { class: 'ti' }, i), h('span', {}, t));
const open_ = u => window.open(u, '_blank', 'noopener');

// ---------- المنيو والطلبات ----------
let cart = new Map(), cat = null;
function Menu() {
  const items = (C.menu || []).filter(i => i.a !== false);
  const cats = [...new Set(items.map(i => i.c))]; if (!cats.includes(cat)) cat = cats[0];
  const wrap = h('div', {}, header(S.menu), myOrdersBox(),
    h('div', { class: 'chips' }, cats.map(c => h('button', { class: c === cat ? 'chip on' : 'chip', onclick: () => { cat = c; render(); } }, emo(c) + '  ' + c))),
    h('div', { class: 'pad list' }, items.filter(i => i.c === cat).map(itemCard)));
  const n = [...cart.values()].reduce((a, b) => a + b, 0);
  if (n) {
    const total = [...cart].reduce((s, [k, q]) => s + byKey(k).p * q, 0);
    wrap.append(h('div', { class: 'cartbar' }, h('div', {}, h('small', {}, f(S.products, n)), h('b', {}, money(total))),
      C.whatsapp ? h('button', { class: 'btn outline sm', onclick: () => open_(`https://wa.me/${C.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(summary(true, total))}`) }, S.whatsapp) : null,
      h('button', { class: 'btn gold', onclick: () => orderDialog(total) }, S.orderNow)));
  }
  return wrap;
}
const key = i => i.c + '|' + i.n, byKey = k => C.menu.find(i => key(i) === k);
function summary(withHead, total) {
  const lines = [...cart].map(([k, q]) => `• ${byKey(k).n} × ${q}`).join('\n');
  return withHead ? `${S.orderHead}\n${lines}\n${S.total}: ${money(total)}` : lines;
}
function itemCard(i) {
  const q = cart.get(key(i)) || 0;
  return h('div', { class: 'card item' + (q ? ' sel' : '') },
    h('div', { class: 'thumb' }, emo(i.c), i.i ? h('img', { src: i.i, loading: 'lazy', alt: i.n, onerror: e => e.target.remove() }) : null),
    h('div', { class: 'grow' }, h('b', {}, i.n), i.d ? h('p', {}, i.d) : null,
      h('div', { class: 'row start' }, h('span', { class: 'price' }, money(i.p)),
        h('button', { class: 'link', title: S.share, onclick: () => share(f(S.shareItem, i.n, C.name, location.href)) }, '↗'))),
    q ? h('div', { class: 'qty' }, h('button', { onclick: () => { q <= 1 ? cart.delete(key(i)) : cart.set(key(i), q - 1); render(); } }, '−'), h('b', {}, q),
      h('button', { onclick: () => { cart.set(key(i), Math.min(q + 1, 50)); render(); } }, '+'))
      : h('button', { class: 'add', onclick: () => { cart.set(key(i), 1); render(); } }, '+'));
}
function share(text) { if (navigator.share) navigator.share({ text }).catch(() => {}); else { navigator.clipboard?.writeText(text); alert('✓'); } }

function modal(title, body, actions) {
  const bg = h('div', { class: 'modal', onclick: e => e.target === bg && bg.remove() },
    h('div', { class: 'sheet' }, h('h3', {}, title), body, h('div', { class: 'row end' }, actions(() => bg.remove()))));
  document.body.append(bg); return bg;
}
function orderDialog(total) {
  const name = h('input', { placeholder: S.yourName, value: store.get('name', '') });
  const note = h('input', { placeholder: S.tableNote });
  const err = h('p', { class: 'err' });
  modal(S.orderInApp, h('div', {}, h('pre', {}, summary(false)), h('b', {}, `${S.total}: ${money(total)}`), name, note, err), close => [
    h('button', { class: 'btn outline', onclick: close }, S.cancel),
    h('button', { class: 'btn gold', onclick: async e => {
      if (!name.value.trim()) { name.focus(); return; }
      e.target.disabled = true; e.target.textContent = S.wait;
      const id = newId();
      try {
        await api('POST', `/orders?documentId=${id}`, { fields: { items: sv(summary(false).slice(0, 1500)), total: iv(total), name: sv(name.value.trim().slice(0, 60)),
          note: sv(note.value.trim().slice(0, 200)), status: sv('new'), ts: iv(Date.now()) } });
        store.set('name', name.value.trim());
        store.set('orders', [{ id, l: summary(false).replace(/\n/g, ' '), s: 'new', t: Date.now() }, ...store.get('orders', [])].slice(0, 20));
        cart.clear(); close(); render(); notifyPerm();
      } catch { err.textContent = S.sendFail; e.target.disabled = false; e.target.textContent = S.sendOrder; }
    } }, S.sendOrder)]);
}
function myOrdersBox() {
  const act = store.get('orders', []).filter(o => ['new', 'preparing', 'ready'].includes(o.s) && Date.now() - o.t < 12 * 3600e3);
  if (!act.length) return null;
  return h('div', { class: 'pad' }, act.map(o => {
    const [t, c] = o.s === 'preparing' ? [S.stPreparing, '#B45309'] : o.s === 'ready' ? [S.stReady, '#15803D'] : [S.stNew, '#4A1C2B'];
    return h('div', { class: 'card status', style: `border-color:${c}` }, h('div', { class: 'grow' }, h('small', {}, S.myOrders), h('p', {}, o.l)), h('b', { style: `color:${c}` }, t));
  }));
}
async function pollOrders() {
  let changed = false;
  const list = store.get('orders', []);
  for (const o of list.filter(o => ['new', 'preparing', 'ready'].includes(o.s) && Date.now() - o.t < 24 * 3600e3)) {
    try { const d = await api('GET', `/orders/${o.id}`); const s = fs(d.fields, 'status');
      if (s && s !== o.s) { o.s = s; changed = true; if (s === 'ready') localNotify(S.readyNotif, S.readyText); } } catch {}
  }
  const bk = store.get('bookings', []);
  for (const b of bk.filter(b => b.s === 'new' || b.s === 'confirmed')) {
    try { const d = await api('GET', `/bookings/${b.id}`); const s = fs(d.fields, 'status');
      if (s && s !== b.s) { b.s = s; changed = true; localNotify(s === 'confirmed' ? S.bkNotif : S.stCancelled + ' ❌', b.l); } } catch {}
  }
  if (changed) { store.set('orders', list); store.set('bookings', bk); if (tab === 'menu' || tab === 'cinema') render(); }
}
function notifyPerm() { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }
function localNotify(t, b) {
  try { if (Notification.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification(t, { body: b, icon: 'icon-192.png' })); } catch {}
}

// ---------- الريلز ----------
function Reels() {
  const box = h('div', { class: 'reels' }, h('p', { class: 'center muted pad' }, W().loading));
  api('GET', '/reels?pageSize=100').then(d => {
    const list = (d.documents || []).map(x => ({ id: x.name.split('/').pop(), url: fs(x.fields, 'url'), cap: fs(x.fields, 'caption'), likes: fi(x.fields, 'likes'), ts: fi(x.fields, 'ts') }))
      .sort((a, b) => b.ts - a.ts);
    box.innerHTML = '';
    if (!list.length) { box.append(h('p', { class: 'center pad', style: 'color:#fff' }, S.noReels)); return; }
    const liked = store.get('likes', {});
    list.forEach(r => {
      const v = h('video', { src: r.url, loop: '', playsinline: '', muted: '', preload: 'metadata', onclick: e => { const vv = e.target; vv.muted = false; vv.paused ? vv.play() : vv.pause(); } });
      const cnt = h('b', {}, r.likes);
      const heart = h('button', { class: 'rb' + (liked[r.id] ? ' liked' : ''), onclick: async () => {
        const now = !liked[r.id]; liked[r.id] = now; store.set('likes', liked); heart.classList.toggle('liked', now);
        cnt.textContent = Math.max(0, +cnt.textContent + (now ? 1 : -1));
        api('POST', `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:commit?key=${KEY}`,
          { writes: [{ transform: { document: `projects/${PROJECT}/databases/(default)/documents/reels/${r.id}`, fieldTransforms: [{ fieldPath: 'likes', increment: iv(now ? 1 : -1) }] } }] }).catch(() => {});
      } }, '❤');
      const sh = h('button', { class: 'rb', onclick: async () => {
        const text = f(S.shareAppText, C.name, location.href);
        try { const blob = await (await fetch(r.url)).blob(); const file = new File([blob], 'victorian-palace.mp4', { type: 'video/mp4' });
          if (navigator.canShare?.({ files: [file] })) return await navigator.share({ files: [file], text }); } catch {}
        share(text + '\n' + r.url);
      } }, '➤');
      box.append(h('section', { class: 'reel' }, v, h('div', { class: 'side' }, heart, cnt, sh, h('small', {}, S.shareStory)), r.cap ? h('div', { class: 'rcap' }, r.cap) : null));
    });
    const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target.querySelector('video'); e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }), { threshold: .6 });
    box.querySelectorAll('.reel').forEach(s => io.observe(s));
  }).catch(() => { box.innerHTML = ''; box.append(h('p', { class: 'center pad', style: 'color:#fff' }, S.sendFail)); });
  return box;
}

// ---------- السينما ----------
let cday = 0, chall = 1, ckind = 0, cpeople = 2;
function Cinema() {
  const kinds = [['🎬', S.kFilm], ['🎤', S.kKaraoke], ['🎮', S.kGames], ['🎂', S.kEvent]];
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const grid = h('div', { class: 'slots' }, h('p', { class: 'muted' }, W().loading));
  const close = C.closeHour <= C.openHour ? C.closeHour + 24 : C.closeHour;
  const nowH = new Date().getHours();
  const hours = []; for (let x = C.openHour; x < close; x++) { const hh = x % 24; if (cday !== 0 || hh > nowH || hh < C.openHour) hours.push(hh); }
  const date = iso(days[cday]);
  fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery?key=${KEY}`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'slots' }], where: { fieldFilter: { field: { fieldPath: 'date' }, op: 'EQUAL', value: sv(date) } } } }) })
    .then(r => r.json()).then(arr => {
      const taken = new Set(arr.filter(x => x.document).map(x => `${fi(x.document.fields, 'hall')}_${fi(x.document.fields, 'hour')}`));
      grid.innerHTML = '';
      hours.forEach(hh => { const busy = taken.has(`${chall}_${hh}`);
        grid.append(h('button', { class: busy ? 'slot busy' : 'slot', disabled: busy ? '' : false, onclick: () => bookDialog(date, hh, kinds[ckind][1]) },
          h('b', {}, hour(hh)), h('small', {}, busy ? S.taken : S.free))); });
    }).catch(() => grid.innerHTML = `<p class="err">${S.sendFail}</p>`);
  const mine = store.get('bookings', []).filter(b => b.s !== 'cancelled' && Date.now() - b.t < 14 * 864e5);
  return h('div', {}, header(S.cinemaTitle, 'PRIVATE CINEMA · Dolby Atmos'),
    h('div', { class: 'pad' },
      h('div', { class: 'stats' }, [[C.cinemaHalls, S.halls], [C.cinemaSeats, S.seatsPerHall], ['Atmos', 'Dolby']].map(([v, l]) => h('div', {}, h('b', {}, v), h('small', {}, l)))),
      C.cinemaText ? h('div', { class: 'card' }, h('p', {}, C.cinemaText)) : null,
      h('h3', {}, S.book),
      h('div', { class: 'kinds' }, kinds.map(([e, k], i) => h('button', { class: i === ckind ? 'kind on' : 'kind', onclick: () => { ckind = i; render(); } }, h('span', {}, e), k))),
      h('div', { class: 'card row' }, h('span', {}, S.people), h('div', { class: 'qty' },
        h('button', { onclick: () => { cpeople = Math.max(1, cpeople - 1); render(); } }, '−'), h('b', {}, cpeople),
        h('button', { onclick: () => { cpeople = Math.min(C.cinemaSeats || 5, cpeople + 1); render(); } }, '+'))),
      h('h3', {}, S.pickTime),
      h('div', { class: 'chips inl' }, days.map((d, i) => h('button', { class: i === cday ? 'chip on' : 'chip', onclick: () => { cday = i; render(); } },
        i === 0 ? S.today : i === 1 ? S.tomorrow : `${d.getDate()}/${d.getMonth() + 1}`))),
      h('div', { class: 'chips inl' }, [...Array(Math.min(12, C.cinemaHalls || 4))].map((_, i) => h('button', { class: i + 1 === chall ? 'chip on' : 'chip', onclick: () => { chall = i + 1; render(); } }, `${S.hall} ${i + 1}`))),
      grid,
      C.cinemaPrice ? h('p', { class: 'muted' }, C.cinemaPrice) : null,
      mine.length ? h('h3', {}, S.myBookings) : null,
      ...mine.map(b => h('div', { class: 'card row' }, h('span', {}, b.l), h('b', { style: `color:${b.s === 'confirmed' ? '#15803D' : '#4A1C2B'}` }, b.s === 'confirmed' ? S.bkConfirmed : S.bkNew))),
      C.whatsapp ? h('a', { class: 'btn outline', target: '_blank', href: `https://wa.me/${C.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(`${S.cinemaMsg}\n${S.kindLabel}: ${kinds[ckind][1]}\n${S.people}: ${cpeople}`)}` }, S.orWhatsapp) : null));
}
function bookDialog(date, hh, kind) {
  const d = new Date(date); const label = `🎬 ${kind} · ${S.hall} ${chall} · ${d.getDate()}/${d.getMonth() + 1} · ${hour(hh)} · 👥${cpeople}`;
  const name = h('input', { placeholder: S.yourName, value: store.get('name', '') });
  const phone = h('input', { placeholder: S.phone, type: 'tel', value: store.get('phone', '') });
  const err = h('p', { class: 'err' });
  modal(S.confirm, h('div', {}, h('p', {}, label), name, phone, err), close => [
    h('button', { class: 'btn outline', onclick: close }, S.cancel),
    h('button', { class: 'btn gold', onclick: async e => {
      const ph = phone.value.replace(/[^\d+]/g, '').slice(0, 15);
      if (!name.value.trim() || ph.length < 7) { err.textContent = S.yourName + ' / ' + S.phone; return; }
      e.target.disabled = true; e.target.textContent = S.wait;
      const id = newId(), slot = `${date}_h${chall}_${hh}`;
      try {
        await api('POST', `/slots?documentId=${slot}`, { fields: { date: sv(date), hall: iv(chall), hour: iv(hh), bookingId: sv(id) } });
      } catch (x) { err.textContent = x.status === 409 ? S.slotTaken : S.sendFail; e.target.disabled = false; e.target.textContent = S.confirm; if (x.status === 409) render(); return; }
      try {
        await api('POST', `/bookings?documentId=${id}`, { fields: { date: sv(date), hall: iv(chall), hour: iv(hh), kind: sv(kind.slice(0, 40)), people: iv(cpeople),
          name: sv(name.value.trim().slice(0, 60)), phone: sv(ph), status: sv('new'), ts: iv(Date.now()) } });
        store.set('name', name.value.trim()); store.set('phone', ph);
        store.set('bookings', [{ id, l: label, s: 'new', t: Date.now() }, ...store.get('bookings', [])].slice(0, 20));
        close(); render(); notifyPerm();
      } catch { err.textContent = S.sendFail; e.target.disabled = false; }
    } }, S.confirm)]);
}

// ---------- عنّا والتقييم ----------
function About() {
  return h('div', {}, header(S.about, S.aboutSub), h('div', { class: 'pad' },
    h('div', { class: 'card' }, h('b', {}, '♛  ' + C.name), h('p', {}, C.about)),
    h('div', { class: 'row gap' }, h('button', { class: 'btn gold grow', onclick: rateDialog }, '⭐ ' + S.rateUs),
      h('button', { class: 'btn outline grow', onclick: () => share(f(S.shareAppText, C.name, location.href)) }, '↗ ' + S.shareApp)),
    h('div', { class: 'card info' },
      infoRow('🕐', S.hours, f(S.hoursVal, hour(C.openHour), hour(C.closeHour))),
      infoRow('📍', S.address, S.addressVal, `https://www.google.com/maps/search/?api=1&query=${LAT},${LNG}`),
      C.phone ? infoRow('📞', S.call, C.phone, 'tel:' + C.phone) : null,
      infoRow('📷', 'Instagram', '@victorian.palace.iq', C.instagram),
      infoRow('🌐', S.website, (C.website || '').replace('https://', ''), C.website)),
    h('div', { class: 'card' }, h('b', {}, '🛡 ' + S.privacy), h('p', {}, S.privacyText),
      h('a', { href: '../privacy.html', target: '_blank' }, 'Privacy Policy')),
    installCard(),
    h('p', { class: 'muted center' }, 'Web v1.0 · © 2026 The Victorian Palace')));
}
const infoRow = (i, t, v, href) => h(href ? 'a' : 'div', { class: 'irow', href, target: href && !href.startsWith('tel') ? '_blank' : null },
  h('span', { class: 'ii' }, i), h('div', {}, h('small', {}, t), h('b', {}, v)));
function rateDialog() {
  let stars = 0; const comment = h('textarea', { placeholder: S.improve, rows: 2, style: 'display:none' });
  const st = h('div', { class: 'stars' }, [1, 2, 3, 4, 5].map(i => h('button', { onclick: () => { stars = i; st.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j < i)); comment.style.display = i <= 3 ? 'block' : 'none'; } }, '★')));
  modal(S.rateTitle, h('div', {}, st, comment), close => [
    h('button', { class: 'btn outline', onclick: close }, S.later),
    h('button', { class: 'btn gold', onclick: () => {
      if (!stars) return;
      api('POST', '/ratings', { fields: { stars: iv(stars), comment: sv(comment.value.slice(0, 490)), ts: iv(Date.now()) } }).catch(() => {});
      close(); if (stars >= 4) open_(C.reviewUrl); else alert(S.rateThanks + '\n' + S.rateThanksText);
    } }, S.send)]);
}

// ---------- التشغيل ----------
(async () => {
  S = window.STR[lang] || window.STR.ar; document.documentElement.dir = RTL[lang] ? 'rtl' : 'ltr';
  await loadContent();
  setTimeout(() => $('#splash')?.classList.add('gone'), 1600);
  setLang(lang);
  setInterval(pollOrders, 12000); pollOrders();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loadContent().then(() => tab !== 'reels' && render()); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
