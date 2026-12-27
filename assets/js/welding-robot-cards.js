/* Robot soldador azul de tarjetas; independiente del robot de Descargas.
 * Recorre una tarjeta visible por vez con la punta sobre el borde y deja
 * una estela azul que se desvanece. Conserva el avance al hacer scroll:
 * espera nuevas tarjetas visibles hasta completar todas, sale de la
 * sección y espera 10 segundos antes de iniciar otro ciclo. La capa se
 * recorta en #proyectos, no recibe eventos y respeta movimiento reducido.
 */
(function () {
  'use strict';

  var section = document.getElementById('proyectos');
  if (!section) return;
  var cards = Array.prototype.slice.call(section.querySelectorAll('.project-card'));
  if (!cards.length) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  /* Punta de la imagen original: centro inferior aprox. (636,832)/1080x833. */
  var TIP_X = 0.589;
  var TIP_Y = 0.999;
  var ENTER_MS = 1500;
  var WELD_MS = 9500; /* menos de los 12 segundos del robot de Descargas */
  var MOVE_MS = 1100;
  var EXIT_MS = 1500;
  var WAIT_MS = 10000;
  var TRAIL_SPAN = 0.30;
  var PAD = 24;

  var layer = document.createElement('div');
  layer.className = 'weld-cards-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<canvas class="weld-cards-canvas"></canvas>' +
    '<div class="weld-cards-robot"><img alt="" aria-hidden="true" decoding="async" ' +
    'draggable="false" src="assets/welding-robot-cards.png"></div>';
  section.appendChild(layer);
  var canvas = layer.querySelector('.weld-cards-canvas');
  var ctx = canvas.getContext('2d');
  var robot = layer.querySelector('.weld-cards-robot');
  var header = document.querySelector('.site-header');

  var phase = 'await'; /* await | enter | weld | move | exit | cooldown */
  var phaseStart = 0;
  var completed = new Set();
  var current = -1;
  var next = -1;
  var progress = 0;
  var dpr = 1;
  var canvasWidth = 0;
  var canvasHeight = 0;
  var raf = null;
  var sectionVisible = false;

  function clamp(t) { return Math.max(0, Math.min(1, t)); }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function begin(name, now) { phase = name; phaseStart = now; }
  function hide() { robot.style.transform = 'translate3d(-1000px,-1000px,0)'; }
  hide();

  function setTip(point) {
    var w = robot.offsetWidth || 72;
    var h = robot.offsetHeight || 56;
    robot.style.transform = 'translate3d(' + (point.x - TIP_X * w).toFixed(1) + 'px,' +
      (point.y - TIP_Y * h).toFixed(1) + 'px,0)';
  }

  function visible(card) {
    var r = card.getBoundingClientRect();
    var top = 0;
    if (header) {
      var hr = header.getBoundingClientRect();
      if (hr.top <= 0 && hr.bottom > 0) top = hr.bottom;
    }
    var bottom = window.innerHeight || document.documentElement.clientHeight;
    return r.width > 40 && r.height > 40 && Math.min(r.bottom, bottom) - Math.max(r.top, top) > 80;
  }

  /* Orden del DOM, sin repetir una tarjeta hasta terminar las demás. */
  function findNext(after) {
    for (var step = 1; step <= cards.length; step++) {
      var i = (after + step + cards.length) % cards.length;
      if (!completed.has(i) && visible(cards[i])) return i;
    }
    return -1;
  }

  function geometry(card) {
    var s = section.getBoundingClientRect();
    var r = card.getBoundingClientRect();
    var radius = parseFloat(window.getComputedStyle(card).borderTopLeftRadius) || 0;
    return {
      x: r.left - s.left + 1, y: r.top - s.top + 1,
      w: Math.max(1, r.width - 2), h: Math.max(1, r.height - 2),
      r: Math.max(0, Math.min(radius, (r.width - 2) / 2, (r.height - 2) / 2))
    };
  }

  /* Recorrido horario de un rectángulo redondeado, por distancia. */
  function point(g, p) {
    var r = g.r, sw = g.w - 2 * r, sh = g.h - 2 * r;
    var arc = Math.PI * r / 2;
    var d = clamp(p) * (2 * sw + 2 * sh + 4 * arc);
    if (d <= arc && r) {
      var a0 = Math.PI + d / r;
      return { x: g.x + r + Math.cos(a0) * r, y: g.y + r + Math.sin(a0) * r };
    }
    d -= arc;
    if (d <= sw) return { x: g.x + r + d, y: g.y };
    d -= sw;
    if (d <= arc && r) {
      var a1 = -Math.PI / 2 + d / r;
      return { x: g.x + g.w - r + Math.cos(a1) * r, y: g.y + r + Math.sin(a1) * r };
    }
    d -= arc;
    if (d <= sh) return { x: g.x + g.w, y: g.y + r + d };
    d -= sh;
    if (d <= arc && r) {
      var a2 = d / r;
      return { x: g.x + g.w - r + Math.cos(a2) * r, y: g.y + g.h - r + Math.sin(a2) * r };
    }
    d -= arc;
    if (d <= sw) return { x: g.x + g.w - r - d, y: g.y + g.h };
    d -= sw;
    if (d <= arc && r) {
      var a3 = Math.PI / 2 + d / r;
      return { x: g.x + r + Math.cos(a3) * r, y: g.y + g.h - r + Math.sin(a3) * r };
    }
    d -= arc;
    return { x: g.x, y: g.y + g.h - r - d };
  }

  /* Canvas pequeño, del tamaño de una tarjeta, no de toda la sección. */
  function prepareCanvas(g) {
    var width = Math.ceil(g.w + PAD * 2);
    var height = Math.ceil(g.h + PAD * 2);
    var ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (width !== canvasWidth || height !== canvasHeight || ratio !== dpr) {
      canvasWidth = width;
      canvasHeight = height;
      dpr = ratio;
      canvas.width = Math.ceil(width * dpr);
      canvas.height = Math.ceil(height * dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    }
    canvas.style.transform = 'translate3d(' + (g.x - PAD) + 'px,' + (g.y - PAD) + 'px,0)';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
  }

  function clearCanvas() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function draw(g, p, fade, glowing) {
    prepareCanvas(g);
    var from = Math.max(0, p - TRAIL_SPAN);
    var steps = Math.max(2, Math.ceil((p - from) * 300));
    var previous = point(g, from);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (var i = 1; i <= steps; i++) {
      var f = i / steps;
      var end = point(g, from + (p - from) * f);
      var alpha = (0.03 + 0.85 * f) * fade;
      ctx.strokeStyle = 'rgba(41, 164, 255,' + alpha.toFixed(3) + ')';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(0, 165, 255, .8)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(previous.x - g.x + PAD, previous.y - g.y + PAD);
      ctx.lineTo(end.x - g.x + PAD, end.y - g.y + PAD);
      ctx.stroke();
      previous = end;
    }
    ctx.shadowBlur = 0;
    if (glowing) {
      var tip = point(g, p);
      var x = tip.x - g.x + PAD, y = tip.y - g.y + PAD;
      var glow = ctx.createRadialGradient(x, y, 0, x, y, 14);
      glow.addColorStop(0, 'rgba(225, 250, 255, .95)');
      glow.addColorStop(.35, 'rgba(45, 190, 255, .65)');
      glow.addColorStop(1, 'rgba(20, 130, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
    }
  }

  function frame(now) {
    raf = null;
    if (!sectionVisible || reduced.matches || document.hidden) return;
    var elapsed = now - phaseStart;
    var g, t, end, target;

    if (phase === 'cooldown') {
      hide(); clearCanvas();
      if (elapsed >= WAIT_MS) { completed.clear(); current = -1; begin('await', now); }
    } else if (phase === 'await') {
      hide(); clearCanvas();
      next = findNext(current);
      if (next !== -1) {
        current = next;
        progress = 0;
        begin('enter', now);
      }
    } else if (phase === 'enter' || phase === 'weld') {
      if (!visible(cards[current])) {
        hide(); clearCanvas();
        begin('await', now); /* retomar luego sin marcar como terminada */
      } else {
        g = geometry(cards[current]);
        if (phase === 'enter') {
          t = clamp(elapsed / ENTER_MS);
          end = point(g, 0);
          var w = robot.offsetWidth || 72;
          setTip({ x: mix(-(1 - TIP_X) * w - 30, end.x, ease(t)), y: end.y });
          if (t >= 1) begin('weld', now);
        } else {
          progress = clamp(elapsed / WELD_MS);
          setTip(point(g, progress));
          draw(g, progress, 1, true);
          if (progress >= 1) {
            completed.add(current);
            next = findNext(current);
            if (next !== -1) begin('move', now);
            else begin('exit', now);
          }
        }
      }
    } else if (phase === 'move') {
      if (!visible(cards[next])) {
        begin('exit', now);
      } else {
        g = geometry(cards[current]);
        target = point(geometry(cards[next]), 0);
        t = clamp(elapsed / MOVE_MS);
        end = point(g, 1);
        setTip({ x: mix(end.x, target.x, ease(t)), y: mix(end.y, target.y, ease(t)) });
        draw(g, 1, 1 - t, false);
        if (t >= 1) { current = next; progress = 0; begin('weld', now); }
      }
    } else if (phase === 'exit') {
      g = geometry(cards[current]);
      end = point(g, 1);
      t = clamp(elapsed / EXIT_MS);
      var width = section.getBoundingClientRect().width;
      var rw = robot.offsetWidth || 72;
      setTip({ x: mix(end.x, width + TIP_X * rw + 30, ease(t)), y: end.y });
      draw(g, 1, 1 - t, false);
      if (t >= 1) {
        hide(); clearCanvas();
        begin(completed.size === cards.length ? 'cooldown' : 'await', now);
      }
    }
    raf = window.requestAnimationFrame(frame);
  }

  function start() {
    if (raf === null && sectionVisible && !reduced.matches && !document.hidden) {
      /* Si se interrumpió fuera de la pantalla, retomar desde una tarjeta visible. */
      if (phase !== 'cooldown' && phase !== 'await') begin('await', performance.now());
      raf = window.requestAnimationFrame(frame);
    }
  }
  function stop() {
    if (raf !== null) window.cancelAnimationFrame(raf);
    raf = null; hide(); clearCanvas();
  }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      sectionVisible = entries[0].isIntersecting;
      if (sectionVisible) start(); else stop();
    }, { threshold: 0 }).observe(section);
  } else { sectionVisible = true; start(); }
  reduced.addEventListener('change', function () { if (reduced.matches) stop(); else start(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
})();
