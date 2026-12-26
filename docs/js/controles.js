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
    b.onclick = () => {
      const voile = document.createElement('div');
      voile.style.cssText = 'position:fixed; inset:0; z-index:500; background:rgba(15,23,42,.6); overflow:auto; padding:20px;';
      const champ = 'width:100%; padding:11px; margin-bottom:8px; border:1px solid #cbd5e1; border-radius:8px; font-size:15px;';
      voile.innerHTML = `<div style="max-width:420px; margin:40px auto; background:#fff; border-radius:14px; padding:18px;">
        <strong>🚩 Signaler cette boutique</strong>
        <p style="font-size:13px; color:#475569; margin:8px 0;">Tous les champs sont obligatoires. Seul l’administrateur les voit. Il peut te contacter pour vérifier.</p>
        <input id="s-prenom" placeholder="Ton vrai prénom" style="${champ}">
        <input id="s-nom" placeholder="Ton vrai nom" style="${champ}">
        <input id="s-numero" type="tel" placeholder="Ton numéro WhatsApp (01XXXXXXXX)" style="${champ}">
        <textarea id="s-motif" rows="4" maxlength="500" placeholder="Explique pourquoi tu signales (20 caractères minimum)" style="${champ}"></textarea>
        <button type="button" id="s-envoyer" class="btn btn-principal" style="width:100%;">Envoyer le signalement</button>
        <button type="button" id="s-annuler" class="btn btn-secondaire" style="width:100%; margin-top:8px;">Annuler</button>
      </div>`;
      document.body.appendChild(voile);
      const lire = k => voile.querySelector('#s-' + k).value.trim();
      voile.querySelector('#s-annuler').onclick = () => voile.remove();
      voile.querySelector('#s-envoyer').onclick = async () => {
        const fiche = { boutique_id: data.id, prenom: lire('prenom'), nom: lire('nom'), numero: lire('numero').replace(/\D/g, ''), motif: lire('motif') };
        if (fiche.prenom.length < 2 || fiche.nom.length < 2) return alert('Écris ton prénom et ton nom.');
        if (!/^01\d{8}$/.test(fiche.numero)) return alert('Numéro WhatsApp invalide (10 chiffres commençant par 01).');
        if (fiche.motif.length < 20) return alert('Explique le problème en 20 caractères minimum.');
        const bouton = voile.querySelector('#s-envoyer');
        bouton.disabled = true;
        const { error } = await window.sb.from('signalements').insert(fiche);
        if (error) { bouton.disabled = false; return alert('Envoi impossible pour le moment.'); }
        voile.remove();
        alert('Merci, le signalement est envoyé.');
      };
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
