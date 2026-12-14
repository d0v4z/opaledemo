/* Yalla Website · client admin panel (shared by client sites).
   The page sets window.ADMIN = { site, name, logo, base, seed(), badges, branches, siteUrl }.
   Data lives in the "Yalla Clients" Supabase project. The publishable key is public on purpose:
   visitors can only read the menu. Every change needs the admin password, checked on the server. */
(() => {
  const C = window.ADMIN;
  const DB = { url: 'https://uzlgaitfdvprzfphberr.supabase.co', key: 'sb_publishable_BR8Z7UgQWWT9h4SrDeAiIw_vnrzltJC' };
  const PK = 'yca-pass-' + C.site;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CUR = C.cur || 'USD';
  const money = n => n == null || n === '' ? '—' : C.money ? C.money(n) : '$' + (+n).toFixed(+n % 1 ? 2 : 0);
  const uid = p => (p || 'x') + '-' + Math.random().toString(36).slice(2, 7);
  const slug = s => (String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'item');
  const imgSrc = s => !s ? '' : /^(https?:|data:)/.test(s) ? s : (C.base || '../') + s;
  const app = document.getElementById('app');
  document.documentElement.style.setProperty('--acc', C.color || '#D98C4E');

  const S = { pass: sessionStorage.getItem(PK) || localStorage.getItem(PK) || '', data: null, tab: 'products', q: '', cat: 'all', saveT: {}, status: '' };

  async function rpc(fn, args) {
    const r = await fetch(DB.url + '/rest/v1/rpc/' + fn, { method: 'POST', cache: 'no-store', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
    const t = await r.text();
    if (!r.ok) { let m = t; try { m = JSON.parse(t).message || t; } catch (e) {} throw new Error(m); }
    return t ? JSON.parse(t) : null;
  }
  let toastT;
  function toast(m) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); } el.textContent = m; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 1800); }
  function setStatus(t, cls) { S.status = t; const el = $('#st'); if (el) { el.textContent = t; el.className = 'status ' + (cls || ''); } }

  /* ---------- auth ---------- */
  function lock(msg) {
    app.innerHTML = `<div class="center"><form class="card lock" id="lf"><img src="${esc(C.logo)}" alt=""><h2>${esc(C.name)}</h2><p class="mute sm">Admin panel. Enter your password.</p>
      <input type="password" id="pw" placeholder="Password" autocomplete="current-password" required>
      <label class="row sm" style="justify-content:center"><input type="checkbox" id="rem"> Remember this device</label>
      <button class="btn pri" id="lb">Log in</button><p class="sm" id="le" style="color:var(--bad)">${esc(msg || '')}</p>
      <p class="mute sm">Made by Yalla Website</p></form></div>`;
    $('#pw').focus();
    $('#lf').onsubmit = async e => {
      e.preventDefault(); const pw = $('#pw').value; $('#lb').disabled = true; $('#le').textContent = '';
      $('#lb').innerHTML = '<span class="spin"></span> Checking';
      let ok = false;
      try { ok = await rpc('client_login', { p_site: C.site, pass: pw }); } catch (x) { $('#le').textContent = 'Can’t reach the server. Check your internet.'; }
      if (!ok) { if (!$('#le').textContent) $('#le').textContent = 'Wrong password.'; $('#lb').disabled = false; $('#lb').textContent = 'Log in'; return; }
      S.pass = pw; sessionStorage.setItem(PK, pw); if ($('#rem').checked) localStorage.setItem(PK, pw);
      boot();
    };
  }
  function logout() { sessionStorage.removeItem(PK); localStorage.removeItem(PK); S.pass = ''; S.data = null; lock(); }

  async function boot() {
    if (!S.pass) return lock();
    app.innerHTML = '<div class="center"><p class="mute"><span class="spin"></span> Loading…</p></div>';
    try {
      const ok = await rpc('client_login', { p_site: C.site, pass: S.pass });
      if (!ok) { sessionStorage.removeItem(PK); localStorage.removeItem(PK); return lock('Please log in again.'); }
      const r = await rpc('client_public', { p_site: C.site }) || {};
      const seed = C.seed();
      S.data = { menu: r.menu || seed.menu, cats: r.cats || seed.cats, offers: r.offers || seed.offers || [], info: Object.assign({}, seed.info, r.info || {}) };
      S.fresh = !r.menu;
      render();
      if (S.fresh) { ['menu', 'cats', 'offers', 'info'].forEach(k => save(k, true)); }
    } catch (e) {
      app.innerHTML = `<div class="center"><div class="card lock"><h2>Can’t reach the server</h2><p class="mute sm">${esc(e.message)}</p><button class="btn pri" id="rt">Try again</button></div></div>`;
      $('#rt').onclick = boot;
    }
  }

  function save(key, quiet) {
    clearTimeout(S.saveT[key]); setStatus('Saving…');
    S.saveT[key] = setTimeout(async () => {
      try { await rpc('client_admin_set', { p_site: C.site, pass: S.pass, p_key: key, p_val: S.data[key] }); setStatus('Saved ✓ · live on the site', 'ok'); if (!quiet) toast('Saved'); }
      catch (e) { if (/wrong password/i.test(e.message)) return logout(); setStatus('Not saved: ' + e.message, 'err'); toast('Not saved. Check your internet.'); }
    }, 400);
  }

  /* ---------- image upload ---------- */
  function shrink(file, max = 1200) {
    return new Promise((res, rej) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), h = Math.round(img.height * s);
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); URL.revokeObjectURL(u);
        let d = c.toDataURL('image/webp', 0.82), type = 'image/webp';
        if (!d.startsWith('data:image/webp')) { d = c.toDataURL('image/jpeg', 0.85); type = 'image/jpeg'; }
        res({ data: d.split(',')[1], type, preview: d });
      };
      img.onerror = () => rej(new Error('That file isn’t an image.'));
      img.src = u;
    });
  }
  async function upload(file) {
    const s = await shrink(file);
    const r = await fetch(DB.url + '/functions/v1/client-upload', { method: 'POST', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ site: C.site, pass: S.pass, data: s.data, type: s.type }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.url) throw new Error(j.error || 'Upload failed');
    return j.url;
  }
  function picker(cur, onChange) {
    const wrap = document.createElement('div'); wrap.className = 'pic';
    const draw = src => { wrap.innerHTML = `<div class="pv">${src ? `<img src="${esc(imgSrc(src))}" alt="">` : 'No photo'}</div>
      <div class="row" style="flex-direction:column;align-items:flex-start"><label class="btn sm">📷 ${src ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/*" hidden></label>
      ${src ? '<button type="button" class="btn sm ghost danger" data-rm>Remove photo</button>' : ''}<small class="mute">JPG or PNG. We resize it for you.</small></div>`;
      $('input', wrap).onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        $('.pv', wrap).innerHTML = '<span class="spin"></span>';
        try { const url = await upload(f); onChange(url); draw(url); toast('Photo uploaded'); }
        catch (x) { toast(x.message); draw(src); }
      };
      const rm = $('[data-rm]', wrap); if (rm) rm.onclick = () => { onChange(''); draw(''); };
    };
    draw(cur); return wrap;
  }

  /* ---------- shell ---------- */
  const TABS = [['products', 'Products'], ['offers', 'Special offers'], ['cats', 'Categories'], ['info', 'Shop info'], ['settings', 'Settings']];
  function render() {
    app.innerHTML = `<header class="bar"><div class="in"><div class="brand"><img src="${esc(C.logo)}" alt="">${esc(C.name)}</div>
      <span class="status" id="st">${esc(S.status)}</span><a class="btn sm" href="${esc(C.siteUrl || '../')}" target="_blank">View site</a></div>
      <nav class="tabs">${TABS.map(([k, n]) => `<button data-t="${k}" class="${S.tab === k ? 'on' : ''}">${n}</button>`).join('')}</nav></header><main id="main"></main>`;
    $$('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; render(); scrollTo(0, 0); });
    ({ products, offers, cats, info, settings })[S.tab]();
  }
  const catName = id => (S.data.cats.find(c => c.id === id) || {}).en || id;
  const priceTxt = p => p.opts && p.opts.length ? 'from ' + money(Math.min(...p.opts.map(o => o.price == null ? Infinity : +o.price).filter(isFinite))) : money(p.price);

  /* ---------- products ---------- */
  function products() {
    const m = $('#main'), D = S.data, q = S.q.trim().toLowerCase();
    const list = D.menu.filter(p => (S.cat === 'all' || p.cat === S.cat) && (!q || [p.name.en, p.name.ar, p.desc.en].join(' ').toLowerCase().includes(q)));
    const so = D.menu.filter(p => p.soldout).length, hid = D.menu.filter(p => p.hidden).length;
    m.innerHTML = `<div class="tools"><input id="q" placeholder="Search products…" value="${esc(S.q)}">
        <select id="cf"><option value="all">All categories (${D.menu.length})</option>${D.cats.map(c => `<option value="${esc(c.id)}" ${S.cat === c.id ? 'selected' : ''}>${esc(c.en)} (${D.menu.filter(p => p.cat === c.id).length})</option>`).join('')}</select>
        <button class="btn pri" id="add">+ Add product</button></div>
      <p class="mute sm" style="margin-bottom:10px">${D.menu.length} products · ${so} sold out · ${hid} hidden. Tap a product to edit it.</p>
      <div id="pl"></div>`;
    const pl = $('#pl');
    if (!list.length) pl.innerHTML = '<div class="empty card">No products here.</div>';
    const groups = S.cat === 'all' && !q ? D.cats.map(c => [c, list.filter(p => p.cat === c.id)]).filter(g => g[1].length) : [[null, list]];
    const orphans = S.cat === 'all' && !q ? list.filter(p => !D.cats.some(c => c.id === p.cat)) : [];
    if (orphans.length) groups.push([{ en: 'No category' }, orphans]);
    pl.innerHTML += groups.map(([c, ps]) => (c ? `<div class="cathd">${esc(c.en)}</div>` : '') + `<div class="list">${ps.map(row).join('')}</div>`).join('');
    const qi = $('#q'); qi.oninput = () => { S.q = qi.value; const pos = qi.selectionStart; products(); const n = $('#q'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#cf').onchange = e => { S.cat = e.target.value; products(); };
    $('#add').onclick = () => editProduct(null);
    $$('[data-e]', pl).forEach(el => el.onclick = e => { if (e.target.closest('button,.sw')) return; editProduct(el.dataset.e); });
    $$('[data-so]', pl).forEach(i => i.onchange = () => { const p = D.menu.find(x => x.id === i.dataset.so); p.soldout = !i.checked; save('menu'); products(); });
    $$('[data-mv]', pl).forEach(b => b.onclick = () => { const [id, d] = b.dataset.mv.split('|'); move(D.menu, id, +d, x => x.cat); save('menu'); products(); });
  }
  function row(p) {
    return `<div class="it ${p.hidden ? 'off' : ''}" data-e="${esc(p.id)}" style="cursor:pointer">
      <div class="th">${p.img ? `<img src="${esc(imgSrc(p.img))}" alt="" loading="lazy">` : 'No photo'}</div>
      <div class="nm"><b>${esc(p.name.en)}</b><span>${esc(p.name.ar)}${S.cat === 'all' && S.q ? ' · ' + esc(catName(p.cat)) : ''}</span>
        <div>${p.soldout ? '<span class="chip so">Sold out</span>' : ''}${p.hidden ? '<span class="chip hid">Hidden</span>' : ''}${p.best ? '<span class="chip best">Best seller</span>' : ''}</div></div>
      <div class="pr">${priceTxt(p)}</div>
      <div class="act"><label class="sw" title="Available"><input type="checkbox" data-so="${esc(p.id)}" ${p.soldout ? '' : 'checked'}><i></i></label>
        <div class="mv"><button data-mv="${esc(p.id)}|-1" title="Move up">▲</button><button data-mv="${esc(p.id)}|1" title="Move down">▼</button></div></div></div>`;
  }
  function move(arr, id, d, groupOf) {
    const i = arr.findIndex(x => x.id === id); if (i < 0) return;
    let j = i + d; while (j >= 0 && j < arr.length && groupOf && groupOf(arr[j]) !== groupOf(arr[i])) j += d;
    if (j < 0 || j >= arr.length) return; const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }

  function modal(html, onReady) {
    const w = document.createElement('div'); w.className = 'mw'; w.innerHTML = `<div class="md">${html}</div>`;
    document.body.appendChild(w); document.body.style.overflow = 'hidden';
    const close = () => { w.remove(); document.body.style.overflow = ''; };
    w.addEventListener('click', e => { if (e.target === w || e.target.closest('[data-close]')) close(); });
    onReady($('.md', w), close); return close;
  }
  const sw = (id, on) => `<label class="sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><i></i></label>`;
  function twoTap(btn, fn) { btn.onclick = () => { if (btn.dataset.sure) return fn(); btn.dataset.sure = '1'; btn.classList.add('sure'); const t = btn.textContent; btn.textContent = 'Tap again to confirm'; setTimeout(() => { delete btn.dataset.sure; btn.classList.remove('sure'); btn.textContent = t; }, 3000); }; }

  function editProduct(id) {
    const D = S.data, isNew = !id;
    const p = isNew ? { id: '', cat: S.cat !== 'all' ? S.cat : (D.cats[0] || {}).id, name: { en: '', ar: '' }, desc: { en: '', ar: '' }, price: null, opts: null, img: '', badge: '', best: false, hidden: false, soldout: false }
      : JSON.parse(JSON.stringify(D.menu.find(x => x.id === id)));
    let mode = p.opts && p.opts.length ? 'opts' : 'one';
    modal(`<div class="row" style="justify-content:space-between"><h3>${isNew ? 'New product' : 'Edit product'}</h3><button class="btn sm ghost" data-close>✕</button></div>
      <div id="pk"></div>
      <div class="grid2"><label class="f">Name (English)<input id="ne" value="${esc(p.name.en)}" required></label><label class="f">Name (Arabic)<input id="na" dir="rtl" value="${esc(p.name.ar)}"></label></div>
      <div class="grid2"><label class="f">Description (English)<textarea id="de">${esc(p.desc.en)}</textarea></label><label class="f">Description (Arabic)<textarea id="da" dir="rtl">${esc(p.desc.ar)}</textarea></label></div>
      <div class="grid2"><label class="f">Category<select id="ct">${D.cats.map(c => `<option value="${esc(c.id)}" ${p.cat === c.id ? 'selected' : ''}>${esc(c.en)}</option>`).join('')}</select></label>
        ${C.badges ? `<label class="f">Badge<select id="bd">${C.badges.map(([k, n]) => `<option value="${k}" ${p.badge === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` : '<div></div>'}</div>
      <div class="f" style="font-weight:600;font-size:13px">Price<div class="seg" style="margin-top:6px"><button type="button" data-m="one">One price</button><button type="button" data-m="opts">Options (sizes, breads…)</button></div></div>
      <div id="pz"></div>
      <div class="card" style="padding:4px 14px">
        <div class="tg"><div><b>Available</b><small>Turn off when it runs out. It shows as “Sold out”.</small></div>${sw('av', !p.soldout)}</div>
        <div class="tg"><div><b>Best seller</b><small>Shows it in the best sellers on the home page.</small></div>${sw('bs', p.best)}</div>
        <div class="tg"><div><b>Hidden</b><small>Hide it from the website without deleting it.</small></div>${sw('hd', p.hidden)}</div>
      </div>
      <div class="mdf">${isNew ? '<span></span>' : '<button class="btn danger" id="del">Delete</button>'}<div class="row"><button class="btn" data-close>Cancel</button><button class="btn pri" id="sv">Save</button></div></div>`,
    (md, close) => {
      $('#pk', md).appendChild(picker(p.img, url => { p.img = url; }));
      const drawPrice = () => {
        $$('[data-m]', md).forEach(b => b.classList.toggle('on', b.dataset.m === mode));
        const z = $('#pz', md);
        if (mode === 'one') { z.innerHTML = `<label class="f">Price in ${CUR} <small>Leave empty to show “price on WhatsApp”</small><input id="pr" type="number" step="0.25" min="0" inputmode="decimal" value="${p.price ?? ''}"></label>`; }
        else {
          if (!p.opts || !p.opts.length) p.opts = [{ en: '', ar: '', price: p.price }];
          z.innerHTML = `<div class="opts">${p.opts.map((o, i) => `<div class="opt"><input placeholder="Option (English)" data-oe="${i}" value="${esc(o.en)}"><input placeholder="الخيار" dir="rtl" data-oa="${i}" value="${esc(o.ar)}"><input type="number" step="0.25" min="0" placeholder="$" data-op="${i}" value="${o.price ?? ''}"><button type="button" class="btn sm ghost x" data-ox="${i}">✕</button></div>`).join('')}
            <button type="button" class="btn sm" id="oadd" style="align-self:flex-start">+ Add option</button></div>`;
          $$('[data-oe]', z).forEach(i => i.oninput = () => p.opts[+i.dataset.oe].en = i.value);
          $$('[data-oa]', z).forEach(i => i.oninput = () => p.opts[+i.dataset.oa].ar = i.value);
          $$('[data-op]', z).forEach(i => i.oninput = () => p.opts[+i.dataset.op].price = i.value === '' ? null : +i.value);
          $$('[data-ox]', z).forEach(b => b.onclick = () => { p.opts.splice(+b.dataset.ox, 1); if (!p.opts.length) mode = 'one'; drawPrice(); });
          $('#oadd', z).onclick = () => { p.opts.push({ en: '', ar: '', price: null }); drawPrice(); };
        }
      };
      $$('[data-m]', md).forEach(b => b.onclick = () => { if (mode === 'one') p.price = $('#pr', md).value === '' ? null : +$('#pr', md).value; mode = b.dataset.m; drawPrice(); });
      drawPrice();
      if (!isNew) twoTap($('#del', md), () => { D.menu = D.menu.filter(x => x.id !== id); save('menu'); close(); products(); toast('Deleted'); });
      $('#sv', md).onclick = () => {
        const ne = $('#ne', md).value.trim(); if (!ne) { $('#ne', md).focus(); return toast('Add an English name'); }
        p.name = { en: ne, ar: $('#na', md).value.trim() }; p.desc = { en: $('#de', md).value.trim(), ar: $('#da', md).value.trim() };
        p.cat = $('#ct', md).value; if ($('#bd', md)) p.badge = $('#bd', md).value;
        p.soldout = !$('#av', md).checked; p.best = $('#bs', md).checked; p.hidden = $('#hd', md).checked;
        if (mode === 'one') { p.price = $('#pr', md).value === '' ? null : +$('#pr', md).value; p.opts = null; }
        else { p.opts = p.opts.filter(o => o.en.trim()); p.price = null; if (!p.opts.length) return toast('Add at least one option'); }
        if (isNew) { p.id = slug(ne) + '-' + Math.random().toString(36).slice(2, 5); D.menu.push(p); }
        else D.menu[D.menu.findIndex(x => x.id === id)] = p;
        save('menu'); close(); products();
      };
    });
  }

  /* ---------- offers ---------- */
  const offerLive = o => o.active && (!o.ends || new Date(o.ends + 'T23:59:59') >= new Date());
  function offers() {
    const m = $('#main'), O = S.data.offers;
    m.innerHTML = `<div class="tools"><p class="mute sm" style="flex:1">Offers show at the top of the home page. Turn one off any time.</p><button class="btn pri" id="add">+ New offer</button></div>
      ${O.length ? `<div class="offers">${O.map(o => `<div class="of" data-o="${esc(o.id)}"><div class="ph">${o.img ? `<img src="${esc(imgSrc(o.img))}" alt="">` : 'No photo'}</div>
        <div class="bd"><div class="row" style="justify-content:space-between"><b>${esc(o.title.en || 'Untitled')}</b>${offerLive(o) ? '<span class="chip on">Live</span>' : `<span class="chip hid">${o.active ? 'Ended' : 'Off'}</span>`}</div>
        <span class="mute sm">${esc(o.text.en)}</span><div>${o.price != null && o.price !== '' ? `<b>${money(o.price)}</b> ` : ''}${o.old ? `<s>${money(o.old)}</s>` : ''}</div>
        ${o.ends ? `<span class="mute sm">Until ${esc(o.ends)}</span>` : ''}
        <div class="row" style="margin-top:auto;justify-content:space-between"><label class="row sm">${sw('oa-' + o.id, o.active)} On</label><button class="btn sm" data-oe="${esc(o.id)}">Edit</button></div></div></div>`).join('')}</div>`
        : '<div class="empty card">No offers yet. Add one like “2 crêpes for $10” or “Free fries with every meal”.</div>'}`;
    $('#add').onclick = () => editOffer(null);
    $$('[data-oe]').forEach(b => b.onclick = () => editOffer(b.dataset.oe));
    $$('[id^="oa-"]').forEach(i => i.onchange = () => { const o = O.find(x => 'oa-' + x.id === i.id); o.active = i.checked; save('offers'); offers(); });
  }
  function editOffer(id) {
    const D = S.data, isNew = !id;
    const o = isNew ? { id: uid('of'), title: { en: '', ar: '' }, text: { en: '', ar: '' }, price: null, old: null, img: '', item: '', active: true, ends: '' } : JSON.parse(JSON.stringify(D.offers.find(x => x.id === id)));
    modal(`<div class="row" style="justify-content:space-between"><h3>${isNew ? 'New offer' : 'Edit offer'}</h3><button class="btn sm ghost" data-close>✕</button></div>
      <div id="pk"></div>
      <div class="grid2"><label class="f">Title (English)<input id="te" value="${esc(o.title.en)}" placeholder="2 crêpes for $10"></label><label class="f">Title (Arabic)<input id="ta" dir="rtl" value="${esc(o.title.ar)}"></label></div>
      <div class="grid2"><label class="f">Details (English)<textarea id="xe" placeholder="Any 2 classic crêpes, every Monday.">${esc(o.text.en)}</textarea></label><label class="f">Details (Arabic)<textarea id="xa" dir="rtl">${esc(o.text.ar)}</textarea></label></div>
      <div class="grid2"><label class="f">Offer price (${CUR}) <small>optional</small><input id="op" type="number" step="0.25" min="0" value="${o.price ?? ''}"></label><label class="f">Old price (${CUR}) <small>optional, shown crossed out</small><input id="oo" type="number" step="0.25" min="0" value="${o.old ?? ''}"></label></div>
      <div class="grid2"><label class="f">Ends on <small>optional, it turns off by itself</small><input id="oe" type="date" value="${esc(o.ends || '')}"></label>
        <label class="f">Linked product <small>optional, adds an “Add” button</small><select id="oi"><option value="">None (order on WhatsApp)</option>${D.menu.filter(p => !p.opts).map(p => `<option value="${esc(p.id)}" ${o.item === p.id ? 'selected' : ''}>${esc(p.name.en)}</option>`).join('')}</select></label></div>
      <div class="card" style="padding:4px 14px"><div class="tg"><div><b>Offer is on</b><small>Show it on the website now</small></div>${sw('oa', o.active)}</div></div>
      <div class="mdf">${isNew ? '<span></span>' : '<button class="btn danger" id="del">Delete</button>'}<div class="row"><button class="btn" data-close>Cancel</button><button class="btn pri" id="sv">Save</button></div></div>`,
    (md, close) => {
      $('#pk', md).appendChild(picker(o.img, url => { o.img = url; }));
      if (!isNew) twoTap($('#del', md), () => { D.offers = D.offers.filter(x => x.id !== id); save('offers'); close(); offers(); toast('Deleted'); });
      $('#sv', md).onclick = () => {
        const te = $('#te', md).value.trim(); if (!te) return toast('Add a title');
        o.title = { en: te, ar: $('#ta', md).value.trim() }; o.text = { en: $('#xe', md).value.trim(), ar: $('#xa', md).value.trim() };
        o.price = $('#op', md).value === '' ? null : +$('#op', md).value; o.old = $('#oo', md).value === '' ? null : +$('#oo', md).value;
        o.ends = $('#oe', md).value; o.item = $('#oi', md).value; o.active = $('#oa', md).checked;
        if (isNew) D.offers.unshift(o); else D.offers[D.offers.findIndex(x => x.id === id)] = o;
        save('offers'); close(); offers();
      };
    });
  }

  /* ---------- categories ---------- */
  function cats() {
    const m = $('#main'), D = S.data;
    m.innerHTML = `<p class="mute sm" style="margin-bottom:12px">Rename, reorder or add menu sections. A section with products in it can’t be deleted.</p>
      <div class="list">${D.cats.map(c => { const n = D.menu.filter(p => p.cat === c.id).length; return `<div class="it">
        <div class="mv"><button data-cm="${esc(c.id)}|-1">▲</button><button data-cm="${esc(c.id)}|1">▼</button></div>
        <div class="grid2" style="flex:1"><input data-ce="${esc(c.id)}" value="${esc(c.en)}" placeholder="English"><input data-ca="${esc(c.id)}" dir="rtl" value="${esc(c.ar)}" placeholder="عربي"></div>
        <span class="mute sm" style="white-space:nowrap">${n} items</span><button class="btn sm ghost danger" data-cd="${esc(c.id)}" ${n ? 'disabled title="Move or delete its products first"' : ''}>Delete</button></div>`; }).join('')}</div>
      <button class="btn pri" id="cadd" style="margin-top:12px">+ Add category</button>`;
    $$('[data-ce]').forEach(i => i.onchange = () => { D.cats.find(c => c.id === i.dataset.ce).en = i.value.trim(); save('cats'); });
    $$('[data-ca]').forEach(i => i.onchange = () => { D.cats.find(c => c.id === i.dataset.ca).ar = i.value.trim(); save('cats'); });
    $$('[data-cm]').forEach(b => b.onclick = () => { const [id, d] = b.dataset.cm.split('|'); move(D.cats, id, +d); save('cats'); cats(); });
    $$('[data-cd]').forEach(b => { if (!b.disabled) twoTap(b, () => { D.cats = D.cats.filter(c => c.id !== b.dataset.cd); save('cats'); cats(); }); });
    $('#cadd').onclick = () => { D.cats.push({ id: uid('cat'), en: 'New category', ar: 'قسم جديد' }); save('cats'); cats(); setTimeout(() => { const l = $$('[data-ce]').pop(); l.focus(); l.select(); }, 0); };
  }

  /* ---------- shop info ---------- */
  function info() {
    const m = $('#main'), I = S.data.info;
    I.announce = I.announce || { on: false, en: '', ar: '' }; I.closed = I.closed || { on: false, en: '', ar: '' }; I.delivery = I.delivery || { en: '', ar: '' };
    const one = !(I.branches && I.branches.some(b => 'phone' in b));
    m.innerHTML = `<div class="card sec"><h4>Contact</h4>
        ${one ? `<div class="grid2"><label class="f">WhatsApp number <small>with country code, digits only, e.g. 96181370036</small><input id="wa" inputmode="numeric" value="${esc(I.wa)}"></label>
        <label class="f">Phone shown on the site<input id="ph" value="${esc(I.phone)}"></label></div>` : ''}
        <label class="f">Instagram username <small>without @</small><input id="ig" value="${esc(I.insta)}"></label></div>
      <div class="card sec"><div class="tg" style="padding:0"><div><h4>Announcement</h4><small class="mute">A short message at the top of the site, like “New: Lotus waffle” or “Open till 2 AM this weekend”.</small></div>${sw('an', I.announce.on)}</div>
        <div class="grid2"><input id="ane" value="${esc(I.announce.en)}" placeholder="English"><input id="ana" dir="rtl" value="${esc(I.announce.ar)}" placeholder="عربي"></div></div>
      <div class="card sec"><div class="tg" style="padding:0"><div><h4>Closed today</h4><small class="mute">Turn on when you’re closed. The site shows your message.</small></div>${sw('cl', I.closed.on)}</div>
        <div class="grid2"><input id="cle" value="${esc(I.closed.en)}" placeholder="English"><input id="cla" dir="rtl" value="${esc(I.closed.ar)}" placeholder="عربي"></div></div>
      <div class="card sec"><h4>Delivery</h4>
        ${'deliveryFee' in I ? `<label class="f">Delivery fee (${CUR}) <small>leave empty if it depends on the area</small><input id="df" type="number" step="0.25" min="0" value="${I.deliveryFee ?? ''}"></label>` : ''}
        <label class="f">Delivery note <small>areas, timing, minimum order…</small></label><div class="grid2"><input id="dne" value="${esc(I.delivery.en)}" placeholder="We deliver all over Beirut in 30–45 min"><input id="dna" dir="rtl" value="${esc(I.delivery.ar)}" placeholder="عربي"></div></div>
      ${I.branches && I.branches.some(b => 'phone' in b) ? `<div class="card sec"><h4>Branch phone / WhatsApp</h4>${I.branches.map((b, i) => 'phone' in b ? `<label class="f">${esc(b.name.en)}<input data-bp="${i}" inputmode="tel" value="${esc(b.phone)}"></label>` : '').join('')}<small class="mute">Used for the call buttons and WhatsApp orders of each branch.</small></div>` : ''}
      ${I.branches && I.branches.some(b => 'open' in b) ? `<div class="card sec"><h4>Opening hours</h4>${I.branches.map((b, i) => 'open' in b ? `<div class="hours"><b>${esc(b.name.en)}</b>
        <select data-bo="${i}">${hrs(b.open)}</select><select data-bc="${i}">${hrs(b.close)}</select></div>` : '').join('')}<small class="mute">Open time · Close time. The “Open now” label on the site uses these.</small></div>` : ''}
      <button class="btn pri" id="isv">Save shop info</button>`;
    $('#isv').onclick = () => {
      if ($('#wa')) { I.wa = $('#wa').value.replace(/\D/g, ''); I.phone = $('#ph').value.trim(); }
      I.insta = $('#ig').value.trim().replace(/^@/, '');
      I.announce = { on: $('#an').checked, en: $('#ane').value.trim(), ar: $('#ana').value.trim() };
      I.closed = { on: $('#cl').checked, en: $('#cle').value.trim(), ar: $('#cla').value.trim() };
      I.delivery = { en: $('#dne').value.trim(), ar: $('#dna').value.trim() };
      if ($('#df')) I.deliveryFee = $('#df').value === '' ? null : +$('#df').value;
      if (I.branches) I.branches.forEach((b, i) => {
        const o = $(`[data-bo="${i}"]`), c = $(`[data-bc="${i}"]`), p = $(`[data-bp="${i}"]`);
        if (o) b.open = +o.value; if (c) b.close = +c.value; if (p) b.phone = p.value.trim();
      });
      save('info');
    };
  }
  const hrs = sel => Array.from({ length: 25 }, (_, h) => `<option value="${h}" ${+sel === h ? 'selected' : ''}>${h === 24 ? '12 AM (midnight)' : ((h % 12) || 12) + (h < 12 ? ' AM' : ' PM')}</option>`).join('');

  /* ---------- settings ---------- */
  function settings() {
    const m = $('#main');
    m.innerHTML = `<div class="card sec"><h4>Change password</h4><div class="grid2"><input type="password" id="n1" placeholder="New password (8+ characters)" autocomplete="new-password"><input type="password" id="n2" placeholder="Repeat new password" autocomplete="new-password"></div>
        <button class="btn dk" id="cp" style="align-self:flex-start">Change password</button></div>
      <div class="card sec"><h4>Your website</h4><div class="row"><a class="btn" href="${esc(C.siteUrl || '../')}" target="_blank">Open website</a><button class="btn" id="lo">Log out</button></div></div>
      <div class="card sec"><h4>Reset menu</h4><p class="mute sm">Puts the menu, categories and offers back to how they were when the site was made. Shop info stays.</p><button class="btn danger" id="rs" style="align-self:flex-start">Reset menu</button></div>
      <p class="mute sm" style="text-align:center">Admin panel by Yalla Website</p>`;
    $('#lo').onclick = logout;
    $('#cp').onclick = async () => {
      const a = $('#n1').value, b = $('#n2').value;
      if (a.length < 8) return toast('Use at least 8 characters'); if (a !== b) return toast('The two passwords don’t match');
      try { await rpc('client_admin_pass', { p_site: C.site, pass: S.pass, new_pass: a }); S.pass = a; sessionStorage.setItem(PK, a); if (localStorage.getItem(PK)) localStorage.setItem(PK, a); toast('Password changed'); $('#n1').value = $('#n2').value = ''; }
      catch (e) { toast(e.message); }
    };
    twoTap($('#rs'), () => { const s = C.seed(); S.data.menu = s.menu; S.data.cats = s.cats; S.data.offers = []; ['menu', 'cats', 'offers'].forEach(k => save(k, true)); toast('Menu reset'); });
  }

  boot();
})();
