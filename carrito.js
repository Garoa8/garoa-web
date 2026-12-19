/* GAROA · Carrito de compra (14/12/2026 · v2: se llama «carrito», casilla de código)
   Se carga en tienda.html, clean-hair-ritual.html y light-ritual.html:
   <script src="carrito.js" data-producto="chr|light|reset"></script>
   ─────────────────────────────────────────────────────────────
   SI EL CARRITO FALLA: cambia CARRITO_ACTIVO a false, sube este archivo + sw.js,
   y los botones «Lo quiero» vuelven solos a los enlaces de pago de siempre.            */
(function () {
  var CARRITO_ACTIVO = true;
  var DESDE = new Date('2026-12-15T09:00:00+01:00');      // se enciende el martes 15 a las 9:00 (preventa de la vela)
  var FUNCION = 'https://garoa-carrito.hola-305.workers.dev'; // dirección de la función de Cloudflare
  var PRODUCTOS = {
    chr:   { nombre: 'The Clean Hair', precio: 45, max: 1, foto: 'home-chr-pack.jpg?c=2', pagina: 'clean-hair-ritual.html',
             planB: 'https://buy.stripe.com/fZu3cwe05fK72iPfombII08' },
    light: { nombre: 'The Light',      precio: 55, max: 5, foto: 'home-lr-foto.jpg',      pagina: 'light-ritual.html',
             planB: 'https://buy.stripe.com/8x27sM3lr8hFbTpa42bII0a' },
    reset: { nombre: 'The Reset', fin: 'Pack', precio: 95, max: 1, foto: 'lr-enc-collage.jpg',    pagina: 'reset-ritual.html',   // pack (19/12/2026)
             planB: 'https://buy.stripe.com/00wdRa09f2Xl6z5ekibII0b' }
  };
  // Solo informativo (para mostrar el total): quien cobra de verdad es la función
  function envioBase(b) { return (b.light || b.reset) ? 7.9 : 4.5; }

  // Vista previa antes de encenderse: ?carrito   ·   o con la fecha: ?fecha=2026-12-17
  var q = location.search, m = q.match(/fecha=(\d{4}-\d{2}-\d{2})/);
  var ahora = m ? new Date(m[1] + 'T09:00:00+01:00') : new Date();
  if (!CARRITO_ACTIVO || (ahora < DESDE && !/[?&]carrito/.test(q))) return;

  var yo = document.currentScript, PROPIO = yo && yo.dataset.producto;
  var CLAVE = 'garoa-bolsa', CLAVE_COD = 'garoa-codigos';
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } }
  function guardar(b) { try { localStorage.setItem(CLAVE, JSON.stringify(b)); } catch (e) {} pintar(); }
  function leerCod() { try { return JSON.parse(localStorage.getItem(CLAVE_COD)) || []; } catch (e) { return []; } }
  function guardarCod(c) { try { localStorage.setItem(CLAVE_COD, JSON.stringify(c)); } catch (e) {} }
  function unidades(b) { return Object.keys(b).reduce(function (s, k) { return s + (b[k] || 0); }, 0); }
  function euros(n) { return n.toFixed(2).replace('.', ',').replace(',00', '') + ' €'; }
  function evento(n) { if (window.umami) try { umami.track(n); } catch (e) {} }

  // ── Estilos ───────────────────────────────────────────
  var css = document.createElement('style');
  css.textContent = [
    '.gb-boton{position:fixed;right:22px;bottom:22px;z-index:900;width:58px;height:58px;border-radius:50%;border:0;cursor:pointer;',
    ' background:#540B0E;color:#F9F7F6;box-shadow:0 8px 26px rgba(42,26,27,.28);display:none;align-items:center;justify-content:center}',
    '.gb-boton.ver{display:flex}',
    '.gb-boton svg{width:25px;height:25px}',
    '.gb-boton b{position:absolute;top:-4px;right:-4px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#E9D9D6;color:#540B0E;',
    ' font:700 .72rem/22px Lato,sans-serif;text-align:center}',
    '.gb-velo{position:fixed;inset:0;z-index:950;background:rgba(42,26,27,.42);opacity:0;pointer-events:none;transition:opacity .4s ease}',
    '.gb-panel{position:fixed;top:0;right:0;bottom:0;z-index:960;width:min(420px,100%);background:#F9F7F6;color:#3D2B2C;',
    ' transform:translateX(100%);transition:transform .5s cubic-bezier(.65,0,.2,1);display:flex;flex-direction:column;font-family:Lato,sans-serif;font-weight:300}',
    '.gb-abierto .gb-velo{opacity:1;pointer-events:auto}.gb-abierto .gb-panel{transform:none}',
    '.gb-cab{display:flex;justify-content:space-between;align-items:center;padding:26px 28px;border-bottom:1px solid rgba(84,11,14,.16)}',
    '.gb-cab h2{font:300 1.9rem "Cormorant Garamond",serif;color:#2A1A1B}.gb-cab h2 em{font-style:italic;color:#540B0E}',
    '.gb-cerrar{background:none;border:0;font-size:1.7rem;line-height:1;color:#8A7070;cursor:pointer;padding:4px 8px}',
    '.gb-lista{flex:1;overflow:auto;padding:8px 28px}',
    '.gb-item{display:grid;grid-template-columns:76px 1fr auto;gap:16px;align-items:center;padding:20px 0;border-bottom:1px solid rgba(84,11,14,.16)}',
    '.gb-item img{width:76px;height:95px;object-fit:cover;border-radius:14px;display:block}',
    '.gb-item h3{font:300 1.3rem "Cormorant Garamond",serif;color:#2A1A1B;white-space:nowrap}.gb-item h3 em{font-style:italic}',
    '.gb-cant{display:inline-flex;align-items:center;gap:12px;margin-top:10px;font-size:.9rem}',
    '.gb-cant button{width:28px;height:28px;border-radius:50%;border:1px solid rgba(84,11,14,.3);background:none;color:#540B0E;cursor:pointer;font-size:1rem;line-height:1}',
    '.gb-cant button:disabled{opacity:.3;cursor:default}',
    '.gb-quitar{display:block;margin-top:8px;background:none;border:0;padding:0;font-size:.62rem;letter-spacing:.24em;text-transform:uppercase;color:#8A7070;cursor:pointer}',
    '.gb-precio{font:400 1.2rem "Cormorant Garamond",serif;color:#540B0E}',
    '.gb-sugerencia{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:22px 0;padding:16px 18px;border-radius:18px;background:#E9D9D6;font-size:.86rem}',
    '.gb-sugerencia button{background:none;border:0;border-bottom:1px solid #540B0E;color:#540B0E;font:700 .6rem Lato,sans-serif;letter-spacing:.26em;text-transform:uppercase;padding:0 0 6px;cursor:pointer;white-space:nowrap}',
    '.gb-vacia{padding:60px 0;text-align:center;font:300 1.3rem "Cormorant Garamond",serif;color:#8A7070}',
    '.gb-vacia a{display:inline-block;margin-top:22px;font:700 .62rem Lato,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:#540B0E;border-bottom:1px solid;padding-bottom:7px}',
    '.gb-pie{padding:20px 28px 28px;border-top:1px solid rgba(84,11,14,.16)}',
    '.gb-codigo{display:flex;gap:8px;margin-bottom:6px}',
    '.gb-codigo input{flex:1;min-width:0;padding:11px 16px;border:1px solid rgba(84,11,14,.25);border-radius:30px;background:#fff;font:400 .82rem Lato,sans-serif;color:#2A1A1B;text-transform:uppercase;letter-spacing:.08em}',
    '.gb-codigo input::placeholder{text-transform:none;letter-spacing:0;color:#8A7070}',
    '.gb-codigo button{padding:0 18px;border:1px solid #540B0E;border-radius:30px;background:none;color:#540B0E;cursor:pointer;font:700 .6rem Lato,sans-serif;letter-spacing:.24em;text-transform:uppercase}',
    '.gb-msg{font-size:.78rem;color:#540B0E;margin:6px 4px 0;min-height:0}',
    '.gb-msg:empty{display:none}',
    '.gb-cods{margin:10px 0 4px}',
    '.gb-chip{display:inline-flex;align-items:center;gap:8px;margin:0 6px 6px 0;padding:5px 12px;border-radius:20px;background:#E9D9D6;color:#540B0E;font:700 .6rem Lato,sans-serif;letter-spacing:.18em}',
    '.gb-chip button{background:none;border:0;color:#540B0E;cursor:pointer;font-size:.95rem;line-height:1;padding:0}',
    '.gb-linea{display:flex;justify-content:space-between;font-size:.9rem;margin-top:8px}',
    '.gb-linea small{color:#8A7070}',
    '.gb-linea.desc{color:#540B0E}',
    '.gb-total{font:400 1.5rem "Cormorant Garamond",serif;color:#2A1A1B;margin:12px 0 18px}',
    '.gb-pagar{width:100%;padding:18px;border:0;border-radius:40px;background:#540B0E;color:#F9F7F6;cursor:pointer;',
    ' font:700 .68rem Lato,sans-serif;letter-spacing:.3em;text-transform:uppercase}',
    '.gb-pagar:disabled{opacity:.6;cursor:wait}',
    '.gb-aviso{margin-top:14px;font-size:.82rem;line-height:1.6;color:#540B0E;text-align:center}',
    '.gb-aviso:empty{display:none}',
    '.gb-gracias{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:970;max-width:calc(100% - 32px);padding:18px 26px;border-radius:40px;',
    ' background:#540B0E;color:#F9F7F6;font:300 1.15rem "Cormorant Garamond",serif;text-align:center;box-shadow:0 8px 26px rgba(42,26,27,.28)}',
    '@media (max-width:600px){.gb-boton{right:16px;bottom:16px}.gb-cab,.gb-lista,.gb-pie{padding-left:20px;padding-right:20px}}'
  ].join('');
  document.head.appendChild(css);

  // ── Estructura ────────────────────────────────────────
  var raiz = document.createElement('div');
  raiz.innerHTML =
    '<button class="gb-boton" type="button" aria-label="Abrir tu carrito">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2.5 4h2.6l2.3 10.4h10.4L20 7.2H6.1"/><circle cx="9.3" cy="18.6" r="1.3"/><circle cx="16.6" cy="18.6" r="1.3"/></svg><b>0</b></button>' +
    '<div class="gb-velo"></div>' +
    '<aside class="gb-panel" role="dialog" aria-modal="true" aria-label="Tu carrito">' +
      '<div class="gb-cab"><h2>Tu <em>carrito</em></h2><button class="gb-cerrar" type="button" aria-label="Cerrar">×</button></div>' +
      '<div class="gb-lista"></div>' +
      '<div class="gb-pie"></div>' +
    '</aside>';
  document.body.appendChild(raiz);
  var boton = raiz.querySelector('.gb-boton'), lista = raiz.querySelector('.gb-lista'), pie = raiz.querySelector('.gb-pie');

  function abrir() { document.documentElement.classList.add('gb-abierto'); evento('carrito-abrir'); }
  function cerrar() { document.documentElement.classList.remove('gb-abierto'); }
  boton.onclick = abrir;
  raiz.querySelector('.gb-velo').onclick = cerrar;
  raiz.querySelector('.gb-cerrar').onclick = cerrar;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrar(); });

  function pintar(aviso, msgCodigo) {
    var b = leer(), n = unidades(b), sub = 0, html = '', cods = leerCod();
    boton.querySelector('b').textContent = n;
    boton.classList.toggle('ver', n > 0 || !PROPIO);
    Object.keys(PRODUCTOS).forEach(function (id) {
      if (!b[id]) return;
      var p = PRODUCTOS[id]; sub += p.precio * b[id];
      html += '<div class="gb-item"><img src="' + p.foto + '" alt=""><div>' +
        '<h3>' + p.nombre + ' <em>' + (p.fin || 'Ritual') + '</em></h3>' +
        '<div class="gb-cant"><button type="button" data-menos="' + id + '" aria-label="Una menos">−</button><span>' + b[id] + '</span>' +
        '<button type="button" data-mas="' + id + '" aria-label="Una más"' + (b[id] >= p.max ? ' disabled' : '') + '>+</button></div>' +
        '<button class="gb-quitar" type="button" data-quitar="' + id + '">Quitar</button></div>' +
        '<span class="gb-precio">' + euros(p.precio * b[id]) + '</span></div>';
    });
    if (!n) {
      lista.innerHTML = '<p class="gb-vacia">Tu carrito está vacío.<br><a href="tienda.html">Ver los rituales</a></p>';
      pie.innerHTML = '';
      return;
    }
    // Si lleva el Clean Hair y una vela sueltos: ofrecer juntarlos en el pack (5 € menos)
    if (b.chr && b.light && !b.reset) {
      html += '<div class="gb-sugerencia"><span>Juntos son <i>The Reset Pack</i>: te ahorras 5 €.</span>' +
        '<button type="button" data-pack="1">Cambiar</button></div>';
    }
    // Sugerir el otro ritual si aún no está en el carrito (el pack ya lleva el Clean Hair)
    Object.keys(PRODUCTOS).forEach(function (id) {
      if (b[id] || (id === 'chr' && b.reset) || (id === 'reset' && (b.chr || b.light))) return;
      html += '<div class="gb-sugerencia"><span>¿Te llevas también <i>' + PRODUCTOS[id].nombre + ' ' + (PRODUCTOS[id].fin || 'Ritual') + '</i>?</span>' +
        '<button type="button" data-mas="' + id + '">Añadir</button></div>';
    });
    lista.innerHTML = html;

    var envio = envioBase(b), envioTxt = 'península y Baleares', descuento = 0, descTxt = '';
    cods.forEach(function (c) {
      if (c.tipo === 'envio') { envio = 0; envioTxt = c.texto.toLowerCase(); }
      if (c.tipo === 'cupon') { descuento = Math.round(sub * c.pct) / 100; descTxt = c.texto + ' · ' + c.pct + ' %'; }
    });
    pie.innerHTML =
      '<form class="gb-codigo"><input type="text" name="c" placeholder="¿Tienes un código?" autocomplete="off" aria-label="Código"><button type="submit">Aplicar</button></form>' +
      '<p class="gb-msg">' + (msgCodigo || '') + '</p>' +
      (cods.length ? '<div class="gb-cods">' + cods.map(function (c) {
        return '<span class="gb-chip">' + c.codigo + '<button type="button" data-fuera="' + c.codigo + '" aria-label="Quitar código">×</button></span>';
      }).join('') + '</div>' : '') +
      '<div class="gb-linea"><span>Subtotal</span><span>' + euros(sub) + '</span></div>' +
      (descuento ? '<div class="gb-linea desc"><span>' + descTxt + '</span><span>−' + euros(descuento) + '</span></div>' : '') +
      '<div class="gb-linea"><span>Envío <small>· ' + envioTxt + '</small></span><span>' + (envio ? euros(envio) : '0 €') + '</span></div>' +
      '<div class="gb-linea gb-total"><span>Total</span><span>' + euros(sub - descuento + envio) + '</span></div>' +
      '<button class="gb-pagar" type="button">Ir al pago</button>' +
      '<p class="gb-aviso">' + (aviso || '') + '</p>';
    pie.querySelector('.gb-pagar').onclick = pagar;
    pie.querySelector('.gb-codigo').onsubmit = aplicarCodigo;
    pie.querySelectorAll('[data-fuera]').forEach(function (x) {
      x.onclick = function () { guardarCod(leerCod().filter(function (c) { return c.codigo !== x.dataset.fuera; })); pintar(); };
    });
  }

  function aplicarCodigo(e) {
    e.preventDefault();
    var input = e.target.c, valor = input.value.trim().toUpperCase();
    if (!valor) return;
    input.disabled = true;
    fetch(FUNCION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ validar: valor }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (!d.codigo) { pintar('', d.error || 'Ese código no existe.'); return; }
        var cods = leerCod().filter(function (c) { return c.tipo !== d.tipo; }); // uno de envío y uno de descuento como mucho
        cods.push(d); guardarCod(cods); evento('carrito-codigo'); pintar('', 'Código aplicado.');
      })
      .catch(function () { pintar('', 'No he podido comprobar el código. Inténtalo de nuevo.'); });
  }

  lista.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    var b = leer(), id;
    if ((id = t.dataset.mas)) { b[id] = Math.min((b[id] || 0) + 1, PRODUCTOS[id].max); evento('carrito-anadir-' + id); }
    else if ((id = t.dataset.menos)) { b[id] = (b[id] || 0) - 1; }
    else if ((id = t.dataset.quitar)) { b[id] = 0; }
    else if (t.dataset.pack) { b.chr--; b.light--; b.reset = 1; id = 'light'; if (!b.chr) delete b.chr; evento('carrito-a-pack'); }
    else return;
    if (b[id] <= 0) delete b[id];
    guardar(b);
  });

  function pagar() {
    var b = leer(), btn = pie.querySelector('.gb-pagar');
    btn.disabled = true; btn.textContent = 'Abriendo el pago…';
    evento('carrito-pagar');
    var codigos = leerCod().map(function (c) { return c.codigo; });
    fetch(FUNCION, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ items: b, codigos: codigos }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (r) {
        if (r.d.url) { location.href = r.d.url; return; }
        if (r.d.agotado) {                       // sin stock suficiente: ajustar el carrito y avisar
          var nb = leer();
          if (r.d.quedan) nb[r.d.agotado] = r.d.quedan; else delete nb[r.d.agotado];
          try { localStorage.setItem(CLAVE, JSON.stringify(nb)); } catch (e) {}
          pintar(r.d.mensaje + ' He ajustado tu carrito.');
          return;
        }
        if (r.d.codigoAgotado) {                 // código sin usos: quitarlo y avisar
          guardarCod(leerCod().filter(function (c) { return c.codigo !== r.d.codigoAgotado; }));
          pintar(r.d.mensaje + ' Lo he quitado del carrito.');
          return;
        }
        throw new Error('sin url');
      })
      .catch(function () { planB(b); });
  }

  // Si la función no responde: un solo ritual → enlace de pago de siempre; los dos → avisar
  function planB(b) {
    evento('carrito-plan-b');
    var ids = Object.keys(b).filter(function (k) { return b[k]; });
    if (ids.length === 1 && !leerCod().length) { location.href = PRODUCTOS[ids[0]].planB; return; }
    pintar('Ahora mismo no puedo abrir el pago. Inténtalo en unos minutos o escríbeme a ' +
      '<a href="mailto:hola@garoa-skinrituals.com" style="text-decoration:underline">hola@garoa-skinrituals.com</a> y te lo preparo yo.');
  }

  // «Lo quiero» de la landing → al carrito (en vez de ir directo al enlace de pago)
  if (PROPIO) {
    var cta = document.getElementById('btnCompra');
    if (cta) cta.addEventListener('click', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var b = leer(); b[PROPIO] = Math.min((b[PROPIO] || 0) + 1, PRODUCTOS[PROPIO].max);
      guardar(b); evento('carrito-anadir-' + PROPIO); abrir();
    }, true);
  }

  // Vuelta desde Stripe
  if (/[?&]pedido=ok/.test(q)) {
    try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_COD); } catch (e) {}
    var g = document.createElement('div'); g.className = 'gb-gracias';
    g.textContent = 'Gracias por tu pedido. Te llega un email con la confirmación.';
    document.body.appendChild(g); setTimeout(function () { g.remove(); }, 9000);
  }
  pintar();
  if (/[?&](carrito|bolsa)=1/.test(q) && unidades(leer())) abrir();
})();
