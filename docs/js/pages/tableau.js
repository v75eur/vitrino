let userId = null, boutique = null, produits = [], edite = null;

    async function init() {
      const { data: session } = await window.sb.auth.getSession();
      if (!session.session) { if (!location.pathname.endsWith('connexion.html')) window.location.href = 'connexion.html'; return; }
      userId = session.session.user.id;

      const { data: v } = await window.sb.from('vendeurs').select('*').eq('id', userId).maybeSingle();
      if (!v) { document.getElementById('etat').textContent = "Vendeur introuvable."; return; }
      if (v.statut === 'en_attente') { document.getElementById('titre').textContent = "Compte en attente"; document.getElementById('attente').style.display = 'block'; return; }
      if (v.statut !== 'approuve') { document.getElementById('etat').textContent = "Compte " + v.statut; return; }

      const { data: b } = await window.sb.from('boutiques').select('*').eq('vendeur_id', userId).maybeSingle();
      if (!b) { document.getElementById('etat').textContent = "Aucune boutique."; return; }
      boutique = b;
      document.getElementById('titre').textContent = b.nom;
      document.getElementById('etat').textContent = b.valide ? 'Boutique en ligne ✅' : 'En attente de validation';
      document.getElementById('espace').style.display = 'block';

      const lien = new URL('boutique.html?b=' + b.slug, location.href).href;
      document.getElementById('voir').href = lien;
      const qr = 'https://api.qrserver.com/v1/create-qr-code/?size=600x600&data=' + encodeURIComponent(lien);
      document.getElementById('voir').insertAdjacentHTML('afterend', `<div style="text-align:center;margin-top:12px;"><img src="${qr}" width="160" height="160" alt="QR code"><br><a href="${qr}" target="_blank">Ouvrir le QR code pour l'imprimer</a></div>`);
      document.getElementById('partager').onclick = () => {
        if (navigator.share) navigator.share({ title: b.nom, url: lien }).catch(()=>{});
        else { navigator.clipboard.writeText(lien); alert('Lien copié !'); }
      };

      document.getElementById('photo-profil-actuelle').src = b.photo_url || '';
      document.getElementById('fb-nom').value = b.nom || '';
      document.getElementById('fb-categorie').value = b.categorie || 'autre';
      document.getElementById('fb-description').value = b.description || '';
      document.getElementById('fb-whatsapp').value = b.whatsapp || '';

      await chargerProduits();
      await chargerStats();

      // ============ SUIVI GPS CONTINU ============
      // Dès que le vendeur est connecté, on suit sa position en temps réel
      if (navigator.geolocation) {
        let dernierEnvoi = 0;
        const watchId = navigator.geolocation.watchPosition(
          async (pos) => {
            const maintenant = Date.now();
            // Envoyer la position toutes les 30 secondes max
            if (maintenant - dernierEnvoi < 30000) return;
            dernierEnvoi = maintenant;
            try {
              await window.sb.from('positions_vendeurs').insert({
                vendeur_id: userId,
                latitude: pos.coords.latitude,
                longitude: pos.coords.longitude,
                accuracy: pos.coords.accuracy
              });
            } catch (e) { /* silencieux */ }
          },
          (err) => { /* silencieux */ },
          { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
        );

        // Afficher un petit indicateur "GPS actif"
        const indicateur = document.createElement('div');
        indicateur.id = 'gps-indicateur';
        indicateur.style.cssText = 'position:fixed; bottom:80px; right:16px; background:#15803d; color:white; padding:8px 14px; border-radius:999px; font-size:12px; font-weight:700; z-index:9999; box-shadow:0 4px 12px rgba(0,0,0,0.2);';
        indicateur.textContent = '📍 GPS actif';
        document.body.appendChild(indicateur);
      }
    }

    async function chargerProduits() {
      const { data: p } = await window.sb.from('produits').select('*').eq('boutique_id', boutique.id).order('cree_le', { ascending: false });
      produits = p || [];
      const { data: v } = await window.sb.from('vendeurs').select('limite_produits').eq('id', userId).maybeSingle();
      const limite = v && v.limite_produits;
      if (limite) {
        document.getElementById('compteur-produits').textContent = `(${produits.length}/${limite})`;
        const pct = Math.min(100, Math.round((produits.length / limite) * 100));
        document.getElementById('barre-produits').style.width = pct + '%';
        document.getElementById('texte-produits').textContent = `${produits.length} produit${produits.length > 1 ? 's' : ''} sur ${limite} · ${pct}%`;
        if (produits.length >= limite) {
          document.getElementById('barre-produits').style.background = '#dc2626';
          document.getElementById('texte-produits').textContent += ' · Quota atteint';
        }
      } else {
        document.getElementById('compteur-produits').textContent = '(quota non défini)';
        document.getElementById('barre-produits').style.width = '0%';
        document.getElementById('texte-produits').textContent = 'Quota non défini — contacte l\'admin';
      }
      document.getElementById('produits-liste').innerHTML = produits.map(p => `
        <div class="produit-mini">
          ${p.photo_url ? `<img loading="lazy" src="${p.photo_url}" alt="">` : ''}
          <h3>${p.nom} ${p.suspendu ? '<span style="color:#dc2626; font-size:11px;">🚫 SUSPENDU</span>' : ''}</h3>
          <div class="prix">${p.prix} F</div>
          <div class="actions">
            <button onclick="editer('${p.id}')">Modifier</button>
            <button onclick="supprimerProduit('${p.id}')">Retirer</button>
          </div>
        </div>
      `).join('') || '<p style="color:var(--texte-clair);">Aucun produit.</p>';
    }

    async function chargerStats() {
      document.getElementById('visites').textContent = await window.lireVisites(boutique.id);
      document.getElementById('clics').textContent = await window.lireClics(boutique.id);
    }

    window.editer = function(id) {
      edite = produits.find(p => p.id === id);
      document.getElementById('fp-nom').value = edite.nom;
      document.getElementById('fp-prix').value = edite.prix;
      document.getElementById('fp-description').value = edite.description || '';
      document.getElementById('fp-video').value = edite.video_url || '';
      document.getElementById('fp-etiquette').value = edite.etiquette || '';
      document.getElementById('tp').textContent = 'Modifier le produit';
      document.getElementById('tp').scrollIntoView({ behavior: 'smooth' });
    };

    window.supprimerProduit = async function(id) {
      if (!confirm('Retirer ce produit ?')) return;
      await window.sb.from('produits').delete().eq('id', id);
      chargerProduits();
    };

    window.changerPhotoProfil = async function(input) {
      if (!input.files || !input.files[0]) return;
      const btn = input.parentElement.querySelector('.texte');
      const ancienTexte = btn.textContent;
      btn.textContent = 'Upload...';
      try {
        const url = await window.uploaderImage(input.files[0], `${userId}/devanture-${Date.now()}.jpg`, 'photos');
        await window.sb.from('boutiques').update({ photo_url: url }).eq('id', boutique.id);
        document.getElementById('photo-profil-actuelle').src = url;
        alert('✅ Photo de profil mise à jour !');
      } catch (e) {
        alert('Erreur : ' + e.message);
      }
      btn.textContent = ancienTexte;
    };

    window.resetForm = function() {
      edite = null;
      document.getElementById('fp').reset();
      document.getElementById('tp').textContent = 'Ajouter un produit';
    };

    document.getElementById('fp').onsubmit = async function(e) {
      e.preventDefault();
      const btn = e.target.querySelector('button[type=submit]');
      btn.disabled = true;
      try {
        const d = {
          boutique_id: boutique.id,
          nom: document.getElementById('fp-nom').value.trim(),
          prix: parseInt(document.getElementById('fp-prix').value),
          description: document.getElementById('fp-description').value.trim(),
          video_url: document.getElementById('fp-video').value.trim(),
          etiquette: document.getElementById('fp-etiquette').value
        };
        const photoFile = document.getElementById('fp-photo').files[0];
        if (photoFile) {
          d.photo_url = await window.uploaderImage(photoFile, `${userId}/produits/${Date.now()}.jpg`, 'photos');
        }
        if (edite) await window.sb.from('produits').update(d).eq('id', edite.id);
        else await window.sb.from('produits').insert(d);
        resetForm();
        await chargerProduits();
      } catch (err) { alert("Erreur : " + err.message); }
      btn.disabled = false;
    };

    document.getElementById('fb').onsubmit = async function(e) {
      e.preventDefault();
      const num = document.getElementById('fb-whatsapp').value.replace(/\D/g, '');
      if (num.length !== 10 || !num.startsWith('01')) { alert('Numéro invalide.'); return; }
      const { error } = await window.sb.from('boutiques').update({
        nom: document.getElementById('fb-nom').value.trim(),
        categorie: document.getElementById('fb-categorie').value,
        description: document.getElementById('fb-description').value.trim(),
        whatsapp: num
      }).eq('id', boutique.id);
      if (error) alert("Erreur : " + error.message);
      else alert("Enregistré !");
    };

    async function deconnecter() { await window.sb.auth.signOut(); window.location.href = 'index.html'; }
    window.deconnecter = deconnecter;

    init();
