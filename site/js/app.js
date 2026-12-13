/* OPALE demo by Yalla Website */
(function () {
  "use strict";
  var D = window.OPALE, html = document.documentElement, body = document.body;
  var page = body.getAttribute("data-page");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  /* sizes: the built-in menu uses s/l, the admin panel saves a list of options; both become it.opts */
  var byId = {};
  function indexItems() {
    byId = {};
    D.items.forEach(function (it) {
      if (it.s != null && !it.opts) it.opts = [{ en: "Small", ar: "صغير", price: it.s, sweet: 1 }, { en: "Large", ar: "كبير", price: it.l }];
      byId[it.id] = it;
    });
    byId.plan26 = PLAN;
    (window.LIVE && window.LIVE.offers || []).forEach(function (o) {
      if (o.price == null || o.price === "") return;
      byId["offer-" + o.id] = { id: "offer-" + o.id, cat: "offer", img: /^img\/(.+)\.webp$/.test(o.img || "") ? o.img.slice(4, -5) : (o.img || ""), p: +o.price,
        en: [o.title.en, o.text.en || ""], ar: [o.title.ar || o.title.en, o.text.ar || o.text.en || ""] };
    });
  }
  var PLAN = { id: "plan26", cat: "plan", img: "ig-offer-tray", p: 26,
    en: ["$26 Plan for Two", "2 small sandwiches, sweet potato, fries, halloumi sticks"],
    ar: ["عرض الشخصين ب٢٦$", "سندويشتين صغار، بطاطا حلوة، بطاطا مقلية، أصابع حلوم"] };
  indexItems();

  /* ---------- language ---------- */
  var lang = "en";
  try { lang = localStorage.getItem("opale-lang") || "en"; } catch (e) {}
  if (/[?&]lang=ar/.test(location.search)) lang = "ar";
  function L() { return lang === "ar"; }
  function t(en, ar) { return L() ? ar : en; }
  function applyLang() {
    html.lang = lang; html.dir = L() ? "rtl" : "ltr";
    $$("[data-ar]").forEach(function (el) {
      if (!el.hasAttribute("data-en")) el.setAttribute("data-en", el.innerHTML);
      el.innerHTML = el.getAttribute(L() ? "data-ar" : "data-en");
    });
    $$("[data-arph]").forEach(function (el) {
      if (!el.hasAttribute("data-enph")) el.setAttribute("data-enph", el.getAttribute("placeholder") || "");
      el.setAttribute("placeholder", el.getAttribute(L() ? "data-arph" : "data-enph"));
    });
    $$(".lang").forEach(function (b) { b.textContent = L() ? "EN" : "عربي"; });
    document.dispatchEvent(new Event("opale:lang"));
  }
  $$(".lang").forEach(function (b) {
    b.addEventListener("click", function () {
      lang = L() ? "en" : "ar";
      try { localStorage.setItem("opale-lang", lang); } catch (e) {}
      applyLang();
    });
  });

  var money = function (n) { return "$" + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0).replace(/\.50$/, ".5"); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function name(it) { return it[lang][0]; }
  function optIdx(sz) { return sz === "s" ? 0 : sz === "l" ? 1 : sz === "" || sz == null ? -1 : +sz; }
  function szKey(i) { return i === 0 ? "s" : i === 1 ? "l" : String(i); }
  function optOf(it, sz) { var i = optIdx(sz); return it && it.opts && i >= 0 ? it.opts[i] : null; }
  function sizeName(sz, it) {
    var o = optOf(it, sz);
    if (o) return o.sweet ? t("Small + sweet potato", "صغير + بطاطا حلوة") : o[lang] || o.en;
    return sz === "s" ? t("Small + sweet potato", "صغير + بطاطا حلوة") : sz === "l" ? t("Large", "كبير") : "";
  }
  function sizeEn(sz, it) { var o = optOf(it, sz); return o ? o.en : sz === "s" ? "Small" : sz === "l" ? "Large" : ""; }
  function priceOf(it, sz) { var o = optOf(it, sz); var v = o ? o.price : it.p; return v == null ? 0 : +v; }
  function imgSrc(it, thumb) { return !it.img ? "" : /^(https?:|data:)/.test(it.img) ? it.img : "img/" + (thumb ? "t-" : "") + it.img + ".webp"; }

  /* ---------- open now (Beirut) ---------- */
  function beirutNow() {
    var parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Beirut", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
    var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
    return { d: o.weekday, m: (+o.hour % 24) * 60 + (+o.minute) };
  }
  /* Bio: Mon-Sat 12PM-1AM/2AM, Sun 12PM-12AM. We use 1 AM as the safe close. */
  function isOpen() {
    if (D.closedToday) return false;
    var n = beirutNow(), prev = { Mon: "Sun", Tue: "Mon", Wed: "Tue", Thu: "Wed", Fri: "Thu", Sat: "Fri", Sun: "Sat" }[n.d];
    if (n.m >= 720) return true;
    if (n.m < 60 && prev !== "Sun") return true;
    return false;
  }
  function paintOpen() {
    var open = isOpen();
    $$(".open").forEach(function (el) {
      el.classList.toggle("closed", !open);
      el.textContent = open ? t("Open now", "مفتوح هلّق") : D.closedToday ? t("Closed today", "مسكّرين اليوم") : t("Closed, opens at 12 PM", "مسكّر، منفتح الساعة ١٢ الظهر");
    });
  }

  /* ---------- cart ---------- */
  var KEY = "opale-cart", cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY) || "[]").filter(function (l) { return byId[l.id]; }); } catch (e) { cart = []; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} paintCart(); }
  function count() { return cart.reduce(function (a, l) { return a + l.q; }, 0); }
  function total() { return cart.reduce(function (a, l) { return a + priceOf(byId[l.id], l.sz) * l.q; }, 0); }
  function add(id, sz) {
    var it = byId[id]; if (!it || it.soldout) return;
    if (it.opts && !optOf(it, sz)) return;
    var ln = cart.filter(function (l) { return l.id === id && l.sz === (sz || ""); })[0];
    if (ln) ln.q++; else cart.push({ id: id, sz: sz || "", q: 1 });
    save();
    var cb = $(".cartbtn"); if (cb) { cb.classList.remove("bump"); void cb.offsetWidth; cb.classList.add("bump"); }
    if (page === "order") toast(it, sz); else openDrawer(it, sz);
  }
  function setQ(i, d) { cart[i].q += d; if (cart[i].q <= 0) cart.splice(i, 1); save(); }
  window.__opaleAdd = add;

  function lineHTML(l, i) {
    var it = byId[l.id], src = imgSrc(it, true);
    return '<div class="line">' + (src ? '<img src="' + src + '" alt="">' : '<span class="ni checker sm"></span>') +
      "<div><b>" + esc(name(it)) + "</b><small>" + esc(sizeName(l.sz, it)) + "</small>" +
      '<div class="qty"><button data-q="' + i + '" data-d="-1" aria-label="-">−</button><span>' + l.q + '</span><button data-q="' + i + '" data-d="1" aria-label="+">+</button></div></div>' +
      '<span class="lp">' + money(priceOf(it, l.sz) * l.q) + "</span></div>";
  }
  function paintCart() {
    var n = count();
    $$(".cartbtn i").forEach(function (b) { b.textContent = n; b.classList.toggle("show", n > 0); });
    var bar = $(".cartbar");
    if (bar) {
      bar.classList.toggle("on", n > 0 && page !== "order");
      $(".cb-n", bar).textContent = n + " " + t(n === 1 ? "item" : "items", "صنف");
      $(".cb-t", bar).textContent = money(total());
    }
    var wa = $(".wa"); if (wa) wa.classList.toggle("lift", n > 0 && page !== "order");
    var lines = $(".drawer .lines");
    if (lines) {
      lines.innerHTML = cart.length ? cart.map(lineHTML).join("") :
        '<div class="empty">' + t("Your cart is empty. Pick a brioche!", "السلة فاضية. نقّي بريوش!") + "</div>";
      $(".drawer .tot span:last-child").textContent = money(total());
      $(".drawer .go").classList.toggle("dis", !cart.length);
    }
    document.dispatchEvent(new Event("opale:cart"));
  }
  function track(ev, data) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, data || {})); } catch (x) {}
    try { if (window.clarity) window.clarity("event", ev); } catch (x) {}
  }
  document.addEventListener("click", function (e) {
    var tr = e.target.closest("[data-wa],[data-add],a[href^='tel:'],#send");
    if (tr) track(tr.id === "send" ? "order_sent" : tr.hasAttribute("data-add") ? "add_to_cart" : tr.hasAttribute("data-wa") ? "whatsapp_click" : "call_click",
      { item: tr.getAttribute("data-add") || tr.getAttribute("data-wa") || "" });
    var q = e.target.closest("[data-q]");
    if (q) { setQ(+q.getAttribute("data-q"), +q.getAttribute("data-d")); return; }
    var a = e.target.closest("[data-add]");
    if (a) { e.preventDefault(); add(a.getAttribute("data-add"), a.getAttribute("data-sz") || ""); }
  });

  var scrim = $(".scrim"), drawer = $(".drawer");
  function openDrawer(it, sz) {
    if (!drawer) return;
    var ad = $(".added", drawer);
    if (it) { ad.style.display = ""; ad.textContent = t("Added: ", "انضاف: ") + name(it) + (sz ? " · " + sizeName(sz, it) : ""); }
    else ad.style.display = "none";
    drawer.classList.add("on"); scrim.classList.add("on"); drawer.setAttribute("aria-hidden", "false");
  }
  function closeDrawer() { if (!drawer) return; drawer.classList.remove("on"); scrim.classList.remove("on"); drawer.setAttribute("aria-hidden", "true"); }
  $$(".cartbtn,.cartbar").forEach(function (b) { b.addEventListener("click", function () { if (page === "order") { location.hash = "cart"; } else openDrawer(); }); });
  if (scrim) scrim.addEventListener("click", closeDrawer);
  $$(".drawer .x,.drawer .keep").forEach(function (b) { b.addEventListener("click", closeDrawer); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeDrawer(); body.classList.remove("menu-open"); } });

  var tt;
  function toast(it, sz) {
    var el = $(".toast"); if (!el) return;
    $("b", el).textContent = t("Added: ", "انضاف: ") + name(it);
    $("small", el).textContent = count() + " " + t("items", "صنف") + " · " + money(total());
    el.classList.add("on"); clearTimeout(tt); tt = setTimeout(function () { el.classList.remove("on"); }, 3200);
  }

  /* ---------- nav ---------- */
  var nav = $(".nav"), lastY = 0;
  function onScrollNav() {
    var y = window.scrollY;
    if (nav) {
      var solidAt = page === "home" ? window.innerHeight * 0.55 : 10;
      nav.classList.toggle("solid", y > solidAt || page !== "home");
      nav.classList.toggle("hide", y > lastY + 4 && y > window.innerHeight * 1.9 && !body.classList.contains("menu-open"));
      if (y < lastY - 4) nav.classList.remove("hide");
    }
    lastY = y;
  }
  window.addEventListener("scroll", onScrollNav, { passive: true }); onScrollNav();
  var burger = $(".burger");
  if (burger) burger.addEventListener("click", function () {
    var on = body.classList.toggle("menu-open");
    burger.setAttribute("aria-expanded", on);
  });
  $$(".mob a").forEach(function (a) { a.addEventListener("click", function () { body.classList.remove("menu-open"); }); });

  /* whatsapp float with branch choice */
  var wa = $(".wa");
  if (wa) {
    $("button", wa).addEventListener("click", function (e) { e.stopPropagation(); wa.classList.toggle("on"); });
    document.addEventListener("click", function (e) { if (!e.target.closest(".wa")) wa.classList.remove("on"); });
  }
  function waLink(branch, text) { return "https://wa.me/" + D.phones[branch].wa + "?text=" + encodeURIComponent(text); }
  function paintWa() {
    $$("[data-wa]").forEach(function (a) {
      a.href = waLink(a.getAttribute("data-wa"), t("Hi OPALE! I'd like to order 🍞", "مرحبا OPALE! بدي اطلب 🍞"));
      a.target = "_blank"; a.rel = "noopener";
    });
  }

  /* ---------- reveals, counters ---------- */
  function reveals() {
    var els = $$(".rv");
    if (!("IntersectionObserver" in window) || reduce) { els.forEach(function (e) { e.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (e) { io.observe(e); });
    var cs = $$("[data-count]");
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io2.unobserve(e.target);
        var el = e.target, to = +el.getAttribute("data-count"), suf = el.getAttribute("data-suf") || "", t0 = performance.now();
        (function step(now) { var k = Math.max(0, Math.min(1, (now - t0) / 1300)), v = Math.round(to * (1 - Math.pow(1 - k, 3)));
          el.textContent = v + suf; if (k < 1) requestAnimationFrame(step); })(t0);
      });
    }, { threshold: 0.6 });
    cs.forEach(function (c) { io2.observe(c); });
  }

  /* ---------- home: unwrap intro ---------- */
  function intro() {
    var intro = $(".intro"); if (!intro) return;
    var hero = $(".hero"), L1 = $(".half.l"), R1 = $(".half.r"), lab = $(".label"), hint = $(".hint"),
      food = $(".plate img.food"), t1 = $(".tag.t1"), t2 = $(".tag.t2"), waF = $(".wa");
    var auto = 0, autoStart = null, raf = null;
    function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3); }
    function render() {
      raf = null;
      var r = intro.getBoundingClientRect(), span = intro.offsetHeight - window.innerHeight;
      var sp = Math.min(1, Math.max(0, -r.top / (span * 0.45)));
      var p = Math.max(sp, auto), e = ease(p);
      var deep = Math.min(1, Math.max(0, -r.top / span));
      L1.style.transform = "translateX(" + (-e * 104) + "%) rotateY(" + (e * 38) + "deg)";
      R1.style.transform = "translateX(" + (e * 104) + "%) rotateY(" + (-e * 38) + "deg)";
      lab.style.opacity = String(1 - ease(p * 1.6));
      lab.style.transform = "translate(-50%,-50%) scale(" + (1 - e * 0.35) + ") translateY(" + (-e * 40) + "px)";
      if (hint) hint.style.opacity = String(1 - ease(p * 3));
      if (p > 0.45 && !hero.classList.contains("in")) hero.classList.add("in");
      if (food) food.style.transform = "rotate(" + (-14 + e * 14 + deep * 10) + "deg) scale(" + (0.82 + e * 0.18 + deep * 0.06) + ")";
      if (t1) t1.style.transform = "translateY(" + (-deep * 60) + "px)";
      if (t2) t2.style.transform = "translateY(" + (deep * 50) + "px)";
      if (waF) waF.classList.toggle("hide", p < 0.9);
    }
    function req() { if (!raf) raf = requestAnimationFrame(render); }
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    if (reduce) { auto = 1; render(); return; }
    /* it also opens by itself, quickly, so nobody stares at the wrap */
    setTimeout(function () {
      function tick(now) { if (autoStart === null) autoStart = now; auto = Math.min(1, (now - autoStart) / 1500); render(); if (auto < 1) requestAnimationFrame(tick); }
      requestAnimationFrame(tick);
    }, 900);
    render();
  }

  /* rail arrows */
  $$(".railnav").forEach(function (n) {
    var rail = document.getElementById(n.getAttribute("data-rail"));
    $$("button", n).forEach(function (b) {
      b.addEventListener("click", function () {
        var dir = (+b.getAttribute("data-dir")) * (L() ? -1 : 1);
        rail.scrollBy({ left: dir * (rail.clientWidth * 0.8), behavior: "smooth" });
      });
    });
  });

  /* parallax on story photo */
  var par = $$("[data-par]");
  if (par.length && !reduce) {
    var pr = function () { par.forEach(function (el) { var r = el.parentNode.getBoundingClientRect(), k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      el.style.transform = "translateY(" + (-8 - k * 10) + "%)"; }); };
    window.addEventListener("scroll", pr, { passive: true }); pr();
  }

  /* ---------- cards ---------- */
  function cardHTML(it) {
    var src = imgSrc(it, true), d = it[lang][1];
    var top = src ? '<div class="ph-img"><img loading="lazy" src="' + src + '" alt="' + esc(name(it)) + '"></div>' :
      '<div class="ph-img"><span class="checker"></span><b>OPALE</b></div>';
    var bottom, ask = t("Price on WhatsApp", "السعر عالواتساب");
    if (it.soldout) {
      var pr0 = it.opts ? it.opts.map(function (o) { return o.price == null ? "" : money(o.price); }).filter(Boolean).join(" / ") : it.p == null ? "" : money(it.p);
      bottom = '<div class="one"><b>' + pr0 + '</b><span class="dine so">' + t("Sold out", "خلصت") + "</span></div>";
    } else if (it.opts) {
      bottom = '<div class="sizes' + (it.opts.length > 2 ? " many" : "") + '">' + it.opts.map(function (o, i) {
        return o.price == null ? '<span class="sz ask"><span><small>' + esc(o[lang] || o.en) + "</small><b>" + ask + "</b></span></span>" :
          '<button class="sz" data-add="' + it.id + '" data-sz="' + szKey(i) + '"><span><small>' + esc(o[lang] || o.en) + "</small><b>" + money(o.price) + '</b></span><span class="plus">+</span></button>';
      }).join("") + "</div>";
    } else if (it.p == null) {
      bottom = '<div class="one"><b class="ask">' + ask + "</b></div>";
    } else if (it.dine) {
      bottom = '<div class="one"><b>' + money(it.p) + '</b><span class="dine">' + t("Dine-in only", "بالمطعم فقط") + "</span></div>";
    } else {
      bottom = '<div class="one"><b>' + money(it.p) + '</b><button class="add" data-add="' + it.id + '">' + t("Add", "زيد") + " +</button></div>";
    }
    var badge = it.isNew ? '<span class="nbadge">' + t("New", "جديد") + "</span>" : "";
    top = top.replace('<div class="ph-img">', '<div class="ph-img">' + badge);
    return '<article class="card' + (src ? "" : " noimg") + (it.soldout ? " so" : "") + '">' + top + "<h3>" + esc(name(it)) + "</h3>" + (d ? "<p>" + esc(d) + "</p>" : "<p>&nbsp;</p>") + bottom + "</article>";
  }
  function renderBest() {
    var rail = $("#best-rail"); if (!rail) return;
    rail.innerHTML = D.items.filter(function (i) { return i.best; }).map(cardHTML).join("");
  }
  function renderMenu() {
    var box = $("#menu"); if (!box) return;
    var tabs = $(".tabs .wrap");
    var cats = D.cats.filter(function (c) { return D.items.some(function (i) { return i.cat === c.id; }); });
    tabs.innerHTML = cats.map(function (c) { return '<a href="#' + c.id + '">' + c[lang] + "</a>"; }).join("");
    box.innerHTML = cats.map(function (c) {
      var items = D.items.filter(function (i) { return i.cat === c.id; });
      var note = c.id === "brioche" ? t("Small comes with sweet potato on the side. Large means a bigger sandwich.", "الصغير بيجي مع بطاطا حلوة عالجنب. الكبير يعني سندويش أكبر.") :
        c.id === "sweets" ? t("Our 5 brioche desserts are served dine-in only, in Kaslik and Mar Mikhael.", "حلويات البريوش الخمسة بالمطعم فقط، بالكسليك ومار مخايل.") : "";
      return '<section class="msec" id="' + c.id + '"><h2>' + c[lang] + "<small>" + items.length + "</small></h2>" + (note ? '<p class="note">' + note + "</p>" : '<p class="note"></p>') +
        '<div class="grid">' + items.map(cardHTML).join("") + "</div></section>";
    }).join("");
    spy();
  }
  var spyIO;
  function spy() {
    if (!("IntersectionObserver" in window)) return;
    if (spyIO) spyIO.disconnect();
    spyIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$(".tabs a").forEach(function (a) {
          var on = a.getAttribute("href") === "#" + e.target.id; a.classList.toggle("on", on);
          if (on) a.scrollIntoView({ block: "nearest", inline: "center", behavior: reduce ? "auto" : "smooth" });
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$(".msec").forEach(function (s) { spyIO.observe(s); });
  }

  /* ---------- in-house (view only) ---------- */
  function renderInhouse() {
    var box = $("#ih"); if (!box) return;
    var m = /[?&]t=(\d{1,3})/.exec(location.search), tb = $(".tbl");
    if (tb) { if (m) { tb.textContent = t("Table ", "طاولة ") + m[1]; tb.style.display = ""; } else tb.style.display = "none"; }
    box.innerHTML = D.cats.filter(function (c) { return D.items.some(function (i) { return i.cat === c.id; }); }).map(function (c) {
      var items = D.items.filter(function (i) { return i.cat === c.id; });
      var note = c.id === "brioche" ? t("Small comes with sweet potato on the side · Large is a bigger sandwich", "الصغير مع بطاطا حلوة · الكبير سندويش أكبر") : "";
      return '<div class="cat"><h2>' + c[lang] + "</h2>" + (note ? '<p class="note">' + note + "</p>" : "") + items.map(function (it) {
        var src = imgSrc(it, true);
        var pp = function (v) { return v == null ? "—" : money(v); };
        var pr = it.opts ? (it.opts.length === 2 && it.s != null ? pp(it.opts[0].price) + "<small> / " + pp(it.opts[1].price) + "</small><small>" + t("S / L", "ص / ك") + "</small>" :
          it.opts.map(function (o) { return "<small>" + esc(o[lang] || o.en) + "</small> " + pp(o.price); }).join("<br>")) : pp(it.p);
        if (it.soldout) pr += "<small>" + t("Sold out", "خلصت") + "</small>";
        return '<div class="it' + (it.soldout ? " so" : "") + '">' + (src ? '<img loading="lazy" src="' + src + '" alt="">' : '<span class="ni checker sm"></span>') +
          "<div><b>" + esc(name(it)) + "</b>" + (it[lang][1] ? "<small>" + esc(it[lang][1]) + "</small>" : "") + '</div><div class="pr">' + pr + "</div></div>";
      }).join("") + "</div>";
    }).join("");
  }

  /* ---------- order page ---------- */
  var st = { branch: "", mode: "delivery" };
  try { st.branch = localStorage.getItem("opale-branch") || ""; } catch (e) {}
  function orderPage() {
    var box = $("#olines"); if (!box) return;
    $$(".seg.branch button").forEach(function (b) {
      b.addEventListener("click", function () { st.branch = b.getAttribute("data-v"); try { localStorage.setItem("opale-branch", st.branch); } catch (e) {} paintOrder(); });
    });
    $$(".seg.mode button").forEach(function (b) {
      b.addEventListener("click", function () { st.mode = b.getAttribute("data-v"); paintOrder(); });
    });
    $$("#oform input,#oform textarea").forEach(function (i) { i.addEventListener("input", paintOrder); });
    $("#send").addEventListener("click", function (e) {
      var msg = buildMsg();
      if (!msg) { e.preventDefault(); return; }
      this.href = waLink(st.branch, msg);
    });
    $("#prev").addEventListener("click", function () { $(".preview").classList.toggle("on"); });
    document.addEventListener("opale:cart", paintOrder);
    document.addEventListener("opale:lang", paintOrder);
    paintOrder();
  }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ""; }
  function missing() {
    var m = [];
    if (!cart.length) m.push(t("add something to your order", "زيد شي عالطلب"));
    if (!st.branch) m.push(t("pick a branch", "نقّي فرع"));
    if (!val("fname")) m.push(t("your name", "اسمك"));
    if (!/^[+\d][\d\s-]{6,}$/.test(val("fphone"))) m.push(t("your phone", "رقمك"));
    if (st.mode === "delivery" && !val("farea")) m.push(t("your area", "منطقتك"));
    if (st.mode === "delivery" && !val("faddr")) m.push(t("your address", "عنوانك"));
    return m;
  }
  function buildMsg() {
    if (missing().length) return "";
    var br = st.branch === "kaslik" ? "Kaslik (Ô-Park)" : "Mar Mikhael";
    var lines = cart.map(function (l) { var it = byId[l.id]; var pr = priceOf(it, l.sz); return "• " + l.q + "× " + it.en[0] + (l.sz ? " (" + sizeEn(l.sz, it) + ")" : "") + (pr ? " = " + money(pr * l.q) : ""); });
    var out = ["New order from the website 🍞", "Branch: " + br, "Type: " + (st.mode === "delivery" ? "Delivery" : "Pickup"), ""].concat(lines,
      ["", "Total: " + money(total()) + (st.mode === "delivery" ? " + delivery" : ""), "", "Name: " + val("fname"), "Phone: " + val("fphone")]);
    if (st.mode === "delivery") out.push("Area: " + val("farea"), "Address: " + val("faddr"));
    if (val("fnotes")) out.push("Notes: " + val("fnotes"));
    out.push("Payment: cash on delivery");
    return out.join("\n");
  }
  function paintOrder() {
    var box = $("#olines"); if (!box) return;
    box.innerHTML = cart.length ? cart.map(lineHTML).join("") :
      '<div class="empty">' + t("Nothing here yet.", "بعد ما في شي.") + ' <a class="btn ghost" style="margin-top:14px" href="menu.html">' + t("Open the menu", "افتح المنيو") + "</a></div>";
    $$(".seg.branch button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === st.branch); });
    $$(".seg.mode button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-v") === st.mode); });
    $$(".dl-only").forEach(function (el) { el.style.display = st.mode === "delivery" ? "" : "none"; });
    $("#osub").textContent = money(total());
    $("#otot").textContent = money(total());
    $("#odel").innerHTML = st.mode === "delivery" ? '<span class="ph" title="Fee to confirm with OPALE">' + t("Set by the branch", "حسب الفرع") + "</span>" : t("Free (pickup)", "مجاناً (استلام)");
    var m = missing(), send = $("#send");
    send.toggleAttribute("disabled", m.length > 0);
    $(".err").textContent = m.length ? t("To send: ", "لتبعت: ") + m.join(", ") : "";
    $(".preview").textContent = buildMsg() || t("Fill in your details to see the message.", "عبّي معلوماتك لتشوف الرسالة.");
  }

  /* ---------- live data from the admin panel ---------- */
  if (window.LIVE) window.LIVE.offerBtn = function (o) {
    if (o.price == null || o.price === "") return '<a class="lv-wa" data-wa="kaslik" href="#">' + t("Order on WhatsApp", "اطلب عالواتساب") + "</a>";
    return '<button class="btn cream sm" type="button" data-add="offer-' + esc(o.id) + '">' + t("Add", "زيد") + " · " + money(o.price) + "</button>";
  };
  window.addEventListener("lv:data", function () {
    indexItems();
    cart = cart.filter(function (l) { return byId[l.id] && (!byId[l.id].opts || optOf(byId[l.id], l.sz)); });
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
    rerender(); if (window.LIVE) window.LIVE.paint(); paintWa();
  });
  document.addEventListener("opale:lang", function () { if (window.LIVE) { indexItems(); window.LIVE.paint(); paintWa(); } });

  /* ---------- boot ---------- */
  function paintPhones() {
    $$("a[href^='tel:']").forEach(function (a) {
      var br = /kaslik|484/.test(a.getAttribute("data-br") || a.href) ? "kaslik" : /mar|768/.test(a.getAttribute("data-br") || a.href) ? "mar" : "";
      if (!br) return; a.setAttribute("data-br", br); a.href = "tel:" + D.phones[br].tel;
      if (/^\s*[\d\s]+$/.test(a.textContent)) a.textContent = D.phones[br].show;
    });
    $$(".wa .pop a small").forEach(function (sm) { var br = sm.parentNode.getAttribute("data-wa"); if (D.phones[br]) sm.textContent = D.phones[br].show; });
  }
  function rerender() { renderBest(); renderMenu(); renderInhouse(); paintCart(); paintOpen(); paintWa(); paintPhones(); }
  document.addEventListener("opale:lang", rerender);
  applyLang();
  reveals(); intro(); orderPage();
  setInterval(paintOpen, 60000);
  if (location.hash === "#cart") openDrawer();
})();
