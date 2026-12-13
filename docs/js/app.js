// Rediriger les boutons "Créer" vers la page d'inscription
document.querySelectorAll('[data-creer]').forEach(b =>
  b.addEventListener('click', () => { window.location.href = 'inscription.html'; })
);

// Boutons "Commander" (démo)
const bulle = document.getElementById('bulle');
let minuteur;
document.querySelectorAll('.commander').forEach(b =>
  b.addEventListener('click', () => {
    if (!bulle) return;
    bulle.textContent = 'Démo : WhatsApp s\'ouvrirait avec « Bonjour, je veux : ' + b.dataset.produit + ' »';
    bulle.hidden = false;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { bulle.hidden = true; }, 3500);
  })
);

// Animations au scroll
if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const oeil = new IntersectionObserver(entrees => {
    entrees.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vu'); oeil.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.apparait').forEach(s => oeil.observe(s));
}
