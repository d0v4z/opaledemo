#!/usr/bin/env python3
"""Builds the OPALE demo pages into ../site."""
import html, json, os, re, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")

# counts from the menu data
data = subprocess.run(["node", "-e", "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.OPALE))",
                       os.path.join(SITE, "js", "data.js")], capture_output=True, text=True, check=True).stdout
D = json.loads(data)
N_ITEMS = len(D["items"])
N_BRIOCHE = sum(1 for i in D["items"] if i["cat"] == "brioche")
DINE = [i for i in D["items"] if i.get("dine")]


def A(ar):
    """data-ar attribute holding the Arabic version of an element's inner HTML."""
    return ' data-ar="%s"' % html.escape(ar, quote=True)


def ph(en_text, tip="To confirm with OPALE"):
    return '<span class="ph" title="%s">%s</span>' % (tip, en_text)


LOGO = ('<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'
        '<path d="M20 31c-3.2-3.4-4.8-7.3-4.8-11.6 0-3.6 1.6-7 4.8-10 3.2 3 4.8 6.4 4.8 10 0 4.3-1.6 8.2-4.8 11.6z"/>'
        '<path d="M18.6 30.6c-4.6-.4-8.4-2.4-10.6-6.1 1.6-1.2 3.6-1.9 5.8-2"/>'
        '<path d="M21.4 30.6c4.6-.4 8.4-2.4 10.6-6.1-1.6-1.2-3.6-1.9-5.8-2"/>'
        '<path d="M9 33h22"/></svg>')
CART = ('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
        '<path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>')
WA = ('<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3zm0 23.3c-2.1 0-4.2-.6-6-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.4 10.4 0 0 1-1.6-5.6C5.1 10 10 5.3 16 5.3S26.9 10 26.9 15.9 22 26.3 16 26.3zm5.9-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1-.3-.2-1.4-.5-2.6-1.6-1-.9-1.6-1.9-1.8-2.2-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.7s1.2 3.2 1.4 3.4c.2.2 2.4 3.6 5.8 5 2.8 1.1 3.4.9 4 .8.6-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.2-.3-.3-.6-.4z"/></svg>')
PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>'
CLOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
PHONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>'
CAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 16V11l2-5h10l2 5v5M5 16h14M5 16v2M19 16v2"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/></svg>'

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,500'
         '&family=Manrope:wght@500;600;700;800&family=Reem+Kufi:wght@500;600&family=IBM+Plex+Sans+Arabic:wght@500;600;700&display=swap" rel="stylesheet">')


def head(title, desc, page):
    return f"""<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="#1d5a39">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://opaledemo.vercel.app/img/og.jpg">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="img/favicon.svg" type="image/svg+xml">
{FONTS}
<link rel="stylesheet" href="css/style.css">
<!-- Analytics: add Microsoft Clarity or GA4 here and track clicks on [data-wa], [data-add], tel: links and #send. -->
</head>
<body data-page="{page}">
"""


NAV_LINKS = [("index.html", "Home", "الرئيسية"), ("menu.html", "Menu", "المنيو"),
             ("order.html", "Order", "اطلب"), ("index.html#visit", "Visit us", "زورونا")]
MOB_LINKS = NAV_LINKS + [("inhousemenu.html", "Table menu", "منيو الطاولة")]


def nav(active):
    links = "".join(
        f'<a href="{h}"{" class=on" if h == active else ""}{A(ar)}>{en}</a>' for h, en, ar in NAV_LINKS)
    mob = "".join(
        f'<a class="big" href="{h}"><span{A(ar)}>{en}</span><small>0{i + 1}</small></a>' for i, (h, en, ar) in enumerate(MOB_LINKS))
    return f"""<header class="nav">
  <div class="wrap">
    <a class="logo" href="index.html" aria-label="OPALE home">{LOGO}<b>OPALE</b></a>
    <nav class="links">{links}</nav>
    <button class="lang d" type="button" aria-label="Switch language">عربي</button>
    <button class="cartbtn" type="button" aria-label="Open cart">{CART}<i>0</i></button>
    <button class="burger" type="button" aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
  </div>
</header>
<div class="mob" aria-label="Site menu">
  {mob}
  <div class="checker sm"></div>
  <div class="mfoot">
    <a class="btn main" href="menu.html"{A("ابدأ طلبك")}>Start your order</a>
    <button class="btn ghost lang" type="button">عربي</button>
  </div>
</div>
"""


