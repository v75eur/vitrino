// Créer les lucioles
const conteneur = document.getElementById('lucioles');
if (conteneur) {
  for (let i = 0; i < 30; i++) {
    const l = document.createElement('div');
    l.className = 'luciole';
    l.style.left = Math.random() * 100 + '%';
    l.style.top = Math.random() * 100 + '%';
    l.style.animationDelay = Math.random() * 15 + 's';
    l.style.animationDuration = (Math.random() * 10 + 10) + 's';
    l.style.opacity = Math.random() * 0.5 + 0.3;
    conteneur.appendChild(l);
  }
}
