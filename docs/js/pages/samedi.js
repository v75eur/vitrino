// Nouveautés (7 derniers jours) et promos des boutiques validées
(async function() {
  const liste = document.getElementById('liste');
  const [b, p] = await Promise.all([
    window.sb.from('boutiques').select('id, nom, slug, bloque').eq('valide', true),
    window.sb.from('produits').select('*').eq('suspendu', false).order('cree_le', { ascending: false }).limit(200)
  ]);
  if (b.error || p.error) { liste.textContent = 'Erreur de chargement.'; return; }
  const boutiques = new Map(b.data.filter(x => !x.bloque).map(x => [x.id, x]));
  const semaine = Date.now() - 7 * 864e5;
  const choix = p.data.filter(x => boutiques.has(x.boutique_id) && x.etiquette !== 'Épuisé' && (x.etiquette === 'Promo' || new Date(x.cree_le) > semaine));
  liste.textContent = choix.length ? '' : 'Aucune nouveauté cette semaine.';
  const ajouter = (parent, balise, classe, texte) => {
    const e = document.createElement(balise);
    e.className = classe;
    if (texte) e.textContent = texte;
    parent.appendChild(e);
    return e;
  };
  choix.forEach(x => {
    const bq = boutiques.get(x.boutique_id);
    const carte = ajouter(liste, 'a', 'produit-card');
    carte.href = 'boutique.html?b=' + encodeURIComponent(bq.slug);
    carte.style.cssText = 'text-decoration:none; color:inherit;';
    const cadre = ajouter(carte, 'div', 'produit-img-wrapper');
    if (x.photo_url) { const i = ajouter(cadre, 'img', ''); i.src = x.photo_url; i.alt = x.nom; i.loading = 'lazy'; }
    const c = ajouter(carte, 'div', 'produit-contenu');
    ajouter(c, 'h3', 'produit-titre', x.nom);
    ajouter(c, 'p', 'produit-desc', bq.nom);
    ajouter(c, 'div', 'produit-prix', x.prix + ' F');
  });
})();
