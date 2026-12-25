// Bandeau publicitaire géré depuis l'admin
(async function() {
  if (!window.sb) return;
  const { data } = await window.sb.from('publicites').select('*').eq('active', true).order('ordre', { ascending: true });
  if (!data || !data.length) return;
  const bandeau = document.createElement('div');
  bandeau.id = 'liensh-pub-bandeau';
  bandeau.style.cssText = 'position:fixed; left:0; right:0; bottom:0;';
  const contenu = document.createElement('div');
  contenu.className = 'pub-contenu';
  data.forEach(p => {
    const lien = /^https?:\/\//i.test(p.lien || '');
    const item = document.createElement(lien ? 'a' : 'span');
    item.className = 'pub-item';
    item.style.color = 'white';
    if (lien) { item.href = p.lien; item.target = '_blank'; item.rel = 'noopener'; }
    if (p.image_url) {
      const img = document.createElement('img');
      img.src = p.image_url; img.alt = '';
      item.appendChild(img);
    }
    item.appendChild(document.createTextNode([p.titre, p.texte].filter(Boolean).join(' : ')));
    contenu.appendChild(item);
  });
  bandeau.appendChild(contenu);
  document.body.appendChild(bandeau);
  document.body.style.paddingBottom = '50px';
})();
