let toutes = [], moi = null;
const el = id => document.getElementById(id);
function km(b) {
  const r = x => x * Math.PI / 180;
  const a = Math.sin(r(b.latitude - moi.latitude) / 2) ** 2 + Math.cos(r(moi.latitude)) * Math.cos(r(b.latitude)) * Math.sin(r(b.longitude - moi.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}
function afficher() {
  const q = el('q').value.toLowerCase().trim(), c = el('cat').value;
  const l = toutes.filter(b => (!c || b.categorie === c) && b.nom.toLowerCase().includes(q));
  if (moi) l.sort((a, b) => km(a) - km(b));
  el('liste').innerHTML = l.map(b => `
    <a class="produit-card" style="text-decoration:none;color:inherit" href="boutique.html?b=${encodeURIComponent(b.slug)}">
      <div class="produit-img-wrapper">${b.photo_url ? `<img loading="lazy" src="${b.photo_url}" alt="">` : ''}</div>
      <div class="produit-contenu">
        <h3 class="produit-titre">${b.nom}</h3>
        <p class="produit-desc">${b.description || ''}</p>
        ${moi && b.latitude ? `<div class="produit-prix">${km(b).toFixed(1)} km</div>` : ''}
      </div>
    </a>`).join('') || '<p>Aucune boutique.</p>';
}
el('q').addEventListener('input', afficher);
el('cat').addEventListener('change', afficher);
el('pres').addEventListener('click', () => navigator.geolocation.getCurrentPosition(
  p => { moi = p.coords; afficher(); }, () => alert('Position indisponible.')));
(async () => {
  const { data, error } = await window.sb.from('boutiques').select('*').eq('valide', true).order('cree_le', { ascending: false });
  if (error) { el('liste').textContent = 'Erreur de chargement.'; return; }
  toutes = data.filter(b => !b.bloque);
  afficher();
})();