def shell_bottom(wa=True):
    out = f"""<div class="scrim"></div>
<aside class="drawer" aria-hidden="true" aria-label="Your cart">
  <header><h3{A("سلّتك")}>Your cart</h3><button class="x" type="button" aria-label="Close">✕</button></header>
  <div class="added"></div>
  <div class="lines"></div>
  <footer>
    <div class="tot"><span{A("المجموع")}>Total</span><span>$0</span></div>
    <a class="btn main go" href="order.html"{A("كمّل عالطلب")}>Checkout</a>
    <button class="btn ghost keep" type="button"{A("كمّل تسوّق")}>Keep browsing</button>
  </footer>
</aside>
<div class="toast" role="status"><div><b></b><small></small></div><a href="#olines"{A("السلة")}>Cart</a></div>
<button class="cartbar" type="button"><span class="cb-n">0 items</span><span class="cb-r"><span{A("شوف السلة")}>View cart</span><b class="cb-t">$0</b></span></button>
"""
    if wa:
        out += f"""<div class="wa">
  <button type="button" aria-label="Order on WhatsApp">{WA}</button>
  <div class="pop">
    <p{A("أي فرع؟")}>Which branch?</p>
    <a data-wa="kaslik" href="#"><span{A("الكسليك")}>Kaslik</span><small>{D["phones"]["kaslik"]["show"]}</small></a>
    <a data-wa="mar" href="#"><span{A("مار مخايل")}>Mar Mikhael</span><small>{D["phones"]["mar"]["show"]}</small></a>
  </div>
</div>
"""
    return out


def footer():
    return f"""<footer>
  <div class="wrap">
    <div class="cols">
      <div><a class="logo" href="index.html">{LOGO}<b>OPALE</b></a><p style="margin-top:10px"{A("سندويشات بريوش بالكسليك ومار مخايل")}>Brioche sandwiches in Kaslik and Mar Mikhael.</p></div>
      <div><b{A("اطلب")}>Order</b><br><a href="menu.html"{A("المنيو")}>Menu</a> · <a href="order.html"{A("السلة")}>Checkout</a> · <a href="inhousemenu.html"{A("منيو الطاولة")}>Table menu</a></div>
      <div><b{A("اتصل")}>Call</b><br><span{A("الكسليك")}>Kaslik</span> <a href="tel:{D["phones"]["kaslik"]["tel"]}">{D["phones"]["kaslik"]["show"]}</a><br><span{A("مار مخايل")}>Mar Mikhael</span> <a href="tel:{D["phones"]["mar"]["tel"]}">{D["phones"]["mar"]["show"]}</a></div>
      <div><b{A("تابعونا")}>Follow</b><br><a href="https://www.instagram.com/opale._lb/" target="_blank" rel="noopener">@opale._lb</a></div>
    </div>
    <p class="made"{A("نموذج من Yalla Website. المعلومات اللي عليها * بدها تأكيد من OPALE.")}>Demo by Yalla Website. Details marked * are to confirm with OPALE.</p>
  </div>
</footer>
"""


SCRIPTS = '<script src="js/data.js"></script>\n<script src="js/live.js" data-site="opale"></script>\n<script src="js/app.js"></script>\n</body>\n</html>\n'


