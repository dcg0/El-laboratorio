(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof Element.prototype.animate !== 'function') return;

  const START_DELAY_MS = 10000;
  const ROBOT_SRC = 'assets/flying-scanner/scanner-robot.png';
  const header = document.querySelector('.site-header');
  const logo = document.querySelector('.site-header .brand img, .site-header .brand picture img');
  const terminal = document.querySelector('.mini-term');
  if (!terminal) return;

  const pause = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const randomBetween = (min, max) => min + Math.random() * (max - min);
  const shuffle = (items) => {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const headerBottom = () => {
    if (!header) return 0;
    const r = header.getBoundingClientRect();
    return r.bottom > 0 ? r.bottom : 0;
  };
  const logoRect = () => (logo ? logo.getBoundingClientRect() : null);

  function pointBlockedByChrome(x, y, halfW, halfH) {
    const hb = headerBottom();
    if (hb > 0 && x + halfW > 0 && x - halfW < window.innerWidth && y + halfH > 0 && y - halfH < hb + 4) return true;
    const lr = logoRect();
    if (lr && lr.width && lr.height) {
      const pad = 10;
      if (x + halfW > lr.left - pad && x - halfW < lr.right + pad
        && y + halfH > lr.top - pad && y - halfH < lr.bottom + pad) return true;
    }
    return false;
  }

  const robotWidth = () => (window.innerWidth <= 640 ? 74 : 94);

  function collectTargets() {
    const byRect = new Map();
    const add = (el, kind) => {
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const key = `${Math.round(r.left)}|${Math.round(r.top)}|${Math.round(r.width)}|${Math.round(r.height)}`;
      const prev = byRect.get(key);
      if (!prev || kind === 'download') byRect.set(key, { el, kind, rect: r });
    };
    document.querySelectorAll('#proyectos .project-card').forEach((el) => add(el, 'card'));
    document.querySelectorAll('#descargas .app-icon-link').forEach((el) => add(el, 'download'));
    document.querySelectorAll('#servicios .service').forEach((el) => add(el, 'card'));
    document.querySelectorAll('.qrqr-end').forEach((el) => add(el, 'card'));
    return Array.from(byRect.values())
      .map((t) => ({ ...t, docTop: t.rect.top + window.scrollY, docLeft: t.rect.left + window.scrollX }))
      .sort((a, b) => a.docTop - b.docTop || a.docLeft - b.docLeft);
  }

  function createScene() {
    const layer = document.createElement('div');
    layer.className = 'dc-scanner-layer';
    layer.setAttribute('aria-hidden', 'true');
    const wrap = document.createElement('div');
    wrap.className = 'dc-scanner-robot-wrap';
    wrap.innerHTML = '<span class="dc-scanner-beam"></span>'
      + '<span class="dc-scanner-ring"></span>'
      + '<img class="dc-scanner-robot-img" alt="" draggable="false" decoding="async" src="' + ROBOT_SRC + '">';
    layer.appendChild(wrap);
    document.body.appendChild(layer);
    return { layer, wrap, img: wrap.querySelector('img') };
  }

  async function waitForImage(img) {
    if (img.complete && img.naturalWidth) return;
    await new Promise((resolve) => {
      const done = () => resolve();
      img.addEventListener('load', done, { once: true });
      img.addEventListener('error', done, { once: true });
      window.setTimeout(done, 4000);
    });
  }

  function transformFor(x, y, w) {
    return `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  }

  function flyTo(wrap, from, to, duration, easing) {
    const w = robotWidth();
    const fromT = transformFor(from.x, from.y, w);
    const toT = transformFor(to.x, to.y, w);
    wrap.style.transform = fromT;
    const anim = wrap.animate([{ transform: fromT }, { transform: toT }], {
      duration, easing: easing || 'cubic-bezier(.22,.68,.2,1)', fill: 'forwards',
    });
    return anim.finished.catch(() => {}).then(() => {
      wrap.style.transform = toT;
      anim.cancel();
      return to;
    });
  }

  function frameFor(layer, target) {
    const r = target.el.getBoundingClientRect();
    const pad = 8;
    const frame = document.createElement('span');
    frame.className = 'dc-scan-frame';
    // La capa es fija: el marco usa coordenadas de la ventana, no del documento.
    frame.style.left = `${r.left - pad}px`;
    frame.style.top = `${r.top - pad}px`;
    frame.style.width = `${r.width + pad * 2}px`;
    frame.style.height = `${r.height + pad * 2}px`;
    const chip = document.createElement('span');
    chip.className = 'dc-scan-chip';
    chip.textContent = target.kind === 'download' ? 'ESCANEANDO DESCARGA' : 'ESCANEANDO TARJETA';
    const chipCenter = clamp(r.left + r.width / 2, 84, Math.max(84, window.innerWidth - 84));
    chip.style.left = `${chipCenter - (r.left - pad)}px`;
    chip.style.top = '-6px';
    frame.appendChild(chip);
    layer.appendChild(frame);
    window.setTimeout(() => frame.remove(), 1000);
    return { x: r.left + r.width / 2, y: r.top + r.height * 0.32 };
  }

  async function run() {
    const { layer, wrap, img } = createScene();
    await waitForImage(img);
    if (!img.naturalWidth) { layer.remove(); return; }

    const w = robotWidth();
    const halfW = w / 2;
    const halfH = (w * 0.64) / 2;

    // Aparece justo en la sección de la terminal, sin tapar header ni logo.
    const termRect = terminal.getBoundingClientRect();
    let start = {
      x: clamp(termRect.right - 56, halfW + 8, window.innerWidth - halfW - 8),
      y: clamp(termRect.top + 30, headerBottom() + halfH + 10, window.innerHeight - halfH - 8),
    };
    if (pointBlockedByChrome(start.x, start.y, halfW, halfH)) {
      start = {
        x: clamp(window.innerWidth - halfW - 18, halfW + 8, window.innerWidth - halfW - 8),
        y: clamp(termRect.top + 34, headerBottom() + halfH + 10, window.innerHeight - halfH - 8),
      };
    }

    wrap.style.width = `${w}px`;
    wrap.style.left = '0';
    wrap.style.top = '0';
    wrap.style.transform = transformFor(start.x, start.y, w);
    const appear = wrap.animate(
      [{ opacity: 0 }, { opacity: 1 }],
      { duration: 700, easing: 'ease-out', fill: 'forwards' },
    );
    await appear.finished.catch(() => {});
    wrap.style.opacity = '1';
    appear.cancel();

    // Se queda un momento en la terminal antes de iniciar el recorrido.
    await pause(1800);

    let current = { ...start };
    const targets = collectTargets();
    // Orden de lectura (arriba -> abajo); dentro de cada fila el azar manda.
    const rows = [];
    for (const t of targets) {
      const last = rows[rows.length - 1];
      if (last && Math.abs(t.docTop - last[0].docTop) < 90) last.push(t);
      else rows.push([t]);
    }
    const ordered = [];
    for (const row of rows) ordered.push(...shuffle(row));
    // Se escanea una selección al azar: ~2 de cada 3 elementos.
    const toScan = new Set(ordered.filter(() => Math.random() < 0.55));

    for (const target of ordered) {
      if (document.hidden) await pause(400);
      let r = target.el.getBoundingClientRect();
      if (!r.width) continue;
      // Si la persona ya bajó más allá de esta tarjeta, se omite: el recorrido
      // continúa desde lo que sigue visible, sin regresar hacia arriba.
      if (r.bottom < headerBottom() + 30) continue;
      // Si el siguiente punto quedó fuera de la ventana, la página baja con el
      // robot para que el recorrido completo se vea en pantalla.
      if (r.top < headerBottom() + 16 || r.bottom > window.innerHeight - 70) {
        const destY = Math.max(0, r.top + window.scrollY - headerBottom() - 44);
        window.scrollTo({ top: destY, behavior: 'smooth' });
        await pause(650);
        r = target.el.getBoundingClientRect();
        if (!r.width || r.bottom < headerBottom() + 30) continue;
      }
      const shouldScan = toScan.has(target);
      const hover = {
        x: clamp(r.left + r.width * randomBetween(0.3, 0.7), halfW + 6, window.innerWidth - halfW - 6),
        y: clamp(r.top + r.height * 0.16, headerBottom() + halfH + 8, window.innerHeight - halfH - 6),
      };
      const dist = Math.hypot(hover.x - current.x, hover.y - current.y);
      const duration = clamp(340 + dist * 0.75, 440, 1150);
      current = await flyTo(wrap, current, hover, duration);
      if (shouldScan) {
        const anchor = frameFor(layer, target);
        // El haz apunta a la tarjeta: pequeño ajuste sobre ella.
        if (Math.abs(anchor.x - current.x) > 4 || Math.abs(anchor.y - current.y) > 26) {
          const near = {
            x: clamp(anchor.x, halfW + 6, window.innerWidth - halfW - 6),
            y: clamp(anchor.y - 86, headerBottom() + halfH + 8, window.innerHeight - halfH - 6),
          };
          current = await flyTo(wrap, current, near, 320, 'ease-out');
        }
        wrap.classList.add('is-scanning');
        await pause(950);
        wrap.classList.remove('is-scanning');
      } else {
        await pause(120);
      }
    }

    // Cierre del recorrido: queda planeando en el inferior derecho, en su sitio.
    const home = {
      x: window.innerWidth - halfW - 22,
      y: window.innerHeight - halfH - 64,
    };
    const distHome = Math.hypot(home.x - current.x, home.y - current.y);
    current = await flyTo(wrap, current, home, clamp(700 + distHome * 1.1, 900, 2600));
    wrap.classList.add('is-hovering');
    wrap.dataset.scannerDone = 'true';
    // Se queda ahí, planeando en el mismo lugar (la animación CSS de balanceo sigue).
  }

  let started = false;
  const begin = () => {
    if (started) return;
    started = true;
    run().catch((error) => console.error('El robot escáner se detuvo.', error));
  };
  window.setTimeout(begin, START_DELAY_MS);
})();
