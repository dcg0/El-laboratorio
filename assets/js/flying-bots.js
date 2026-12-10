(() => {
  'use strict';

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cards = Array.from(document.querySelectorAll('#proyectos .project-grid > .project-card'));
  const logo = document.querySelector('.site-header .brand img');
  if (!cards.length || !logo || typeof Element.prototype.animate !== 'function') return;

  const botSources = [1, 2, 3, 4].map((number) => `assets/flying-bots/robot-${number}.png`);
  const pause = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  const randomBetween = (minimum, maximum) => minimum + Math.random() * (maximum - minimum);
  const centerOf = (element, padding = 0) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + rect.width * randomBetween(.18, .82) + randomBetween(-padding, padding),
      y: rect.top + rect.height * randomBetween(.18, .82) + randomBetween(-padding, padding),
    };
  };
  const isCardVisible = (card) => {
    const rect = card.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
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

  async function runCycle() {
    if (document.hidden || !cards.some(isCardVisible)) {
      window.setTimeout(runCycle, 1800);
      return;
    }

    const layer = document.createElement('div');
    layer.className = 'dc-flying-bots-layer';
    layer.setAttribute('aria-hidden', 'true');
    const bots = botSources.map((source, index) => {
      const bot = document.createElement('img');
      bot.className = 'dc-flying-bot';
      bot.alt = '';
      bot.decoding = 'async';
      bot.draggable = false;
      bot.src = source;
      bot.dataset.index = String(index);
      layer.appendChild(bot);
      return bot;
    });
    document.body.appendChild(layer);

    const states = new Map();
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
        const distance = Math.hypot(point.x - current.x, point.y - current.y);
        const target = {
          ...point,
          scale: 1,
          rotation: current.rotation + randomBetween(-24, 24),
        };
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

    const logoRect = logo.getBoundingClientRect();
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

    layer.remove();
    window.setTimeout(runCycle, 60000);
  }

  window.setTimeout(runCycle, 1200);
})();