# ---------------------------------------------------------------- home
def index():
    marq_items = [("Our own brioche recipe", "بريوش من وصفتنا"), ("Signature sweet potato", "البطاطا الحلوة تبعنا"),
                  ("Open till 1 AM", "مفتوح للـ١ بالليل"), ("Delivery & pickup", "توصيل واستلام"),
                  ("Kaslik · Mar Mikhael", "الكسليك · مار مخايل")]
    marq = "".join(f"<span{A(ar)}>{en}</span>" for en, ar in marq_items) * 2
    dlist = "".join(
        f'<li><div><b{A(i["ar"][0])}>{i["en"][0]}</b><small{A(i["ar"][1])}>{i["en"][1]}</small></div><span class="pr">${i["p"]:g}</span></li>'
        for i in DINE)
    k = D["phones"]
    return head("OPALE · Brioche sandwiches in Kaslik & Mar Mikhael",
                "OPALE bakes its own brioche and fills it with grilled chicken, steak, sujuk and shrimp. Order delivery or pickup in Kaslik and Mar Mikhael, Lebanon.",
                "home") + nav("index.html") + f"""
<div class="lv-closed" data-lv-closed hidden></div>
<section class="intro" aria-label="Welcome">
  <div class="stage">
    <div class="hero">
      <div>
        <div class="lv-annc" data-lv-annc hidden></div>
        <span class="eyebrow fade-up"><i></i><span{A("الكسليك · مار مخايل")}>Kaslik · Mar Mikhael</span></span>
        <h1>
          <span class="ln"><span{A("سندويشات بريوش")}>Brioche sandwiches,</span></span>
          <span class="ln"><span{A("من عجينة")}>baked from</span></span>
          <span class="ln"><span{A('<em class="it">وصفتنا نحنا.</em>')}><em class="it">our own recipe.</em></span></span>
        </h1>
        <p class="sub fade-up d1"{A("بريوش طري محشي دجاج مشوي، ستيك، سجق وقريدس. اطلب توصيل أو استلام من الكسليك ومار مخايل.")}>Soft brioche filled with grilled chicken, steak, sujuk and shrimp. Order delivery or pick up in Kaslik and Mar Mikhael.</p>
        <div class="ctas fade-up d2">
          <a class="btn main" href="menu.html"{A("ابدأ طلبك")}>Start your order</a>
          <a class="btn ghost" href="#best"{A("الأكثر طلباً")}>Best sellers</a>
        </div>
        <div class="proof fade-up d3">
          <span{A("<b>10K</b> عالإنستغرام")}><b>10K</b> on Instagram</span>
          <span{A("<b>فرعين</b>")}><b>2</b> branches</span>
          <span{A("مفتوح لل<b>١ بالليل</b>")}>Open till <b>1 AM</b></span>
        </div>
        <p class="risk fade-up d3"{A("💵 الدفع عند الاستلام · توصيل أو استلام من الفرعين")}>💵 Cash on delivery · Delivery or pickup from both branches</p>
      </div>
      <div class="plate">
        <div class="disc"></div><div class="ring"></div>
        <img class="food" src="img/crazy-chicken.webp" alt="OPALE Crazy Chicken brioche sandwich" width="720" height="540" fetchpriority="high">
        <div class="tag t1"><span{A("الأكثر طلباً")}>Best seller</span><b{A("كريزي تشيكن")}>Crazy Chicken</b></div>
        <div class="tag t2"><span{A("صغير من")}>Small from</span><b>$9.5</b></div>
      </div>
    </div>
    <div class="wrapper"><div class="half l checker"></div><div class="half r checker"></div></div>
    <div class="label">{LOGO}<b>OPALE</b><small{A("سندويشات بريوش")}>Brioche sandwiches</small></div>
    <div class="hint"><span{A("نزّل لتفتح")}>Scroll to unwrap</span><i></i></div>
  </div>
</section>

<div class="band"><div class="marq">{marq}</div></div>

<section class="sec" id="best">
  <div class="wrap">
    <div class="head-row rv">
      <div>
        <span class="kicker"{A("الأكثر طلباً")}>Best sellers</span>
        <h2 class="big"{A("يلي الناس بترجعلن")}>The ones people come back for</h2>
        <p class="lead"{A("الصغير بيجي مع بطاطا حلوة عالجنب. الكبير يعني سندويش أكبر.")}>Small comes with sweet potato on the side. Large means a bigger sandwich.</p>
      </div>
      <div class="railnav" data-rail="best-rail"><button type="button" data-dir="-1" aria-label="Previous">←</button><button type="button" data-dir="1" aria-label="Next">→</button></div>
    </div>
    <div class="rail rv" id="best-rail"></div>
    <p class="center"><a class="btn ghost" href="menu.html"{A(f"شوف المنيو كلّو ({N_ITEMS} صنف)")}>See the full menu ({N_ITEMS} items)</a></p>
  </div>
</section>

<section class="sec tight">
  <div class="wrap story">
    <div class="pic rv"><img data-par src="img/ig-chef-brioche.webp" alt="Slicing OPALE brioche in the kitchen" loading="lazy"><span class="stamp"{A("عجينتنا، وصفتنا")}>Our dough, our recipe</span></div>
    <div class="rv">
      <span class="kicker"{A("قصتنا")}>Our story</span>
      <h2 class="big"{A("بلّشت بوصفة وحدة")}>It started with one recipe</h2>
      <p class="lead"{A("رجعنا عَ لبنان بفكرة وحدة: بريوش من وصفتنا نحنا. هيك خلقت OPALE.")}>We came back to Lebanon with one idea: a brioche from our own recipe. That's how OPALE was born.</p>
      <p class="lead" style="margin-top:14px"{A("بمطبخ الشيف رودريغ منفحص حرارة كل براد كل ٤ ساعات، لأن الطعمة بتبلّش من النضافة.")}>In Chef Rodrigue's kitchen, every fridge temperature is checked every 4 hours, because good taste starts with clean work.</p>
      <div class="stats">
        <div class="stat"><b data-count="10" data-suf="K">10K</b><span{A("متابع عالإنستغرام")}>followers on Instagram</span></div>
        <div class="stat"><b data-count="{N_BRIOCHE}">{N_BRIOCHE}</b><span{A("سندويش بريوش")}>brioche sandwiches</span></div>
        <div class="stat"><b data-count="2">2</b><span{A("فروع")}>branches</span></div>
      </div>
    </div>
  </div>
</section>

<section class="sec tight lv-offers" data-lv-offers hidden>
  <div class="wrap">
    <span class="kicker"{A("عروض")}>Offers</span>
    <h2 class="big"{A("عروض هلّق")}>Deals running now</h2>
    <div class="lv-list" data-lv-list></div>
  </div>
</section>

<section class="sec tight" data-lv-fallback>
  <div class="wrap">
    <div class="plan rv">
      <div class="txt">
        <span class="kicker"{A("عرض لشخصين")}>Plan for two</span>
        <h2 class="big"{A("عشا لشخصين، مرتّب")}>Dinner for two, sorted</h2>
        <div class="price">$26</div>
        <ul>
          <li{A("سندويشتين صغار")}>2 small sandwiches</li>
          <li{A("بطاطا حلوة")}>Sweet potato</li>
          <li{A("بطاطا مقلية")}>Fries</li>
          <li{A("أصابع حلوم من صنعنا")}>Homemade halloumi sticks</li>
        </ul>
        <button class="btn cream" type="button" data-add="plan26"{A("زيد العرض · ٢٦$")}>Add the plan · $26</button>
        <p class="note" style="margin-top:14px"{A("بالمطعم والتوصيل. " + ph("العرض من إنستغرام OPALE"))}>Dine-in &amp; delivery. {ph("Offer from OPALE's Instagram")}</p>
      </div>
      <div class="vis"><img src="img/ig-offer-tray.webp" alt="Fries, mozzarella sticks and halloumi sticks" loading="lazy"></div>
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap sweet">
    <div class="pic rv"><img src="img/ig-dessert-pistache.webp" alt="Le Pistache brioche dessert" loading="lazy"></div>
    <div class="rv">
      <span class="kicker"{A("الطرف الحلو")}>The sweet side</span>
      <h2 class="big"{A("البريوش، بس حلو")}>Brioche, the sweet way</h2>
      <p class="lead"{A("خمس حلويات بريوش جديدة، بالمطعم فقط بالفرعين.")}>Five new brioche desserts, served dine-in only at both branches.</p>
      <ul class="dlist">{dlist}</ul>
      <p style="margin-top:20px"><span class="pill"{A("١٥٪ حسم للطلاب مع بطاقة الجامعة · بالمطعم")}>15% off for students with a university ID · dine-in</span></p>
    </div>
  </div>
</section>

<section class="sec tight" id="visit">
  <div class="wrap">
    <div class="rv">
      <span class="kicker"{A("زورونا")}>Visit us</span>
      <h2 class="big"{A("فرعين، نفس البريوش")}>Two branches, same brioche</h2>
    </div>
    <div class="branches" style="margin-top:30px">
      <article class="br rv">
        <div class="im"><img src="img/ig-sign.webp" alt="OPALE sign" loading="lazy"><span class="lbl"{A("الكسليك")}>Kaslik</span></div>
        <div class="bd">
          <h3{A("الكسليك")}>Kaslik</h3>
          <span class="open">Open now</span>
          <div class="row">{PIN}<span{A("أوبارك، الكسليك")}>Ô-Park, Kaslik</span></div>
          <div class="row">{CLOCK}<span{A("الاثنين للسبت ١٢ الظهر لـ " + ph("١ بالليل", "المنيو بيقول ١ أو ٢ بالليل") + " · الأحد ١٢ الظهر لـ ١٢ بالليل")}>Mon–Sat 12 PM to {ph("1 AM", "Bio says 1 or 2 AM")} · Sun 12 PM to 12 AM</span></div>
          <div class="acts">
            <a class="btn main" href="tel:{k["kaslik"]["tel"]}">{PHONE}<span{A("اتصل")}>Call</span></a>
            <a class="btn ghost" data-wa="kaslik" href="#">{WA}<span>WhatsApp</span></a>
            <a class="btn ghost" href="https://www.google.com/maps/search/?api=1&amp;query=OPALE%20Kaslik" target="_blank" rel="noopener"{A("الطريق")}>Directions</a>
          </div>
        </div>
      </article>
      <article class="br rv">
        <div class="im"><img src="img/ig-storefront.webp" alt="OPALE storefront" loading="lazy"><span class="lbl"{A("مار مخايل")}>Mar Mikhael</span></div>
        <div class="bd">
          <h3{A("مار مخايل")}>Mar Mikhael</h3>
          <span class="open">Open now</span>
          <div class="row">{PIN}<span{A("مار مخايل، بيروت")}>Mar Mikhael, Beirut</span></div>
          <div class="row">{CAR}<span{A("في باركينغ قريب")}>Parking nearby</span></div>
          <div class="row">{CLOCK}<span{A("الاثنين للسبت ١٢ الظهر لـ " + ph("١ بالليل", "المنيو بيقول ١ أو ٢ بالليل") + " · الأحد ١٢ الظهر لـ ١٢ بالليل")}>Mon–Sat 12 PM to {ph("1 AM", "Bio says 1 or 2 AM")} · Sun 12 PM to 12 AM</span></div>
          <div class="acts">
            <a class="btn main" href="tel:{k["mar"]["tel"]}">{PHONE}<span{A("اتصل")}>Call</span></a>
            <a class="btn ghost" data-wa="mar" href="#">{WA}<span>WhatsApp</span></a>
            <a class="btn ghost" href="https://www.google.com/maps/search/?api=1&amp;query=OPALE%20Mar%20Mikhael" target="_blank" rel="noopener"{A("الطريق")}>Directions</a>
          </div>
        </div>
      </article>
    </div>
  </div>
</section>

<section class="sec">
  <div class="wrap">
    <div class="final rv">
      <div class="strip t checker sm"></div><div class="strip b checker sm"></div>
      <h2 class="big"{A("جوعان؟ البريوش تبعك على بعد كم كبسة.")}>Hungry? Your brioche is a few taps away.</h2>
      <p class="lead"{A("اطلب أونلاين توصيل أو استلام، والطلب بيوصل للفرع عالواتساب. الدفع عند الاستلام.")}>Order online for delivery or pickup, and your order goes straight to the branch on WhatsApp. Cash on delivery.</p>
      <div class="ctas">
        <a class="btn cream" href="menu.html"{A("ابدأ طلبك")}>Start your order</a>
      </div>
    </div>
  </div>
</section>
""" + footer() + shell_bottom() + SCRIPTS


