const voile = document.getElementById('voile');
const bulle = document.getElementById('bulle');
let minuteur;

document.querySelectorAll('[data-creer]').forEach(b =>
  b.addEventListener('click', () => { voile.hidden = false; })
);
document.getElementById('fermer').addEventListener('click', () => { voile.hidden = true; });
voile.addEventListener('click', e => { if (e.target === voile) voile.hidden = true; });

document.querySelectorAll('.commander').forEach(b =>
  b.addEventListener('click', () => {
    bulle.textContent = 'Démo : WhatsApp s\'ouvrirait avec « Bonjour, je veux : ' + b.dataset.produit + ' »';
    bulle.hidden = false;
    clearTimeout(minuteur);
    minuteur = setTimeout(() => { bulle.hidden = true; }, 3500);
  })
);

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('js');
  const oeil = new IntersectionObserver(entrees => {
    entrees.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('vu'); oeil.unobserve(e.target); }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.apparait').forEach(s => oeil.observe(s));
}
