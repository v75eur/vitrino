// Bulle TV publicitaire, réglée depuis l'admin
(async function() {
  if (!window.sb || sessionStorage.getItem('tv-fermee')) return;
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
  const croix = el('button', bouton + 'right:4px; display:none;', ecran);
  croix.textContent = '✕';
  const son = el('button', bouton + 'left:4px; display:none;', ecran);
  son.textContent = '🔇';
  const visiter = el('a', 'display:block; text-align:center; margin-top:4px; padding:9px; border-radius:10px; background:#22c55e; color:#fff; font-weight:800; text-decoration:none;', bulle);
  visiter.textContent = 'Visiter 👉';
  visiter.target = '_blank';
  visiter.rel = 'noopener';
  visiter.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1000, iterations: Infinity });

  const montrerCroix = () => { croix.style.display = 'block'; };
  croix.onclick = () => { sessionStorage.setItem('tv-fermee', '1'); clearTimeout(minuteur); bulle.remove(); };
  // Sécurité : la croix apparaît toujours au bout de 30 secondes
  setTimeout(montrerCroix, r.fermeture === '5s' ? 5000 : 30000);

  let i = 0, muet = true, minuteur;
  const suivant = () => {
    i++;
    if (i >= liste.length) { i = 0; montrerCroix(); }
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
    const m = el(video ? 'video' : 'img', 'width:100%; height:100%; object-fit:contain; pointer-events:none;', media);
    m.src = p.image_url;
    m.onerror = () => { montrerCroix(); minuteur = setTimeout(suivant, 5000); };
    if (!video) { minuteur = setTimeout(suivant, 8000); return; }
    m.muted = muet;
    m.playsInline = true;
    m.onended = suivant;
    m.play().catch(montrerCroix);
  }
  son.onclick = () => {
    muet = !muet;
    son.textContent = muet ? '🔇' : '🔊';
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
})();
