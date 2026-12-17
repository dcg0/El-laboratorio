(() => {
  'use strict';

  const scene = document.querySelector('.dc-botmalo-scene');
  if (!scene) return;

  const stage = scene.querySelector('.dc-botmalo-stage');
  const target = scene.querySelector('.dc-botmalo-target');
  const assistant = scene.querySelector('.dc-botmalo-assistant');
  const damagedBot = scene.querySelector('.dc-botmalo-damaged');
  const status = scene.querySelector('.dc-botmalo-status');
  if (!stage || !target || !assistant || !damagedBot) return;

  const root = document.documentElement;
  const cursorClasses = ['dc-cursor-hold-arrow', 'dc-cursor-hold-hand'];
  const reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  let scenePlayed = false;
  let savedCursorClass = null;

  const pause = (duration) => new Promise((resolve) => {
    window.setTimeout(resolve, reducedMotion ? Math.min(duration, 90) : duration);
  });

  function announce(message) {
    if (status) status.textContent = message;
  }

  function createBlueRay() {
    const stageRect = stage.getBoundingClientRect();
    const sourceRect = assistant.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const x1 = sourceRect.left + sourceRect.width * .7 - stageRect.left;
    const y1 = sourceRect.top + sourceRect.height * .3 - stageRect.top;
    const x2 = targetRect.left + targetRect.width * .43 - stageRect.left;
    const y2 = targetRect.top + targetRect.height * .42 - stageRect.top;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ray = document.createElement('span');
    ray.className = 'dc-botmalo-ray';
    ray.setAttribute('aria-hidden', 'true');
    ray.style.left = `${x1}px`;
    ray.style.top = `${y1}px`;
    ray.style.width = `${Math.hypot(dx, dy)}px`;
    ray.style.setProperty('--ray-angle', `${Math.atan2(dy, dx) * 180 / Math.PI}deg`);
    stage.appendChild(ray);
    window.requestAnimationFrame(() => ray.classList.add('is-live'));
    return ray;
  }

  async function playOneShotScene() {
    scene.dataset.state = 'approaching';
    scene.classList.add('is-started');
    announce('El bot asistente se acerca al intruso.');
    await pause(1120);

    for (let shot = 1; shot <= 3; shot += 1) {
      announce(`Rayo azul ${shot} de 3.`);
      const ray = createBlueRay();
      await pause(310);
      ray.remove();
      if (shot < 3) await pause(140);
    }

    scene.dataset.state = 'disintegrating';
    announce('El bot malo recibe tres rayos y se desintegra.');
    target.classList.add('is-disintegrating');
    await pause(840);
    target.hidden = true;
    scene.classList.add('is-bot-gone');

    scene.dataset.state = 'repairing';
    scene.classList.add('is-repairing');
    stage.classList.add('is-repairing');
    announce('El bot asistente está reparando tu cursor y al robot dañado.');
    const cursorBot = document.querySelector('.dc-cursor-bot');
    if (cursorBot) cursorBot.classList.add('is-repairing-cursor');
    await pause(920);

    document.dispatchEvent(new CustomEvent('dc-botmalo-cursor-repaired', {
      detail: { cursorClass: savedCursorClass },
    }));
    scene.dataset.state = 'complete';
    scene.classList.add('is-complete');
    stage.classList.remove('is-repairing');
    stage.classList.add('is-departing');
    announce('Reparación completa. El robot dañado se aleja lentamente.');
    await pause(reducedMotion ? 90 : 3400);
    if (cursorBot) cursorBot.classList.remove('is-repairing-cursor');
  }

  function startOneShotScene() {
    if (scenePlayed) return;
    scenePlayed = true;
    savedCursorClass = cursorClasses.find((className) => root.classList.contains(className)) || null;
    root.classList.remove(...cursorClasses);
    scene.dataset.state = 'triggered';
    scene.classList.add('is-triggered');
    announce('Contacto detectado. El cursor vuelve a su estado normal.');
    document.dispatchEvent(new CustomEvent('dc-botmalo-contact', {
      detail: { cursorClass: savedCursorClass },
    }));
    playOneShotScene().catch((error) => {
      console.error('No se pudo completar la escena del bot malo.', error);
      announce('La escena se interrumpió.');
    });
  }

  function pointerTouchesTarget(event) {
    if (event.pointerType !== 'mouse' || scenePlayed) return;
    const rect = target.getBoundingClientRect();
    if (event.clientX >= rect.left && event.clientX <= rect.right
      && event.clientY >= rect.top && event.clientY <= rect.bottom) {
      startOneShotScene();
    }
  }

  document.addEventListener('pointermove', pointerTouchesTarget, { passive: true });
  target.addEventListener('pointerenter', pointerTouchesTarget, { passive: true });
  target.addEventListener('click', startOneShotScene);
})();
