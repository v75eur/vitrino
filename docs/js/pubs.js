// Bulle TV publicitaire, réglée depuis l'admin
(async function() {
  if (!window.sb) return;
  const [pubs, conf] = await Promise.all([
    window.sb.from('publicites').select('*').eq('active', true).order('ordre', { ascending: true }),
    window.sb.from('config').select('valeur').eq('cle', 'tv').maybeSingle()
  ]);
  const liste = (pubs.data || []).filter(p => p.image_url);
  if (!liste.length) return;
  let r = {};
  try { r = JSON.parse(conf.data.valeur); } catch (e) {}
  if (r.active === false) return;
  const taille = Math.min(Number(r.taille) || 170, innerWidth - 24);

  // libre = true quand le client rouvre lui-même la TV : il peut la fermer tout de suite
  const ouvrir = libre => {
  const el = (balise, style, parent) => {
    const e = document.createElement(balise);
    e.style.cssText = style;
    if (parent) parent.appendChild(e);
    return e;
  };
  const bulle = el('div', `position:fixed; top:76px; right:10px; width:${taille}px; z-index:300; background:#0f172a; border:4px solid #0f172a; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,.35); touch-action:none; user-select:none;`, document.body);
  const ecran = el('div', `position:relative; height:${taille - 8}px; border-radius:10px; overflow:hidden; background:#000; cursor:move;`, bulle);
  const media = el('div', 'width:100%; height:100%;', ecran);
  const defile = el('div', 'position:absolute; left:0; right:0; bottom:6px; overflow:hidden; white-space:nowrap; pointer-events:none;', ecran);
  const texte = el('span', `display:inline-block; color:#fff; font-weight:900; font-size:${Number(r.police_taille) || 20}px; text-shadow:0 0 4px #000, 0 0 4px #000;`, defile);
  texte.style.fontFamily = r.police || 'sans-serif';
  const bouton = 'position:absolute; top:4px; width:30px; height:30px; border:none; border-radius:50%; background:rgba(0,0,0,.65); color:#fff; font-size:16px; cursor:pointer;';
  const son = el('button', 'display:none; width:100%; margin-top:4px; padding:9px; border:none; border-radius:10px; background:#facc15; color:#0f172a; font-weight:800; cursor:pointer;', bulle);
  son.textContent = '🔇 Activer le son';
  const visiter = el('a', 'display:block; text-align:center; margin-top:4px; padding:9px; border-radius:10px; background:#22c55e; color:#fff; font-weight:800; text-decoration:none;', bulle);
  visiter.textContent = 'Visiter 👉';
  visiter.target = '_blank';
  visiter.rel = 'noopener';
  const clignoter = e => e.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1000, iterations: Infinity });
  clignoter(visiter);
  const clignoteSon = clignoter(son);
  const fermer = el('button', 'display:block; width:100%; margin-top:4px; padding:8px; border:none; border-radius:10px; background:#dc2626; color:#fff; font-weight:800; opacity:.35;', bulle);
  fermer.textContent = 'Fermer TV ✕';
  fermer.disabled = true;

  const autoriser = () => { fermer.disabled = false; fermer.style.opacity = '1'; fermer.style.cursor = 'pointer'; };
  fermer.onclick = () => {
    sessionStorage.setItem('tv-vues', JSON.stringify(liste.map(p => p.id)));
    clearTimeout(minuteur);
    bulle.remove();
    boutonOuvrir();
  };
  if (libre) autoriser();

  let i = 0, muet = true, minuteur;
  const suivant = () => {
    autoriser(); // la première publicité est passée en entier
    i = (i + 1) % liste.length;
    jouer();
  };
  function jouer() {
    clearTimeout(minuteur);
    const p = liste[i];
    media.textContent = '';
    texte.textContent = p.texte || p.titre || '';
    texte.getAnimations().forEach(a => a.cancel());
    texte.animate([{ transform: `translateX(${taille}px)` }, { transform: 'translateX(-100%)' }],
      { duration: (taille + texte.offsetWidth) * 14, iterations: Infinity });
    const ok = /^https?:\/\//i.test(p.lien || '');
    visiter.style.display = ok ? 'block' : 'none';
    if (ok) visiter.href = p.lien;
    const video = /\.(mp4|webm|mov)(\?|$)/i.test(p.image_url);
    son.style.display = video ? 'block' : 'none';
    const style = 'width:100%; height:100%; object-fit:contain; pointer-events:none;';
    if (!video) {
      const m = el('img', style, media);
      m.src = p.image_url;
      m.onerror = () => { autoriser(); minuteur = setTimeout(suivant, 5000); };
      minuteur = setTimeout(suivant, 8000);
      return;
    }
    // Vidéo : rien n'est téléchargé tant que le visiteur ne la demande pas
    autoriser();
    son.style.display = 'none';
    const lancer = el('button', 'position:absolute; inset:0; width:100%; border:none; background:#0f172a; color:#fff; font-weight:800; font-size:15px; cursor:pointer;', media);
    lancer.textContent = '▶ Voir la vidéo';
    lancer.addEventListener('pointerdown', e => e.stopPropagation());
    if (liste.length > 1) minuteur = setTimeout(suivant, 8000);
    lancer.onclick = () => {
      clearTimeout(minuteur);
      media.textContent = '';
      son.style.display = 'block';
      const m = el('video', style, media);
      m.src = p.image_url;
      m.muted = muet;
      m.playsInline = true;
      m.onended = suivant;
      m.onerror = suivant;
      m.play().catch(() => {});
    };
  }
  son.onclick = () => {
    muet = !muet;
    son.textContent = muet ? '🔇 Activer le son' : '🔊 Couper le son';
    if (muet) clignoteSon.play(); else clignoteSon.cancel();
    const v = media.querySelector('video');
    if (v) { v.muted = muet; v.play().catch(() => {}); }
  };

  // Déplacement au doigt
  let depart = null;
  ecran.addEventListener('pointerdown', e => {
    if (e.target.tagName === 'BUTTON') return;
    const b = bulle.getBoundingClientRect();
    depart = { x: e.clientX - b.left, y: e.clientY - b.top };
    ecran.setPointerCapture(e.pointerId);
  });
  ecran.addEventListener('pointermove', e => {
    if (!depart) return;
    bulle.style.right = 'auto';
    bulle.style.left = Math.max(0, Math.min(innerWidth - bulle.offsetWidth, e.clientX - depart.x)) + 'px';
    bulle.style.top = Math.max(0, Math.min(innerHeight - bulle.offsetHeight, e.clientY - depart.y)) + 'px';
  });
  ecran.addEventListener('pointerup', () => { depart = null; });
  ecran.addEventListener('pointercancel', () => { depart = null; });
  jouer();
  };

  function boutonOuvrir() {
    const b = document.createElement('button');
    b.textContent = '📺 Ouvrir la TV';
    b.style.cssText = 'position:fixed; top:76px; right:10px; z-index:300; border:none; border-radius:20px; padding:9px 14px; background:#dc2626; color:#fff; font-weight:800; cursor:pointer;';
    b.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1000, iterations: Infinity });
    // Déplaçable au doigt ; un simple toucher ouvre la TV
    b.style.touchAction = 'none';
    let d = null, deplace = false;
    b.addEventListener('pointerdown', e => {
      const r = b.getBoundingClientRect();
      d = { x: e.clientX, y: e.clientY, g: r.left, h: r.top };
      deplace = false;
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', e => {
      if (!d) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!deplace && Math.hypot(dx, dy) < 8) return;
      deplace = true;
      b.style.right = 'auto';
      b.style.left = Math.max(0, Math.min(innerWidth - b.offsetWidth, d.g + dx)) + 'px';
      b.style.top = Math.max(0, Math.min(innerHeight - b.offsetHeight, d.h + dy)) + 'px';
    });
    b.addEventListener('pointerup', () => { d = null; });
    b.addEventListener('pointercancel', () => { d = null; });
    b.onclick = () => {
      if (deplace) { deplace = false; return; }
      b.remove();
      ouvrir(true);
    };
    document.body.appendChild(b);
  }

  let vues = null;
  try { vues = JSON.parse(sessionStorage.getItem('tv-vues')); } catch (e) {}
  const nouvelle = p => vues && !vues.includes(p.id);
  // La TV s'impose : première visite, chaque ouverture d'une boutique, ou nouvelle publicité
  if (!vues || location.pathname.endsWith('/boutique.html') || liste.some(nouvelle)) {
    liste.sort((a, b) => Number(!!nouvelle(b)) - Number(!!nouvelle(a)));
    ouvrir(false);
  } else boutonOuvrir();
})();
