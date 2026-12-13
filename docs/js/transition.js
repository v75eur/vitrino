// Créer l'écran de chargement Liensh@p
(function() {
  const overlay = document.createElement('div');
  overlay.id = 'liensh-transition';
  overlay.innerHTML = `
    <style>
      #liensh-transition {
        position: fixed; inset: 0; z-index: 99999;
        background: #ffffff; display: flex; flex-direction: column;
        align-items: center; justify-content: center; gap: 20px;
        transition: opacity 0.3s ease, visibility 0.3s ease;
        opacity: 0; visibility: hidden;
      }
      #liensh-transition.active { opacity: 1; visibility: visible; }
      #liensh-transition img { width: 60px; height: 60px; animation: spin 1s linear infinite; }
      #liensh-transition span { font-family: 'Inter', sans-serif; font-size: 20px; font-weight: 800; color: #15803d; letter-spacing: -0.5px; }
      @keyframes spin { 100% { transform: rotate(360deg); } }
    </style>
    <img src="img/logo.svg" alt="Chargement...">
    <span>Liensh@p</span>
  `;
  document.body.appendChild(overlay);

  // Cacher l'écran une fois la page chargée
  window.addEventListener('load', () => {
    setTimeout(() => overlay.classList.remove('active'), 100);
  });

  // Intercepter les clics sur les liens pour afficher l'animation
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank') return;
    
    e.preventDefault();
    overlay.classList.add('active');
    setTimeout(() => { window.location.href = href; }, 300);
  });
})();
