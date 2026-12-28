    let tousVendeurs = [], filtreActif = 'tous', rechercheActive = '';

    async function deverrouiller() {
      const erreurEl = document.getElementById('erreur-lock');
      erreurEl.style.display = 'none';
      const email = document.getElementById('admin-email').value.trim();
      const password = document.getElementById('admin-mdp').value;
      const { error } = await window.sb.auth.signInWithPassword({ email, password });
      const { data: ok } = error ? { data: false } : await window.sb.rpc('is_admin');
      if (!ok) {
        erreurEl.textContent = "Accès refusé.";
        erreurEl.style.display = 'block';
        return;
      }
      document.getElementById('lock-screen').style.display = 'none';
      document.getElementById('admin-content').classList.add('visible');
      chargerTout();
    }
    window.deverrouiller = deverrouiller;

    // Lock renforcé : si la session expire ou est révoquée, retour à l'écran de lock
    window.sb.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        document.getElementById('admin-content').classList.remove('visible');
        document.getElementById('lock-screen').style.display = '';
      }
    });

    async function chargerTout() {
      await chargerVendeurs();
      await chargerConfig();
      await chargerPubs();
      await chargerJournal();
      chargerNotifications();
    }

    async function chargerVendeurs() {
      const { data, error } = await window.sb.from('vendeurs').select('*').order('cree_le', { ascending: false });
      if (error) { document.getElementById('vendeurs-liste').innerHTML = '<p style="color:#dc2626;">Erreur : ' + error.message + '</p>'; return; }
      tousVendeurs = data || [];
      await Promise.all(tousVendeurs.map(async v => {
        for (const [champ, bucket] of [['selfie_url','selfies'], ['cni_url','cip'], ['impots_url','cip']]) {
          const chemin = (v[champ] || '').split('/object/public/' + bucket + '/')[1];
          if (!chemin) continue;
          const { data: s } = await window.sb.storage.from(bucket).createSignedUrl(decodeURIComponent(chemin), 3600);
          if (s) v[champ] = s.signedUrl;
        }
      }));
      document.getElementById('stat-total').textContent = tousVendeurs.length;
      document.getElementById('stat-attente').textContent = tousVendeurs.filter(v => v.statut === 'en_attente').length;
      document.getElementById('stat-approuve').textContent = tousVendeurs.filter(v => v.statut === 'approuve').length;
      document.getElementById('stat-refuse').textContent = tousVendeurs.filter(v => v.statut === 'refuse').length;
      document.getElementById('stat-suspendu').textContent = tousVendeurs.filter(v => v.statut === 'suspendu').length;
      afficherVendeurs();
    }

    async function chargerConfig() {
      const { data } = await window.sb.from('config').select('valeur').eq('cle', 'max_vendeurs').maybeSingle();
      if (data) document.getElementById('max-vendeurs').value = data.valeur;
      const max = data ? parseInt(data.valeur) : 80;
      document.getElementById('places-info').textContent = `${tousVendeurs.length} inscrits · ${Math.max(0, max - tousVendeurs.length)} places restantes`;
    }

    async function chargerPubs() {
      const el = document.getElementById('pubs-liste');
      const { data } = await window.sb.from('publicites').select('*').order('ordre', { ascending: true });
      if (!data || data.length === 0) { el.textContent = 'Aucune publicité.'; return; }
      el.innerHTML = data.map(p => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:10px; border:1px solid var(--bordure); border-radius:8px; margin-bottom:8px;">
          <div style="flex:1; font-size:13px;">
            ${/\.(mp4|webm)$/i.test(p.image_url || '') ? '🎬 ' : p.image_url ? `<img src="${p.image_url}" style="width:40px; height:40px; object-fit:cover; border-radius:6px; vertical-align:middle; margin-right:8px;">` : ''}
            <strong>${p.titre}</strong> — ${p.texte} ${p.active ? '<span style="color:#15803d;">● Active</span>' : '<span style="color:#dc2626;">● Inactive</span>'}
          </div>
          <div style="display:flex; gap:6px;">
            <button onclick="togglePub('${p.id}', ${!p.active})" style="padding:6px 10px; font-size:12px; border:1px solid var(--bordure); border-radius:6px; background:white; cursor:pointer;">${p.active ? 'Désactiver' : 'Activer'}</button>
            <button onclick="supprimerPub('${p.id}')" style="padding:6px 10px; font-size:12px; border:none; border-radius:6px; background:#fee2e2; color:#dc2626; cursor:pointer;">Supprimer</button>
          </div>
        </div>
      `).join('');
    }

    async function chargerJournal() {
      const el = document.getElementById('journal-admin');
      const { data } = await window.sb.from('logs_admin').select('*').order('cree_le', { ascending: false }).limit(30);
      if (!data || data.length === 0) { el.textContent = 'Aucune action pour le moment.'; return; }
      el.innerHTML = data.map(l => `<div style="padding:6px 0; border-bottom:1px solid var(--bordure);"><strong>${new Date(l.cree_le).toLocaleString('fr-FR')}</strong> — <span style="color:var(--primaire);">${l.action}</span>${l.cible_nom ? ' → ' + l.cible_nom : ''}</div>`).join('');
    }

    function filtrer(f) {
      filtreActif = f;
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === f));
      afficherVendeurs();
    }
    window.filtrer = filtrer;

    document.getElementById('recherche').addEventListener('input', function() {
      rechercheActive = this.value.toLowerCase().trim();
      afficherVendeurs();
    });

    async function afficherVendeurs() {
      const listeEl = document.getElementById('vendeurs-liste');
      listeEl.innerHTML = '';
      let filtres = tousVendeurs;
      if (filtreActif !== 'tous') filtres = filtres.filter(v => v.statut === filtreActif);
      if (rechercheActive) filtres = filtres.filter(v => (v.nom || '').toLowerCase().includes(rechercheActive) || (v.numero || '').includes(rechercheActive) || (v.email || '').toLowerCase().includes(rechercheActive));
      if (filtres.length === 0) { listeEl.innerHTML = '<p style="text-align:center; color:var(--texte-clair);">Aucun vendeur trouvé.</p>'; return; }

      for (const v of filtres) {
        const { data: boutiques } = await window.sb.from('boutiques').select('*').eq('vendeur_id', v.id);
        const boutique = boutiques && boutiques[0];
        let produits = [];
        if (boutique) { const { data: p } = await window.sb.from('produits').select('*').eq('boutique_id', boutique.id); produits = p || []; }
        let visites = 0, clics = 0;
        if (boutique) {
          const { data: ev } = await window.sb.from('evenements').select('type').eq('boutique_id', boutique.id);
          if (ev) { visites = ev.filter(e => e.type === 'visite').length; clics = ev.filter(e => e.type === 'clic').length; }
        }

        const { data: positions } = await window.sb.from('positions_vendeurs').select('*').eq('vendeur_id', v.id).order('cree_le', { ascending: false }).limit(1);
        const dernierePosition = positions && positions[0];

        const card = document.createElement('div');
        card.className = 'vendeur-card';
        card.innerHTML = `
          <h3>${v.nom} <span class="badge badge-${v.statut}">${v.statut}</span></h3>
          <div style="color:var(--texte-clair); font-size:13px; margin-bottom:12px;">${v.numero} · ${v.email || (v.email_auth ? 'Non renseigné' : 'Non renseigné')}</div>

          <div class="section-detail">
            <h4>👤 Informations</h4>
            <div class="grille-infos">
              <div class="info-item"><b>Prénom</b>${v.prenom || (v.nom ? v.nom.split(' ')[0] : '-')}</div>
              <div class="info-item"><b>Nom</b>${v.nom || '-'}</div>
              <div class="info-item"><b>Numéro</b>${v.numero}</div>
              <div class="info-item"><b>Email</b>${v.email || (v.email_auth ? 'Non renseigné' : 'Non renseigné')}</div>
              <div class="info-item" style="background:#fef3c7; padding:6px 8px; border-radius:6px;"><b>📅 Inscription</b>${new Date(v.cree_le).toLocaleString('fr-FR')}</div>
              <div class="info-item"><b>Statut</b>${v.statut}</div>
              <div class="info-item"><b>Quota produits</b>${v.limite_produits || 'Non défini'}</div>
            </div>
          </div>

          <div class="section-detail">
            <h4>📸 Photos (cliquer pour agrandir)</h4>
            <div class="photos-grille">
              ${v.selfie_url ? `<div class="photo-item" onclick="ouvrirPhoto('${v.selfie_url}')"><img src="${v.selfie_url}"><span>Selfie</span></div>` : '<div class="photo-item"><span>❌ Pas de selfie</span></div>'}
              ${v.cni_url ? (
              /\.(pdf|docx?|txt)(\?|$)/i.test(v.cni_url) ?
                `<div class="photo-item"><a href="${v.cni_url}" target="_blank" style="display:block; padding:20px; background:#f8fafc; border:2px dashed #cbd5e1; border-radius:10px; text-decoration:none; color:#0369a1; font-weight:700; font-size:13px;">📄 Ouvrir le document<br><span style="font-size:11px; font-weight:400;">(PDF/DOCX)</span></a><span>CIP</span></div>` :
                `<div class="photo-item" onclick="ouvrirPhoto('${v.cni_url}')"><img src="${v.cni_url}"><span>CIP</span></div>`
            ) : '<div class="photo-item"><span>❌ Pas de CIP</span></div>'}
              ${v.impots_url ? `<div class="photo-item"><a href="${v.impots_url}" target="_blank">📄 Ouvrir</a><span>Justificatif</span></div>` : ''}
              ${boutique && boutique.photo_url ? `<div class="photo-item" onclick="ouvrirPhoto('${boutique.photo_url}')"><img src="${boutique.photo_url}"><span>Devanture</span></div>` : '<div class="photo-item"><span>❌ Pas de devanture</span></div>'}
            </div>
          </div>

          ${boutique ? `
          <div class="section-detail">
            <h4>🏪 Boutique</h4>
            <div class="grille-infos">
              <div class="info-item"><b>Nom</b>${boutique.nom}</div>
              <div class="info-item"><b>Slug</b>${boutique.slug}</div>
              <div class="info-item"><b>Catégorie</b>${boutique.categorie || '—'}</div>
              <div class="info-item"><b>WhatsApp</b>${boutique.whatsapp || '—'}</div>
              <div class="info-item"><b>Validée</b>${boutique.valide ? '✅' : '❌'}</div>
              <div class="info-item"><b>👁️ Visites</b>${visites}</div>
              <div class="info-item"><b>👆 Contacts</b>${clics}</div>
            </div>
            ${(boutique.facebook || boutique.tiktok || boutique.instagram || boutique.telegram) ? `
            <div style="margin-top:10px; padding:10px; background:#f8fafc; border-radius:10px; border:1px solid var(--bordure);">
              <b style="font-size:11px; text-transform:uppercase; color:var(--texte-clair); letter-spacing:0.04em;">📱 Réseaux sociaux</b>
              <div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:6px;">
                ${boutique.facebook ? `<a href="${boutique.facebook}" target="_blank" rel="noopener" style="padding:5px 10px; background:#1877F2; color:white; border-radius:999px; font-size:12px; font-weight:700; text-decoration:none;">📘 Facebook</a>` : ''}
                ${boutique.tiktok ? `<a href="${boutique.tiktok.startsWith('http') ? boutique.tiktok : 'https://tiktok.com/@' + boutique.tiktok.replace(/^@/, '')}" target="_blank" rel="noopener" style="padding:5px 10px; background:#000; color:white; border-radius:999px; font-size:12px; font-weight:700; text-decoration:none;">🎵 TikTok</a>` : ''}
                ${boutique.instagram ? `<a href="${boutique.instagram.startsWith('http') ? boutique.instagram : 'https://instagram.com/' + boutique.instagram.replace(/^@/, '')}" target="_blank" rel="noopener" style="padding:5px 10px; background:#E4405F; color:white; border-radius:999px; font-size:12px; font-weight:700; text-decoration:none;">📸 Instagram</a>` : ''}
                ${boutique.telegram ? `<a href="${boutique.telegram.startsWith('http') ? boutique.telegram : 'https://t.me/' + boutique.telegram.replace(/^@/, '')}" target="_blank" rel="noopener" style="padding:5px 10px; background:#0088cc; color:white; border-radius:999px; font-size:12px; font-weight:700; text-decoration:none;">✈️ Telegram</a>` : ''}
              </div>
            </div>
            ` : ''}
            ${boutique.latitude ? `
            ${dernierePosition ? `
              <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:10px; margin-top:8px; font-size:12px; color:#166534;">
                📍 <strong>Dernière position GPS</strong> : ${dernierePosition.latitude.toFixed(6)}, ${dernierePosition.longitude.toFixed(6)}
                (précision ${Math.round(dernierePosition.accuracy || 0)}m)
                <br><span style="font-size:11px; color:#64748b;">Mise à jour : ${new Date(dernierePosition.cree_le).toLocaleString('fr-FR')}</span>
              </div>
            ` : '<div style="font-size:12px; color:#64748b; margin-top:8px;">📍 Aucune position GPS récente (le vendeur n\'est pas connecté)</div>'}
            <div class="carte-admin" id="carte-admin-${v.id}"></div>
            <div class="outils-carte">
              <button class="btn-outil" onclick="recentrerAdmin('${v.id}')">🎯 Cibler</button>
              <button class="btn-outil principal" onclick="localiserAdmin('${v.id}', ${boutique.latitude}, ${boutique.longitude})">📍 Ma position</button>
              <a class="btn-outil" href="https://www.google.com/maps/dir/?api=1&destination=${boutique.latitude},${boutique.longitude}" target="_blank">🗺️ Google Maps</a>
              <button class="btn-outil whatsapp" onclick="whatsappVendeur('${(v.numero || '').replace(/\D/g, '')}', '${v.nom.replace(/'/g, "\\'")}')">💬 Contacter</button>
            </div>
            <div id="itineraire-admin-${v.id}" style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:10px; margin-top:10px; font-size:13px; font-weight:700; color:var(--primaire); text-align:center; display:none;"></div>
            ` : ''}
          </div>
          ` : ''}

          ${produits.length > 0 ? `
          <div class="section-detail">
            <h4>📦 Produits (${produits.length})</h4>
            <div class="produits-liste">
              ${produits.map(p => `
                <div class="produit-item" style="${p.suspendu ? 'opacity:0.5; border-color:#dc2626;' : ''}">
                  ${p.photo_url ? `<img loading="lazy" src="${p.photo_url}" onclick="ouvrirPhoto('${p.photo_url}')">` : ''}
                  <b>${p.nom}</b>
                  <span>${p.prix} F</span>
                  ${p.suspendu ? '<div style="color:#dc2626; font-size:11px; font-weight:700;">🚫 SUSPENDU</div>' : ''}
                  <div style="display:flex; gap:4px; margin-top:6px; justify-content:center;">
                    ${p.suspendu
                      ? `<button onclick="reprendreProduit('${p.id}', '${p.nom.replace(/'/g, "\\'")}')" style="padding:4px 8px; font-size:11px; background:#dcfce7; color:#15803d; border:none; border-radius:4px; cursor:pointer;">▶️</button>`
                      : `<button onclick="suspendreProduit('${p.id}', '${p.nom.replace(/'/g, "\\'")}')" style="padding:4px 8px; font-size:11px; background:#fef3c7; color:#92400e; border:none; border-radius:4px; cursor:pointer;">⏸️</button>`}
                    <button onclick="supprimerProduitAdmin('${p.id}', '${p.nom.replace(/'/g, "\\'")}')" style="padding:4px 8px; font-size:11px; background:#fee2e2; color:#dc2626; border:none; border-radius:4px; cursor:pointer;">🗑️</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          ` : ''}

          <div class="vendeur-actions">
            <button class="btn-action btn-approuver" onclick="approuver('${v.id}')">✅ Approuver</button>
            <button class="btn-action btn-refuser" onclick="refuser('${v.id}')">❌ Refuser</button>
            <button class="btn-action btn-bloquer" onclick="bloquer('${v.id}')">🚫 Bloquer</button>
            <button class="btn-action btn-suspendre" onclick="suspendreTemporairement('${v.id}')">⏱️ Suspendre</button>
            <button class="btn-action btn-reactiver" onclick="reactiver('${v.id}')">▶️ Réactiver</button>
            <button class="btn-action btn-modifier" onclick="changerQuota('${v.id}', ${v.limite_produits || 6})">📦 Quota</button>
            <button class="btn-action btn-supprimer" onclick="supprimer('${v.id}')">🗑️ Supprimer</button>
            ${v.statut === 'approuve' ? `<button class="btn-action btn-whatsapp" onclick="prevenirVendeur('${v.id}')">📣 Prévenir</button>` : ''}
            <button class="btn-action" style="background:#ede9fe; color:#5b21b6;" onclick="exporterPDFVendeur('${v.id}')">📄 PDF</button>
            <button class="btn-action" style="background:#e0f2fe; color:#0369a1;" onclick="reinitialiserMdp('${v.id}')">🔑 MDP</button>
            <button class="btn-action btn-whatsapp" onclick="whatsappVendeur('${(v.numero || '').replace(/\D/g, '')}', '${v.nom.replace(/'/g, "\\'")}')">💬 WhatsApp</button>
          </div>
        `;
        listeEl.appendChild(card);

        const latCarte = dernierePosition ? dernierePosition.latitude : (boutique ? boutique.latitude : null);
        const lngCarte = dernierePosition ? dernierePosition.longitude : (boutique ? boutique.longitude : null);
        if (latCarte && lngCarte) {
          const mapEl = document.getElementById('carte-admin-' + v.id);
          if (mapEl) {
            const c = L.map(mapEl, { scrollWheelZoom: false }).setView([latCarte, lngCarte], 15);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(c);
            L.marker([latCarte, lngCarte]).addTo(c).bindPopup(boutique.nom + (dernierePosition ? ' (position actuelle)' : ''));
            setTimeout(() => c.invalidateSize(), 200);
            window['carte_' + v.id] = c;
            window['coords_' + v.id] = { lat: latCarte, lng: lngCarte };
          }
        }
      }
    }

    window.recentrerAdmin = function(id) {
      const c = window['carte_' + id], coords = window['coords_' + id];
      if (c && coords) c.setView([coords.lat, coords.lng], 16);
    };

    window.localiserAdmin = function(id, lat, lng) {
      const c = window['carte_' + id];
      if (!c) return;
      const infoEl = document.getElementById('itineraire-admin-' + id);
      infoEl.style.display = 'block';
      infoEl.textContent = "🔍 Recherche de ta position... (10-30 secondes)";
      infoEl.style.background = '#fef3c7';
      infoEl.style.color = '#92400e';

      if (!navigator.geolocation) {
        infoEl.textContent = "❌ Géolocalisation non supportée.";
        infoEl.style.background = '#fee2e2';
        infoEl.style.color = '#dc2626';
        return;
      }

      let tentatives = 0;
      function essayer() {
        tentatives++;
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const userLat = pos.coords.latitude, userLng = pos.coords.longitude;
            const precision = Math.round(pos.coords.accuracy);
            infoEl.textContent = `✅ Position trouvée (précision : ${precision}m). Calcul de l'itinéraire...`;
            infoEl.style.background = '#f0fdf4';
            infoEl.style.color = '#15803d';

            const icon = L.divIcon({ className: 'marqueur-admin', html: '<div style="background:#0ea5e9; width:18px; height:18px; border-radius:50%; border:3px solid white;"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });
            if (window['marqueurAdmin_' + id]) c.removeLayer(window['marqueurAdmin_' + id]);
            window['marqueurAdmin_' + id] = L.marker([userLat, userLng], { icon }).addTo(c).bindPopup('Ma position');

            try {
              const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${userLng},${userLat};${lng},${lat}?overview=full&geometries=geojson`);
              const data = await res.json();
              if (data.routes && data.routes[0]) {
                const coords = data.routes[0].geometry.coordinates.map(x => [x[1], x[0]]);
                if (window['ligneAdmin_' + id]) c.removeLayer(window['ligneAdmin_' + id]);
                window['ligneAdmin_' + id] = L.polyline(coords, { color: '#15803d', weight: 5, dashArray: '10, 10' }).addTo(c);
                c.fitBounds(window['ligneAdmin_' + id].getBounds(), { padding: [30, 30] });
                const d = (data.routes[0].distance / 1000).toFixed(2);
                const t = Math.round(data.routes[0].duration / 60);
                infoEl.textContent = `🛣️ ${d} km · environ ${t} min en voiture (précision : ${precision}m)`;
              } else {
                infoEl.textContent = "❌ Itinéraire indisponible.";
                infoEl.style.background = '#fee2e2';
                infoEl.style.color = '#dc2626';
              }
            } catch (e) {
              infoEl.textContent = "❌ Erreur d'itinéraire : " + e.message;
              infoEl.style.background = '#fee2e2';
              infoEl.style.color = '#dc2626';
            }
          },
          (err) => {
            if (tentatives < 2) {
              setTimeout(essayer, 2000);
            } else {
              let msg = "❌ Erreur de localisation.";
              if (err.code === 1) msg = "❌ Localisation refusée. Autorise la localisation dans ton navigateur.";
              else if (err.code === 2) msg = "❌ Position indisponible. Vérifie que le GPS est activé sur ton téléphone.";
              else if (err.code === 3) msg = "❌ Délai dépassé. Réessaie.";
              infoEl.textContent = msg;
              infoEl.style.background = '#fee2e2';
              infoEl.style.color = '#dc2626';
            }
          },
          { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
        );
      }
      essayer();
    };

    function ouvrirPhoto(src) {
      if (!src) return;
      document.getElementById('modal-photo-img').src = src;
      document.getElementById('modal-photo').classList.add('visible');
    }
    function fermerPhoto() { document.getElementById('modal-photo').classList.remove('visible'); }
    window.ouvrirPhoto = ouvrirPhoto; window.fermerPhoto = fermerPhoto;

    async function logAction(action, cibleId, cibleNom) {
      try { await window.sb.from('logs_admin').insert({ action, cible_id: cibleId, cible_nom: cibleNom || null }); } catch (e) {}
    }

    async function executerAction(question, texte, action) {
      if (!confirm(question)) return;
      const o = document.getElementById('action-overlay');
      document.getElementById('action-overlay-text').textContent = texte;
      o.style.display = 'flex';
      try { await action(); } catch (e) { alert('Erreur : ' + e.message); }
      o.style.display = 'none';
    }

    function envoyerWa(v, texte) {
      const num = (v.numero || '').replace(/\D/g, '');
      window.location.href = 'https://wa.me/229' + num + '?text=' + encodeURIComponent(texte);
    }
    window.prevenirVendeur = function(id) {
      const v = tousVendeurs.find(x => x.id === id);
      envoyerWa(v, 'Bonjour ' + v.nom + ', ta boutique Linksh@p est approuvée. Connecte-toi : ' + new URL('connexion.html', location.href).href);
    };

    async function approuver(id) {
      const v = tousVendeurs.find(x => x.id === id);
      const quota = prompt(`Quota de produits pour "${v?.nom}" ? (OBLIGATOIRE)`, '');
      if (quota === null || quota.trim() === '') return alert('Approbation annulée.');
      const n = parseInt(quota);
      if (isNaN(n) || n < 1) return alert('Valeur invalide.');
      await executerAction(
        `✅ Approuver "${v?.nom}" avec ${n} produits ?`,
        'Approbation en cours...',
        async () => {
          await window.sb.from('vendeurs').update({ statut: 'approuve', limite_produits: n }).eq('id', id);
          const { data: b } = await window.sb.from('boutiques').select('id').eq('vendeur_id', id);
          if (b && b[0]) await window.sb.from('boutiques').update({ valide: true }).eq('id', b[0].id);
          await logAction('approuve', id, v?.nom);
          chargerTout();
        }
      );
    }
    window.approuver = approuver;

    async function refuser(id) {
      const v = tousVendeurs.find(x => x.id === id);
      await executerAction(
        `❌ Refuser "${v?.nom}" ?`,
        'Refus en cours...',
        async () => {
          await window.sb.from('vendeurs').update({ statut: 'refuse' }).eq('id', id);
          await logAction('refuse', id, v?.nom);
          chargerTout();
        }
      );
    }
    window.refuser = refuser;

    async function bloquer(id) {
      const v = tousVendeurs.find(x => x.id === id);
      await executerAction(
        `🚫 Bloquer définitivement "${v?.nom}" ?`,
        'Blocage en cours...',
        async () => {
          await window.sb.from('vendeurs').update({ statut: 'bloque', bloque: true }).eq('id', id);
          const { data: b } = await window.sb.from('boutiques').select('id').eq('vendeur_id', id);
          if (b && b[0]) await window.sb.from('boutiques').update({ valide: false, bloque: true }).eq('id', b[0].id);
          await logAction('bloque', id, v?.nom);
          chargerTout();
        }
      );
    }
    window.bloquer = bloquer;

    async function suspendreTemporairement(id) {
      const v = tousVendeurs.find(x => x.id === id);
      const duree = prompt('Durée en jours (ex: 3, 7, 30) :');
      if (!duree || isNaN(duree)) return;
      const motif = prompt('Motif :') || 'Non spécifié';
      if (!confirm(`⏱️ Suspendre "${v?.nom}" pendant ${duree} jours ?`)) return;
      const maintenant = new Date();
      const fin = new Date(maintenant.getTime() + parseInt(duree) * 864e5);
      await window.sb.from('vendeurs').update({ statut: 'suspendu', date_suspension: maintenant.toISOString(), date_fin_suspension: fin.toISOString(), motif_suspension: motif }).eq('id', id);
      const { data: b } = await window.sb.from('boutiques').select('id').eq('vendeur_id', id);
      if (b && b[0]) await window.sb.from('boutiques').update({ valide: false }).eq('id', b[0].id);
      await logAction('suspendu', id, v?.nom + ' (' + duree + 'j)');
      chargerTout();
    }
    window.suspendreTemporairement = suspendreTemporairement;

    async function reactiver(id) {
      const v = tousVendeurs.find(x => x.id === id);
      await executerAction(
        `▶️ Réactiver "${v?.nom}" ?`,
        'Réactivation en cours...',
        async () => {
          await window.sb.from('vendeurs').update({ statut: 'approuve', bloque: false, date_suspension: null, date_fin_suspension: null, motif_suspension: null }).eq('id', id);
          const { data: b } = await window.sb.from('boutiques').select('id').eq('vendeur_id', id);
          if (b && b[0]) await window.sb.from('boutiques').update({ valide: true, bloque: false }).eq('id', b[0].id);
          await logAction('reactive', id, v?.nom);
          chargerTout();
        }
      );
    }
    window.reactiver = reactiver;

    async function supprimer(id) {
      const v = tousVendeurs.find(x => x.id === id);
      await executerAction(
        `🗑️ SUPPRIMER DÉFINITIVEMENT "${v?.nom}" et sa boutique ?`,
        'Suppression en cours...',
        async () => {
          const { error } = await window.sb.rpc('admin_supprimer', { uid: id });
          if (error) throw error;
          await logAction('supprime', id, v?.nom);
          chargerTout();
        }
      );
    }
    window.supprimer = supprimer;

    async function changerQuota(id, quotaActuel) {
      const v = tousVendeurs.find(x => x.id === id);
      const n = prompt(`Nouveau quota pour "${v?.nom}" :`, quotaActuel || 6);
      if (n === null) return;
      const valeur = parseInt(n);
      if (isNaN(valeur) || valeur < 1) return alert('Valeur invalide.');
      await executerAction(
        `📦 Changer le quota de "${v?.nom}" à ${valeur} ?`,
        'Mise à jour du quota...',
        async () => {
          await window.sb.from('vendeurs').update({ limite_produits: valeur }).eq('id', id);
          await logAction('quota_modifie', id, v?.nom + ' → ' + valeur);
          chargerTout();
        }
      );
    }
    window.changerQuota = changerQuota;

    function whatsappVendeur(numero, nom) {
      const num = (numero || '').replace(/\D/g, '');
      const message = encodeURIComponent(`Bonjour ${nom}, ici l'administrateur de Linksh@p. Pouvons-nous discuter pour vérifier votre profil ?`);
      window.open(`https://wa.me/229${num}?text=${message}`, '_blank');
    }
    window.whatsappVendeur = whatsappVendeur;

    async function suspendreProduit(id, nom) {
      if (!confirm(`⏸️ Suspendre "${nom}" ?`)) return;
      await window.sb.from('produits').update({ suspendu: true }).eq('id', id);
      await logAction('produit_suspendu', id, nom);
      chargerTout();
    }
    window.suspendreProduit = suspendreProduit;

    async function reprendreProduit(id, nom) {
      if (!confirm(`▶️ Reprendre "${nom}" ?`)) return;
      await window.sb.from('produits').update({ suspendu: false }).eq('id', id);
      await logAction('produit_reprendre', id, nom);
      chargerTout();
    }
    window.reprendreProduit = reprendreProduit;

    async function supprimerProduitAdmin(id, nom) {
      if (!confirm(`🗑️ Supprimer "${nom}" ?`)) return;
      await window.sb.from('produits').delete().eq('id', id);
      await logAction('produit_supprime', id, nom);
      chargerTout();
    }
    window.supprimerProduitAdmin = supprimerProduitAdmin;

    async function enregistrerMaxVendeurs() {
      const v = document.getElementById('max-vendeurs').value;
      if (!v || v < 1) return alert('Valeur invalide');
      if (!confirm(`Confirmer ${v} vendeurs maximum ?`)) return;
      await window.sb.from('config').upsert({ cle: 'max_vendeurs', valeur: String(v) });
      alert('Limite mise à jour');
      chargerConfig();
    }
    window.enregistrerMaxVendeurs = enregistrerMaxVendeurs;

    async function togglePub(id, active) {
      if (!confirm((active ? 'Activer' : 'Désactiver') + ' cette publicité ?')) return;
      await window.sb.from('publicites').update({ active }).eq('id', id);
      chargerPubs();
    }
    window.togglePub = togglePub;

    async function supprimerPub(id) {
      if (!confirm('Supprimer cette publicité ?')) return;
      await window.sb.from('publicites').delete().eq('id', id);
      chargerPubs();
    }
    window.supprimerPub = supprimerPub;

    // Réglages de la bulle TV
    window.sb.from('config').select('valeur').eq('cle', 'tv').maybeSingle().then(({ data }) => {
      if (!data) return;
      const r = JSON.parse(data.valeur);
      document.getElementById('tv-active').checked = r.active !== false;
      ['taille', 'police', 'police-taille'].forEach(k => {
        const v = r[k.replace('-', '_')];
        if (v) document.getElementById('tv-' + k).value = v;
      });
    });
    document.getElementById('form-tv').addEventListener('submit', async (e) => {
      e.preventDefault();
      const lire = k => document.getElementById('tv-' + k).value;
      const valeur = JSON.stringify({ active: document.getElementById('tv-active').checked, taille: lire('taille'), police: lire('police'), police_taille: lire('police-taille') });
      const { error } = await window.sb.from('config').upsert({ cle: 'tv', valeur });
      alert(error ? 'Erreur : ' + error.message : 'Réglages enregistrés.');
    });

    document.getElementById('form-pub').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = e.target.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        let imageUrl = null;
        const file = document.getElementById('pub-image').files[0];
        if (file && file.type.startsWith('video/')) {
          if (file.size > 10 * 1024 * 1024) throw new Error('Vidéo trop lourde : 10 Mo maximum.');
          const chemin = `pubs/${Date.now()}.${file.type === 'video/webm' ? 'webm' : 'mp4'}`;
          const { error } = await window.sb.storage.from('photos').upload(chemin, file, { contentType: file.type });
          if (error) throw error;
          imageUrl = window.sb.storage.from('photos').getPublicUrl(chemin).data.publicUrl;
        } else if (file) imageUrl = await window.uploaderImage(file, `pubs/${Date.now()}.jpg`, 'photos');
        await window.sb.from('publicites').insert({
          titre: document.getElementById('pub-titre').value.trim(),
          texte: document.getElementById('pub-texte').value.trim(),
          lien: document.getElementById('pub-lien').value.trim() || null,
          image_url: imageUrl,
          active: true
        });
        e.target.reset();
        chargerPubs();
      } catch (err) { alert('Erreur : ' + err.message); }
      btn.disabled = false;
    });

    // ============ EXPORT CSV ============
    function exporterCSV() {
      if (!tousVendeurs || tousVendeurs.length === 0) return alert('Aucun vendeur à exporter.');
      const entetes = ['Nom', 'Numero', 'Email', 'Statut', 'Date inscription', 'Quota'];
      const lignes = tousVendeurs.map(v => [
        v.nom || '',
        v.numero || '',
        v.email || '',
        v.statut || '',
        v.cree_le ? new Date(v.cree_le).toLocaleString('fr-FR') : '',
        v.limite_produits || ''
      ].map(x => `"${String(x).replace(/"/g, '""')}"`).join(','));
      const csv = 'data:text/csv;charset=utf-8,' + encodeURIComponent([entetes.join(','), ...lignes].join('\n'));
      const a = document.createElement('a');
      a.href = csv;
      a.download = 'vendeurs-linkshp-' + Date.now() + '.csv';
      a.click();
    }
    window.exporterCSV = exporterCSV;

    // ============ RÉINITIALISATION MOT DE PASSE ============
    async function reinitialiserMdp(id) {
      const v = tousVendeurs.find(x => x.id === id);
      if (!v) return;
      const mdp = prompt('Nouveau mot de passe pour ' + v.nom + ' (8 caractères min) :');
      if (!mdp) return;
      if (mdp.length < 8) return alert('8 caractères minimum.');
      const { error } = await window.sb.rpc('admin_mdp', { uid: id, mdp });
      if (error) return alert('Erreur : ' + error.message);
      await logAction('mdp_reinitialise', id, v.nom);
      if (confirm('Mot de passe changé. L\'envoyer sur WhatsApp ?')) envoyerWa(v, 'Ton nouveau mot de passe Linksh@p : ' + mdp);
    }
    window.reinitialiserMdp = reinitialiserMdp;

    // ============ NOTIFICATIONS (badge) ============
    async function chargerNotifications() {
      if (!window.sb) return;
      const { count } = await window.sb.from('vendeurs').select('*', { count: 'exact', head: true }).eq('statut', 'en_attente');
      if (count && count > 0) {
        const h1 = document.querySelector('#admin-content h1');
        if (h1 && !document.getElementById('badge-notif')) {
          const badge = document.createElement('span');
          badge.id = 'badge-notif';
          badge.style.cssText = 'background:#dc2626; color:white; padding:4px 10px; border-radius:999px; font-size:14px; margin-left:8px;';
          badge.textContent = '🔴 ' + count + ' nouvelle' + (count > 1 ? 's' : '') + ' inscription' + (count > 1 ? 's' : '');
          h1.appendChild(badge);
        }
      }
    }
    window.chargerNotifications = chargerNotifications;


    // ============ EXPORT PDF PAR VENDEUR ============
    async function exporterPDFVendeur(id) {
      const overlay = document.getElementById('pdf-overlay');
      if (overlay) {
        overlay.style.display = 'flex';
      }
      await new Promise(r => setTimeout(r, 100));

      try {
        const v = tousVendeurs.find(x => x.id === id);
        if (!v) return alert('Vendeur introuvable.');
        if (!window.jspdf) return alert('La librairie PDF n\'est pas chargée. Recharge la page.');

        const { data: boutiques } = await window.sb.from('boutiques').select('*').eq('vendeur_id', v.id);
        const boutique = boutiques && boutiques[0];
        const { data: produits } = boutique ? await window.sb.from('produits').select('*').eq('boutique_id', boutique.id) : { data: [] };
        const { data: ev } = boutique ? await window.sb.from('evenements').select('type').eq('boutique_id', boutique.id) : { data: [] };
        const visites = (ev || []).filter(e => e.type === 'visite').length;
        const contacts = (ev || []).filter(e => e.type === 'clic').length;

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF('p', 'mm', 'a4');
        const largeurPage = 210;
        const marge = 15;
        let y = marge;

        doc.setFillColor(15, 23, 42);
        doc.rect(0, 0, largeurPage, 28, 'F');
        doc.setTextColor(255, 255, 255);

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('DOSSIER VENDEUR · CONFIDENTIEL · LINKSH@P', marge, 7);

        doc.setFontSize(20);
        doc.setFont('helvetica', 'bold');
        const nomVendeur = (v.nom || 'Vendeur').toUpperCase();
        doc.text(nomVendeur, largeurPage / 2, 18, { align: 'center' });

        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Inscrit le ' + new Date(v.cree_le).toLocaleString('fr-FR') + ' · Généré le ' + new Date().toLocaleString('fr-FR') + ' · Réf : ' + v.id.slice(0, 8).toUpperCase(), largeurPage / 2, 24, { align: 'center' });

        doc.setTextColor(0, 0, 0);
        y = 36;

        let carteCapture = null;
        if (boutique && boutique.latitude && boutique.longitude) {
          try {
            const mapUrl = `https://staticmap.openstreetmap.de/staticmap.php?center=${boutique.latitude},${boutique.longitude}&zoom=15&size=800x450&maptype=mapnik&markers=${boutique.latitude},${boutique.longitude},red-pushpin`;
            console.log('Chargement image statique:', mapUrl);
            const img = await chargerImageBase64(mapUrl);
            carteCapture = img;
            console.log('Image statique chargée:', !!carteCapture);
          } catch (e) {
            console.error('Erreur image statique:', e);
          }
        }

        doc.setFillColor(240, 253, 244);
        doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(21, 128, 61);
        doc.text('IDENTITE', marge + 2, y + 3);
        doc.setTextColor(0, 0, 0);
        y += 8;

        if (v.selfie_url) {
          try {
            const img = await chargerImageBase64(v.selfie_url);
            doc.addImage(img, 'JPEG', marge, y, 35, 45);
            doc.setDrawColor(21, 128, 61);
            doc.rect(marge, y, 35, 45);
          } catch (e) { console.error('Erreur selfie:', e); }
        }

        const xInfos = marge + 42;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.text((v.prenom || '') + ' ' + (v.nom || ''), xInfos, y + 5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.text('Numero WhatsApp : ' + (v.numero || '-'), xInfos, y + 11);
        const emailAff = (v.email && !v.email.includes('@linkshp.com') && !v.email.includes('@vitrino.auth')) ? v.email : 'Non renseigne';
        doc.text('Email : ' + emailAff, xInfos, y + 16);
        doc.text('Inscrit le : ' + new Date(v.cree_le).toLocaleString('fr-FR'), xInfos, y + 21);
        doc.text('Statut : ' + (v.statut || '-'), xInfos, y + 26);
        doc.text('Quota produits : ' + (v.limite_produits || 'Non defini'), xInfos, y + 31);
        y += 52;

        if (boutique && boutique.latitude && boutique.longitude) {
          if (y > 180) { doc.addPage(); y = marge; }

          doc.setFillColor(224, 242, 254);
          doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(3, 105, 161);
          doc.text('LOCALISATION', marge + 2, y + 3);
          doc.setTextColor(0, 0, 0);
          y += 8;

          if (carteCapture) {
            try {
              const ratio = 600 / 400;
              const w = largeurPage - marge * 2;
              const h = w / ratio;
              doc.addImage(carteCapture, 'JPEG', marge, y, w, h);
              doc.setDrawColor(3, 105, 161);
              doc.setLineWidth(0.5);
              doc.rect(marge, y, w, h);
              y += h + 5;
            } catch (e) {
              console.error('Erreur ajout image carte au PDF:', e);
            }
          } else {
            doc.setFontSize(9);
            doc.setTextColor(120, 120, 120);
            doc.text('(Image de la carte non disponible)', marge, y);
            doc.setTextColor(0, 0, 0);
            y += 6;
          }

          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          doc.text('Latitude : ' + boutique.latitude.toFixed(6), marge, y); y += 6;
          doc.text('Longitude : ' + boutique.longitude.toFixed(6), marge, y); y += 6;
          doc.setTextColor(3, 105, 161);
          doc.text('Google Maps : https://www.google.com/maps?q=' + boutique.latitude + ',' + boutique.longitude, marge, y);
          doc.setTextColor(0, 0, 0);
          y += 10;
        }

        if (boutique) {
          doc.setFillColor(240, 253, 244);
          doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(21, 128, 61);
          doc.text('BOUTIQUE', marge + 2, y + 3);
          doc.setTextColor(0, 0, 0);
          y += 8;
          doc.setFontSize(10);
          doc.setFont('helvetica', 'normal');
          doc.text('Nom : ' + (boutique.nom || '-'), marge, y); y += 5;
          doc.text('Slug : ' + (boutique.slug || '-'), marge, y); y += 5;
          doc.text('Categorie : ' + (boutique.categorie || '-'), marge, y); y += 5;
          if (boutique.description) {
            const desc = doc.splitTextToSize('Description : ' + boutique.description, largeurPage - marge * 2);
            doc.text(desc, marge, y); y += desc.length * 5;
          }
          doc.text('Validee : ' + (boutique.valide ? 'Oui' : 'Non'), marge, y); y += 10;
        }

        const autresPhotos = [
          { url: v.cni_url, label: 'CIP' },
          { url: boutique?.photo_url, label: 'Devanture' }
        ].filter(p => p.url);

        if (autresPhotos.length > 0) {
          doc.setFillColor(240, 253, 244);
          doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(21, 128, 61);
          doc.text('PHOTOS', marge + 2, y + 3);
          doc.setTextColor(0, 0, 0);
          y += 8;
          const w = 55;
          let x = marge;
          for (const p of autresPhotos) {
            try {
              const img = await chargerImageBase64(p.url);
              doc.addImage(img, 'JPEG', x, y, w, 45);
              doc.setDrawColor(21, 128, 61);
              doc.rect(x, y, w, 45);
              doc.setFontSize(8);
              doc.text(p.label, x + w / 2, y + 50, { align: 'center' });
            } catch (e) { console.error('Erreur photo:', e); }
            x += w + 5;
          }
          y += 58;
        }

        if (y > 240) { doc.addPage(); y = marge; }

        doc.setFillColor(240, 253, 244);
        doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(21, 128, 61);
        doc.text('STATISTIQUES', marge + 2, y + 3);
        doc.setTextColor(0, 0, 0);
        y += 8;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.text('Visites : ' + visites, marge, y); y += 5;
        doc.text('Contacts WhatsApp : ' + contacts, marge, y); y += 10;

        if (produits && produits.length > 0) {
          if (y > 240) { doc.addPage(); y = marge; }
          doc.setFillColor(240, 253, 244);
          doc.rect(marge, y, largeurPage - marge * 2, 4, 'F');
          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(21, 128, 61);
          doc.text('PRODUITS (' + produits.length + ')', marge + 2, y + 3);
          doc.setTextColor(0, 0, 0);
          y += 8;
          doc.setFontSize(9);
          doc.setFont('helvetica', 'normal');
          for (const p of produits) {
            doc.text('• ' + p.nom + ' - ' + p.prix + ' F' + (p.suspendu ? ' [SUSPENDU]' : ''), marge, y);
            y += 5;
            if (y > 275) { doc.addPage(); y = marge; }
          }
        }

        doc.setFontSize(8);
        doc.setTextColor(100, 100, 100);
        doc.text('Document genere par Linksh@p - Usage interne uniquement', largeurPage / 2, 290, { align: 'center' });

        doc.save('dossier-vendeur-' + (v.nom || 'vendeur').replace(/\s+/g, '-') + '.pdf');
      } catch (err) {
        alert('Erreur PDF : ' + err.message);
        console.error('Erreur complete PDF:', err);
      } finally {
        setTimeout(() => {
          if (overlay) {
            overlay.style.display = 'none';
          }
        }, 800);
      }
    }
    window.exporterPDFVendeur = exporterPDFVendeur;

    async function chargerImageBase64(url) {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            canvas.getContext('2d').drawImage(img, 0, 0);
            resolve(canvas.toDataURL('image/jpeg', 0.85));
          } catch (e) { reject(e); }
        };
        img.onerror = reject;
        img.src = url;
      });
    }
