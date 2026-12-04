// FRESCHE · Navidad 2026: efectos visuales y sonido. Se carga SOLO durante la promoción (lo pide fresche-xmas.js),
// de forma asíncrona, sin bloquear la página. Respeta "reducir movimiento". Nada aquí toca precios, carrito ni pagos.
(function () {
  var html = document.documentElement;
  if (!html.classList.contains('xmas') || window.FRESCHE_FX) return;
  var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var FX = window.FRESCHE_FX = {};
  var isShop = !!document.getElementById('productos'); // portada de la tienda (el checkout lleva menos efectos)
  var es = function () { return (html.getAttribute('data-lang') || 'es') !== 'en'; };

  /* ───────────── Nieve en toda la página (canvas ligero, sprites pre-dibujados) ───────────── */
  function sprite(kind, px) {
    var d = Math.ceil(px * 2), c = document.createElement('canvas'); c.width = c.height = d;
    var g = c.getContext('2d'), m = d / 2, r;
    if (kind === 'soft') {
      r = g.createRadialGradient(m, m, 0, m, m, m);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.45, 'rgba(255,255,255,.92)'); r.addColorStop(.72, 'rgba(206,221,238,.55)'); r.addColorStop(1, 'rgba(206,221,238,0)');
      g.fillStyle = r; g.beginPath(); g.arc(m, m, m, 0, 7); g.fill();
    } else if (kind === 'crystal') {
      g.translate(m, m); g.lineCap = 'round';
      [[px * .20, 'rgba(150,176,206,.65)'], [px * .09, 'rgba(255,255,255,.98)']].forEach(function (s) {
        g.lineWidth = s[0]; g.strokeStyle = s[1];
        for (var i = 0; i < 6; i++) {
          g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -m * .86);
          g.moveTo(0, -m * .52); g.lineTo(m * .24, -m * .74); g.moveTo(0, -m * .52); g.lineTo(-m * .24, -m * .74); g.stroke(); g.restore();
        }
      });
    } else { // destello dorado de 4 puntas
      g.translate(m, m); r = g.createRadialGradient(0, 0, 0, 0, 0, m);
      r.addColorStop(0, 'rgba(255,236,170,.95)'); r.addColorStop(.35, 'rgba(226,194,119,.35)'); r.addColorStop(1, 'rgba(226,194,119,0)');
      g.fillStyle = r; g.beginPath(); g.arc(0, 0, m, 0, 7); g.fill();
      g.fillStyle = 'rgba(214,170,78,.98)'; g.beginPath();
      for (var k = 0; k < 8; k++) { var a = k * Math.PI / 4, rr = k % 2 ? m * .22 : m * .9; g.lineTo(Math.sin(a) * rr, -Math.cos(a) * rr); }
      g.closePath(); g.fill();
    }
    return c;
  }
  function startSnow() {
    var cv = document.createElement('canvas'); cv.className = 'xm-snowcv'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var W = 0, H = 0, dpr = 1, flakes = [], raf = 0, last = 0, wind = 0, run = true, slow = 0, frames = 0, t0 = 0;
    var S = { soft: [sprite('soft', 5), sprite('soft', 9), sprite('soft', 13)], crystal: [sprite('crystal', 16), sprite('crystal', 24)], gold: [sprite('gold', 8), sprite('gold', 12)] };
    function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
    function make(initial) {
      var u = Math.random(), kind = u < .62 ? 'soft' : u < .84 ? 'crystal' : 'gold';
      var depth = Math.random(); // 0 lejos (pequeño, lento) … 1 cerca (grande, rápido)
      var sp = pick(S[kind]), size = sp.width * (kind === 'crystal' ? .5 : .5) * (.55 + depth * .75);
      return { sp: sp, kind: kind, size: size * 2, x: Math.random() * W, y: initial ? Math.random() * H : -size * 2 - Math.random() * 60,
        vy: 22 + depth * 58 + Math.random() * 14, amp: 8 + Math.random() * 22, fr: .35 + Math.random() * .7, ph: Math.random() * 6.28,
        a: .5 + depth * .5, rot: Math.random() * 6.28, vr: (Math.random() - .5) * 1.1, tw: Math.random() * 6.28, depth: depth };
    }
    function fit() {
      dpr = Math.min(window.devicePixelRatio || 1, W < 600 ? 1.5 : 2);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var n = W < 600 ? 34 : Math.max(46, Math.min(86, Math.round(W * H / 24000)));
      if (!isShop) n = Math.round(n * .55);
      if (slow) n = Math.round(n * (slow === 1 ? .55 : .3));
      while (flakes.length < n) flakes.push(make(true));
      flakes.length = Math.min(flakes.length, n);
    }
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fit, 150); });
    var lastY = window.pageYOffset || 0;
    window.addEventListener('scroll', function () { var y = window.pageYOffset || 0; wind = Math.max(-140, Math.min(140, wind + (y - lastY) * .35)); lastY = y; }, { passive: true });
    function frame(ts) {
      if (!run) return;
      raf = requestAnimationFrame(frame);
      if (!last) { last = ts; t0 = ts; return; }
      var dt = Math.min((ts - last) / 1000, .05); last = ts;
      // si el dispositivo va justo, se reduce la cantidad de copos (hasta apagarlos)
      if (++frames === 90) { var avg = (ts - t0) / 90; if (avg > 34 && slow < 2) { slow++; fit(); } frames = 0; t0 = ts; }
      wind *= Math.pow(.25, dt); var t = ts / 1000, base = Math.sin(t * .23) * 10 + 6;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.vy * dt; f.x += (base + wind) * (.35 + f.depth) * dt + Math.cos(t * f.fr + f.ph) * f.amp * dt * .6;
        if (f.y > H + f.size || f.x < -f.size * 3 || f.x > W + f.size * 3) { var n2 = make(false); n2.x = Math.random() * (W + 80) - 40; flakes[i] = f = n2; }
        var al = f.a; if (f.kind === 'gold') al *= .55 + .45 * Math.sin(t * 2.6 + f.tw);
        ctx.globalAlpha = al;
        if (f.kind === 'crystal') { f.rot += f.vr * dt; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.drawImage(f.sp, -f.size / 2, -f.size / 2, f.size, f.size); ctx.restore(); }
        else ctx.drawImage(f.sp, f.x - f.size / 2, f.y - f.size / 2, f.size, f.size);
      }
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) { run = false; cancelAnimationFrame(raf); } else if (!run) { run = true; last = 0; raf = requestAnimationFrame(frame); } });
    fit(); raf = requestAnimationFrame(frame);
  }

  /* ───────────── Aparición suave al hacer scroll ───────────── */
  function reveal() {
    if (!('IntersectionObserver' in window)) return;
    var els = document.querySelectorAll('.sec h2, .sec .eyebrow, .sec .sub, .xm-tile, .card, .pack, .bens > div, blockquote, .ship > div, .pick > div, .mayor, .shipnote, .ghead');
    html.classList.add('xm-js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var t = e.target; t.classList.add('xm-in'); io.unobserve(t);
        // al terminar, se quita la clase para no interferir con los efectos al pasar el mouse
        t.addEventListener('transitionend', function h(ev) { if (ev.propertyName === 'transform') { t.classList.remove('xm-rv', 'xm-in'); t.style.removeProperty('--xd'); t.removeEventListener('transitionend', h); } });
      });
    }, { threshold: .1, rootMargin: '0px 0px -5% 0px' });
    var idx = new Map();
    Array.prototype.forEach.call(els, function (el) {
      var p = el.parentNode, k = idx.get(p) || 0; idx.set(p, k + 1);
      el.classList.add('xm-rv'); el.style.setProperty('--xd', (Math.min(k, 5) * 90) + 'ms'); io.observe(el);
    });
    // seguridad: si algo no llega a aparecer (p. ej. pestaña filtrada), se muestra todo a los 6 s del primer scroll
    var once = function () { setTimeout(function () { Array.prototype.forEach.call(els, function (el) { el.classList.add('xm-in'); }); }, 6000); window.removeEventListener('scroll', once); };
    window.addEventListener('scroll', once, { passive: true });
  }

  /* ───────────── Contador de días en el banner ───────────── */
  function countdown() {
    var bar = document.querySelector('.xm-bar'); if (!bar) return;
    var end = Date.parse('2027-01-03T00:00:00-05:00'), left = Math.ceil((end - Date.now()) / 86400000);
    if (left < 1 || left > 40) return;
    var s = document.createElement('span'); s.className = 'xm-days';
    s.setAttribute('data-es', left === 1 ? 'Último día' : 'Quedan ' + left + ' días'); s.setAttribute('data-en', left === 1 ? 'Last day' : left + ' days left');
    s.textContent = s.getAttribute(es() ? 'data-es' : 'data-en'); bar.appendChild(s);
  }

  /* ───────────── Sonido "ho-ho-ho" al guardar en el carrito (nunca al cargar la página) ───────────── */
  var KEY = 'fresche_xmas_sound', muted = false;
  try { muted = localStorage.getItem(KEY) === '0'; } catch (e) {}
  var audio = null;
  function getAudio() { if (!audio) { audio = new Audio('ho-ho-ho.mp3'); audio.preload = 'auto'; audio.volume = .40; } return audio; }
  function play() {
    if (muted) return;
    try { var a = getAudio(); a.currentTime = 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  var BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17h12l-1.6-2.4V10a4.4 4.4 0 0 0-8.8 0v4.6L6 17zM10 20a2 2 0 0 0 4 0"/></svg>';
  var BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17h12l-1.6-2.4V10a4.4 4.4 0 0 0-7-3.6M7.6 10v4.6L6 17M10 20a2 2 0 0 0 4 0M4 4l16 16"/></svg>';
  function muteButton() {
    if (!document.getElementById('pmodal')) return; // solo en la tienda (donde se agrega al carrito)
    var b = document.createElement('button'); b.type = 'button'; b.className = 'xm-mute';
    function paint() {
      b.innerHTML = muted ? BELL_OFF : BELL; b.setAttribute('aria-pressed', muted ? 'true' : 'false');
      var t = muted ? (es() ? 'Activar sonido navideño' : 'Turn on Christmas sound') : (es() ? 'Silenciar sonido navideño' : 'Mute Christmas sound');
      b.setAttribute('aria-label', t); b.title = t; b.classList.toggle('off', muted);
    }
    b.addEventListener('click', function () { muted = !muted; try { localStorage.setItem(KEY, muted ? '0' : '1'); } catch (e) {} paint(); if (!muted) getAudio(); });
    new MutationObserver(paint).observe(html, { attributes: true, attributeFilter: ['data-lang'] });
    paint(); document.body.appendChild(b);
  }

  /* ───────────── Microinteracciones al agregar: destellos, regalo que vuela al carrito, carrito que rebota ───────────── */
  var GIFT = '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="13" width="22" height="15" rx="2" fill="#9b1c2e"/><rect x="3" y="9" width="26" height="6" rx="1.5" fill="#b3263b"/><rect x="14" y="9" width="4" height="19" fill="#e9cf8f"/><path d="M16 9c-1-5-7-6-7-2.6C9 8.6 12 9 16 9zM16 9c1-5 7-6 7-2.6C23 8.6 20 9 16 9z" fill="none" stroke="#e9cf8f" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function burst(c) {
    var cols = ['#e9cf8f', '#c9a24b', '#fff7df', '#b3263b', '#58967a'], glyphs = ['✦', '✧', '•', '✦'];
    for (var i = 0; i < 16; i++) {
      var p = document.createElement('i'); p.className = 'xm-spark'; p.textContent = glyphs[i % glyphs.length];
      p.style.cssText = 'left:' + c.x + 'px;top:' + c.y + 'px;color:' + cols[i % cols.length] + ';font-size:' + (13 + Math.random() * 14) + 'px';
      document.body.appendChild(p);
      var a = (i / 16) * 6.283 + Math.random() * .4, d = 52 + Math.random() * 56;
      var an = p.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + Math.sin(a) * d + 'px)) scale(1) rotate(' + (Math.random() * 120 - 60) + 'deg)', opacity: 1, offset: .55 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d * 1.25 + 'px),calc(-50% + ' + (Math.sin(a) * d * 1.25 + 14) + 'px)) scale(.4)', opacity: 0 }], { duration: 760 + Math.random() * 240, easing: 'cubic-bezier(.2,.7,.3,1)' });
      an.onfinish = (function (n) { return function () { n.remove(); }; })(p);
    }
  }
  function flyGift(from) {
    var cart = document.querySelector('.cartbtn'); if (!cart) return;
    var g = document.createElement('div'); g.className = 'xm-gift'; g.innerHTML = GIFT;
    g.style.left = from.x + 'px'; g.style.top = from.y + 'px'; document.body.appendChild(g);
    var to = center(cart), dx = to.x - from.x, dy = to.y - from.y;
    var an = g.animate([
      { transform: 'translate(-50%,-50%) scale(.5) rotate(-12deg)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.15) rotate(6deg)', opacity: 1, offset: .18 },
      { transform: 'translate(calc(-50% + ' + dx * .45 + 'px),calc(-50% + ' + (dy * .45 - 70) + 'px)) scale(1) rotate(-10deg)', opacity: 1, offset: .55 },
      { transform: 'translate(calc(-50% + ' + dx + 'px),calc(-50% + ' + dy + 'px)) scale(.35) rotate(12deg)', opacity: .9 }
    ], { duration: 950, easing: 'cubic-bezier(.45,.05,.35,1)', delay: 60, fill: 'both' });
    an.onfinish = function () { g.remove(); cart.classList.remove('xm-pop'); void cart.offsetWidth; cart.classList.add('xm-pop'); setTimeout(function () { cart.classList.remove('xm-pop'); }, 900); };
  }
  FX.delay = function () { return reduce ? (muted ? 400 : 2200) : (muted ? 1150 : 2800); };
  FX.added = function (el) {
    try {
      play();
      if (reduce || !el || !el.getBoundingClientRect) return;
      var c = center(el); burst(c); flyGift(c);
    } catch (e) {}
  };


  /* ───────────── Papá Noel con trineo y renos (cielo superior) ───────────── */
  var HAT = '<svg viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M18 54 L30 16 C36 7 54 8 66 30 C50 22 38 32 24 56 Z" fill="#8a1a28"/><path d="M32 22 C42 12 56 14 62 26" fill="none" stroke="#c44555" stroke-width="3" stroke-linecap="round" opacity=".4"/><ellipse cx="28" cy="56" rx="20" ry="9.5" fill="#fbf7f0"/><ellipse cx="24" cy="54" rx="7" ry="3.2" fill="#fff" opacity=".7"/><circle cx="66" cy="28" r="8" fill="#fbf7f0"/><circle cx="64" cy="25.5" r="2.8" fill="#fff"/></svg>';
  var LIGHTS = '<svg viewBox="0 0 240 18" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" aria-hidden="true"><path class="wire" d="M3 8 C40 15,80 3,120 8 S200 3,237 8"/><g><circle class="glow" cx="16" cy="5.2" r="6" fill="#e23a4a"/><rect class="stem" x="15.35" y="-0.4" width="1.3" height="3" rx=".3"/><ellipse cx="16" cy="5.2" rx="2.35" ry="3.05" fill="#e23a4a"/><ellipse cx="15.4" cy="4.1" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="48" cy="11" r="6" fill="#e8c56a"/><rect class="stem" x="47.35" y="5.4" width="1.3" height="3" rx=".3"/><ellipse cx="48" cy="11" rx="2.35" ry="3.05" fill="#e8c56a"/><ellipse cx="47.4" cy="9.9" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="80" cy="5.2" r="6" fill="#fff8ea"/><rect class="stem" x="79.35" y="-0.4" width="1.3" height="3" rx=".3"/><ellipse cx="80" cy="5.2" rx="2.35" ry="3.05" fill="#fff8ea"/><ellipse cx="79.4" cy="4.1" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="112" cy="11" r="6" fill="#e23a4a"/><rect class="stem" x="111.35" y="5.4" width="1.3" height="3" rx=".3"/><ellipse cx="112" cy="11" rx="2.35" ry="3.05" fill="#e23a4a"/><ellipse cx="111.4" cy="9.9" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="144" cy="5.2" r="6" fill="#e8c56a"/><rect class="stem" x="143.35" y="-0.4" width="1.3" height="3" rx=".3"/><ellipse cx="144" cy="5.2" rx="2.35" ry="3.05" fill="#e8c56a"/><ellipse cx="143.4" cy="4.1" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="176" cy="11" r="6" fill="#fff8ea"/><rect class="stem" x="175.35" y="5.4" width="1.3" height="3" rx=".3"/><ellipse cx="176" cy="11" rx="2.35" ry="3.05" fill="#fff8ea"/><ellipse cx="175.4" cy="9.9" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g><g><circle class="glow" cx="208" cy="5.2" r="6" fill="#e23a4a"/><rect class="stem" x="207.35" y="-0.4" width="1.3" height="3" rx=".3"/><ellipse cx="208" cy="5.2" rx="2.35" ry="3.05" fill="#e23a4a"/><ellipse cx="207.4" cy="4.1" rx=".7" ry="1.05" fill="#fff" opacity=".75"/></g></svg>';
  function decorateCards() {
    var nodes = document.querySelectorAll('.grid .card, .pack');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.querySelector('.xm-card-hat')) continue;
      var hat = document.createElement('div'); hat.className = 'xm-card-hat'; hat.setAttribute('aria-hidden','true'); hat.innerHTML = HAT;
      var lights = document.createElement('div'); lights.className = 'xm-card-lights'; lights.setAttribute('aria-hidden','true'); lights.innerHTML = LIGHTS;
      n.insertBefore(hat, n.firstChild);
      n.insertBefore(lights, n.firstChild);
    }
  }
  var SLEIGH = '<div class="xm-sleigh-fly"><picture class="xm-sleigh" aria-hidden="true"><source type="image/webp" srcset="xm-trineo.webp"><img src="xm-trineo.png" alt="" width="720" height="242" decoding="async"></picture></div>';
  function startSky() {
    if (reduce) return;
    var sky = document.createElement('div');
    sky.className = 'xm-sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.innerHTML = SLEIGH;
    document.body.appendChild(sky);
    var fly = sky.querySelector('.xm-sleigh-fly');
    var pic = sky.querySelector('.xm-sleigh');
    var visible = true, running = null, timer = 0, startedAt = 0;

    function clearTimer() { if (timer) { clearTimeout(timer); timer = 0; } }
    function schedule(ms) {
      clearTimer();
      if (!visible) return;
      timer = setTimeout(cross, ms);
    }
    function cross() {
      if (!visible) return;
      if (running) { schedule(400); return; }
      var W = window.innerWidth, H = window.innerHeight;
      var mobile = W < 720;
      var w = mobile ? Math.round(W * 0.45) : Math.round(Math.min(420, Math.max(280, W * 0.32)));
      pic.style.width = w + 'px';
      var h = Math.round(w * 242 / 720);
      var pad = 16;
      var yMax = Math.max(pad, H - h - pad);
      var y0 = pad + Math.random() * yMax;
      var y1 = pad + Math.random() * yMax;
      var mid = (y0 + y1) / 2 + (Math.random() - 0.5) * Math.min(120, H * 0.18);
      var rtl = Math.random() < 0.5;
      if (rtl) pic.classList.add('is-rtl'); else pic.classList.remove('is-rtl');
      var x0 = rtl ? W + 12 : -w - 12;
      var x1 = rtl ? -w - 12 : W + 12;
      var op = mobile ? 0.7 : 0.88;
      var dur = 4000 + Math.random() * 1000;
      function tx(p, y) { return 'translate(' + (x0 + (x1 - x0) * p) + 'px,' + y + 'px)'; }
      running = fly.animate([
        { transform: tx(0, y0), opacity: 0, offset: 0 },
        { transform: tx(0.1, y0 * 0.82 + mid * 0.18), opacity: op, offset: 0.1 },
        { transform: tx(0.5, mid), opacity: op, offset: 0.5 },
        { transform: tx(0.9, y1 * 0.82 + mid * 0.18), opacity: op, offset: 0.9 },
        { transform: tx(1, y1), opacity: 0, offset: 1 }
      ], { duration: dur, easing: 'ease-in-out', fill: 'forwards' });
      startedAt = Date.now();
      running.onfinish = function () {
        running = null;
        var wait = Math.max(280, 5000 - (Date.now() - startedAt));
        schedule(wait);
      };
    }
    document.addEventListener('visibilitychange', function () {
      visible = document.visibilityState === 'visible';
      if (!visible) {
        clearTimer();
        if (running && running.playState === 'running') running.pause();
      } else {
        if (running && running.playState === 'paused') running.play();
        else if (!running) schedule(400);
      }
    });
    schedule(700);
  }

  // Arranque (todo después de que la página ya está visible)
  muteButton(); countdown(); startSky(); decorateCards();
  if (!reduce) { if (isShop) reveal(); startSnow(); }
  setTimeout(getAudio, 2500); // precarga el mp3; solo suena con el clic de agregar
})();
