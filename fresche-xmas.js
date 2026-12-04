// FRESCHE · Modo Navidad 2026. Vigente del 4 dic 2026 00:00 al 2 ene 2027 23:59:59.999 (hora de Colombia, UTC-5).
// Pasada esa fecha el sitio vuelve SOLO al diseño y a los precios normales (no hay que tocar nada):
// todo el contenido navideño está oculto por defecto y el CSS navideño ni siquiera se descarga.
// IMPORTANTE: estos precios son solo de presentación; el cobro lo calcula el servidor (server/pricing.js),
// que tiene la misma ventana de fechas. Si cambias una fecha o un precio aquí, cámbialo también allá.
(function () {
  var START = Date.parse('2026-12-04T00:00:00-05:00');
  var END = Date.parse('2027-01-03T00:00:00-05:00'); // exclusivo = 2 de enero 23:59:59.999 (Bogotá)
  var REG = { unit: { COP: 40000, USD: 19.99 }, packs: { duo: { COP: 69999, USD: 34.99 }, trio: { COP: 99999, USD: 44.99 }, elella: { COP: 159999, USD: 69.99 } } };
  var XM = { unit: { COP: 34999, USD: 16.99 }, packs: { duo: { COP: 59999, USD: 29.99 }, trio: { COP: 84999, USD: 37.99 }, elella: { COP: 129999, USD: 56.99 } } };

  // Reloj: el del dispositivo, corregido una vez por sesión con la hora del servidor (cabecera Date), por si
  // el teléfono tiene la hora mal puesta.
  var skew = 0;
  try { skew = Number(sessionStorage.getItem('fresche_skew')) || 0; } catch (e) {}
  function inWindow(t) { return t >= START && t < END; }
  var on = inWindow(Date.now() + skew);

  var P = window.FRESCHE_PRICES = {
    xmas: on, reg: REG, xm: XM,
    unit: on ? XM.unit : REG.unit,
    packs: on ? XM.packs : REG.packs,
    // % de descuento (COP, redondeado hacia abajo) sobre el precio normal
    pct: function (key) { var r = key === 'unit' ? REG.unit.COP : REG.packs[key].COP, x = key === 'unit' ? XM.unit.COP : XM.packs[key].COP; return Math.floor((r - x) * 100 / r); }
  };

  if (on) {
    document.documentElement.classList.add('xmas');
    var href = 'fresche-xmas.css?v=20261204b';
    document.write('<link rel="stylesheet" href="' + href + '">');
    // Letra festiva (solo las pocas letras que se usan: unos 2 KB)
    document.write('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Great+Vibes&text=%20CFHMNacdefhilmoprstvyz&display=swap">');
    // Efectos (nieve, animaciones, sonido): se cargan aparte y sin bloquear la página, solo durante la promoción.
    var loadFx = function () { var s = document.createElement('script'); s.src = 'fresche-xmas-fx.js?v=20261204b'; s.async = true; document.head.appendChild(s); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadFx); else loadFx();
  }

  var measured = false;
  try { measured = sessionStorage.getItem('fresche_skew') !== null; } catch (e) {}
  if (!measured && window.fetch) {
    fetch('fresche-xmas.js', { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      var d = Date.parse(r.headers.get('Date'));
      if (!isFinite(d)) return;
      var sk = d - Date.now();
      try { sessionStorage.setItem('fresche_skew', String(sk)); } catch (e) {}
      if (inWindow(Date.now() + sk) !== on) location.reload();
    }).catch(function () {});
  }
})();
