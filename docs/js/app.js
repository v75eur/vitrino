// ================= TRANSITION LIENSHP@ =================
(function() {
  const overlay = document.createElement('div');
  overlay.id = 'linksh-transition';
  overlay.innerHTML = `
    <style>
      #linksh-transition { position: fixed; inset: 0; z-index: 99999; background: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 16px; opacity: 0; visibility: hidden; pointer-events: none;
        transition: opacity 0.25s ease, visibility 0.25s ease; }
      #linksh-transition.active { opacity: 1; visibility: visible; pointer-events: all; }
      #linksh-transition img { width: 56px; height: 56px; animation: linksh-spin 0.9s linear infinite; }
      #linksh-transition span { font-family: 'Inter', sans-serif; font-size: 19px; font-weight: 800; color: #15803d; letter-spacing: -0.5px; }
      @keyframes linksh-spin { 100% { transform: rotate(360deg); } }
    </style>
    <img src="img/logo.svg" alt="Chargement">
    <span>Linksh@p</span>
  `;
  document.body.appendChild(overlay);

  const cacher = () => overlay.classList.remove('active');

  window.addEventListener('load', () => setTimeout(cacher, 80));
  window.addEventListener('popstate', cacher);
  window.addEventListener('pageshow', e => { if (e.persisted) cacher(); });

  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank') return;
    e.preventDefault();
    overlay.classList.add('active');
    setTimeout(() => { window.location.href = href; }, 250);
  });
})();

// ================= INDICATEUR FORCE MOT DE PASSE =================
window.verifierForce = function() {
  const mdpEl = document.getElementById('mdp');
  if (!mdpEl) return;
  const mdp = mdpEl.value;
  const bars = [document.getElementById('bar1'), document.getElementById('bar2'), document.getElementById('bar3')];
  const texte = document.getElementById('force-texte');
  if (!bars[0] || !texte) return;
  let score = 0;
  if (mdp.length >= 8) score++;
  if (/[A-Z]/.test(mdp) && /[a-z]/.test(mdp)) score++;
  if (/[0-9]/.test(mdp) && /[^A-Za-z0-9]/.test(mdp)) score++;
  bars.forEach(b => { b.className = 'force-bar'; b.style.background = '#e2e8f0'; });
  if (mdp.length === 0) { texte.textContent = "Entrez un mot de passe"; texte.style.color = "#64748b"; }
  else if (score === 1) { bars[0].classList.add('faible'); texte.textContent = "Faible"; texte.style.color = "#ef4444"; }
  else if (score === 2) { bars[0].classList.add('moyen'); bars[1].classList.add('moyen'); texte.textContent = "Moyen"; texte.style.color = "#f59e0b"; }
  else if (score >= 3) { bars.forEach(b => b.classList.add('fort')); texte.textContent = "Fort"; texte.style.color = "#22c55e"; }
};

// ================= APERÇU IMAGE =================
window.brancherApercu = function(inputId, apercuId) {
  const input = document.getElementById(inputId);
  const el = document.getElementById(apercuId);
  if (!input || !el) return;
  input.addEventListener('change', function() {
    el.innerHTML = "";
    if (this.files && this.files[0]) {
      const f = this.files[0];
      if (f.type.startsWith('image/')) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(f);
        el.appendChild(img);
      }
    }
  });
};

// ---- Enregistrement du Service Worker (PWA) ----
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
