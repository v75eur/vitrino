// Créer l'écran de chargement
function creerLoader() {
  const loader = document.createElement('div');
  loader.className = 'loader';
  loader.innerHTML = `
    <div class="loader-v">V</div>
    <div class="loader-texte">Vitrino</div>
  `;
  document.body.appendChild(loader);
  return loader;
}

// Afficher le loader au chargement
const loader = creerLoader();

// Cacher le loader une fois la page chargée
window.addEventListener('load', () => {
  setTimeout(() => {
    loader.classList.add('hidden');
    setTimeout(() => loader.remove(), 500);
  }, 800);
});