def menu():
    return head("Menu · OPALE brioche sandwiches, Kaslik & Mar Mikhael",
                f"The full OPALE menu with prices in USD: {N_BRIOCHE} brioche sandwiches, fries boxes, salads, brioche desserts and drinks. Order online.",
                "menu") + nav("menu.html") + f"""
<section class="phead">
  <div class="wrap">
    <span class="kicker"{A("المنيو")}>The menu</span>
    <h1{A("نقّي البريوش تبعك")}>Pick your brioche</h1>
    <p{A("كل الأسعار بالدولار. زيد عالسلة واطلب توصيل أو استلام.")}>All prices in USD. Add to your cart and order for delivery or pickup.</p>
  </div>
</section>
<nav class="tabs" aria-label="Menu sections"><div class="wrap"></div></nav>
<main class="wrap" id="menu"></main>
<section class="sec">
  <div class="wrap">
    <div class="final rv">
      <div class="strip t checker sm"></div><div class="strip b checker sm"></div>
      <h2 class="big"{A("خلصت تنقاية؟")}>Done picking?</h2>
      <p class="lead"{A("راجع سلّتك وابعت الطلب للفرع عالواتساب.")}>Check your cart and send the order to the branch on WhatsApp.</p>
      <div class="ctas"><a class="btn cream" href="order.html"{A("كمّل عالطلب")}>Go to checkout</a></div>
    </div>
  </div>
</section>
""" + footer() + shell_bottom() + SCRIPTS


