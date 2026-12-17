(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cards = Array.from(document.querySelectorAll('#proyectos .project-grid > .project-card'));
  const legacyLogo = document.querySelector('.site-header .brand img');
  const mainLogo = document.querySelector('.hero-card .hero-workshop-link img') || legacyLogo;
  const footerTitle = document.querySelector('.qrqr-end .repair-weld-title');
  const footerQr = document.querySelector('.qrqr-end > a > img');
  const qrPanel = document.querySelector('.qr-panel');
  if ((!cards.length && !footerTitle) || (!legacyLogo && !mainLogo) || typeof Element.prototype.animate !== 'function') return;

  const botSources = [1, 2, 3, 4].map((number) => `assets/flying-bots/robot-${number}.png`);
  const smallBotSources = [
    'assets/flying-bots/robot-small-a.png',
    'assets/flying-bots/robot-small-b.png',
  ];
  const desktopMedia = window.matchMedia('(min-width: 981px)');
  const isDesktop = () => desktopMedia.matches;
  const qrClearance = 12;
  const botSafeHalfSize = 22;
  const interactiveSelector = 'a, button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])';
  const pause = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  const randomBetween = (minimum, maximum) => minimum + Math.random() * (maximum - minimum);
  const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
  const qrImages = () => document.querySelectorAll(
    '.project-qr-download img, .game-card-qr img, .qr-panel img, .qr-menu-item img, .qrqr-end img',
  );
  const isQrSafe = (x, y) => Array.from(qrImages()).every((image) => {
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return true;
    return x + botSafeHalfSize + qrClearance < rect.left
      || x - botSafeHalfSize - qrClearance > rect.right
      || y + botSafeHalfSize + qrClearance < rect.top
      || y - botSafeHalfSize - qrClearance > rect.bottom;
  });
  const documentRect = (rect) => ({
    left: rect.left + window.scrollX,
    right: rect.right + window.scrollX,
    top: rect.top + window.scrollY,
    bottom: rect.bottom + window.scrollY,
  });
  const pointOverlapsRect = (point, rect, padding) =>
    point.x + padding > rect.left && point.x - padding < rect.right
    && point.y + padding > rect.top && point.y - padding < rect.bottom;
  const isDocumentPointQrSafe = (point) => Array.from(qrImages()).every((image) => {
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return true;
    return !pointOverlapsRect(point, documentRect(rect), botSafeHalfSize + qrClearance);
  });
  const isCardWeldPointSafe = (card, point) => isDocumentPointQrSafe(point)
    && Array.from(card.querySelectorAll(interactiveSelector)).every((element) => {
      // El enlace visual ocupa toda la imagen de la última tarjeta, pero sus esquinas no contienen texto.
      if (element.matches('.upcoming-visual')) return true;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return true;
      return !pointOverlapsRect(point, documentRect(rect), botSafeHalfSize + 5);
    });
  const centerOf = (element, padding = 0) => {
    const rect = element.getBoundingClientRect();
    for (let attempt = 0; attempt < 32; attempt += 1) {
      const point = {
        x: rect.left + rect.width * randomBetween(.18, .82) + randomBetween(-padding, padding),
        y: rect.top + rect.height * randomBetween(.18, .48) + randomBetween(-padding, padding),
      };
      if (isQrSafe(point.x, point.y)) return point;
    }
    return { x: rect.left + rect.width / 2, y: rect.top + Math.min(rect.height * .2, 48) };
  };
  const scheduleGuardCheck = (check) =>
    ({ type: 'timeout', id: window.setTimeout(() => check(window.performance.now()), 100) });
  const cancelGuardCheck = (scheduled) => {
    if (!scheduled) return;
    if (scheduled.type === 'timeout') window.clearTimeout(scheduled.id);
    else window.cancelAnimationFrame(scheduled.id);
  };
  function keepQrCodesClear(bot) {
    let scheduled = null;
    let lastCheck = -Infinity;
    const check = (now) => {
      // El margen anticipa el movimiento entre comprobaciones sin tapar los QR.
      if (!isDesktop() || now - lastCheck >= 100) {
        lastCheck = now;
        const botRect = bot.getBoundingClientRect();
        const clearance = isDesktop() ? 200 : 150;
        const overlapsQr = Array.from(qrImages()).some((image) => {
          const qrRect = image.getBoundingClientRect();
          return qrRect.width && qrRect.height
            && botRect.right > qrRect.left - clearance
            && botRect.left < qrRect.right + clearance
            && botRect.bottom > qrRect.top - clearance
            && botRect.top < qrRect.bottom + clearance;
        });
        bot.style.visibility = overlapsQr ? 'hidden' : 'visible';
      }
      scheduled = scheduleGuardCheck(check);
    };
    check(0);
    return () => cancelGuardCheck(scheduled);
  }
  function smallBotCornerPoints(sideIndex) {
    const halfSize = 8;
    const preferredSides = sideIndex === 0 ? ['left', 'right'] : ['right', 'left'];
    const yTop = 12;
    const yBottom = Math.max(yTop, window.innerHeight - 12);
    const cornerPoints = [
      { key: 'top-left', side: 'left', x: halfSize, y: yTop },
      { key: 'bottom-left', side: 'left', x: halfSize, y: yBottom },
      { key: 'top-right', side: 'right', x: window.innerWidth - halfSize, y: yTop },
      { key: 'bottom-right', side: 'right', x: window.innerWidth - halfSize, y: yBottom },
    ];
    const blockers = Array.from(document.querySelectorAll(
      `${interactiveSelector}, img, .project-card, .repair-weld-title`,
    )).filter((element) => {
      const rect = element.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0
        && rect.bottom > 0 && rect.top < window.innerHeight
        && rect.right > 0 && rect.left < window.innerWidth;
    });
    const safe = cornerPoints.filter((point) => {
      const clearOfContent = blockers.every((element) => {
        const rect = element.getBoundingClientRect();
        return !pointOverlapsRect(point, rect, halfSize + 1);
      });
      return clearOfContent && isQrSafe(point.x, point.y);
    });

    for (const side of preferredSides) {
      const sidePoints = safe.filter((point) => point.side === side);
      if (sidePoints.length) {
        const preferredOrder = side === 'left' ? ['bottom-left', 'top-left'] : ['bottom-right', 'top-right'];
        return sidePoints.sort((first, second) => preferredOrder.indexOf(first.key) - preferredOrder.indexOf(second.key));
      }
    }
    return [];
  }
  function keepSmallBotsClear(bot) {
    let scheduled = null;
    let lastCheck = 0;
    const check = (now) => {
      if (now - lastCheck >= 80) {
        lastCheck = now;
        const botRect = bot.getBoundingClientRect();
        const clearance = isDesktop() ? qrClearance : 100;
        const qrOverlap = Array.from(qrImages()).some((image) => {
          const rect = image.getBoundingClientRect();
          return rect.width && rect.height
            && botRect.right > rect.left - clearance
            && botRect.left < rect.right + clearance
            && botRect.bottom > rect.top - clearance
            && botRect.top < rect.bottom + clearance;
        });
        const contentOverlap = Array.from(document.querySelectorAll(
          `${interactiveSelector}, img, .project-card, .repair-weld-title`,
        )).some((element) => {
          if (element.closest('.dc-flying-bots-layer')) return false;
          const rect = element.getBoundingClientRect();
          return rect.width && rect.height
            && botRect.right > rect.left - 2
            && botRect.left < rect.right + 2
            && botRect.bottom > rect.top - 2
            && botRect.top < rect.bottom + 2;
        });
        bot.style.visibility = qrOverlap || contentOverlap ? 'hidden' : 'visible';
      }
      scheduled = scheduleGuardCheck(check);
    };
    check(0);
    return () => cancelGuardCheck(scheduled);
  }
  const isCardVisible = (card) => {
    const rect = card.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  };
  const isElementVisible = (element) => {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  };
  const isFullyVisible = (element) => {
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0
      && rect.top >= 0 && rect.left >= 0
      && rect.bottom <= window.innerHeight && rect.right <= window.innerWidth;
  };
  const transformFor = ({ x, y, scale, rotation }) =>
    `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotate(${rotation}deg) scale(${scale})`;

  function animateTransform(bot, state, target, duration, easing) {
    const from = transformFor(state);
    const to = transformFor(target);
    bot.style.transform = from;
    const animation = bot.animate(
      [{ transform: from }, { transform: to }],
      { duration, easing, fill: 'forwards' },
    );
    return animation.finished.catch(() => {}).then(() => {
      bot.style.transform = to;
      animation.cancel();
      return target;
    });
  }

  async function appear(bot, state) {
    const transform = transformFor(state);
    bot.style.transform = transform;
    const animation = bot.animate(
      [
        { opacity: 0, transform: transformFor({ ...state, scale: .12 }) },
        { opacity: 1, transform },
      ],
      { duration: 220, easing: 'steps(2, end)', fill: 'forwards' },
    );
    await animation.finished.catch(() => {});
    bot.style.opacity = '1';
    bot.style.transform = transform;
    animation.cancel();
  }

  async function vanish(bot) {
    const animation = bot.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 240,
      easing: 'ease-out',
      fill: 'forwards',
    });
    await animation.finished.catch(() => {});
    bot.style.opacity = '0';
    animation.cancel();
  }

  function shuffle(items) {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const other = Math.floor(Math.random() * (index + 1));
      [shuffled[index], shuffled[other]] = [shuffled[other], shuffled[index]];
    }
    return shuffled;
  }

  function createBot(layer, source, className, index) {
    const bot = document.createElement('img');
    bot.className = className;
    bot.alt = '';
    bot.decoding = 'async';
    bot.draggable = false;
    bot.src = source;
    bot.dataset.index = String(index);
    layer.appendChild(bot);
    return bot;
  }

  function showWeldFlash(layer, point, kind, safetyCheck = (target) => isQrSafe(target.x, target.y)) {
    if (!safetyCheck(point)) return;
    const flash = document.createElement('span');
    flash.className = `dc-bot-weld-flash dc-bot-weld-flash--${kind}`;
    flash.setAttribute('aria-hidden', 'true');
    flash.style.left = `${point.x}px`;
    flash.style.top = `${point.y}px`;
    layer.appendChild(flash);
    window.setTimeout(() => flash.remove(), 620);
  }

  async function weldAt(layer, bot, point, kind, safetyCheck) {
    bot.classList.add('is-welding');
    showWeldFlash(layer, point, kind, safetyCheck);
    await pause(560);
    bot.classList.remove('is-welding');
  }

  function createCardWelderLayer() {
    const layer = document.createElement('div');
    layer.className = 'dc-card-welder-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.width = `${Math.max(document.documentElement.scrollWidth, window.innerWidth)}px`;
    layer.style.height = `${Math.max(document.documentElement.scrollHeight, window.innerHeight)}px`;
    document.body.appendChild(layer);
    return layer;
  }

  function cardsTopToBottom() {
    return cards.slice().sort((first, second) => {
      const firstRect = documentRect(first.getBoundingClientRect());
      const secondRect = documentRect(second.getBoundingClientRect());
      if (Math.abs(firstRect.top - secondRect.top) > 12) return firstRect.top - secondRect.top;
      return firstRect.left - secondRect.left;
    });
  }

  function safeCardCorners(card) {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return [];
    const pageRect = documentRect(rect);
    const insetX = Math.min(18, rect.width * .08);
    const insetY = Math.min(18, rect.height * .07);
    return shuffle([
      { x: pageRect.left + insetX, y: pageRect.top + insetY },
      { x: pageRect.right - insetX, y: pageRect.top + insetY },
      { x: pageRect.right - insetX, y: pageRect.bottom - insetY },
      { x: pageRect.left + insetX, y: pageRect.bottom - insetY },
    ]).filter((point) => isCardWeldPointSafe(card, point));
  }

  function keepCardWelderClear(bot) {
    let scheduled = null;
    let lastCheck = 0;
    const check = (now) => {
      if (now - lastCheck >= 80) {
        lastCheck = now;
        const botRect = bot.getBoundingClientRect();
        if (document.hidden || botRect.bottom < -100 || botRect.top > window.innerHeight + 100
          || botRect.right < -100 || botRect.left > window.innerWidth + 100) {
          bot.style.visibility = 'hidden';
          scheduled = scheduleGuardCheck(check);
          return;
        }
        const qrOverlap = Array.from(qrImages()).some((image) => {
          const rect = image.getBoundingClientRect();
          return rect.width && rect.height
            && botRect.right > rect.left - qrClearance
            && botRect.left < rect.right + qrClearance
            && botRect.bottom > rect.top - qrClearance
            && botRect.top < rect.bottom + qrClearance;
        });
        bot.style.visibility = qrOverlap ? 'hidden' : 'visible';
      }
      scheduled = scheduleGuardCheck(check);
    };
    check(0);
    return () => cancelGuardCheck(scheduled);
  }

  function cardPerimeterPoints(card) {
    const rect = documentRect(card.getBoundingClientRect());
    if (rect.right <= rect.left || rect.bottom <= rect.top) return [];

    const cssRadius = parseFloat(window.getComputedStyle(card).borderTopLeftRadius) || 0;
    const radius = clamp(cssRadius, 0, Math.min(rect.right - rect.left, rect.bottom - rect.top) / 2);
    const points = [];
    const addPoint = (point) => {
      const previous = points[points.length - 1];
      if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) > .1) points.push(point);
    };
    const lineTo = (end) => {
      const start = points[points.length - 1];
      const distance = Math.hypot(end.x - start.x, end.y - start.y);
      const steps = Math.max(1, Math.ceil(distance / 18));
      for (let step = 1; step <= steps; step += 1) {
        const progress = step / steps;
        addPoint({
          x: start.x + (end.x - start.x) * progress,
          y: start.y + (end.y - start.y) * progress,
        });
      }
    };
    const arcTo = (centerX, centerY, startDegrees, endDegrees) => {
      if (!radius) return;
      const steps = Math.max(2, Math.ceil(radius * Math.PI / 2 / 10));
      for (let step = 1; step <= steps; step += 1) {
        const angle = (startDegrees + (endDegrees - startDegrees) * step / steps) * Math.PI / 180;
        addPoint({ x: centerX + Math.cos(angle) * radius, y: centerY + Math.sin(angle) * radius });
      }
    };

    addPoint({ x: rect.left + radius, y: rect.top });
    lineTo({ x: rect.right - radius, y: rect.top });
    arcTo(rect.right - radius, rect.top + radius, -90, 0);
    lineTo({ x: rect.right, y: rect.bottom - radius });
    arcTo(rect.right - radius, rect.bottom - radius, 0, 90);
    lineTo({ x: rect.left + radius, y: rect.bottom });
    arcTo(rect.left + radius, rect.bottom - radius, 90, 180);
    lineTo({ x: rect.left, y: rect.top + radius });
    arcTo(rect.left + radius, rect.top + radius, 180, 270);
    return points;
  }

  async function waitForVisiblePage() {
    while (document.hidden) await pause(500);
  }

  function addHotWeldTrail(layer, start, end) {
    const midpoint = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
    if (!isDocumentPointQrSafe(midpoint)) return;
    const trail = document.createElement('span');
    const distance = Math.hypot(end.x - start.x, end.y - start.y);
    const angle = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI;
    trail.className = 'dc-card-weld-trail';
    trail.setAttribute('aria-hidden', 'true');
    trail.style.left = `${midpoint.x}px`;
    trail.style.top = `${midpoint.y}px`;
    trail.style.width = `${distance + 3}px`;
    trail.style.transform = `translate(-50%, -50%) rotate(${angle}deg)`;
    layer.appendChild(trail);
    window.setTimeout(() => trail.remove(), 1800);
  }

  function emitWeldSparks(layer, point) {
    if (!isDocumentPointQrSafe(point)) return;
    for (let index = 0; index < 3; index += 1) {
      const spark = document.createElement('span');
      spark.className = 'dc-card-weld-spark';
      spark.setAttribute('aria-hidden', 'true');
      spark.style.left = `${point.x}px`;
      spark.style.top = `${point.y}px`;
      spark.style.setProperty('--spark-x', `${randomBetween(-14, 14)}px`);
      spark.style.setProperty('--spark-y', `${randomBetween(-20, -5)}px`);
      spark.style.setProperty('--spark-color', Math.random() > .5 ? '#fff0a6' : '#ff8b22');
      layer.appendChild(spark);
      window.setTimeout(() => spark.remove(), 900);
    }
  }

  async function weldCardPerimeter(layer, bot, points, initialState) {
    let state = initialState;
    bot.classList.add('is-welding');
    for (let index = 1; index < points.length; index += 1) {
      await waitForVisiblePage();
      const point = points[index];
      const target = {
        ...point,
        scale: .82,
        rotation: Math.atan2(point.y - state.y, point.x - state.x) * 180 / Math.PI,
      };
      const distance = Math.hypot(point.x - state.x, point.y - state.y);
      const previous = state;
      state = await animateTransform(bot, previous, target, Math.max(200, distance / .034), 'linear');
      addHotWeldTrail(layer, previous, point);
      emitWeldSparks(layer, point);
    }
    bot.classList.remove('is-welding');
    return state;
  }

  async function runCardBots(bots, states) {
    await Promise.all(bots.map(async (bot, index) => {
      const state = {
        x: randomBetween(24, Math.max(25, window.innerWidth - 24)),
        y: randomBetween(24, Math.max(25, window.innerHeight - 24)),
        scale: 1,
        rotation: randomBetween(-32, 32),
      };
      states.set(bot, state);
      await pause(index * 120);
      await appear(bot, state);
    }));

    const orderedCards = shuffle(cards).sort((first, second) => Number(isCardVisible(second)) - Number(isCardVisible(first)));
    const journeys = bots.map((_, botIndex) => orderedCards.filter((__, cardIndex) => cardIndex % bots.length === botIndex));

    await Promise.all(bots.map(async (bot, botIndex) => {
      for (const card of journeys[botIndex]) {
        const current = states.get(bot);
        const point = centerOf(card, 4);
        const target = {
          ...point,
          scale: 1,
          rotation: current.rotation + randomBetween(-24, 24),
        };
        const distance = Math.hypot(point.x - current.x, point.y - current.y);
        const travelTime = isDesktop()
          ? Math.min(2400, Math.max(1300, distance * 2))
          : Math.min(1550, Math.max(850, distance * 1.35));
        states.set(bot, await animateTransform(bot, current, target, travelTime, 'cubic-bezier(.22, .68, .2, 1)'));

        card.classList.remove('dc-bot-card-flash');
        bot.classList.remove('is-green-flash');
        void card.offsetWidth;
        card.classList.add('dc-bot-card-flash');
        bot.classList.add('is-green-flash');
        await pause(560);
        card.classList.remove('dc-bot-card-flash');
        bot.classList.remove('is-green-flash');
      }
    }));

    const logoRect = (legacyLogo || mainLogo).getBoundingClientRect();
    const logoCenter = { x: logoRect.left + logoRect.width / 2, y: logoRect.top + logoRect.height / 2 };
    await Promise.all(bots.map(async (bot, index) => {
      const current = states.get(bot);
      const target = {
        x: logoCenter.x + (index - 1.5) * 5,
        y: logoCenter.y + (index % 2 ? 4 : -4),
        scale: .16,
        rotation: current.rotation + randomBetween(80, 180),
      };
      states.set(bot, await animateTransform(bot, current, target, 620, 'cubic-bezier(.3, .75, .2, 1)'));
      await vanish(bot);
    }));
  }

  async function runSmallBots(layer, bots, states, routes) {
    await Promise.all(bots.map(async (bot) => {
      const route = routes.get(bot) || [];
      if (!route.length) {
        await vanish(bot);
        return;
      }

      let current = states.get(bot);
      for (const point of route.slice(0, 3)) {
        const target = {
          ...point,
          scale: .82,
          rotation: current.rotation + randomBetween(-18, 18),
        };
        const distance = Math.hypot(point.x - current.x, point.y - current.y);
        const travelTime = Math.min(780, Math.max(240, distance * .8));
        current = await animateTransform(bot, current, target, travelTime, 'cubic-bezier(.18, .72, .2, 1)');
        await weldAt(layer, bot, point, 'corner');
      }

      await vanish(bot);
    }));
  }

  let cardWelderRunning = false;
  let cardWelderTimer = 0;

  async function runCardWelderCycle() {
    if (cardWelderRunning || !cards.length || isDesktop()) return;
    cardWelderRunning = true;
    const cardLayer = createCardWelderLayer();
    const welder = createBot(
      cardLayer,
      smallBotSources[1],
      'dc-flying-bot dc-flying-bot--small dc-flying-bot--card-welder',
      1,
    );
    const stopContentGuard = keepCardWelderClear(welder);

    try {
      const firstCard = cards[0];
      const lastCard = cards[cards.length - 1];
      let state = null;
      let cardIndex = 0;

      while (!isDesktop()) {
        await waitForVisiblePage();
        const card = cardIndex === 0 ? firstCard : lastCard;
        const points = cardPerimeterPoints(card);
        if (points.length < 2) {
          await pause(900);
          continue;
        }

        const start = { ...points[0], scale: .82, rotation: state ? state.rotation : 0 };
        if (!state) {
          state = start;
          await appear(welder, state);
        } else {
          const distance = Math.hypot(start.x - state.x, start.y - state.y);
          const flightTime = Math.min(760, Math.max(320, distance * .14));
          state = await animateTransform(welder, state, start, flightTime, 'cubic-bezier(.12, .8, .16, 1)');
          emitWeldSparks(cardLayer, start);
        }

        state = await weldCardPerimeter(cardLayer, welder, points, state);
        cardIndex = cards.length > 1 ? 1 - cardIndex : 0;
      }
    } catch (error) {
      console.error('El bot soldador de tarjetas se reiniciará tras un error.', error);
    } finally {
      stopContentGuard();
      cardLayer.remove();
      cardWelderRunning = false;
      scheduleCardWelderCycle();
    }
  }

  function scheduleCardWelderCycle() {
    if (isDesktop() || cardWelderRunning || cardWelderTimer) return;
    cardWelderTimer = window.setTimeout(() => {
      cardWelderTimer = 0;
      runCardWelderCycle();
    }, 1200);
  }

  scheduleCardWelderCycle();
  window.addEventListener('resize', scheduleCardWelderCycle, { passive: true });

  let footerRepairRunning = false;
  let footerRepairTimer = 0;
  let lastFooterRepairStart = 0;

  function scheduleFooterRepair(delay) {
    window.clearTimeout(footerRepairTimer);
    footerRepairTimer = window.setTimeout(() => {
      footerRepairTimer = 0;
      if (!document.hidden && isElementVisible(footerTitle)) runFooterRepairSequence();
    }, delay);
  }

  function footerQrPoint() {
    const rect = documentRect(footerQr.getBoundingClientRect());
    return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
  }

  function repairMarkPoint(spider) {
    const mark = spider.querySelector('.repair-spider-mark') || spider;
    const rect = documentRect(mark.getBoundingClientRect());
    return { x: (rect.left + rect.right) / 2, y: (rect.top + rect.bottom) / 2 };
  }

  async function returnFooterSpiders(firstSpider, secondSpider) {
    let returnDuration = 0;
    if (firstSpider.classList.contains('is-launched-up')) {
      firstSpider.classList.remove('is-launched-up');
      firstSpider.classList.add('is-returning-up');
      returnDuration = Math.max(returnDuration, 740);
    }
    if (secondSpider.classList.contains('is-launched-side')) {
      secondSpider.classList.remove('is-launched-side');
      secondSpider.classList.add('is-returning-side');
      returnDuration = Math.max(returnDuration, 820);
    }
    if (returnDuration) await pause(returnDuration);
    firstSpider.classList.remove('is-returning-up');
    secondSpider.classList.remove('is-returning-side');
  }

  async function repairFooterSpider(layer, helper, spider) {
    const endAt = window.performance.now() + 3000;
    spider.classList.add('is-being-repaired');
    helper.classList.add('is-welding');
    while (window.performance.now() < endAt) {
      showWeldFlash(layer, repairMarkPoint(spider), 'letter', () => true);
      await pause(Math.min(520, Math.max(0, endAt - window.performance.now())));
    }
    helper.classList.remove('is-welding');
    spider.classList.remove('is-being-repaired');
  }

  async function runFooterRepairSequence() {
    if (footerRepairRunning || !footerQr || !footerTitle) return;
    const firstSpider = footerTitle.querySelector('.repair-spider-one');
    const secondSpider = footerTitle.querySelector('.repair-spider-two');
    if (!firstSpider || !secondSpider) return;

    footerRepairRunning = true;
    lastFooterRepairStart = Date.now();
    let layer = null;
    try {
      await waitForVisiblePage();
      await returnFooterSpiders(firstSpider, secondSpider);
      layer = createCardWelderLayer();
      const helper = createBot(
        layer,
        'assets/cursor-bot-alt.png',
        'dc-flying-bot dc-footer-repair-bot',
        0,
      );
      let state = { ...footerQrPoint(), scale: .22, rotation: 0 };
      await appear(helper, state);

      const flyTo = async (spider, rotation) => {
        const point = repairMarkPoint(spider);
        const target = { ...point, scale: .72, rotation };
        const distance = Math.hypot(target.x - state.x, target.y - state.y);
        const duration = Math.min(1500, Math.max(620, distance * 1.6));
        state = await animateTransform(helper, state, target, duration, 'cubic-bezier(.18, .72, .2, 1)');
      };

      await flyTo(firstSpider, -12);
      await repairFooterSpider(layer, helper, firstSpider);
      firstSpider.classList.add('is-launched-up');

      await flyTo(secondSpider, 12);
      await repairFooterSpider(layer, helper, secondSpider);
      secondSpider.classList.add('is-launched-side');

      const home = footerQrPoint();
      const returnDistance = Math.hypot(home.x - state.x, home.y - state.y);
      const returnDuration = Math.min(1500, Math.max(620, returnDistance * 1.6));
      state = await animateTransform(
        helper,
        state,
        { ...home, scale: .22, rotation: state.rotation + 360 },
        returnDuration,
        'cubic-bezier(.18, .72, .2, 1)',
      );
      await vanish(helper);
    } catch (error) {
      console.error('La secuencia de reparación del pie se interrumpió.', error);
    } finally {
      firstSpider.classList.remove('is-being-repaired');
      secondSpider.classList.remove('is-being-repaired');
      if (layer) layer.remove();
      footerRepairRunning = false;
      if (!document.hidden && isElementVisible(footerTitle)) {
        scheduleFooterRepair(Math.max(250, 10000 - (Date.now() - lastFooterRepairStart)));
      }
    }
  }

  let cycleRunning = false;
  let cycleTimer = 0;
  let lastCycleStart = 0;
  let currentCycleRegion = '';
  let pendingRegionCycle = false;

  function visibleCycleRegion() {
    if (cards.some(isCardVisible)) return 'cards';
    if (isElementVisible(qrPanel)) return 'qr';
    if (isElementVisible(footerTitle)) return 'footer';
    if (isFullyVisible(mainLogo)) return 'hero';
    return '';
  }

  function scheduleCycle(delay) {
    window.clearTimeout(cycleTimer);
    cycleTimer = window.setTimeout(() => {
      cycleTimer = 0;
      runCycle();
    }, delay);
  }

  function requestCycleForVisibleRegion() {
    const region = visibleCycleRegion();
    if (!region || document.hidden) return;
    if (isElementVisible(footerTitle) && !footerRepairRunning) runFooterRepairSequence();
    if (cycleRunning) {
      if (region !== currentCycleRegion) pendingRegionCycle = true;
      return;
    }
    if (region === currentCycleRegion && Date.now() - lastCycleStart < 8000) return;
    scheduleCycle(240);
  }

  async function runCycle() {
    if (cycleRunning) {
      scheduleCycle(1800);
      return;
    }
    const region = visibleCycleRegion();
    const visibleCards = region === 'cards';
    const logoReady = isFullyVisible(mainLogo);
    const titleVisible = isElementVisible(footerTitle);
    const qrVisible = isElementVisible(qrPanel);
    if (document.hidden || !region) {
      scheduleCycle(1800);
      return;
    }
    cycleRunning = true;
    currentCycleRegion = region;
    lastCycleStart = Date.now();
    let layer = null;
    const stopQrGuards = [];
    const stopSmallBotContentGuards = [];

    try {
      layer = document.createElement('div');
      layer.className = 'dc-flying-bots-layer';
      layer.setAttribute('aria-hidden', 'true');
      const bots = visibleCards
        ? (isDesktop() ? botSources.slice(0, 1) : botSources).map((source, index) => createBot(layer, source, 'dc-flying-bot', index))
        : [];
      const smallBotPlans = !visibleCards && region !== 'footer' && (logoReady || titleVisible || qrVisible)
        ? smallBotSources.map((source, index) => ({ source, index, route: smallBotCornerPoints(index) }))
          .filter((plan) => plan.route.length)
          .slice(0, isDesktop() ? 1 : smallBotSources.length)
        : [];
      const smallBots = smallBotPlans.map((plan) => createBot(
        layer,
        plan.source,
        'dc-flying-bot dc-flying-bot--small',
        plan.index,
      ));
      document.body.appendChild(layer);
      stopQrGuards.push(...bots.map(keepQrCodesClear));
      stopSmallBotContentGuards.push(...smallBots.map(keepSmallBotsClear));
      const smallBotRoutes = new Map(smallBots.map((bot, index) => [bot, smallBotPlans[index].route]));

      const states = new Map();
      await Promise.all(smallBots.map(async (bot, index) => {
        const firstPoint = smallBotRoutes.get(bot)[0];
        const state = {
          ...firstPoint,
          scale: .82,
          rotation: index === 0 ? -12 : 12,
        };
        states.set(bot, state);
        await pause(index * 140);
        await appear(bot, state);
      }));

      await Promise.all([
        bots.length ? runCardBots(bots, states) : Promise.resolve(),
        smallBots.length ? runSmallBots(layer, smallBots, states, smallBotRoutes) : Promise.resolve(),
        region === 'footer' ? runFooterRepairSequence() : Promise.resolve(),
      ]);
    } finally {
      if (layer) layer.remove();
      stopQrGuards.forEach((stop) => stop());
      stopSmallBotContentGuards.forEach((stop) => stop());
      cycleRunning = false;
      const nextRegion = visibleCycleRegion();
      const rerunForRegionChange = pendingRegionCycle && nextRegion && nextRegion !== currentCycleRegion;
      pendingRegionCycle = false;
      const nextDelay = rerunForRegionChange
        ? 240
        : nextRegion === 'footer'
          ? Math.max(250, 10000 - (Date.now() - lastCycleStart))
          : 60000;
      scheduleCycle(nextDelay);
    }
  }

  let regionCheckTimer = 0;
  function queueRegionCheck() {
    if (regionCheckTimer) return;
    regionCheckTimer = window.setTimeout(() => {
      regionCheckTimer = 0;
      requestCycleForVisibleRegion();
    }, 100);
  }
  window.addEventListener('scroll', queueRegionCheck, { passive: true });
  window.addEventListener('resize', queueRegionCheck, { passive: true });
  scheduleCycle(1200);
})();
