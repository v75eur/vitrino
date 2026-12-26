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

  zone.addEventListener('toggle', async () => {
    if (!zone.open) return;
    const [i, s] = await Promise.all([lire('inscription'), lire('site')]);
    $('ouverte').checked = i.ouverte !== false;
    $('msg-ins').value = i.message || '';
    Object.entries(i.champs || {}).forEach(([k, v]) => { if ($(k)) $(k).value = v; });
    $('arret').checked = !!s.arret;
    $('msg-site').value = s.message || '';
    bannis();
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
