/* Fondo original: termina en el borde superior de la cuadrícula de tarjetas. */
(() => {
  if (!document.body) return;
  const layer = document.createElement('div');
  layer.className = 'cyber-bg-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.prepend(layer);

  let frame = 0;
  const boundary = () => document.querySelector('.project-grid') || document.querySelector('#proyectos');
  const measure = () => {
    frame = 0;
    const target = boundary();
    if (!target) return;
    const pageY = target.getBoundingClientRect().top + window.scrollY;
    layer.style.height = `${Math.max(0, Math.round(pageY))}px`;
  };
  const scheduleMeasure = () => {
    if (!frame) frame = window.requestAnimationFrame(measure);
  };

  measure();
  window.addEventListener('resize', scheduleMeasure, { passive: true });
  window.addEventListener('load', scheduleMeasure, { once: true });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(document.body);
    const hero = document.querySelector('.hero');
    const stats = document.querySelector('.stats');
    const security = document.querySelector('.security-seal');
    [hero, stats, security].filter(Boolean).forEach(element => observer.observe(element));
  }
})();

/* Composición aprobada: reproductor grande y seis pistas dentro del mismo panel. */
(() => {
  const panel = document.querySelector('.music-selector');
  const player = document.getElementById('hero-music');
  if (!panel || !player || panel.contains(player)) return;
  panel.prepend(player);
})();

/* Insignias adicionales de la previa; cada una enlaza al archivo que la respalda. */
(() => {
  const container = document.querySelector('.security-badges');
  if (!container || container.dataset.previewSecurityBadges === 'true') return;

  const badges = [
    {
      title: 'Política de seguridad publicada en SECURITY.md',
      alt: 'Política de seguridad publicada',
      href: 'https://github.com/dcg0/El-laboratorio/blob/main/SECURITY.md',
      src: 'https://img.shields.io/badge/Policy-published-2ea44f?style=flat-square'
    },
    {
      title: 'security.txt publica el canal de contacto',
      alt: 'security.txt con canal de contacto publicado',
      href: 'https://github.com/dcg0/El-laboratorio/blob/main/.well-known/security.txt',
      src: 'https://img.shields.io/badge/security.txt-contact-2ea44f?style=flat-square'
    },
    {
      title: 'CODEOWNERS define responsables del repositorio',
      alt: 'CODEOWNERS con responsables definidos',
      href: 'https://github.com/dcg0/El-laboratorio/blob/main/.github/CODEOWNERS',
      src: 'https://img.shields.io/badge/CODEOWNERS-defined-2ea44f?style=flat-square'
    },
    {
      title: 'El workflow de Security checks ejecuta el escáner local de secretos y sus pruebas',
      alt: 'Escáner local de secretos configurado en CI',
      href: 'https://github.com/dcg0/El-laboratorio/blob/main/.github/workflows/security.yml#L21-L33',
      src: 'https://img.shields.io/badge/Secret%20scan-in%20CI-1d76db?style=flat-square'
    },
    {
      title: 'El workflow comprueba las etiquetas meta CSP y Referrer; no representa cabeceras HTTP',
      alt: 'Comprobación de meta CSP y Referrer en CI',
      href: 'https://github.com/dcg0/El-laboratorio/blob/main/.github/workflows/security.yml#L129-L156',
      src: 'https://img.shields.io/badge/CSP%20%2B%20Referrer-meta%20CI-1d76db?style=flat-square'
    }
  ];

  for (const badge of badges) {
    const link = document.createElement('a');
    link.href = badge.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = badge.title;
    link.setAttribute('aria-label', badge.title);

    const image = document.createElement('img');
    image.src = badge.src;
    image.alt = badge.alt;
    image.loading = 'lazy';
    image.decoding = 'async';
    link.append(image);
    container.append(link);
  }
  container.dataset.previewSecurityBadges = 'true';
})();
