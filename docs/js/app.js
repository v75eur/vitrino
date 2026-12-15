// ============ LINKSH@P - APP.JS ============
(function() {
  // ---- Gestion d'erreur globale (affiche un message au lieu d'une page blanche) ----
  window.addEventListener('error', function(e) {
    console.error('Erreur JS:', e.message, e.filename, e.lineno);
  });
  window.addEventListener('unhandledrejection', function(e) {
    console.error('Promesse rejetée:', e.reason);
  });

  // ---- Transition entre les pages (UNIQUEMENT pour les liens valides) ----
  // On crée un écran de transition caché
  const overlay = document.createElement('div');
  overlay.id = 'linksh-transition';
  overlay.innerHTML = `
    <style>
      #linksh-transition { position: fixed; inset: 0; z-index: 99999; background: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 16px; opacity: 0; visibility: hidden; pointer-events: none;
        transition: opacity 0.25s ease, visibility 0.25s ease; }
      #linksh-transition.active { opacity: 1; visibility: visible; pointer-events: all; }
      #linksh-transition img { width: 56px; height: 56px; animation: liensh-spin 0.9s linear infinite; }
      #linksh-transition span { font-family: 'Inter', sans-serif; font-size: 19px; font-weight: 800; color: #15803d; letter-spacing: -0.5px; }
      @keyframes liensh-spin { 100% { transform: rotate(360deg); } }
    </style>
    <img src="img/logo.svg" alt="Chargement">
    <span>Linksh@p</span>
  `;
  document.body.appendChild(overlay);

  const cacher = () => overlay.classList.remove('active');

  // Cacher au chargement
  window.addEventListener('load', () => setTimeout(cacher, 80));
  // Cacher quand on revient en arrière
  window.addEventListener('popstate', cacher);
  // Cacher si la page vient du cache
  window.addEventListener('pageshow', e => { if (e.persisted) cacher(); });

  // Intercepter les clics sur les liens INTERNES uniquement
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;

    const href = link.getAttribute('href');
    // Ne pas intercepter si :
    if (!href || 
        href === '#' || 
        href.startsWith('#') || 
        href.startsWith('http') || 
        href.startsWith('mailto:') ||
        href.startsWith('tel:') ||
        href.startsWith('javascript:') ||
        link.target === '_blank' ||
        link.hasAttribute('download')) return;

    // Ne pas intercepter si le lien pointe vers la page actuelle (évite les boucles)
    if (href === location.pathname || href === location.href) {
      e.preventDefault();
      return;
    }

    // Afficher l'animation et naviguer
    e.preventDefault();
    overlay.classList.add('active');
    setTimeout(() => { window.location.href = href; }, 250);
  });

  // Sécurité : si après 3 secondes l'overlay est encore actif et la page n'a pas changé, on l'enlève
  setInterval(() => {
    if (overlay.classList.contains('active')) {
      // Si on est là depuis plus de 3 secondes, c'est qu'il y a un problème
      // On laisse quand même la navigation se faire, mais on cache après un délai
      setTimeout(cacher, 3000);
    }
  }, 5000);

  // ---- Force du mot de passe (utilitaire) ----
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

  // ---- Aperçu d'image (utilitaire) ----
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
})();

// ============ BANDEAU PUBLICITAIRE GLOBAL ============
(function() {
  // Charger les pubs depuis Supabase (si le client est présent)
  if (!window.sb) return;
  window.sb.from('publicites').select('*').eq('active', true).order('ordre', { ascending: true }).limit(10).then(({ data }) => {
    if (!data || data.length === 0) return;
    const bandeau = document.createElement('div');
    bandeau.id = 'liensh-pub-bandeau';
    const contenu = document.createElement('div');
    contenu.className = 'pub-contenu';
    contenu.innerHTML = data.map(p => `
      <span class="pub-item">
        ${p.image_url ? `<img src="${p.image_url}" alt="">` : ''}
        <strong>${p.titre}</strong> — ${p.texte}
        ${p.lien ? ` <a href="${p.lien}" target="_blank" style="color:#fff; text-decoration:underline;">En savoir plus</a>` : ''}
      </span>
    `).join('');
    bandeau.appendChild(contenu);
    // Insérer au début du body (avant le header)
    document.body.insertBefore(bandeau, document.body.firstChild);
  }).catch(() => {});
})();
