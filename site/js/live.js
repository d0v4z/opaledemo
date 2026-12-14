/* Yalla Website · live menu.
   Loads the menu, offers and shop info the owner edits in /admin and applies them to this site.
   It uses the copy saved in this browser first (instant), then refreshes from the database.
   If the database can't be reached, the site keeps the menu built into js/data.js. */
(function () {
  var SITE = document.currentScript.getAttribute('data-site');
  var DB = { url: 'https://uzlgaitfdvprzfphberr.supabase.co', key: 'sb_publishable_BR8Z7UgQWWT9h4SrDeAiIw_vnrzltJC' };
  var KEY = 'lv_' + SITE;
  var LIVE = window.LIVE = { offers: [], info: {}, ready: false };

  var ADAPT = {
    crepedor: function (d) {
      var CD = window.CD; if (!CD) return;
      if (d.cats) CD.CATS = d.cats.map(function (c) { return { id: c.id, en: c.en, ar: c.ar || c.en }; });
      if (d.menu) CD.ITEMS = d.menu.filter(function (p) { return !p.hidden; }).map(function (p) {
        return { id: p.id, cat: p.cat, en: p.name.en, ar: p.name.ar || p.name.en, price: p.price == null || p.price === '' ? null : +p.price,
          desc: p.desc.en || '', descAr: p.desc.ar || p.desc.en || '', img: p.img || '', tag: p.badge || '', best: !!p.best, soldout: !!p.soldout };
      });
      var I = d.info || {};
      if (I.wa) { CD.WA = String(I.wa).replace(/\D/g, ''); CD.PHONE = '+' + CD.WA; }
      if (I.insta) CD.IG = 'https://www.instagram.com/' + I.insta + '/';
      if (I.phone) CD.PHONE_TXT = I.phone;
    },
    shawarmabeirut: function (d) {
      var SB = window.SB; if (!SB) return;
      if (d.cats) SB.categories = d.cats.map(function (c) { return { id: c.id, en: c.en, ar: c.ar || c.en }; });
      if (d.menu) SB.menu = d.menu.filter(function (p) { return !p.hidden; }).map(function (p) {
        var o = { id: p.id, cat: p.cat, best: !!p.best, img: p.img || null, soldout: !!p.soldout,
          en: [p.name.en, p.desc.en || ''], ar: [p.name.ar || p.name.en, p.desc.ar || p.desc.en || ''] };
        if (p.opts && p.opts.length) o.opts = p.opts.map(function (x) { return { en: x.en, ar: x.ar || x.en, price: x.price == null || x.price === '' ? null : +x.price }; });
        else o.price = p.price == null || p.price === '' ? null : +p.price;
        return o;
      });
      var I = d.info || {};
      if (I.wa) SB.wa = String(I.wa).replace(/\D/g, '');
      if (I.phone) SB.phone = I.phone;
      if (I.insta) SB.insta = I.insta;
      if ('deliveryFee' in I) SB.deliveryFee = I.deliveryFee;
      if (I.branches) I.branches.forEach(function (b) { var x = SB.branches.find(function (y) { return y.id === b.id; }); if (x) { x.hours.open = +b.open; x.hours.close = +b.close; x.hours.confirmed = true; } });
      SB.closedToday = !!(I.closed && I.closed.on);
    },
    khawaja: function (d) {
      var K = window.KH; if (!K) return;
      if (d.cats) K.cats = d.cats;
      if (d.menu) K.menu = d.menu.filter(function (p) { return !p.hidden; });
      if (d.info) K.info = Object.assign({}, K.info, d.info);
    },
    opale: function (d) {
      var O = window.OPALE; if (!O) return;
      if (d.cats) O.cats = d.cats.map(function (c) { return { id: c.id, en: c.en, ar: c.ar || c.en }; });
      if (d.menu) O.items = d.menu.filter(function (p) { return !p.hidden; }).map(function (p) {
        var m = /^img\/(.+)\.webp$/.exec(p.img || '');
        var o = { id: p.id, cat: p.cat, img: m ? m[1] : (p.img || ''), best: p.best ? 1 : 0, soldout: !!p.soldout, dine: p.badge === 'dine' ? 1 : 0, isNew: p.badge === 'new',
          en: [p.name.en, p.desc.en || ''], ar: [p.name.ar || p.name.en, p.desc.ar || p.desc.en || ''] };
        if (p.opts && p.opts.length) o.opts = p.opts.map(function (x) { return { en: x.en, ar: x.ar || x.en, price: x.price == null || x.price === '' ? null : +x.price }; });
        else o.p = p.price == null || p.price === '' ? null : +p.price;
        return o;
      });
      var I = d.info || {};
      if (I.branches) I.branches.forEach(function (b) {
        var ph = O.phones[b.id]; if (!ph || !b.phone) return;
        var dg = String(b.phone).replace(/\D/g, ''); if (dg.length <= 8) dg = '961' + dg;
        ph.show = b.phone; ph.wa = dg; ph.tel = '+' + dg;
      });
      if (I.insta) O.insta = I.insta;
      O.closedToday = !!(I.closed && I.closed.on);
    }
  };

  function live(o) { return o.active && (!o.ends || new Date(o.ends + 'T23:59:59') >= new Date()); }
  function apply(d) {
    if (!d || !d.menu) return false;
    try { ADAPT[SITE](d); } catch (e) { return false; }
    LIVE.offers = (d.offers || []).filter(live);
    LIVE.info = d.info || {};
    LIVE.ready = true;
    return true;
  }
  try { var cached = JSON.parse(localStorage.getItem(KEY) || 'null'); if (cached) apply(cached); } catch (e) {}

  fetch(DB.url + '/rest/v1/rpc/client_public', { method: 'POST', cache: 'no-store', headers: { apikey: DB.key, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_site: SITE }) })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || !d.menu) return;
      var s = JSON.stringify(d), old = null;
      try { old = localStorage.getItem(KEY); localStorage.setItem(KEY, s); } catch (e) {}
      if (s === old) return;
      if (apply(d)) { window.dispatchEvent(new Event('lv:data')); paint(); }
    }).catch(function () {});

  /* ---------- offers, announcement, closed notice ---------- */
  var T = {
    en: { offer: 'Offer', get: 'Get this offer', until: 'Until', add: 'Add', hi: 'Hi! I want the offer: ' },
    ar: { offer: 'عرض', get: 'بدّي هالعرض', until: 'لغاية', add: 'زيد', hi: 'مرحبا! بدّي العرض: ' }
  };
  function lang() { return document.documentElement.lang === 'ar' ? 'ar' : 'en'; }
  function tx(o) { var l = lang(); return (o && (o[l] || o.en)) || ''; }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return LIVE.money ? LIVE.money(n) : '$' + (+n).toFixed(+n % 1 ? 2 : 0); }
  function waNum() {
    if (SITE === 'khawaja') { var d = String(window.KH.info.branches[0].phone).replace(/\D/g, ''); return d.length <= 8 ? '961' + d : d; }
    return SITE === 'crepedor' ? window.CD.WA : SITE === 'opale' ? window.OPALE.phones.kaslik.wa : window.SB.wa;
  }
  function itemOk(id) {
    var list = SITE === 'crepedor' ? window.CD.ITEMS : SITE === 'opale' ? window.OPALE.items : SITE === 'khawaja' ? window.KH.menu : window.SB.menu;
    var it = list && list.find(function (x) { return x.id === id; });
    return it && !it.soldout && !it.opts;
  }
  function offerCard(o) {
    var l = lang(), t = T[l], price = o.price != null && o.price !== '' ? '<b>' + money(o.price) + '</b>' : '', old = o.old ? '<s>' + money(o.old) + '</s>' : '';
    var btn = LIVE.offerBtn ? LIVE.offerBtn(o, t) : o.item && itemOk(o.item)
      ? '<button class="add lv-add" data-add="' + esc(o.item) + '"><span>+ ' + t.add + '</span></button>'
      : '<a class="lv-wa" target="_blank" rel="noopener" href="https://wa.me/' + waNum() + '?text=' + encodeURIComponent(t.hi + (o.title.en || '')) + '">' + t.get + '</a>';
    var ends = o.ends ? '<small class="lv-end">' + t.until + ' ' + new Date(o.ends + 'T12:00:00').toLocaleDateString(l === 'ar' ? 'ar-LB' : 'en-GB', { day: 'numeric', month: 'short' }) + '</small>' : '';
    return '<article class="lv-of"><div class="lv-ph' + (o.img ? '' : ' noimg') + '">' + (o.img ? '<img src="' + esc(o.img) + '" alt="" loading="lazy">' : '') + '<span class="lv-tag">' + t.offer + '</span></div>' +
      '<div class="lv-bd"><h3>' + esc(tx(o.title)) + '</h3>' + (tx(o.text) ? '<p>' + esc(tx(o.text)) + '</p>' : '') +
      '<div class="lv-ft"><span class="lv-pr">' + price + ' ' + old + '</span>' + btn + '</div>' + ends + '</div></article>';
  }
  function paint() {
    var I = LIVE.info || {};
    if (LIVE.ready) document.querySelectorAll('[data-lv-fallback]').forEach(function (el) { el.hidden = true; });
    document.querySelectorAll('[data-lv-offers]').forEach(function (sec) {
      var list = sec.querySelector('[data-lv-list]');
      sec.hidden = !LIVE.offers.length;
      if (list) list.innerHTML = LIVE.offers.map(offerCard).join('');
    });
    var an = I.announce && I.announce.on && tx(I.announce);
    document.querySelectorAll('[data-lv-annc]').forEach(function (el) { el.hidden = !an; el.innerHTML = an ? '<i></i><span>' + esc(an) + '</span>' : ''; });
    var cl = I.closed && I.closed.on && (tx(I.closed) || (lang() === 'ar' ? 'مسكّرين اليوم' : 'We’re closed today'));
    document.querySelectorAll('[data-lv-closed]').forEach(function (el) { el.hidden = !cl; el.innerHTML = cl ? '<b>' + esc(cl) + '</b>' : ''; });
    var dn = I.delivery && tx(I.delivery);
    document.querySelectorAll('[data-lv-delivery]').forEach(function (el) { el.hidden = !dn; el.textContent = dn || ''; });
    if (window.CD && window.CD.PHONE_TXT) document.querySelectorAll('[data-phonetxt]').forEach(function (el) { el.textContent = window.CD.PHONE_TXT; });
  }
  LIVE.paint = paint;
  function start() { paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
