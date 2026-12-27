/* Robot soldador en Descargas (solo celular).
 *
 * Secuencia en bucle, solo sobre los últimos 3 iconos redondos de #descargas:
 *  1. El robot entra desde la izquierda hasta el borde superior del 1.er icono.
 *  2. Recorre muy lentamente toda la circunferencia de cada icono (uno tras
 *     otro), con la punta sobre el borde: chispas animadas en la punta y una
 *     silueta naranja sobre la orilla que se desvanece detrás de la punta.
 *  3. Al terminar el tercer icono, sale por la derecha de la propia
 *     sección de descargas (la capa vive dentro de #descargas).
 *  4. Espera 10 segundos y repite la simulación.
 *
 * La capa está dentro de #descargas (position:absolute; overflow:hidden
 * en la sección), así que el robot nunca aparece fuera de ella ni sobre
 * el header o el logo de la esquina.
 *
 * No se tocan enlaces, imágenes, textos ni ningún otro icono. En escritorio
 * y con prefers-reduced-motion no se ejecuta.
 */
(function () {
  'use strict';

  var MOBILE = '(max-width: 720px)';
  var REDUCED = '(prefers-reduced-motion: reduce)';
  var mobileMq = window.matchMedia(MOBILE);
  var reducedMq = window.matchMedia(REDUCED);

  var section = document.getElementById('descargas');
  if (!section) return;

  // Últimos 3 iconos redondos (marcados con .weld-target en el HTML).
  var targets = Array.prototype.slice.call(
    section.querySelectorAll('.app-icon-link-circular.weld-target')
  );
  if (targets.length < 3) {
    var circular = section.querySelectorAll('.app-icon-link-circular');
    targets = Array.prototype.slice.call(circular).slice(-3);
  }
  if (targets.length < 1) return;

  // Punto de contacto donde convergen las chispas de la imagen original.
  // Coordenadas relativas a su lienzo original, sin recortar ni alterar.
  var TIP_FX = 0.545;
  var TIP_FY = 0.96;

  var ENTER_MS = 1900;
  var WELD_MS = 12000; /* por icono: recorrido completo, muy lento */
  var MOVE_MS = 1500;
  var EXIT_MS = 1900;
  var WAIT_MS = 10000;
  var TRAIL_SPAN = 2.0; /* radianes de silueta naranja detrás de la punta */

  var layer = document.createElement('div');
  layer.className = 'welding-robot-layer';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML =
    '<canvas class="welding-robot-canvas"></canvas>' +
    '<div class="welding-robot">' +
    '<img alt="" aria-hidden="true" decoding="async" draggable="false" ' +
    'src="assets/welding-robot-original.png">' +
    '</div>';
  section.appendChild(layer);

  var canvas = layer.querySelector('.welding-robot-canvas');
  var ctx = canvas.getContext('2d');
  var robot = layer.querySelector('.welding-robot');

  var viewW = 0;
  var viewH = 0;
  var dpr = 1;

  function resize() {
    /* Coordenadas relativas a la sección de descargas, nunca a la ventana */
    var rect = section.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = rect.width;
    viewH = rect.height;
    canvas.width = Math.max(1, Math.round(viewW * dpr));
    canvas.height = Math.max(1, Math.round(viewH * dpr));
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });
  window.addEventListener('orientationchange', resize, { passive: true });

  function iconGeom(el, sectionRect) {
    var img = el.querySelector('img');
    var r = (img || el).getBoundingClientRect();
    return {
      cx: r.left - sectionRect.left + r.width / 2,
      cy: r.top - sectionRect.top + r.height / 2,
      r: r.width / 2
    };
  }

  function pointOnIcon(geom, angle) {
    var rad = geom.r + 1;
    return { x: geom.cx + Math.cos(angle) * rad, y: geom.cy + Math.sin(angle) * rad };
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }
  function clamp01(t) { return t < 0 ? 0 : (t > 1 ? 1 : t); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* Estado de la simulación */
  var phase = 'wait'; /* enter | weld | move | exit | wait */
  var phaseStart = 0;
  var iconIndex = 0;
  var trails = targets.map(function () { return { progress: 0, fade: 0, done: false }; });
  var sparks = [];
  var sectionVisible = false;
  var rafId = null;
  var lastFrame = 0;

  function robotSize() {
    return { w: robot.offsetWidth || 120, h: robot.offsetHeight || 120 };
  }

  function setRobotTip(tipX, tipY) {
    var s = robotSize();
    var x = tipX - TIP_FX * s.w;
    var y = tipY - TIP_FY * s.h;
    robot.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
  }

  function hideRobot() {
    robot.style.transform = 'translate3d(-600px,-600px,0)';
  }

  function resetCycle(now) {
    phase = 'enter';
    phaseStart = now;
    iconIndex = 0;
    trails = targets.map(function () { return { progress: 0, fade: 0, done: false }; });
    sparks = [];
  }

  function startPhase(next, now) {
    phase = next;
    phaseStart = now;
  }

  function spawnSparks(x, y, dt) {
    var count = Math.min(4, 1 + Math.round(dt / 18));
    for (var i = 0; i < count; i++) {
      if (sparks.length > 140) sparks.shift();
      var angle = Math.random() * Math.PI * 2;
      var speed = 0.02 + Math.random() * 0.09; /* px/ms */
      sparks.push({
        x: x, y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.03,
        life: 0,
        ttl: 320 + Math.random() * 420,
        size: 1 + Math.random() * 1.8,
        color: ['#ffd27a', '#ff9a2e', '#fff3c4', '#ff6a00'][Math.floor(Math.random() * 4)]
      });
    }
  }

  function drawSparks(dt) {
    for (var i = sparks.length - 1; i >= 0; i--) {
      var p = sparks[i];
      p.life += dt;
      if (p.life >= p.ttl) { sparks.splice(i, 1); continue; }
      p.vy += 0.00035 * dt; /* gravedad suave */
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      var a = 1 - p.life / p.ttl;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (0.5 + a * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGlow(x, y) {
    var radius = 11 + Math.random() * 8;
    var grad = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
    grad.addColorStop(0, 'rgba(255, 224, 150, 0.95)');
    grad.addColorStop(0.35, 'rgba(255, 150, 40, 0.55)');
    grad.addColorStop(1, 'rgba(255, 110, 0, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTrail(geom, state) {
    var startAngle = -Math.PI / 2;
    var angle = startAngle + state.progress * Math.PI * 2;
    var rad = geom.r + 1;
    ctx.lineCap = 'round';

    if (state.done && state.fade <= 0.01) return;
    ctx.globalAlpha = state.done ? state.fade : 1;
    if (state.progress <= 0) return;
    var from = Math.max(startAngle, angle - TRAIL_SPAN);
    var steps = Math.max(2, Math.ceil((angle - from) / 0.07));
    /* Resplandor ancho y suave debajo de la silueta */
    ctx.strokeStyle = 'rgba(255, 122, 0, 0.20)';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(geom.cx, geom.cy, rad, from, angle);
    ctx.stroke();
    /* Silueta naranja que se desvanece detrás de la punta */
    for (var i = 0; i < steps; i++) {
      var a0 = from + (angle - from) * (i / steps);
      var a1 = from + (angle - from) * ((i + 1) / steps);
      var frac = (a1 - from) / TRAIL_SPAN; /* 0 atrás -> 1 en la punta */
      ctx.strokeStyle = 'rgba(255, ' + Math.round(120 + frac * 50) + ', 10, ' +
        (0.08 + frac * 0.82).toFixed(3) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(geom.cx, geom.cy, rad, a0, a1 + 0.02);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    rafId = null;
    if (!sectionVisible || !mobileMq.matches || reducedMq.matches) return;

    var dt = lastFrame ? Math.min(now - lastFrame, 100) : 16;
    lastFrame = now;

    var sectionRect = section.getBoundingClientRect();
    var geoms = targets.map(function (el) { return iconGeom(el, sectionRect); });
    var tip = null;
    var welding = false;
    var elapsed = now - phaseStart;

    if (phase === 'enter') {
      var t = clamp01(elapsed / ENTER_MS);
      var g0 = geoms[0];
      var startPt = pointOnIcon(g0, -Math.PI / 2);
      var s0 = robotSize();
      var fromX = -(1 - TIP_FX) * s0.w - 30;
      tip = { x: lerp(fromX, startPt.x, easeInOut(t)), y: startPt.y };
      if (t >= 1) { startPhase('weld', now); iconIndex = 0; }
    } else if (phase === 'weld') {
      welding = true;
      var st = trails[iconIndex];
      var p = clamp01(elapsed / WELD_MS);
      st.progress = p;
      var ang = -Math.PI / 2 + p * Math.PI * 2;
      tip = pointOnIcon(geoms[iconIndex], ang);
      if (p >= 1) {
        st.done = true;
        st.fade = 1;
        if (iconIndex >= targets.length - 1) {
          startPhase('exit', now);
        } else {
          startPhase('move', now);
        }
      }
    } else if (phase === 'move') {
      var tm = clamp01(elapsed / MOVE_MS);
      var prevEnd = pointOnIcon(geoms[iconIndex], -Math.PI / 2 + Math.PI * 2);
      var nextStart = pointOnIcon(geoms[iconIndex + 1], -Math.PI / 2);
      tip = {
        x: lerp(prevEnd.x, nextStart.x, easeInOut(tm)),
        y: lerp(prevEnd.y, nextStart.y, easeInOut(tm))
      };
      trails[iconIndex].fade = 1 - tm;
      if (tm >= 1) {
        iconIndex += 1;
        startPhase('weld', now);
      }
    } else if (phase === 'exit') {
      var te = clamp01(elapsed / EXIT_MS);
      var gl = geoms[geoms.length - 1];
      var endPt = pointOnIcon(gl, -Math.PI / 2 + Math.PI * 2);
      var sl = robotSize();
      var toX = viewW + TIP_FX * sl.w + 30;
      tip = { x: lerp(endPt.x, toX, easeInOut(te)), y: endPt.y };
      trails[trails.length - 1].fade = 1 - te;
      if (te >= 1) startPhase('wait', now);
    } else { /* wait */
      hideRobot();
      ctx.clearRect(0, 0, viewW, viewH);
      if (elapsed >= WAIT_MS) resetCycle(now);
      rafId = window.requestAnimationFrame(frame);
      return;
    }

    /* Dibujo: siluetas sobre los iconos, luego el robot encima */
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);
    for (var i = 0; i < targets.length; i++) {
      drawTrail(geoms[i], trails[i]);
    }

    if (tip) {
      if (welding) {
        spawnSparks(tip.x, tip.y, dt);
        drawGlow(tip.x, tip.y);
      }
      drawSparks(dt);
      setRobotTip(tip.x, tip.y);
    }

    rafId = window.requestAnimationFrame(frame);
  }

  function ensureLoop() {
    if (rafId === null && sectionVisible && mobileMq.matches && !reducedMq.matches) {
      lastFrame = 0;
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function stopLoop(clear) {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (clear) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hideRobot();
      sparks = [];
    }
  }

  if ('IntersectionObserver' in window) {
    var visibleTargets = new Set();
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) visibleTargets.add(entry.target);
        else visibleTargets.delete(entry.target);
      });
      var wasVisible = sectionVisible;
      sectionVisible = visibleTargets.size > 0;
      if (sectionVisible && !wasVisible) {
        resetCycle(window.performance.now());
        ensureLoop();
      } else if (!sectionVisible && wasVisible) {
        stopLoop(true);
        phase = 'wait';
        phaseStart = window.performance.now();
        trails = targets.map(function () { return { progress: 0, fade: 0, done: false }; });
        iconIndex = 0;
      }
    }, { threshold: 0.12 });
    targets.forEach(function (target) { observer.observe(target); });
  } else {
    sectionVisible = true;
    resetCycle(window.performance.now());
    ensureLoop();
  }

  function motionSettingChanged() {
    if (!mobileMq.matches || reducedMq.matches) stopLoop(true);
    else if (sectionVisible) { resetCycle(window.performance.now()); ensureLoop(); }
  }
  mobileMq.addEventListener('change', motionSettingChanged);
  reducedMq.addEventListener('change', motionSettingChanged);

})();
