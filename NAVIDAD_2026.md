# Modo Navidad 2026 (FRESCHE)

Vigencia: **4 dic 2026 00:00 → 2 ene 2027 23:59:59.999, hora de Colombia (UTC-5)**. Después vuelve solo al diseño y a los precios normales, sin tocar nada.

| | Normal | Navidad |
|---|---|---|
| Unidad (1-2 und.) | $40.000 COP · $19.99 USD | $29.999 COP · $14.99 USD (−25%) |
| Pack x2 | $69.999 · $34.99 | $52.999 · $26.99 (−24% COP) |
| Pack x3 | $99.999 · $44.99 | $74.999 · $33.99 (−25%) |
| Pack x5 ÉL & ELLA | $159.999 · $69.99 | $119.999 · $52.99 (−25%) |
| 3+ sueltas | $26.999 · $16.99 | $26.999 · $13.49 |
| 5+ sueltas | $25.999 · $15.99 | $25.999 · $12.99 |

En COP, los tramos de 3+ y 5+ sueltas se mantienen (siguen por debajo de la unidad navideña). En USD, 16.99 y 15.99 quedarían más caros que la unidad de 14.99, así que durante la ventana bajan a 13.49 y 12.99 (misma proporción que en COP). Comprar más nunca es más caro por unidad, y 3 o 5 sueltas nunca salen más baratas que el pack del mismo tamaño. El envío no cambia.

## Dónde vive cada cosa
- **Servidor (cobro real)**: `server/pricing.js` (`CHRISTMAS`, `isChristmas`, `pricingFor`). Mercado Pago, Stripe, PayPal, Nequi/Bancolombia y Zelle pasan todos por `computeOrder`, que elige el precio según la hora del servidor. Pruebas: `server/test/christmas.test.js`.
  - Interruptor de emergencia (sin tocar código): variable de entorno `CHRISTMAS_OFF=1` en Render.
- **Sitio (presentación)**: `fresche-xmas.js` (fechas y precios de presentación), `fresche-xmas.css` (tema; solo se descarga durante la promoción), marcado `.xm-only` / `.reg-only` en `index.html` y `checkout.html`.
- Las fechas y precios están en **dos** sitios (servidor y `fresche-xmas.js`). Si se cambia uno, cambiar el otro.

## Orden de publicación
1. Publicar el servidor en Render (la promoción ya queda dentro de la ventana).
2. Inmediatamente después, publicar el sitio (merge a `main`).
Si el sitio saliera antes que el servidor, la página mostraría precios de Navidad pero el servidor cobraría los normales hasta que se publique el servidor (el checkout siempre muestra el total que calcula el servidor).
