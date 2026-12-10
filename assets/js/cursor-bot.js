(() => {
  'use strict';

  const logo = document.querySelector('.site-header .brand img');
  if (!logo || !window.matchMedia || !window.PointerEvent) return;

  const mouseAvailable = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const bot = document.createElement('img');
  bot.className = 'dc-cursor-bot';
  bot.src = 'assets/cursor-bot.png';
  bot.alt = '';
  bot.draggable = false;
  bot.setAttribute('aria-hidden', 'true');

  let started = false;
  let frame = 0;
  let lastTime = 0;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;

  const paint = () => {
    bot.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  };

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    started = false;
    bot.classList.remove('is-visible');
  }

  function fly(time) {
    if (!started || document.hidden) return stop();
    if (!lastTime) lastTime = time;
    const seconds = Math.min((time - lastTime) / 1000, .05);
    lastTime = time;
    const dx = targetX - x;
    const dy = targetY - y;
    const distance = Math.hypot(dx, dy);
    // Smoothly ease in near the pointer while limiting speed to 150 px/s.
    const step = Math.min(distance, 150 * seconds, distance * (1 - Math.exp(-4 * seconds)));
    if (distance > .3) {
      x += dx / distance * step;
      y += dy / distance * step;
      paint();
      frame = requestAnimationFrame(fly);
    } else {
      frame = 0;
      lastTime = 0;
    }
  }

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || !mouseAvailable.matches || reduceMotion.matches) return;
    targetX = event.clientX;
    targetY = event.clientY;
    if (!started) {
      const rect = logo.getBoundingClientRect();
      x = rect.left + rect.width / 2;
      y = rect.top + rect.height / 2;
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
