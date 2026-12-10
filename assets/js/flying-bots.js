(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cards = Array.from(document.querySelectorAll('#proyectos .project-grid > .project-card'));
  const legacyLogo = document.querySelector('.site-header .brand img');
  const mainLogo = document.querySelector('.hero-card .hero-workshop-link img') || legacyLogo;
  const footerTitle = document.querySelector('.qrqr-end .repair-weld-title');
  if ((!cards.length && !footerTitle) || (!legacyLogo && !mainLogo) || typeof Element.prototype.animate !== 'function') return;

  const botSources = [1, 2, 3, 4].map((number) => `assets/flying-bots/robot-${number}.png`);
  const smallBotSources = [
    'assets/flying-bots/robot-small-a.png',
    'assets/flying-bots/robot-small-b.png',
  ];
  const qrClearance = 12;
  const botSafeHalfSize = 22;
  const pause = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  const randomBetween = (minimum, maximum) => minimum + Math.random() * (maximum - minimum);
  const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
  const qrImages = () => document.querySelectorAll(
    '.project-qr-download img, .game-card-qr img, .qr-panel img, .qr-menu-item img',
  );
  const isQrSafe = (x, y) => Array.from(qrImages()).every((image) => {
    const rect = image.getBoundingClientRect();
    if (!rect.width || !rect.height) return true;
    return x + botSafeHalfSize + qrClearance < rect.left
      || x - botSafeHalfSize - qrClearance > rect.right
      || y + botSafeHalfSize + qrClearance < rect.top
      || y - botSafeHalfSize - qrClearance > rect.bottom;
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
  function keepQrCodesClear(bot) {
    let frame = 0;
    const check = () => {
      const botRect = bot.getBoundingClientRect();
      const overlapsQr = Array.from(qrImages()).some((image) => {
        const qrRect = image.getBoundingClientRect();
        return qrRect.width && qrRect.height
          && botRect.right > qrRect.left - qrClearance
          && botRect.left < qrRect.right + qrClearance
          && botRect.bottom > qrRect.top - qrClearance
          && botRect.top < qrRect.bottom + qrClearance;
      });
      bot.style.visibility = overlapsQr ? 'hidden' : 'visible';
      frame = window.requestAnimationFrame(check);
    };
    check();
    return () => window.cancelAnimationFrame(frame);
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

  function showWeldFlash(layer, point, kind) {
    if (!isQrSafe(point.x, point.y)) return;
    const flash = document.createElement('span');
    flash.className = `dc-bot-weld-flash dc-bot-weld-flash--${kind}`;
    flash.setAttribute('aria-hidden', 'true');
    flash.style.left = `${point.x}px`;
    flash.style.top = `${point.y}px`;
    layer.appendChild(flash);
    window.setTimeout(() => flash.remove(), 620);
  }

  async function weldAt(layer, bot, point, kind) {
    bot.classList.add('is-welding');
    showWeldFlash(layer, point, kind);
    await pause(560);
    bot.classList.remove('is-welding');
  }

  function logoCorners() {
    if (!isFullyVisible(mainLogo)) return [];
    const rect = mainLogo.getBoundingClientRect();
    const insetX = Math.min(24, rect.width * .08);
    const insetY = Math.min(24, rect.height * .08);
    return [
      { x: rect.left + insetX, y: rect.top + insetY },
      { x: rect.right - insetX, y: rect.top + insetY },
      { x: rect.right - insetX, y: rect.bottom - insetY },
      { x: rect.left + insetX, y: rect.bottom - insetY },
    ];
  }

  function footerLetterTargets() {
    if (!footerTitle || !isElementVisible(footerTitle)) return [];
    const walker = document.createTreeWalker(footerTitle, window.NodeFilter.SHOW_TEXT);
    let textNode = walker.nextNode();
    while (textNode && !textNode.nodeValue.toLocaleLowerCase().includes('laboratorio')) textNode = walker.nextNode();
    if (!textNode) return [];

    const wordStart = textNode.nodeValue.toLocaleLowerCase().indexOf('laboratorio');
    return [0, 1].map((letterOffset) => {
      const range = document.createRange();
      range.setStart(textNode, wordStart + letterOffset);
      range.setEnd(textNode, wordStart + letterOffset + 1);
      const rect = range.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      const weldPoint = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
      return {
        letter: letterOffset === 0 ? 'l' : 'a',
        weldPoint,
        botPoint: { x: weldPoint.x, y: weldPoint.y - 13 },
      };
    }).filter(Boolean);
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
        const travelTime = Math.min(1550, Math.max(850, distance * 1.35));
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

  async function runSmallBots(layer, bots, states, logoReady) {
    const corners = logoReady ? logoCorners() : [];
    if (corners.length === 4) {
      await Promise.all(bots.map(async (bot, botIndex) => {
        const route = botIndex === 0 ? [0, 2] : [1, 3];
        for (const cornerIndex of route) {
          const current = states.get(bot);
          const point = corners[cornerIndex];
          const target = {
            ...point,
            scale: .82,
            rotation: current.rotation + randomBetween(-28, 28),
          };
          const distance = Math.hypot(point.x - current.x, point.y - current.y);
          const travelTime = Math.min(1450, Math.max(620, distance * 2.1));
          states.set(bot, await animateTransform(bot, current, target, travelTime, 'cubic-bezier(.18, .72, .2, 1)'));
          await weldAt(layer, bot, point, 'corner');
        }
      }));
    }

    const letterTargets = footerLetterTargets();
    if (letterTargets.length === 2) {
      await Promise.all(bots.map(async (bot, index) => {
        const current = states.get(bot);
        const target = letterTargets[index];
        const approach = {
          x: clamp(target.botPoint.x + (index === 0 ? -28 : 28), 18, window.innerWidth - 18),
          y: Math.max(20, target.botPoint.y - 115),
          scale: .82,
          rotation: current.rotation + randomBetween(-18, 18),
        };
        states.set(bot, await animateTransform(bot, current, approach, 520, 'cubic-bezier(.18, .72, .2, 1)'));
        const botPoint = { ...target.botPoint, scale: .82, rotation: approach.rotation + randomBetween(-12, 12) };
        states.set(bot, await animateTransform(bot, approach, botPoint, 760, 'cubic-bezier(.18, .72, .2, 1)'));
        await weldAt(layer, bot, target.weldPoint, 'letter');
      }));
    }

    await Promise.all(bots.map(async (bot, index) => {
      let current = states.get(bot);
      if (letterTargets.length !== 2 && corners.length === 4) {
        const bottom = {
          x: clamp(current.x, 22, window.innerWidth - 22),
          y: Math.max(22, window.innerHeight - 22),
          scale: .82,
          rotation: current.rotation,
        };
        states.set(bot, await animateTransform(bot, current, bottom, 520, 'ease-in-out'));
        current = states.get(bot);
      }
      const exit = {
        x: index === 0 ? -28 : window.innerWidth + 28,
        y: clamp(current.y + randomBetween(-18, 18), 18, window.innerHeight - 18),
        scale: .55,
        rotation: current.rotation + (index === 0 ? -24 : 24),
      };
      states.set(bot, await animateTransform(bot, current, exit, 720, 'cubic-bezier(.4, 0, .7, .2)'));
      await vanish(bot);
    }));
  }

  async function runCycle() {
    const visibleCards = cards.some(isCardVisible);
    const logoReady = isFullyVisible(mainLogo);
    const titleVisible = isElementVisible(footerTitle);
    if (document.hidden || (!visibleCards && !logoReady && !titleVisible)) {
      window.setTimeout(runCycle, 1800);
      return;
    }

    const layer = document.createElement('div');
    layer.className = 'dc-flying-bots-layer';
    layer.setAttribute('aria-hidden', 'true');
    const bots = visibleCards
      ? botSources.map((source, index) => createBot(layer, source, 'dc-flying-bot', index))
      : [];
    const smallBots = logoReady || titleVisible
      ? smallBotSources.map((source, index) => createBot(layer, source, 'dc-flying-bot dc-flying-bot--small', index))
      : [];
    document.body.appendChild(layer);
    const stopQrGuards = [...bots, ...smallBots].map(keepQrCodesClear);

    const states = new Map();
    const letterTargets = footerLetterTargets();
    await Promise.all(smallBots.map(async (bot, index) => {
      const logoRect = mainLogo.getBoundingClientRect();
      const letterTarget = letterTargets[index];
      const state = logoReady
        ? {
          x: clamp(logoRect.left + logoRect.width * (index === 0 ? .18 : .82), 24, window.innerWidth - 24),
          y: clamp(logoRect.top + Math.min(18, logoRect.height * .05), 24, window.innerHeight - 24),
          scale: .82,
          rotation: index === 0 ? -12 : 12,
        }
        : {
          x: letterTarget ? clamp(letterTarget.botPoint.x + (index === 0 ? -34 : 34), 24, window.innerWidth - 24) : window.innerWidth / 2,
          y: letterTarget ? Math.max(24, letterTarget.botPoint.y - 132) : window.innerHeight / 2,
          scale: .82,
          rotation: index === 0 ? -12 : 12,
        };
      states.set(bot, state);
      await pause(index * 140);
      await appear(bot, state);
    }));

    await Promise.all([
      bots.length ? runCardBots(bots, states) : Promise.resolve(),
      smallBots.length ? runSmallBots(layer, smallBots, states, logoReady) : Promise.resolve(),
    ]);

    layer.remove();
    stopQrGuards.forEach((stop) => stop());
    window.setTimeout(runCycle, 60000);
  }

  window.setTimeout(runCycle, 1200);
})();
