/* Ciclo del logotipo: principal optimizado 10 s → alterno 1 s → principal 10 s. */
(() => {
  const picture = document.querySelector('.hero-card picture');
  const logo = picture?.querySelector('img');
  if (!picture || !logo) return;

  const optimizedSource = picture.querySelector('source[type="image/webp"]');
  const principal = logo.getAttribute('src') || 'logo.png';
  const alternates = [
    'assets/images/logo-cycle-optimized/logo-01.webp',
    'assets/images/logo-cycle-optimized/logo-02.webp',
    'assets/images/logo-cycle-optimized/logo-06.webp',
    'assets/images/logo-cycle-optimized/logo-07.webp',
    'assets/images/logo-cycle-optimized/logo-08.webp',
    'assets/images/logo-cycle-optimized/logo-12.webp',
    'assets/images/logo-cycle-optimized/replacement-01.webp',
    'assets/images/logo-cycle-optimized/replacement-02.webp',
    'assets/images/logo-cycle-optimized/replacement-03.webp',
    'assets/images/logo-cycle-optimized/replacement-04.webp',
    'assets/images/logo-cycle-optimized/replacement-05-user.webp',
    'assets/images/logo-cycle-optimized/replacement-07.webp',
    'assets/images/logo-cycle-optimized/replacement-08.webp',
    'assets/images/logo-cycle-optimized/replacement-09-remaster-1080x1008.webp',
    'assets/images/logo-cycle-optimized/replacement-10-remaster-1080x1008.webp',
    'assets/images/logo-cycle-optimized/replacement-13.webp',
    'assets/images/logo-cycle-optimized/replacement-14.webp',
    'assets/images/logo-cycle-optimized/replacement-16.webp',
    'assets/images/logo-cycle-optimized/replacement-17.webp',
    'assets/images/logo-cycle-optimized/replacement-18.webp',
  ];

  let next = 0;
  const showPrincipal = () => {
    if (optimizedSource && optimizedSource.parentNode !== picture) {
      picture.insertBefore(optimizedSource, logo);
    }
    logo.src = principal;
    logo.alt = 'Logotipo principal de DC Laboratory';
    logo.dataset.cyclePreviewState = 'principal';
  };

  const showNextAlternate = () => {
    const index = next;
    next = (next + 1) % alternates.length;
    const src = alternates[index];
    const preload = new Image();
    preload.decoding = 'async';
    preload.fetchPriority = 'low';
    preload.onload = () => {
      if (optimizedSource?.parentNode === picture) optimizedSource.remove();
      logo.src = src;
      logo.alt = `Logo alternativo ${index + 1} de ${alternates.length}`;
      logo.dataset.cyclePreviewState = `alternativo-${index + 1}`;
      window.setTimeout(() => {
        showPrincipal();
        window.setTimeout(showNextAlternate, 10000);
      }, 1000);
    };
    preload.onerror = () => {
      showPrincipal();
      window.setTimeout(showNextAlternate, 10000);
    };
    preload.src = src;
  };

  // El logo principal usa su <source> WebP responsive. Los alternos se descargan de uno en uno.
  showPrincipal();
  window.setTimeout(showNextAlternate, 10000);
})();