def order():
    return head("Order · OPALE", "Order OPALE brioche sandwiches for delivery or pickup in Kaslik and Mar Mikhael. Cash on delivery.",
                "order") + nav("order.html") + f"""
<section class="phead">
  <div class="wrap">
    <span class="kicker"{A("اطلب")}>Order</span>
    <h1{A("طلبك")}>Your order</h1>
    <p{A("نقّي الفرع، عبّي معلوماتك، والطلب بيروح للفرع عالواتساب.")}>Pick your branch, fill in your details, and your order goes to the branch on WhatsApp.</p>
  </div>
</section>
<main class="wrap order">
  <div class="panel">
    <h2 id="cart"{A("سلّتك")}>Your cart</h2>
    <div class="lines" id="olines"></div>
    <a class="addmore" href="menu.html"{A("+ زيد أصناف")}>+ Add more items</a>
  </div>
  <div class="panel">
    <h2{A("التفاصيل")}>Details</h2>
    <div class="seg branch">
      <button type="button" data-v="kaslik"><span{A("الكسليك")}>Kaslik</span><small{A("أوبارك")}>Ô-Park</small></button>
      <button type="button" data-v="mar"><span{A("مار مخايل")}>Mar Mikhael</span><small{A("بيروت")}>Beirut</small></button>
    </div>
    <div class="seg mode">
      <button type="button" data-v="delivery"><span{A("توصيل")}>Delivery</span><small{A("لعندك")}>To your door</small></button>
      <button type="button" data-v="pickup"><span{A("استلام")}>Pickup</span><small{A("من الفرع")}>From the branch</small></button>
    </div>
    <form id="oform" onsubmit="return false">
      <div class="two">
        <label class="f"><span{A("الاسم")}>Name</span><input id="fname" autocomplete="name" placeholder="Your name" data-arph="اسمك"></label>
        <label class="f"><span{A("رقم الهاتف")}>Phone</span><input id="fphone" type="tel" autocomplete="tel" placeholder="70 123 456" inputmode="tel"></label>
      </div>
      <label class="f dl-only"><span{A("المنطقة")}>Area</span><input id="farea" autocomplete="address-level2" placeholder="e.g. Jounieh" data-arph="مثلاً جونية"></label>
      <label class="f dl-only"><span{A("العنوان")}>Address</span><input id="faddr" autocomplete="street-address" placeholder="Building, floor, landmark" data-arph="البناية، الطابق، علامة قريبة"></label>
      <label class="f"><span{A("ملاحظات")}>Notes</span><textarea id="fnotes" rows="2" placeholder="No jalapeño, extra sauce…" data-arph="بلا هالابينو، صوص زيادة…"></textarea></label>
    </form>
    <div class="sumrow"><span{A("المجموع الفرعي")}>Subtotal</span><span id="osub">$0</span></div>
    <div class="sumrow"><span{A("التوصيل")}>Delivery</span><span id="odel"></span></div>
    <div class="sumrow t"><span{A("المجموع")}>Total</span><span id="otot">$0</span></div>
    <p class="lv-del" data-lv-delivery hidden></p>
    <div class="cod"{A("💵 الدفع كاش عند الاستلام. الفرع بيأكدلك كلفة ووقت " + ph("التوصيل") + " عالواتساب.")}>💵 Cash on delivery. The branch confirms the {ph("delivery fee and time")} on WhatsApp.</div>
    <a class="btn main sendbtn" id="send" href="#" target="_blank" rel="noopener">{WA}<span{A("ابعت الطلب عالواتساب")}>Send order on WhatsApp</span></a>
    <p class="err"></p>
    <button class="linkbtn" type="button" id="prev"{A("شوف الرسالة")}>Preview the message</button>
    <div class="preview"></div>
    <p class="toters"{A("بتفضّل تطبيق؟ OPALE كمان على Toters.")}>Prefer an app? OPALE is also on Toters.</p>
  </div>
</main>
""" + footer() + shell_bottom() + SCRIPTS


