(async () => {
const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
const R = { facebook: ['📘 Facebook', 'https://facebook.com/'], telegram: ['✈️ Telegram', 'https://t.me/'], instagram: ['📸 Instagram', 'https://instagram.com/'], tiktok: ['🎵 TikTok', 'https://tiktok.com/@'], telephone: ['📞 Appeler', 'tel:'] };
const $ = id => document.getElementById(id);
const el = (tag, parent, texte, css) => { const e = document.createElement(tag); if (texte) e.textContent = texte; if (css) e.style.cssText = css; if (parent) parent.appendChild(e); return e; };
const adresse = (k, v) => {
  v = (v || '').trim();
  if (!v) return '';
  if (k === 'telephone') { const n = v.replace(/\D/g, ''); return n ? 'tel:+' + (n.length === 10 && n.startsWith('01') ? '229' + n : n) : ''; }
  if (/^https:\/\//i.test(v)) return v;
  return R[k][1] + encodeURIComponent(v.replace(/^@/, ''));
};
const boutons = (parent, d) => {
  const z = el('div', parent, '', 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px');
  for (const k in R) {
    const u = adresse(k, d && d[k]);
    if (u) { const a = el('a', z, R[k][0], 'padding:9px 13px;border:1px solid #cbd5e1;border-radius:999px;background:#fff;color:#0f172a;text-decoration:none;font-weight:600'); a.href = u; }
  }
};
const formulaire = (parent, titre, d, enregistrer) => {
  const f = el('div', parent, '', 'margin:16px 0;padding:14px;border:1px solid #cbd5e1;border-radius:12px;background:#fff;color:#0f172a');
  el('h3', f, titre);
  const champs = {};
  for (const k in R) {
    champs[k] = el('input', f, '', 'display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:9px');
    champs[k].placeholder = R[k][0] + (k === 'telephone' ? ' : numéro' : ' : nom du compte ou lien');
    champs[k].value = (d && d[k]) || '';
  }
  el('button', f, 'Enregistrer mes contacts', 'padding:10px 16px;background:#15803d;color:#fff;border:none;border-radius:8px').onclick = async () => {
    const v = {};
    for (const k in R) v[k] = champs[k].value.trim();
    const { error } = await enregistrer(v);
    alert(error ? 'Erreur : ' + error.message : '✅ Contacts enregistrés');
  };
};
const quand = (id, pret, faire) => {
  const z = $(id); if (!z) return;
  let fait = false;
  const essai = () => { if (!fait && pret()) { fait = true; faire(); } };
  new MutationObserver(essai).observe(z, { childList: true, attributes: true });
  essai();
};

if (page === 'boutique') quand('boutique-contenu', () => boutique, () => boutons($('boutique-contenu'), boutique));
if (page === 'tableau') quand('produits-liste', () => boutique, () => {
  const z = el('div');
  $('produits-liste').parentNode.appendChild(z);
  formulaire(z, 'Mes réseaux et téléphone (visibles par les clients)', boutique, v => window.sb.from('boutiques').update(v).eq('id', boutique.id));
});
if (page === 'index' || page === 'boutiques' || page === 'admin') {
  const { data } = await window.sb.from('contacts_site').select('*').eq('id', 1).maybeSingle();
  if (page !== 'admin') { const w = el('a', document.body, '💬 Nous écrire sur WhatsApp', 'display:block;margin:12px;padding:12px;background:#25d366;color:#fff;text-align:center;border-radius:999px;font-weight:700;text-decoration:none'); w.href = 'https://wa.me/2290160315458'; return boutons(document.body, data); }
  const { data: admin } = await window.sb.rpc('is_admin');
  if (admin) {
    const zone = document.getElementById('admin-contacts-zone') || document.body;
    formulaire(zone, '📇 Contacts de Linksh@p (visibles sur le site)', data, v => window.sb.from('contacts_site').upsert({ id: 1, ...v }));
  }
}
})();
