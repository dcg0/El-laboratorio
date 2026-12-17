(() => {
  'use strict';

  const logo = document.querySelector('.site-header .brand img');
  if (!logo || !window.matchMedia || !window.PointerEvent) return;

  const mouseAvailable = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const bot = document.createElement('img');
  bot.className = 'dc-cursor-bot';
  bot.src = 'assets/cursor-bot-alt.png';
  bot.alt = '';
  bot.draggable = false;
  bot.setAttribute('aria-hidden', 'true');

  const HOLD_ARROW = 'dc-cursor-hold-arrow';
  const HOLD_HAND = 'dc-cursor-hold-hand';
  const CONTACT_INTERVAL = 5000;

  let started = false;
  let frame = 0;
  let lastTime = 0;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let originX = 0;
  let originY = 0;
  let contactStartedAt = null;
  let activeCursor = null;
  let cursorChanges = 0;
  let returningHome = false;
  let returnedHome = false;
  let botmaloSceneActive = false;
  let cursorBeforeBotmaloScene = null;

  const paint = () => {
    bot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  };

  function setCursor(cursorClass) {
    if (activeCursor === cursorClass) return false;
    root.classList.remove(HOLD_ARROW, HOLD_HAND);
    if (cursorClass) {
      root.classList.add(cursorClass);
      cursorChanges += 1;
    }
    activeCursor = cursorClass;
    return Boolean(cursorClass);
  }

  document.addEventListener('dc-botmalo-contact', (event) => {
    botmaloSceneActive = true;
    cursorBeforeBotmaloScene = event.detail?.cursorClass || activeCursor;
    activeCursor = null;
    contactStartedAt = null;
  });

  document.addEventListener('dc-botmalo-cursor-repaired', (event) => {
    const cursorClass = event.detail?.cursorClass || cursorBeforeBotmaloScene;
    if (cursorClass) setCursor(cursorClass);
    botmaloSceneActive = false;
    cursorBeforeBotmaloScene = null;
    contactStartedAt = null;
  });

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    contactStartedAt = null;
    returningHome = false;
    started = false;
    bot.classList.remove('is-visible');
  }

  function fly(time) {
    if (!started || document.hidden) {
      stop();
      return;
    }

    if (!lastTime) lastTime = time;
    const seconds = Math.min((time - lastTime) / 1000, .05);
    lastTime = time;

    if (returningHome) {
      const dx = originX - x;
      const dy = originY - y;
      const distance = Math.hypot(dx, dy);
      const step = Math.min(distance, 150 * seconds, distance * (1 - Math.exp(-4 * seconds)));
      if (distance > .3) {
        x += dx / distance * step;
        y += dy / distance * step;
        paint();
        frame = requestAnimationFrame(fly);
      } else {
        x = originX;
        y = originY;
        paint();
        returningHome = false;
        returnedHome = true;
        started = false;
        frame = 0;
        lastTime = 0;
        contactStartedAt = null;
        bot.classList.remove('is-visible');
      }
      return;
    }

    const dx = targetX - x;
    const dy = targetY - y;
    const distance = Math.hypot(dx, dy);
    // Smoothly ease in near the pointer while limiting speed to 150 px/s.
    const step = Math.min(distance, 150 * seconds, distance * (1 - Math.exp(-4 * seconds)));
    if (distance > .3) {
      x += dx / distance * step;
      y += dy / distance * step;
      paint();
    } else {
      x = targetX;
      y = targetY;
      paint();
    }

    // Contact is the pointer hotspot entering the visible bot's bounds.
    const halfWidth = bot.offsetWidth / 2;
    const halfHeight = bot.offsetHeight / 2;
    const touching = Math.abs(targetX - x) <= halfWidth && Math.abs(targetY - y) <= halfHeight;
    if (botmaloSceneActive || !touching) {
      contactStartedAt = null;
    } else {
      if (contactStartedAt === null) contactStartedAt = time;
      const stage = Math.floor((time - contactStartedAt) / CONTACT_INTERVAL) - 1;
      if (stage >= 0) {
        const changed = setCursor(stage % 2 === 0 ? HOLD_ARROW : HOLD_HAND);
        if (changed && cursorChanges >= 2) {
          returningHome = true;
          contactStartedAt = null;
        }
      }
    }

    // Keep sampling while the bot is visible so the contact timer can elapse
    // even when the pointer and bot stop moving.
    frame = requestAnimationFrame(fly);
  }

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !mouseAvailable.matches || reduceMotion.matches) return;
    if (returnedHome) return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (!started) {
      const rect = logo.getBoundingClientRect();
      originX = rect.left + rect.width / 2;
      originY = rect.top + rect.height / 2;
      x = originX;
      y = originY;
      cursorChanges = 0;
      returningHome = false;
      if (!bot.isConnected) document.body.appendChild(bot);
      paint();
      bot.classList.add('is-visible');
      started = true;
    }
    if (!frame) frame = requestAnimationFrame(fly);
  }, { passive: true });

  document.addEventListener('pointerout', (event) => {
    if (event.pointerType === 'mouse' && !event.relatedTarget) stop();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('blur', stop);
  mouseAvailable.addEventListener('change', () => { if (!mouseAvailable.matches) stop(); });
  reduceMotion.addEventListener('change', () => { if (reduceMotion.matches) stop(); });
})();