def inhouse():
    return head("OPALE · Table menu", "OPALE in-house menu.", "inhouse").replace('<body data-page="inhouse">', '<body class="ih" data-page="inhouse">') + f"""
<div class="top">
  <span class="logo">{LOGO}<b>OPALE</b></span>
  <button class="lang" type="button" aria-label="Switch language">عربي</button>
</div>
<div class="hero2">
  <h1{A("المنيو")}>Menu</h1>
  <p{A("الأسعار بالدولار")}>Prices in USD</p>
  <span class="tbl"></span>
  <div class="checker sm"></div>
</div>
<main id="ih"></main>
<p class="foot"{A("اطلب من الويتر. صحتين! 🍞")}>Order with your waiter. Enjoy! 🍞</p>
""" + SCRIPTS


PAGES = {"index.html": index, "menu.html": menu, "order.html": order, "inhousemenu.html": inhouse}

if __name__ == "__main__":
    for name, fn in PAGES.items():
        with open(os.path.join(SITE, name), "w", encoding="utf-8") as f:
            f.write(fn())
    with open(os.path.join(SITE, "img", "favicon.svg"), "w") as f:
        f.write(LOGO.replace('stroke="currentColor"', 'stroke="#1d5a39"').replace('aria-hidden="true"', 'xmlns="http://www.w3.org/2000/svg"'))
    print("built", ", ".join(PAGES))
