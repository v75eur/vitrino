// Animation d'ouverture des rideaux au chargement
window.addEventListener('load', () => {
  setTimeout(() => {
    document.querySelector('.rideau-gauche').style.transition = 'transform 2s ease';
    document.querySelector('.rideau-droit').style.transition = 'transform 2s ease';
    document.querySelector('.rideau-gauche').style.transform = 'translateX(-100%)';
    document.querySelector('.rideau-droit').style.transform = 'translateX(100%) scaleX(-1)';
  }, 500);
});
