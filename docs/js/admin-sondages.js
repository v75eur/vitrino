// ============ SONDAGES — ADMIN ============
(async function() {
  if (!window.sb) return;
  const page = location.pathname.split('/').pop().replace('.html', '');
  if (page !== 'admin') return;
  const { data: ok } = await window.sb.rpc('is_admin');
  if (!ok) return;

  const zone = document.getElementById('admin-sondages-zone') || document.body;
  const el = (t, p, txt, css) => { const e = document.createElement(t); if (txt) e.textContent = txt; if (css) e.style.cssText = css; if (p) p.appendChild(e); return e; };

  const box = el('div', zone, '', 'padding:18px; border:2px solid #15803d; border-radius:14px; background:#fff; color:#0f172a; margin-bottom:20px;');
  el('h2', box, '📊 Sondages', 'font-size:20px; font-weight:800; margin-bottom:12px; color:#15803d;');
  el('p', box, 'Créer, voir les résultats et les votants', 'font-size:12px; color:#64748b; margin-bottom:14px;');

  // --- Formulaire de création ---
  const form = el('div', box, '', 'padding:14px; border:1px solid #e2e8f0; border-radius:12px; margin-bottom:16px;');
  el('h3', form, '➕ Nouveau sondage', 'font-size:15px; font-weight:800; margin-bottom:10px;');

  const inp = (ph, type='text') => {
    const i = el('input', form, '', 'display:block; width:100%; box-sizing:border-box; margin:6px 0; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;');
    i.placeholder = ph; i.type = type; return i;
  };
  const question = inp('Question (ex: Quelle nouvelle fonctionnalité ?)');

  const cible = el('select', form, '', 'display:block; width:100%; box-sizing:border-box; margin:6px 0; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;');
  [['visiteurs','Visiteurs (accueil)'],['vendeurs','Vendeurs (tableau)'],['boutique','Clients d\'une boutique']].forEach(([v,l]) => {
    const o = el('option', cible, l); o.value = v;
  });

  const boutiqueSel = el('select', form, '', 'display:none; width:100%; box-sizing:border-box; margin:6px 0; padding:10px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;');
  const { data: boutiques } = await window.sb.from('boutiques').select('id, nom').order('nom');
  el('option', boutiqueSel, '— Choisir une boutique —').value = '';
  (boutiques || []).forEach(b => { const o = el('option', boutiqueSel, b.nom); o.value = b.id; });

  cible.onchange = () => { boutiqueSel.style.display = cible.value === 'boutique' ? 'block' : 'none'; };

  el('div', form, 'Choix (2 à 5)', 'font-size:13px; font-weight:700; margin-top:10px; margin-bottom:4px;');
  const choixWrap = el('div', form, '', 'display:grid; gap:6px;');
  const choixInputs = [];
  for (let i = 0; i < 3; i++) {
    const ci = el('input', choixWrap, '', 'display:block; width:100%; box-sizing:border-box; padding:9px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;');
    ci.placeholder = 'Choix ' + (i + 1) + (i < 2 ? ' (obligatoire)' : ' (facultatif)');
    choixInputs.push(ci);
  }
  const btnPlus = el('button', form, '+ Ajouter un choix', 'margin-top:6px; padding:8px 12px; background:#fff; border:1px solid #cbd5e1; border-radius:8px; cursor:pointer; font-family:inherit;');
  btnPlus.onclick = () => {
    if (choixInputs.length >= 5) return alert('Maximum 5 choix.');
    const ci = el('input', choixWrap, '', 'display:block; width:100%; box-sizing:border-box; padding:9px; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;');
    ci.placeholder = 'Choix ' + (choixInputs.length + 1);
    choixInputs.push(ci);
  };

  const btnCreer = el('button', form, '📢 Créer le sondage', 'margin-top:10px; padding:12px 18px; background:#15803d; color:#fff; border:none; border-radius:10px; font-weight:800; cursor:pointer; font-family:inherit;');
  btnCreer.onclick = async () => {
    if (!question.value.trim()) return alert('Question obligatoire.');
    const textes = choixInputs.map(i => i.value.trim()).filter(Boolean);
    if (textes.length < 2) return alert('Au moins 2 choix.');
    if (cible.value === 'boutique' && !boutiqueSel.value) return alert('Choisis une boutique.');
    btnCreer.disabled = true;
    const { data: s, error } = await window.sb.from('sondages').insert({
      question: question.value.trim(),
      cible: cible.value,
      boutique_id: cible.value === 'boutique' ? boutiqueSel.value : null,
      actif: true
    }).select().single();
    if (error) { btnCreer.disabled = false; return alert('Erreur : ' + error.message); }
    const choixData = textes.map((t, i) => ({ sondage_id: s.id, texte: t, ordre: i }));
    const { error: e2 } = await window.sb.from('sondage_choix').insert(choixData);
    if (e2) { btnCreer.disabled = false; return alert('Erreur choix : ' + e2.message); }
    question.value = ''; choixInputs.forEach(i => i.value = ''); boutiqueSel.value = '';
    btnCreer.disabled = false;
    chargerListe();
    alert('✅ Sondage créé');
  };

  // --- Liste des sondages + résultats + votants ---
  const liste = el('div', box);
  async function chargerListe() {
    liste.innerHTML = '';
    const { data: sondages } = await window.sb.from('sondages').select('*').order('cree_le', { ascending: false });
    if (!sondages || !sondages.length) { el('p', liste, 'Aucun sondage.', 'color:#94a3b8; font-size:13px;'); return; }
    for (const s of sondages) {
      const { data: res } = await window.sb.rpc('resultats_sondage', { s: s.id });
      const { data: votants } = await window.sb.rpc('votants_sondage', { s: s.id });
      const total = (res || []).reduce((t, r) => t + Number(r.nb), 0);

      const c = el('div', liste, '', 'border:1px solid #e2e8f0; border-radius:12px; padding:12px; margin-bottom:10px; background:#f8fafc;');
      const head = el('div', c, '', 'display:flex; justify-content:space-between; align-items:start; gap:8px; margin-bottom:8px;');
      const infos = el('div', head);
      el('div', infos, s.question, 'font-weight:800; font-size:14px;');
      el('div', infos, `Cible : ${s.cible}${s.boutique_id ? ' · boutique #' + s.boutique_id.slice(0,8) : ''} · ${total} vote${total > 1 ? 's' : ''} · ${s.actif ? '● Active' : '○ Inactive'}`, 'font-size:11px; color:#64748b; margin-top:2px;');
      const actions = el('div', head, '', 'display:flex; gap:4px; flex-shrink:0;');
      const btnToggle = el('button', actions, s.actif ? 'Désactiver' : 'Activer', 'padding:5px 9px; font-size:11px; border:1px solid #cbd5e1; border-radius:6px; background:#fff; cursor:pointer; font-family:inherit;');
      btnToggle.onclick = async () => { await window.sb.from('sondages').update({ actif: !s.actif }).eq('id', s.id); chargerListe(); };
      const btnDel = el('button', actions, '🗑️', 'padding:5px 9px; font-size:11px; border:none; background:#fee2e2; color:#dc2626; border-radius:6px; cursor:pointer; font-family:inherit;');
      btnDel.onclick = async () => { if (!confirm('Supprimer ce sondage et tous ses votes ?')) return; await window.sb.from('sondages').delete().eq('id', s.id); chargerListe(); };

      // Résultats en barres
      (res || []).forEach(r => {
        const pct = total ? Math.round((Number(r.nb) / total) * 100) : 0;
        const row = el('div', c, '', 'display:flex; align-items:center; gap:8px; margin:5px 0; font-size:13px;');
        el('span', row, r.texte, 'min-width:110px; font-weight:700;');
        const bar = el('div', row, '', 'flex:1; height:8px; background:#e2e8f0; border-radius:4px; overflow:hidden;');
        el('div', bar, '', `height:100%; width:${pct}%; background:#15803d; border-radius:4px;`);
        el('span', row, `${r.nb} (${pct}%)`, 'min-width:70px; text-align:right; font-weight:800; color:#15803d;');
      });

      // Votants (admin seulement)
      if (votants && votants.length) {
        const det = el('details', c, '', 'margin-top:8px; font-size:12px;');
        el('summary', det, `👥 Votants (${votants.length})`, 'cursor:pointer; font-weight:700; color:#64748b;');
        const tbl = el('div', det, '', 'margin-top:6px; max-height:180px; overflow:auto;');
        votants.forEach(v => {
          el('div', tbl, `${v.votant_nom || v.votant_id.slice(0,12)} → ${v.texte} · ${new Date(v.cree_le).toLocaleString('fr-FR')}`, 'padding:4px 0; border-bottom:1px solid #f1f5f9;');
        });
      }
    }
  }
  chargerListe();
})();
