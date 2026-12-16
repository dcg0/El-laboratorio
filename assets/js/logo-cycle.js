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
  // Conserva todos los alternos actuales y agrega las 18 imágenes nuevas.
  const alternates = [
    'assets/images/logo-cycle-preview/logo-01.png',
    'assets/images/logo-cycle-preview/logo-02.png',
    'assets/images/logo-cycle-preview/logo-03.png',
    'assets/images/logo-cycle-preview/logo-05.png',
    'assets/images/logo-cycle-preview/logo-06.png',
    'assets/images/logo-cycle-preview/logo-07.png',
    'assets/images/logo-cycle-preview/logo-08.png',
    'assets/images/logo-cycle-preview/logo-09.png',
    'assets/images/logo-cycle-preview/logo-10.png',
    'assets/images/logo-cycle-preview/logo-11.png',
    'assets/images/logo-cycle-preview/logo-12.png',
    'assets/images/logo-cycle-preview/logo-13.png',
    'assets/images/logo-cycle-preview/logo-14.png',
    'assets/images/logo-cycle-preview/logo-15.png',
    'assets/images/logo-cycle-preview/logo-16.png',
    'assets/images/logo-cycle-preview/logo-17.png',
    'assets/images/logo-cycle-preview/logo-18.png',
    'assets/images/logo-cycle-replacements/replacement-01.jpg',
    'assets/images/logo-cycle-replacements/replacement-02.jpg',
    'assets/images/logo-cycle-replacements/replacement-03.jpg',
    'assets/images/logo-cycle-replacements/replacement-04.jpg',
    'assets/images/logo-cycle-replacements/replacement-05.jpg',
    'assets/images/logo-cycle-replacements/replacement-06.png',
    'assets/images/logo-cycle-replacements/replacement-07.png',
    'assets/images/logo-cycle-replacements/replacement-08.jpg',
    'assets/images/logo-cycle-replacements/replacement-09.png',
    'assets/images/logo-cycle-replacements/replacement-10.png',
    'assets/images/logo-cycle-replacements/replacement-11.jpg',
    'assets/images/logo-cycle-replacements/replacement-12.jpg',
    'assets/images/logo-cycle-replacements/replacement-13.jpg',
    'assets/images/logo-cycle-replacements/replacement-14.jpg',
    'assets/images/logo-cycle-replacements/replacement-15.jpg',
    'assets/images/logo-cycle-replacements/replacement-16.jpg',
    'assets/images/logo-cycle-replacements/replacement-17.jpg',
    'assets/images/logo-cycle-replacements/replacement-18.jpg',
  ];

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
