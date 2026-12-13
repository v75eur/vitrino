// 1. Slogan machine à écrire
const slogans = [
  "Ta boutique dans un lien.",
  "Partage, vends, reçois sur WhatsApp.",
  "Simple. Beau. Efficace."
];
let sloganIdx = 0, charIdx = 0, efface = false;
const sloganEl = document.getElementById('slogan');

function taperSlogan() {
  const texte = slogans[sloganIdx];
  if (!efface) {
    sloganEl.textContent = texte.substring(0, charIdx);
    charIdx++;
    if (charIdx > texte.length) {
      setTimeout(() => { efface = true; taperSlogan(); }, 2000);
      return;
    }
  } else {
    sloganEl.textContent = texte.substring(0, charIdx);
    charIdx--;
    if (charIdx < 0) {
      efface = false;
      sloganIdx = (sloganIdx + 1) % slogans.length;
      charIdx = 0;
    }
  }
  setTimeout(taperSlogan, efface ? 30 : 60);
}
taperSlogan();

// 2. Particules colorées
const particules = document.getElementById('particules');
const couleurs = ['#8b5cf6', '#ec4899', '#f59e0b', '#06b6d4', '#10b981'];

for (let i = 0; i < 30; i++) {
  const p = document.createElement('div');
  p.className = 'particule';
  const taille = Math.random() * 6 + 2;
  p.style.width = taille + 'px';
  p.style.height = taille + 'px';
  p.style.left = Math.random() * 100 + '%';
  p.style.top = (Math.random() * 100 + 100) + '%';
  p.style.background = couleurs[Math.floor(Math.random() * couleurs.length)];
  p.style.boxShadow = '0 0 10px ' + p.style.background;
  p.style.animationDelay = Math.random() * 12 + 's';
  p.style.animationDuration = (Math.random() * 8 + 8) + 's';
  p.style.opacity = Math.random() * 0.6 + 0.4;
  particules.appendChild(p);
}

// 3. Lettres animées du logo
document.querySelectorAll('.lettre').forEach((lettre, i) => {
  lettre.style.setProperty('--i', i);
});
