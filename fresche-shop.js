// FRESCHE tienda: carrito (localStorage 'freshCart', mismo formato que el index original) -> checkout.html.
// Los precios aquí son solo informativos; el servidor (server/pricing.js) recalcula todo.
(function () {
  var PRODUCTS = {
    cherry: { name: 'FRESCHE CherryMood', image: 'images/cherry.jpg', thumb: 'img/cherrymood.jpg' },
    velvet: { name: 'FRESCHE Velvet', image: 'images/velvet.jpg', thumb: 'img/velvet.jpg' },
    coco: { name: 'FRESCHE Coco & Vainilla', image: 'images/coco.jpg', thumb: 'img/coco-vainilla.jpg' },
    eclipse: { name: 'FRESCHE Eclipse', image: 'images/eclipse.jpg', thumb: 'img/eclipse.jpg' },
    tobacco: { name: 'FRESCHE Dulce Tobacco', image: 'images/tobacco.jpg', thumb: 'img/dulce-tobacco.jpg' }
  };
  // Precios vigentes (normales o de Navidad según la fecha): ver fresche-xmas.js. El servidor decide el cobro.
  var FP = window.FRESCHE_PRICES || { xmas: false, unit: { COP: 40000, USD: 19.99 }, packs: { duo: { COP: 69999, USD: 34.99 }, trio: { COP: 99999, USD: 44.99 }, elella: { COP: 159999, USD: 69.99 } }, reg: { unit: { COP: 40000, USD: 19.99 }, packs: {} } };
  var PACKS = {
    duo: { quantity: 2, priceCOP: FP.packs.duo.COP, priceUSD: FP.packs.duo.USD, name: 'Pack Dúo', en: 'Duo Pack' },
    trio: { quantity: 3, priceCOP: FP.packs.trio.COP, priceUSD: FP.packs.trio.USD, name: 'Pack Trío', en: 'Trio Pack' },
    elella: { quantity: 5, priceCOP: FP.packs.elella.COP, priceUSD: FP.packs.elella.USD, name: 'Pack ÉL & ELLA', en: 'HIM & HER Pack' }
  };
  var UNIT = { COP: FP.unit.COP, USD: FP.unit.USD };

  function lang() { return document.documentElement.getAttribute('data-lang') || 'es'; }
  function getCart() { try { var c = JSON.parse(localStorage.getItem('freshCart')); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function saveCart(c) { localStorage.setItem('freshCart', JSON.stringify(c)); updateCount(); }
  function units(c) { return c.reduce(function (s, i) { var q = Number(i.quantity) || 0; return s + (i.type === 'pack' ? q * ((PACKS[i.packType] || {}).quantity || (i.products || []).length) : q); }, 0); }
  function updateCount() { var el = document.getElementById('cartCount'); if (el) { var n = units(getCart()); el.textContent = n; el.parentNode.classList.toggle('has', n > 0); } }

  // Región/moneda: misma clave que el index original ('fresche_currency').
  var region = 'CO';
  // Regla del dueño: Colombia = COP; EE. UU. y cualquier otro país = USD (solo visual; el servidor decide el cobro).
  function detectRegion() {
    try { var s = JSON.parse(localStorage.getItem('fresche_currency') || 'null'); if (s && s.region) return s.region === 'CO' ? 'CO' : 'US'; } catch (e) {}
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var lng = (navigator.language || '').toLowerCase();
    return (tz === 'America/Bogota' || lng.indexOf('es-co') === 0) ? 'CO' : 'US';
  }
  function fmtCOP(n) { return '$' + n.toLocaleString('es-CO') + ' COP'; }
  function fmtUSD(n) { return '$' + Number(n).toFixed(2) + ' USD'; }
  window.setRegion = function (r) {
    region = r === 'CO' ? 'CO' : 'US';
    var stored = { region: region === 'CO' ? 'CO' : 'US', source: 'user' };
    try { localStorage.setItem('fresche_currency', JSON.stringify(stored)); } catch (e) {}
    applyPrices();
  };
  // Los precios de la tienda se muestran siempre en las dos monedas (COP grande, USD de referencia).
  // El interruptor COP/USD solo recuerda el país de cobro; el servidor decide lo que se cobra.
  function applyPrices() {
    document.querySelectorAll('.cur button').forEach(function (b) { b.classList.toggle('on', b.dataset.r === region); });
    if (FP.xmas) {
      // Navidad: precio normal tachado + precio de Navidad destacado
      document.querySelectorAll('.p-unit, .p-from').forEach(function (e) { e.innerHTML = '<s class="xm-was">' + fmtCOP(FP.reg.unit.COP) + '</s> <span class="xm-now">' + fmtCOP(UNIT.COP) + '</span>'; });
      document.querySelectorAll('.p-alt').forEach(function (e) { e.innerHTML = '≈ <s>$' + FP.reg.unit.USD.toFixed(2) + '</s> ' + fmtUSD(UNIT.USD); });
      var sp = document.getElementById('subPrice'); if (sp) sp.innerHTML = '<s>$40.000&nbsp;COP</s> <b class="xm-now">' + fmtCOP(UNIT.COP).replace(' COP', '&nbsp;COP') + '</b> / <b class="xm-now">$' + UNIT.USD.toFixed(2) + '&nbsp;USD</b>';
    } else {
      document.querySelectorAll('.p-unit, .p-from').forEach(function (e) { e.textContent = fmtCOP(UNIT.COP); });
      document.querySelectorAll('.p-alt').forEach(function (e) { e.textContent = '≈ ' + fmtUSD(UNIT.USD); });
    }
  }

  window.setLang = function (l) {
    l = l === 'en' ? 'en' : 'es';
    document.documentElement.setAttribute('data-lang', l);
    document.documentElement.lang = l;
    try { localStorage.setItem('fresche_lang', l); } catch (e) {}
    if (window.FL) window.FL.apply(l);
    else document.querySelectorAll('[data-es][data-en]').forEach(function (e) { e.innerHTML = e.getAttribute('data-' + l); });
    document.querySelectorAll('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.l === l); });
    applyPrices();
  };

  function toast(msg) { var t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(function () { t.hidden = true; }, 2200); }
  // En Navidad se espera un instante para que se vea el efecto y suene el "ho-ho-ho" antes de pasar al checkout (ver fresche-xmas-fx.js).
  function goCheckout() { var d = (FP.xmas && window.FRESCHE_FX) ? window.FRESCHE_FX.delay() : 350; setTimeout(function () { window.location.href = 'checkout.html'; }, d); }

  window.buyProduct = function (id) {
    var p = PRODUCTS[id]; if (!p) return;
    var cur = region === 'CO' ? 'COP' : 'USD';
    if (FP.xmas && window.FRESCHE_FX) window.FRESCHE_FX.added(document.activeElement);
    var cart = getCart();
    var ex = cart.find(function (i) { return i.id === id && i.type !== 'pack'; });
    if (ex) ex.quantity = (Number(ex.quantity) || 0) + 1;
    else cart.push({ id: id, name: p.name, image: p.image, price: UNIT[cur], currency: cur, quantity: 1, type: 'product' });
    saveCart(cart);
    toast(lang() === 'en' ? p.name + ' added to cart' : p.name + ' agregado al carrito');
    goCheckout();
  };

  var curPack = null, sel = [];
  window.openPack = function (type) {
    var cfg = PACKS[type]; if (!cfg) return;
    curPack = type; sel = [];
    var en = lang() === 'en';
    document.getElementById('ptitle').textContent = en ? cfg.en : cfg.name;
    document.getElementById('psub').textContent = en ? 'Choose ' + cfg.quantity + ' scents (you can repeat).' : 'Elige ' + cfg.quantity + ' aromas (puedes repetir).';
    var pprice = document.getElementById('pprice');
    if (pprice) {
      if (FP.xmas) {
        var rp = FP.reg.packs[type];
        pprice.innerHTML = '<s class="xm-was">' + fmtCOP(rp.COP) + '</s> <span class="xm-now">' + fmtCOP(cfg.priceCOP) + '</span> <small>≈ <s>$' + rp.USD.toFixed(2) + '</s> ' + fmtUSD(cfg.priceUSD) + '</small>';
      } else pprice.innerHTML = fmtCOP(cfg.priceCOP) + ' <small>≈ $' + cfg.priceUSD.toFixed(2) + ' USD</small>';
    }
    var box = document.getElementById('pchoices'); box.innerHTML = '';
    Object.keys(PRODUCTS).forEach(function (id) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pchoice'; b.dataset.id = id;
      b.innerHTML = '<img src="' + PRODUCTS[id].thumb + '" alt=""><span>' + PRODUCTS[id].name.replace('FRESCHE ', '') + '</span><em>+</em>';
      b.onclick = function () { if (sel.length < cfg.quantity) { sel.push(id); renderSel(); } };
      box.appendChild(b);
    });
    renderSel();
    document.getElementById('pmodal').hidden = false;
  };
  function renderSel() {
    var cfg = PACKS[curPack];
    document.getElementById('pcount').textContent = sel.length + '/' + cfg.quantity;
    var pl = document.getElementById('plist'); pl.innerHTML = '';
    sel.forEach(function (id, idx) {
      var c = document.createElement('button'); c.type = 'button'; c.className = 'chip';
      c.textContent = PRODUCTS[id].name.replace('FRESCHE ', '') + ' ×'; c.onclick = function () { sel.splice(idx, 1); renderSel(); };
      pl.appendChild(c);
    });
    document.getElementById('padd').disabled = sel.length !== cfg.quantity;
  }
  window.closePack = function () { document.getElementById('pmodal').hidden = true; };
  window.addPack = function () {
    var cfg = PACKS[curPack]; if (!cfg || sel.length !== cfg.quantity) return;
    if (FP.xmas && window.FRESCHE_FX) window.FRESCHE_FX.added(document.getElementById('padd'));
    var co = region === 'CO';
    var cart = getCart();
    cart.push({
      id: 'pack-' + curPack + '-' + Date.now(), name: cfg.name, type: 'pack', packType: curPack,
      products: sel.map(function (id) { return { id: id, name: PRODUCTS[id].name }; }),
      price: co ? cfg.priceCOP : cfg.priceUSD, currency: co ? 'COP' : 'USD', quantity: 1, image: 'images/pack.jpg'
    });
    saveCart(cart);
    closePack();
    toast(lang() === 'en' ? cfg.en + ' added to cart' : cfg.name + ' agregado al carrito');
    goCheckout();
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') window.closePack(); });
  document.getElementById('pmodal').addEventListener('click', function (e) { if (e.target.id === 'pmodal') window.closePack(); });

  region = detectRegion();
  var l = 'es'; try { l = localStorage.getItem('fresche_lang') || ((navigator.language || '').toLowerCase().indexOf('en') === 0 ? 'en' : 'es'); } catch (e) {}
  window.setLang(l);
  updateCount();
  window.addEventListener('storage', updateCount);
})();
