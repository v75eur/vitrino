// Arrêt temporaire du site, décidé depuis l'admin
(async function() {
  if (!window.sb) return;
  const { data } = await window.sb.from('config').select('valeur').eq('cle', 'site').maybeSingle();
  let r = {};
  try { r = JSON.parse(data.valeur); } catch (e) {}
  if (!r.arret) return;
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed; inset:0; z-index:9999; background:#fff; display:flex; align-items:center; justify-content:center; text-align:center; padding:24px; font-size:20px; font-weight:700; color:#0f172a;';
  voile.textContent = r.message || 'Linksh@p est en pause. Revenez bientôt.';
  document.body.appendChild(voile);
})();

// Bouton « Signaler » sur les boutiques et annonce de l'admin aux vendeurs
(async function() {
  if (!window.sb) return;
  if (location.pathname.endsWith('/boutique.html')) {
    const slug = new URLSearchParams(location.search).get('b');
    const { data } = await window.sb.from('boutiques').select('id').eq('slug', slug).maybeSingle();
    if (!data) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = '🚩 Signaler cette boutique';
    b.style.cssText = 'display:block; margin:16px auto 90px; background:none; border:none; color:#b91c1c; font-size:13px; text-decoration:underline; cursor:pointer;';
    b.onclick = async () => {
      const motif = (prompt('Quel est le problème ? (5 à 500 caractères)') || '').trim();
      if (!motif) return;
      if (motif.length < 5 || motif.length > 500) return alert('Écris entre 5 et 500 caractères.');
      const { error } = await window.sb.from('signalements').insert({ boutique_id: data.id, motif });
      alert(error ? 'Envoi impossible pour le moment.' : 'Merci, le signalement est envoyé.');
    };
    document.body.appendChild(b);
  }
  if (location.pathname.endsWith('/tableau.html')) {
    const { data } = await window.sb.from('config').select('valeur').eq('cle', 'annonce').maybeSingle();
    if (!data || !data.valeur) return;
    const a = document.createElement('div');
    a.textContent = '📣 ' + data.valeur;
    a.style.cssText = 'margin:80px 16px -60px; padding:12px; border-radius:10px; background:#fef9c3; color:#713f12; font-weight:700;';
    document.querySelector('header').after(a);
  }
})();
