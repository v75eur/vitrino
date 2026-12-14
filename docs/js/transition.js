// Créer l'écran de chargement Liensh@p
(function() {
  // Ne pas créer l'animation si on est déjà en train de charger
  if (document.getElementById('liensh-transition')) return;

  const overlay = document.createElement('div');
  overlay.id = 'liensh-transition';
  overlay.innerHTML = `
    <style>
      #liensh-transition {
        position: fixed; inset: 0; z-index: 99999;
        background: #ffffff; display: flex; flex-direction: column;
        align-items: center; justify-content: center; gap: 20px;
        transition: opacity 0.3s ease, visibility 0.3s ease;
        opacity: 0; visibility: hidden; pointer-events: none;
      }
      #liensh-transition.active { opacity: 1; visibility: visible; pointer-events: all; }
      #liensh-transition img { width: 60px; height: 60px; animation: spin 1s linear infinite; }
      #liensh-transition span { font-family: 'Inter', sans-serif; font-size: 20px; font-weight: 800; color: #15803d; letter-spacing: -0.5px; }
      @keyframes spin { 100% { transform: rotate(360deg); } }
    </style>
    <img src="img/logo.svg" alt="Chargement...">
    <span>Liensh@p</span>
  `;
  document.body.appendChild(overlay);

  // Fonction pour cacher l'animation
  function cacherAnimation() {
    overlay.classList.remove('active');
  }

  // Cacher l'écran dès que la page est chargée
  window.addEventListener('load', () => {
    setTimeout(cacherAnimation, 100);
  });

  // Intercepter les clics sur les liens internes
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    
    const href = link.getAttribute('href');
    // Ignorer les liens vides, ancres, externes ou target="_blank"
    if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank') return;
    
    // Si c'est un lien de retour ou un lien normal, on affiche l'animation
    e.preventDefault();
    overlay.classList.add('active');
    
    // On change de page après un court délai
    setTimeout(() => {
      window.location.href = href;
    }, 300);
  });

  // Écouter l'événement "popstate" (quand on clique sur le bouton Retour du navigateur)
  window.addEventListener('popstate', () => {
    // On cache l'animation si elle était active
    cacherAnimation();
  });

  // Gérer le cas où la page est chargée depuis le cache (bfcache)
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      cacherAnimation();
    }
  });
})();
