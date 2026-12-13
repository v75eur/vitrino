// Créer l'écran de transition
function creerTransition() {
  const t = document.createElement('div');
  t.className = 'page-transition';
  t.innerHTML = `
    <div class="loader-v">V</div>
    <div class="loader-texte">Vitrino</div>
  `;
  document.body.appendChild(t);
  return t;
}

const transition = creerTransition();

// Intercepter les clics sur les liens internes
document.addEventListener('click', (e) => {
  const link = e.target.closest('a');
  if (!link) return;
  
  const href = link.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('http') || link.target === '_blank') return;
  
  // Liens internes uniquement
  e.preventDefault();
  transition.classList.add('active');
  
  setTimeout(() => {
    window.location.href = href;
  }, 300);
});

// Cacher la transition au chargement de la page
window.addEventListener('load', () => {
  setTimeout(() => {
    transition.classList.remove('active');
  }, 200);
});
