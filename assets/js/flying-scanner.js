(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof Element.prototype.animate !== 'function') return;

  const ROBOT_SRC = 'assets/flying-scanner/scanner-robot.png';
  const header = document.querySelector('.site-header');
  const logo = document.querySelector('.site-header .brand img, .site-header .brand picture img');
  if (!header) return;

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
    const r = header.getBoundingClientRect();
    return r.bottom > 0 ? r.bottom : 0;
  };
  const logoRect = () => (logo ? logo.getBoundingClientRect() : null);
  const robotWidth = () => (window.innerWidth <= 640 ? 74 : 94);
  const docHeight = () => Math.max(
    document.documentElement.scrollHeight,
    document.body ? document.body.scrollHeight : 0
  );

  // Posición del bot: anclado a la PÁGINA (no a la pantalla), abajo a la
  // izquierda, junto al QR azul del final de la página. Al deslizar hacia
  // arriba el bot se va con la página y sale de la pantalla; ahí se queda
  // hasta que le den clic, cuando vuelve a hacer el recorrido completo.
  // Nunca mueve la página: el scroll es solo de la persona.
  function homePoint() {
    const w = robotWidth();
    const halfW = w / 2;
    const halfH = (w * 0.64) / 2;
    let pageX = halfW + 18;
    let pageY = null;
    const qr = document.querySelector('.qrqr-end a, .qrqr-end img');
    if (qr) {
      const r = qr.getBoundingClientRect();
      if (r.width && r.height) {
        // Justo a la izquierda del QR azul, centrado con él en vertical.
        pageX = Math.max(halfW + 8, r.left + window.scrollX - 16 - halfW);
        pageY = r.top + window.scrollY + r.height / 2;
      }
    }
    if (pageY === null) {
      pageY = Math.max(halfH + 18, docHeight() - halfH - 180);
    }
    return { pageX, pageY, halfW, halfH };
  }

  // Solo para no tapar el header ni el logo cuando el bot está en pantalla.
  function viewportBlockedByChrome(vx, vy, halfW, halfH) {
    const hb = headerBottom();
    if (hb > 0 && vx + halfW > 0 && vx - halfW < window.innerWidth && vy + halfH > 0 && vy - halfH < hb + 4) return true;
    const lr = logoRect();
    if (lr && lr.width && lr.height) {
      const pad = 10;
      if (vx + halfW > lr.left - pad && vx - halfW < lr.right + pad
        && vy + halfH > lr.top - pad && vy - halfH < lr.bottom + pad) return true;
    }
    return false;
  }

  function collectTargets() {
    const byRect = new Map();
    const add = (el, kind) => {
      if (!el || !el.isConnected) return;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const key = `${Math.round(r.left + window.scrollX)}|${Math.round(r.top + window.scrollY)}|${Math.round(r.width)}|${Math.round(r.height)}`;
      const prev = byRect.get(key);
      if (!prev || kind === 'download') byRect.set(key, { el, kind });
    };
    document.querySelectorAll('#proyectos .project-card').forEach((el) => add(el, 'card'));
    document.querySelectorAll('#descargas .app-icon-link').forEach((el) => add(el, 'download'));
    document.querySelectorAll('#servicios .service').forEach((el) => add(el, 'card'));
    document.querySelectorAll('.qrqr-end').forEach((el) => add(el, 'card'));
    return Array.from(byRect.values())
      .map((t) => {
        const r = t.el.getBoundingClientRect();
        return {
          ...t,
          docTop: r.top + window.scrollY,
          docLeft: r.left + window.scrollX,
          docWidth: r.width,
          docHeight: r.height,
        };
      })
      .sort((a, b) => a.docTop - b.docTop || a.docLeft - b.docLeft);
  }

  function createScene() {
    const layer = document.createElement('div');
    layer.className = 'dc-scanner-layer';
    layer.setAttribute('aria-hidden', 'true');
    const wrap = document.createElement('button');
    wrap.type = 'button';
    wrap.className = 'dc-scanner-robot-wrap';
    wrap.setAttribute('aria-label', 'Robot escáner: tocar para escanear la página');
    wrap.innerHTML = '<span class="dc-scanner-beam"></span>'
      + '<span class="dc-scanner-ring"></span>'
      + '<img class="dc-scanner-robot-img" alt="" draggable="false" decoding="async" src="' + ROBOT_SRC + '">';
    // Sin foco: al tocar un <button>, el navegador lo enfoca y en el
    // celular eso DESPLAZA la pantalla hasta el bot. tabindex=-1 evita
    // que el toque mueva la vista; el clic sigue funcionando igual.
    wrap.tabIndex = -1;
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

  // Coordenadas de PÁGINA: el bot y los marcos se mueven con la página,
  // no con la pantalla del celular o del monitor.
  const transformFor = (pageX, pageY) => `translate3d(${pageX}px, ${pageY}px, 0) translate(-50%, -50%)`;

  function flyTo(wrap, from, to, duration, easing) {
    const fromT = transformFor(from.pageX, from.pageY);
    const toT = transformFor(to.pageX, to.pageY);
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

  // Marco de escaneo anclado a la página, sobre la tarjeta revisada.
  function frameForPage(layer, target) {
    const pad = 8;
    const frame = document.createElement('span');
    frame.className = 'dc-scan-frame';
    frame.style.left = `${target.docLeft - pad}px`;
    frame.style.top = `${target.docTop - pad}px`;
    frame.style.width = `${target.docWidth + pad * 2}px`;
    frame.style.height = `${target.docHeight + pad * 2}px`;
    const chip = document.createElement('span');
    chip.className = 'dc-scan-chip';
    chip.textContent = target.kind === 'download' ? 'ESCANEANDO DESCARGA' : 'ESCANEANDO TARJETA';
    chip.style.left = '50%';
    chip.style.top = '-6px';
    frame.appendChild(chip);
    layer.appendChild(frame);
    window.setTimeout(() => frame.remove(), 1000);
    return {
      pageX: target.docLeft + target.docWidth / 2,
      pageY: target.docTop + target.docHeight * 0.32,
    };
  }

  async function init() {
    const { layer, wrap, img } = createScene();
    await waitForImage(img);
    if (!img.naturalWidth) { layer.remove(); return; }

    function syncLayer() {
      layer.style.height = `${docHeight()}px`;
    }
    function placeHome() {
      const home = homePoint();
      wrap.style.width = `${robotWidth()}px`;
      wrap.style.transform = transformFor(home.pageX, home.pageY);
      wrap.dataset.scannerHomePageX = String(Math.round(home.pageX));
      wrap.dataset.scannerHomePageY = String(Math.round(home.pageY));
      wrap.dataset.scannerDocHeight = String(docHeight());
      return home;
    }

    wrap.style.left = '0';
    wrap.style.top = '0';
    syncLayer();
    placeHome();
    const appear = wrap.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 700, easing: 'ease-out', fill: 'forwards',
    });
    await appear.finished.catch(() => {});
    wrap.style.opacity = '1';
    appear.cancel();
    wrap.dataset.scannerReady = 'true';

    let scanning = false;

    async function runScan() {
      if (scanning) return;
      scanning = true;
      wrap.classList.add('is-scanning-run');
      wrap.dataset.scannerRun = String(Number(wrap.dataset.scannerRun || 0) + 1);
      wrap.dataset.scannerScanned = '0';
      const homeNow = homePoint();
      let current = { pageX: homeNow.pageX, pageY: homeNow.pageY };

      const targets = collectTargets();
      wrap.dataset.scannerTargets = String(targets.length);
      // De abajo hacia arriba, TODAS las tarjetas y descargas de la página.
      const rows = [];
      for (const t of targets) {
        const last = rows[rows.length - 1];
        if (last && Math.abs(t.docTop - last[0].docTop) < 90) last.push(t);
        else rows.push([t]);
      }
      const ordered = [];
      for (let i = rows.length - 1; i >= 0; i -= 1) ordered.push(...shuffle(rows[i]));

      for (const target of ordered) {
        if (document.hidden) await pause(400);
        // NUNCA se desplaza la página: ni scrollTo, ni scrollIntoView,
        // ni foco. El recorrido es solo el bot y los marcos superpuestos;
        // window.scrollY queda idéntico de principio a fin.
        if (!target.docWidth) continue;

        let hover = {
          pageX: clamp(
            target.docLeft + target.docWidth * randomBetween(0.3, 0.7),
            homeNow.halfW + 6,
            window.innerWidth - homeNow.halfW - 6
          ),
          pageY: target.docTop + target.docHeight * 0.16,
        };
        // Si la tarjeta está en pantalla, el bot no tapa header ni logo.
        const vy = hover.pageY - window.scrollY;
        const onScreen = vy > -homeNow.halfH && vy < window.innerHeight + homeNow.halfH;
        if (onScreen && viewportBlockedByChrome(hover.pageX, vy, homeNow.halfW, homeNow.halfH)) {
          const minVy = headerBottom() + homeNow.halfH + 8;
          hover = { pageX: hover.pageX, pageY: Math.max(hover.pageY, minVy + window.scrollY) };
          if (viewportBlockedByChrome(hover.pageX, hover.pageY - window.scrollY, homeNow.halfW, homeNow.halfH)) continue;
        }

        const dist = Math.hypot(hover.pageX - current.pageX, hover.pageY - current.pageY);
        current = await flyTo(
          wrap, current, hover,
          onScreen ? clamp(300 + dist * 0.7, 400, 950) : clamp(dist * 0.35, 120, 450)
        );

        // Escanea esta tarjeta (marco anclado a la página).
        const anchor = frameForPage(layer, target);
        wrap.dataset.scannerScanned = String(Number(wrap.dataset.scannerScanned || 0) + 1);
        if (onScreen) {
          const nearVy = anchor.pageY - 86 - window.scrollY;
          const near = {
            pageX: clamp(anchor.pageX, homeNow.halfW + 6, window.innerWidth - homeNow.halfW - 6),
            pageY: clamp(anchor.pageY - 86, headerBottom() + homeNow.halfH + 8 + window.scrollY, window.innerHeight - homeNow.halfH - 6 + window.scrollY),
          };
          if (!(nearVy > -homeNow.halfH && nearVy < window.innerHeight + homeNow.halfH)
            || !viewportBlockedByChrome(near.pageX, near.pageY - window.scrollY, homeNow.halfW, homeNow.halfH)) {
            current = await flyTo(wrap, current, near, 300, 'ease-out');
          }
          wrap.classList.add('is-scanning');
          await pause(850);
          wrap.classList.remove('is-scanning');
        } else {
          await pause(60);
        }
      }

      // Regresa junto al QR azul, abajo a la izquierda, y ahí se queda
      // planeando hasta el siguiente clic (sin tocar el scroll).
      const homeEnd = homePoint();
      const distHome = Math.hypot(homeEnd.pageX - current.pageX, homeEnd.pageY - current.pageY);
      await flyTo(wrap, current, homeEnd, clamp(500 + distHome * 0.8, 700, 2000));
      wrap.classList.remove('is-scanning-run');
      wrap.dataset.scannerDone = 'true';
      scanning = false;
    }

    wrap.addEventListener('click', () => {
      // Si el navegador llegó a enfocar el botón, se retira el foco sin
      // desplazar la vista (preventScroll evita el salto de pantalla).
      if (document.activeElement === wrap) {
        try { wrap.blur({ preventScroll: true }); } catch (e) { wrap.blur(); }
      }
      runScan().catch((error) => {
        console.error('El robot escáner se detuvo.', error);
        scanning = false;
        wrap.classList.remove('is-scanning', 'is-scanning-run');
      });
    });

    // Si cambia el tamaño de la ventana, el bot vuelve a su sitio anclado
    // a la página sin tocar el scroll.
    window.addEventListener('resize', () => {
      syncLayer();
      if (scanning) return;
      placeHome();
    }, { passive: true });
    window.addEventListener('load', () => {
      syncLayer();
      if (!scanning) placeHome();
    });
  }

  init().catch((error) => console.error('El robot escáner no pudo iniciar.', error));
})();
