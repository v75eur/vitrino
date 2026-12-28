// ============ SONDAGES (affichage public) ============
(function() {
  if (!window.sb) return;
  const page = location.pathname.split('/').pop().replace('.html', '') || 'index';
  const deviceId = (() => {
    let id = localStorage.getItem('linkshp_device');
    if (!id) { id = 'anon:' + Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('linkshp_device', id); }
    return id;
  })();

  async function charger() {
    let cible = null, boutiqueId = null;
    if (page === 'index') cible = 'visiteurs';
    else if (page === 'tableau') cible = 'vendeurs';
    else if (page === 'boutique') {
      cible = 'boutique';
      const slug = new URLSearchParams(location.search).get('b');
      if (slug) {
        const { data: b } = await window.sb.from('boutiques').select('id').eq('slug', slug).maybeSingle();
        boutiqueId = b?.id;
      }
    }
    if (!cible) return;

    const { data: list } = await window.sb.from('sondages').select('*')
      .eq('cible', cible).eq('actif', true)
      .order('cree_le', { ascending: false });
    if (!list || !list.length) return;
    const sondage = boutiqueId ? list.find(s => s.boutique_id === boutiqueId) : list[0];
    if (!sondage) return;

    // Vérifier si déjà voté
    let votantId = deviceId, votantNom = null;
    if (cible === 'vendeurs') {
      const { data: { session } } = await window.sb.auth.getSession();
      if (!session) return;
      votantId = session.user.id;
      const { data: v } = await window.sb.from('vendeurs').select('nom,prenom').eq('id', votantId).maybeSingle();
      votantNom = v ? ((v.prenom || '') + ' ' + (v.nom || '')).trim() : null;
    }
    const { data: dejaVote } = await window.sb.from('sondage_votes').select('choix_id')
      .eq('sondage_id', sondage.id).eq('votant_id', votantId).maybeSingle();

    const { data: choix } = await window.sb.from('sondage_choix').select('*')
      .eq('sondage_id', sondage.id).order('ordre');
    if (!choix || !choix.length) return;

    afficher(sondage, choix, votantId, votantNom, dejaVote);
  }

  async function afficher(sondage, choix, votantId, votantNom, dejaVote) {
    const zone = document.getElementById('sondage-zone') || (() => {
      const z = document.createElement('div');
      z.id = 'sondage-zone';
      document.body.prepend(z);
      return z;
    })();

    const style = document.createElement('style');
    style.textContent = `
      #sondage-zone { position:fixed; bottom:16px; left:16px; right:16px; z-index:250; max-width:460px; margin:0 auto; }
      .sondage-card {
        background:#fff; border:3px solid #15803d; border-radius:18px; padding:16px;
        box-shadow:0 12px 40px rgba(21,128,61,0.35);
        animation: sondage-pulse 1.8s ease-in-out infinite;
      }
      @keyframes sondage-pulse {
        0%,100% { box-shadow:0 12px 40px rgba(21,128,61,0.35); transform:scale(1); }
        50% { box-shadow:0 16px 50px rgba(21,128,61,0.55); transform:scale(1.02); }
      }
      .sondage-card h3 { font-size:15px; font-weight:800; color:#15803d; margin-bottom:10px; }
      .sondage-choix { display:block; padding:10px 12px; margin:6px 0; border:2px solid #e2e8f0; border-radius:10px; cursor:pointer; font-weight:600; font-size:14px; transition:all 0.2s; }
      .sondage-choix:hover { border-color:#15803d; background:#f0fdf4; }
      .sondage-choix input { margin-right:8px; }
      .sondage-btn { width:100%; padding:12px; background:#15803d; color:white; border:none; border-radius:10px; font-weight:800; cursor:pointer; margin-top:8px; font-size:14px; }
      .sondage-resultat { display:flex; align-items:center; gap:8px; margin:6px 0; font-size:13px; }
      .sondage-bar { flex:1; height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden; }
      .sondage-bar > div { height:100%; background:#15803d; border-radius:4px; transition:width 0.5s ease; }
      .sondage-fermer { position:absolute; top:8px; right:10px; background:transparent; border:none; font-size:16px; cursor:pointer; color:#94a3b8; }
    `;
    document.head.appendChild(style);

    const card = document.createElement('div');
    card.className = 'sondage-card';
    card.style.position = 'relative';

    if (dejaVote) {
      const { data: res } = await window.sb.rpc('resultats_sondage', { s: sondage.id });
      const total = (res || []).reduce((t, r) => t + Number(r.nb), 0);
      card.innerHTML = `
        <button class="sondage-fermer" onclick="this.parentElement.parentElement.remove()">✕</button>
        <h3>📊 ${sondage.question}</h3>
        ${(res || []).map(r => {
          const pct = total ? Math.round((Number(r.nb) / total) * 100) : 0;
          return `<div class="sondage-resultat">
            <span style="min-width:90px; font-weight:700;">${r.texte}</span>
            <div class="sondage-bar"><div style="width:${pct}%"></div></div>
            <span style="min-width:36px; text-align:right; font-weight:800; color:#15803d;">${pct}%</span>
          </div>`;
        }).join('')}
        <div style="font-size:11px; color:#94a3b8; margin-top:8px; text-align:center;">${total} vote${total > 1 ? 's' : ''}</div>
      `;
    } else {
      card.innerHTML = `
        <button class="sondage-fermer" onclick="this.parentElement.parentElement.remove()">✕</button>
        <h3>📢 ${sondage.question}</h3>
        ${choix.map(c => `
          <label class="sondage-choix">
            <input type="radio" name="sondage-${sondage.id}" value="${c.id}"> ${c.texte}
          </label>
        `).join('')}
        <button class="sondage-btn" data-sondage="${sondage.id}">Voter</button>
      `;
      card.querySelector('.sondage-btn').onclick = async () => {
        const sel = card.querySelector('input[type=radio]:checked');
        if (!sel) return alert('Choisis une option.');
        const { error } = await window.sb.from('sondage_votes').insert({
          sondage_id: sondage.id,
          choix_id: parseInt(sel.value),
          votant_id: votantId,
          votant_nom: votantNom
        });
        if (error) return alert('Erreur : ' + error.message);
        card.remove();
        afficher(sondage, choix, votantId, votantNom, { choix_id: parseInt(sel.value) });
      };
    }
    zone.appendChild(card);
  }

  charger();
})();
