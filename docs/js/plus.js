(() => {
const page = location.pathname.split('/').pop().replace('.html', '');
const $ = id => document.getElementById(id);
const bouton = (parent, texte, action) => {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = texte;
  b.style.cssText = 'margin:3px;padding:7px 10px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-weight:600;cursor:pointer';
  b.onclick = action; parent.appendChild(b); return b;
};
const ecrire = async (table, valeurs, id) => {
  const { error } = await window.sb.from(table).update(valeurs).eq('id', id);
  if (error) alert('Erreur : ' + error.message);
  return !error;
};
const surveiller = (id, fn) => {
  const z = $(id); if (!z) return;
  new MutationObserver(fn).observe(z, id === 'boutique-contenu' ? { attributes: true } : { childList: true, subtree: true });
  fn();
};
const enAvant = b => b.en_avant_jusqua && new Date(b.en_avant_jusqua) > new Date();

if (page === 'tableau') {
  surveiller('produits-liste', () => {
    $('produits-liste').querySelectorAll('.produit-mini').forEach((carte, i) => {
      const p = produits[i], zone = carte.querySelector('.actions');
      if (carte.dataset.plus || !p || !zone) return;
      carte.dataset.plus = 1;
      const epuise = p.etiquette === 'Épuisé';
      bouton(zone, epuise ? '✅ Disponible' : '⛔ Épuisé', async () => {
        if (await ecrire('produits', { etiquette: epuise ? '' : 'Épuisé' }, p.id)) chargerProduits();
      });
      bouton(zone, p.ancien_prix ? 'Fin promo' : '🏷️ Promo', async () => {
        let v;
        if (p.ancien_prix) v = { prix: p.ancien_prix, ancien_prix: null, etiquette: '' };
        else {
          const n = parseInt(prompt('Nouveau prix promo (moins de ' + p.prix + ' F) :'));
          if (!(n > 0 && n < p.prix)) return;
          v = { prix: n, ancien_prix: p.prix, etiquette: 'Promo' };
        }
        if (await ecrire('produits', v, p.id)) chargerProduits();
      });
    });
  });
  const outils = document.createElement('div');
  $('produits-liste').before(outils);
  bouton(outils, '🔳 QR code de ma boutique', () => {
    const dessiner = () => {
      const q = qrcode(0, 'M');
      q.addData(new URL('boutique.html?b=' + boutique.slug, location.href).href); q.make();
      const a = document.createElement('a');
      a.href = q.createDataURL(10, 40); a.download = 'qr-boutique.gif'; a.click();
    };
    if (window.qrcode) return dessiner();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
    s.onload = dessiner; s.onerror = () => alert('Connexion faible, réessaie.');
    document.head.appendChild(s);
  });
  bouton(outils, '🔥 Produits les plus demandés', async () => {
    const { data, error } = await window.sb.rpc('top_produits');
    alert(error ? 'Erreur : ' + error.message : data.map(l => l.nom + ' : ' + l.clics + ' clic(s)').join('\n') || 'Pas encore de clics.');
  });
}

if (page === 'boutique') {
  surveiller('grille-produits', () => {
    $('grille-produits').querySelectorAll('.produit-card:not([data-plus])').forEach(carte => {
      carte.dataset.plus = 1;
      const id = carte.querySelector('[onclick^="commander"]')?.getAttribute('onclick').split("'")[1];
      const p = produits.find(x => String(x.id) === id);
      if (!p || !p.ancien_prix) return;
      const s = document.createElement('s');
      s.textContent = p.ancien_prix + ' F ';
      s.style.cssText = 'color:#94a3b8;font-size:13px;margin-right:6px';
      carte.querySelector('.produit-prix').prepend(s);
    });
  });
  surveiller('boutique-contenu', () => {
    if (boutique && boutique.verifie && !$('badge-verifie')) {
      const s = document.createElement('span');
      s.id = 'badge-verifie'; s.textContent = ' ✔ Vérifié';
      s.style.cssText = 'color:#15803d;font-size:14px';
      $('nom-boutique').after(s);
    }
  });
}

if (page === 'boutiques') {
  surveiller('liste', () => {
    [...$('liste').querySelectorAll('a.produit-card:not([data-plus])')].reverse().forEach(c => {
      c.dataset.plus = 1;
      const slug = new URL(c.href).searchParams.get('b');
      const b = toutes.find(x => x.slug === slug);
      if (!b) return;
      const titre = c.querySelector('.produit-titre');
      if (b.verifie) titre.append(' ✔');
      if (enAvant(b)) { titre.prepend('⭐ '); c.style.border = '2px solid #f59e0b'; $('liste').prepend(c); }
    });
  });
}

if (page === 'admin') {
  let liste = null;
  const charger = async () => (await window.sb.from('boutiques').select('id,vendeur_id,verifie,en_avant_jusqua')).data || [];
  surveiller('vendeurs-liste', () => {
    $('vendeurs-liste').querySelectorAll('.vendeur-actions:not([data-plus])').forEach(async zone => {
      zone.dataset.plus = 1;
      const id = zone.querySelector('.btn-approuver')?.getAttribute('onclick').split("'")[1];
      liste = liste || charger();
      const b = (await liste).find(x => x.vendeur_id === id);
      if (!b) return;
      const maj = async v => { if (await ecrire('boutiques', v, b.id)) { liste = null; alert('Enregistré'); chargerTout(); } };
      bouton(zone, b.verifie ? 'Retirer ✔ Vérifié' : '✔ Vérifier', () => maj({ verifie: !b.verifie }));
      bouton(zone, enAvant(b) ? '⭐ Retirer (fin ' + new Date(b.en_avant_jusqua).toLocaleDateString('fr') + ')' : '⭐ Mettre en avant', () => {
        if (enAvant(b)) return maj({ en_avant_jusqua: null });
        const j = parseInt(prompt('Mettre en avant pendant combien de jours ?', '7'));
        if (j > 0) maj({ en_avant_jusqua: new Date(Date.now() + j * 864e5).toISOString() });
      });
    });
  });
}
})();
