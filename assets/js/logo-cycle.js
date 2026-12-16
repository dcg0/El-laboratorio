/* Ciclo del logotipo: principal 10 s → alterno 1 s → principal 10 s. */
(() => {
  const picture = document.querySelector('.hero-card picture');
  const logo = picture?.querySelector('img');
  if (!picture || !logo) return;

  // Evita que una fuente WebP del picture bloquee el cambio del src.
  picture.querySelectorAll('source').forEach(source => source.remove());
  logo.removeAttribute('srcset');
  // El principal ya usa el mismo marco 1080×1008 que los alternos.
  const principal = logo.getAttribute('src') || 'logo.png';
  const alternateNumbers = Array.from({ length: 18 }, (_, i) => i + 1)
    .filter(number => number !== 4);
  const alternates = alternateNumbers.map(number =>
    `assets/images/logo-cycle-preview/logo-${String(number).padStart(2, '0')}.png`
  );

  // Precarga las imágenes para que cada aparición de 1 s comience sin retraso.
  alternates.forEach(src => {
    const preload = new Image();
    preload.src = src;
  });

  let next = 0;
  const showPrincipal = () => {
    logo.src = principal;
    logo.alt = 'Logotipo principal de DC Laboratory';
    logo.dataset.cyclePreviewState = 'principal';
  };

  const showNextAlternate = () => {
    const index = next;
    next = (next + 1) % alternates.length;
    logo.src = alternates[index];
    logo.alt = `Logo alternativo ${index + 1} de ${alternates.length}`;
    logo.dataset.cyclePreviewState = `alternativo-${index + 1}`;
    window.setTimeout(() => {
      showPrincipal();
      window.setTimeout(showNextAlternate, 10000);
    }, 1000);
  };

  showPrincipal();
  window.setTimeout(showNextAlternate, 10000);
})();
