// 1. Ouvrir les rideaux au chargement
window.addEventListener('load', function() {
  const rideauGauche = document.getElementById('rideau-gauche');
  const rideauDroit = document.getElementById('rideau-droit');
  const scene = document.querySelector('.scene');
  
  // Après 500ms, on ouvre les rideaux
  setTimeout(function() {
    rideauGauche.style.transform = 'translateX(-100%)';
    rideauDroit.style.transform = 'translateX(100%)';
    
    // On affiche le contenu
    setTimeout(function() {
      scene.classList.add('visible');
    }, 500);
  }, 800);
});

// 2. Fonction "Ouvrir ma boutique" (referme les rideaux puis redirige)
function ouvrirBoutique() {
  const rideauGauche = document.getElementById('rideau-gauche');
  const rideauDroit = document.getElementById('rideau-droit');
  const scene = document.querySelector('.scene');
  
  // On referme les rideaux
  rideauGauche.style.transform = 'translateX(0)';
  rideauDroit.style.transform = 'translateX(0)';
  scene.classList.remove('visible');
  
  // Après 1.5s, on affiche une alerte (pour l'instant)
  setTimeout(function() {
    alert('🎭 Bientôt disponible : inscription vendeur !');
    // On rouvre les rideaux
    rideauGauche.style.transform = 'translateX(-100%)';
    rideauDroit.style.transform = 'translateX(100%)';
    setTimeout(function() {
      scene.classList.add('visible');
    }, 500);
  }, 1500);
}

// 3. Animation des lettres du logo
document.querySelectorAll('.logo span').forEach((span, i) => {
  span.style.setProperty('--i', i);
});
