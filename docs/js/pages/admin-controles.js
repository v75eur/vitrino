// Centre de contrôle : inscriptions, arrêt du site, numéros bannis
(function() {
  const repere = document.getElementById('form-tv');
  if (!repere || !window.sb) return;
  const champs = { selfie: 'Selfie', cip: 'Photo CIP', impots: "Justificatif d'activité", devanture: 'Photo de devanture', position: 'Position GPS' };
  const zone = document.createElement('details');
  zone.style.cssText = 'border:2px solid #15803d; border-radius:12px; padding:14px; margin-bottom:16px; background:#fff;';
  zone.innerHTML = `<summary style="font-weight:800; cursor:pointer;">🎛️ Centre de contrôle</summary>
    <div style="display:grid; gap:10px; margin-top:12px;">
      <label><input type="checkbox" id="c-ouverte" checked> Inscriptions ouvertes</label>
      <input id="c-msg-ins" placeholder="Message si les inscriptions sont fermées" style="padding:10px;">
      ${Object.entries(champs).map(([k, n]) => `<label>${n} <select id="c-${k}"><option value="requis">Obligatoire</option><option value="facultatif">Facultatif</option><option value="cache">Ne pas demander</option></select></label>`).join('')}
      <label><input type="checkbox" id="c-arret"> Mettre le site en pause</label>
      <input id="c-msg-site" placeholder="Message pendant la pause" style="padding:10px;">
      <button type="button" id="c-enregistrer" class="btn btn-principal">Enregistrer</button>
      <strong>Bannir un numéro</strong>
      <input id="c-numero" type="tel" placeholder="01XXXXXXXX" style="padding:10px;">
      <button type="button" id="c-bannir" class="btn btn-secondaire">Bannir</button>
      <div id="c-bannis"></div>
      <strong>Annonce aux vendeurs</strong>
      <textarea id="c-annonce" rows="2" placeholder="Laisser vide pour aucune annonce" style="padding:10px;"></textarea>
      <button type="button" id="c-publier" class="btn btn-secondaire">Publier l’annonce</button>
      <strong>Signalements</strong>
      <div id="c-signalements"></div>
      <strong>Produits</strong>
      <input id="c-recherche" placeholder="Chercher un produit ou une boutique" style="padding:10px;">
      <div id="c-produits" style="max-height:320px; overflow:auto;"></div>
    </div>`;
  repere.parentNode.insertBefore(zone, repere.parentNode.firstChild);
  const $ = id => document.getElementById('c-' + id);
  $('impots').value = 'facultatif';

  const lire = async cle => {
    const { data } = await window.sb.from('config').select('valeur').eq('cle', cle).maybeSingle();
    try { return JSON.parse(data.valeur); } catch (e) { return {}; }
  };

  async function bannis() {
    const { data, error } = await window.sb.from('numeros_bannis').select('numero');
    const el = $('bannis');
    el.textContent = error ? 'Lancez d’abord le SQL des contrôles.' : (data.length ? '' : 'Aucun numéro banni.');
    (data || []).forEach(x => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = x.numero + ' · débannir';
      b.style.cssText = 'margin:4px; padding:6px 10px;';
      b.onclick = async () => {
        if (!confirm('Débannir ' + x.numero + ' ? Réactivez ensuite le vendeur dans la liste.')) return;
        await window.sb.from('numeros_bannis').delete().eq('numero', x.numero);
        bannis();
      };
      el.appendChild(b);
    });
  }

  const ligne = (parent, texte, libelle, action) => {
    const d = document.createElement('div');
    d.style.cssText = 'display:flex; gap:8px; align-items:center; justify-content:space-between; padding:8px 0; border-bottom:1px solid #e2e8f0; font-size:13px;';
    const t = document.createElement('span');
    t.textContent = texte;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = libelle;
    b.onclick = action;
    d.append(t, b);
    parent.appendChild(d);
  };

  async function signalements() {
    const { data, error } = await window.sb.from('signalements').select('id, motif, prenom, nom, numero, boutiques(nom)').eq('traite', false).order('cree_le', { ascending: false });
    const el = $('signalements');
    el.textContent = error ? 'Erreur : ' + error.message : (data.length ? '' : 'Aucun signalement.');
    (data || []).forEach(x => ligne(el, (x.boutiques ? x.boutiques.nom : '?') + ' : ' + x.motif + ' — signalé par ' + x.prenom + ' ' + x.nom + ' (' + x.numero + ')', 'Traité', async () => {
      await window.sb.from('signalements').update({ traite: true }).eq('id', x.id);
      signalements();
    }));
  }

  let produits = [];
  function afficherProduits() {
    const q = $('recherche').value.toLowerCase();
    const el = $('produits');
    el.textContent = '';
    produits.filter(p => (p.nom + ' ' + (p.boutiques ? p.boutiques.nom : '')).toLowerCase().includes(q)).forEach(p => {
      const texte = p.nom + ' · ' + (p.boutiques ? p.boutiques.nom : '?') + ' · ' + p.prix + ' F' + (p.suspendu ? ' (masqué)' : '');
      ligne(el, texte, p.suspendu ? 'Réafficher' : 'Masquer', async () => {
        const { error } = await window.sb.from('produits').update({ suspendu: !p.suspendu }).eq('id', p.id);
        if (error) return alert('Erreur : ' + error.message);
        p.suspendu = !p.suspendu;
        afficherProduits();
      });
    });
  }
  $('recherche').oninput = afficherProduits;

  async function chargerProduits() {
    const { data } = await window.sb.from('produits').select('id, nom, prix, suspendu, boutiques(nom)').order('cree_le', { ascending: false }).limit(500);
    produits = data || [];
    afficherProduits();
  }

  $('publier').onclick = async () => {
    const { error } = await window.sb.from('config').upsert({ cle: 'annonce', valeur: $('annonce').value.trim() });
    alert(error ? 'Erreur : ' + error.message : 'Annonce enregistrée.');
  };

  zone.addEventListener('toggle', async () => {
    if (!zone.open) return;
    const [i, s] = await Promise.all([lire('inscription'), lire('site')]);
    $('ouverte').checked = i.ouverte !== false;
    $('msg-ins').value = i.message || '';
    Object.entries(i.champs || {}).forEach(([k, v]) => { if ($(k)) $(k).value = v; });
    $('arret').checked = !!s.arret;
    $('msg-site').value = s.message || '';
    bannis();
    signalements();
    chargerProduits();
    const { data } = await window.sb.from('config').select('valeur').eq('cle', 'annonce').maybeSingle();
    $('annonce').value = data ? data.valeur : '';
  });

  $('enregistrer').onclick = async () => {
    const choix = {};
    Object.keys(champs).forEach(k => { choix[k] = $(k).value; });
    const { error } = await window.sb.from('config').upsert([
      { cle: 'inscription', valeur: JSON.stringify({ ouverte: $('ouverte').checked, message: $('msg-ins').value, champs: choix }) },
      { cle: 'site', valeur: JSON.stringify({ arret: $('arret').checked, message: $('msg-site').value }) }
    ]);
    alert(error ? 'Erreur : ' + error.message : 'Réglages enregistrés.');
  };

  $('bannir').onclick = async () => {
    const numero = $('numero').value.replace(/\D/g, '');
    if (numero.length !== 10) return alert('Numéro à 10 chiffres requis.');
    if (!confirm('Bannir ' + numero + ' et masquer sa boutique ?')) return;
    const { error } = await window.sb.from('numeros_bannis').upsert({ numero });
    if (error) return alert('Erreur : ' + error.message);
    const { data } = await window.sb.from('vendeurs').update({ bloque: true, statut: 'bloque' }).eq('numero', numero).select('id');
    for (const v of data || []) await window.sb.from('boutiques').update({ valide: false, bloque: true }).eq('vendeur_id', v.id);
    $('numero').value = '';
    bannis();
  };
})();
