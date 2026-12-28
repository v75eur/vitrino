(async () => {
const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
const TYPES = { bandeau: 'Bandeau texte', banniere: 'Bannière image', sponsor: 'Carte Sponsorisé', vedette: 'Produit vedette' };
const el = (tag, parent, texte, css) => {
  const e = document.createElement(tag);
  if (texte) e.textContent = texte;
  if (css) e.style.cssText = css;
  if (parent) parent.appendChild(e);
  return e;
};
const lienSur = l => /^(https?:\/\/|boutique\.html\?)/.test(l || '') ? l : '';
const carte = r => {
  const a = el('a', null, '', 'display:block;margin:10px;padding:10px;border:1px solid #e2e8f0;border-radius:12px;background:#fff;color:#0f172a;text-decoration:none');
  if (lienSur(r.lien)) a.href = r.lien;
  el('small', a, r.type === 'vedette' ? '🔥 Produit vedette' : 'Sponsorisé', 'color:#b45309;font-weight:700');
  if (r.image_url) { const i = el('img', a, '', 'display:block;width:100%;max-height:180px;object-fit:contain'); i.loading = 'lazy'; i.src = r.image_url; }
  if (r.texte) el('div', a, r.texte, 'font-weight:700');
  return a;
};

if (page !== 'admin') {
  const { data } = await window.sb.from('reclames').select('*').order('cree_le', { ascending: false });
  const maintenant = new Date();
  const actives = (data || []).filter(r => r.actif && new Date(r.fin) > maintenant);
  const un = type => actives.find(r => r.type === type);
  const haut = el('div');
  document.body.prepend(haut);
  const bandeaux = actives.filter(r => r.type === 'bandeau');
  if (bandeaux.length) {
    const m = el('marquee', haut, '', 'display:block;background:#15803d;color:#fff;padding:6px;font-weight:600');
    m.textContent = bandeaux.map(r => r.texte).join('   •   ');
  }
  if (un('banniere')) haut.appendChild(carte(un('banniere')));
  if (page === 'index' && un('vedette')) haut.appendChild(carte(un('vedette')));
  const liste = document.getElementById('liste'), sponsor = un('sponsor');
  if (liste && sponsor) {
    const bloc = carte(sponsor);
    const placer = () => { if (!bloc.isConnected && liste.children.length) liste.insertBefore(bloc, liste.children[1] || null); };
    new MutationObserver(placer).observe(liste, { childList: true });
    placer();
  }
  return;
}

const { data: admin } = await window.sb.rpc('is_admin');
if (!admin) return;

// Zone d'injection admin : #admin-reclames-zone si présente, sinon fallback document.body
const zone = document.getElementById('admin-reclames-zone') || document.body;
const boite = el('div', zone, '', 'margin:0;padding:0;');
el('div', boite, '', 'padding:14px;border:2px solid #15803d;border-radius:12px;background:#fff;color:#0f172a;');
const contenu = boite.firstElementChild;
el('h2', contenu, '📢 Publicités (bandeau, bannière, sponsor, vedette)');
const champ = (tag, indice) => { const e = el(tag, contenu, '', 'display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:9px'); if (indice) e.placeholder = indice; return e; };
const type = champ('select');
for (const k in TYPES) el('option', type, TYPES[k]).value = k;
const texte = champ('input', 'Texte'), lien = champ('input', 'Lien https://… (facultatif)');
const image = champ('input'); image.type = 'file'; image.accept = 'image/*';
const jours = champ('input', 'Durée en jours'); jours.type = 'number'; jours.value = 7;
const publier = el('button', contenu, 'Publier', 'padding:10px 16px;background:#15803d;color:#fff;border:none;border-radius:8px');
const liste = el('div', contenu);
const verifier = ({ error }) => { if (error) alert('Erreur : ' + error.message); charger(); };
async function charger() {
  const { data, error } = await window.sb.from('reclames').select('*').order('cree_le', { ascending: false });
  liste.textContent = error ? error.message : '';
  for (const r of data || []) {
    const ligne = el('div', liste, '', 'border-top:1px solid #e2e8f0;padding:8px 0');
    el('div', ligne, `${TYPES[r.type]} : ${r.texte || '(image)'} · fin ${new Date(r.fin).toLocaleDateString('fr')} · ${r.actif ? 'active' : 'coupée'}`);
    el('button', ligne, r.actif ? 'Couper' : 'Activer').onclick = async () => verifier(await window.sb.from('reclames').update({ actif: !r.actif }).eq('id', r.id));
    el('button', ligne, 'Supprimer').onclick = async () => { if (confirm('Supprimer ?')) verifier(await window.sb.from('reclames').delete().eq('id', r.id)); };
    el('button', ligne, '📲 WhatsApp').onclick = () => { location.href = 'https://wa.me/?text=' + encodeURIComponent((r.texte || '') + ' ' + (lienSur(r.lien) ? new URL(r.lien, location.href).href : '')); };
  }
}
publier.onclick = async () => {
  const fichier = image.files[0], n = parseInt(jours.value);
  if (!(n > 0) || (!texte.value.trim() && !fichier) || (type.value === 'bandeau' && !texte.value.trim())) return alert('Ajoute un texte (ou une image) et une durée.');
  publier.disabled = true;
  try {
    const image_url = fichier ? await window.uploaderImage(fichier, `reclames/${Date.now()}.jpg`, 'photos') : null;
    const { error } = await window.sb.from('reclames').insert({ type: type.value, texte: texte.value.trim(), lien: lien.value.trim(), image_url, fin: new Date(Date.now() + n * 864e5).toISOString() });
    if (error) throw error;
    texte.value = lien.value = image.value = '';
    charger();
  } catch (e) { alert('Erreur : ' + e.message); }
  publier.disabled = false;
};
charger();
})();
