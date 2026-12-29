(function () {
  function flash(btn, label) {
    var old = btn.textContent;
    btn.textContent = label;
    btn.classList.add('copied');
    setTimeout(function () { btn.textContent = old; btn.classList.remove('copied'); }, 1800);
  }
  function copyText(text, btn) {
    function done() { flash(btn, 'Copiado ✓'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { if (document.execCommand('copy')) done(); else flash(btn, 'Copia manual'); } catch (e) { flash(btn, 'Copia manual'); }
      document.body.removeChild(ta);
    }
  }
  document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var el = document.getElementById(btn.getAttribute('data-copy-target'));
      if (el) copyText(el.textContent.trim(), btn);
    });
  });
  document.querySelectorAll('[data-copy-text]').forEach(function (btn) {
    btn.addEventListener('click', function () { copyText(btn.getAttribute('data-copy-text'), btn); });
  });
})();
