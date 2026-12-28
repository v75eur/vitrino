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
      document.getElementById('voir').insertAdjacentHTML('afterend', '<button id="affiche" class="btn btn-secondaire" style="width:100%;margin-top:12px;">🖨️ Télécharger mon affiche QR</button>');
      document.getElementById('affiche').onclick = () => {
        const i = new Image();
        i.crossOrigin = 'anonymous';
        i.onload = () => {
          const c = document.createElement('canvas');
          c.width = 1240; c.height = 1754;
          const g = c.getContext('2d');
          g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1240, 1754);
          g.textAlign = 'center';
          g.fillStyle = '#15803d'; g.font = 'bold 90px sans-serif';
          g.fillText(boutique.nom, 620, 220, 1140);
          g.fillStyle = '#0f172a'; g.font = '56px sans-serif';
          g.fillText('Scannez pour voir nos produits', 620, 360);
          g.drawImage(i, 220, 480, 800, 800);
          g.fillText('Commandez sur WhatsApp', 620, 1450);
          g.fillStyle = '#64748b'; g.font = '32px sans-serif';
          g.fillText(lien, 620, 1580, 1140);
          const a = document.createElement('a');
          a.href = c.toDataURL('image/png'); a.download = 'affiche-linkshp.png'; a.click();
        };
        i.onerror = () => alert('QR code indisponible. Vérifie ta connexion.');
        i.src = qr;
      };
      document.getElementById('partager').onclick = () => {
        if (navigator.share) navigator.share({ title: b.nom, url: lien }).catch(()=>{});
        else { navigator.clipboard.writeText(lien); alert('Lien copié !'); }
      };

      document.getElementById('photo-profil-actuelle').src = b.photo_url || '';
      document.getElementById('fb-nom').value = b.nom || '';
      document.getElementById('fb-categorie').value = b.categorie || 'autre';
      document.getElementById('fb-description').value = b.description || '';
      document.getElementById('fb-whatsapp').value = b.whatsapp || '';
      document.getElementById('fb-facebook').value = b.facebook || '';
      document.getElementById('fb-tiktok').value = b.tiktok || '';
      document.getElementById('fb-instagram').value = b.instagram || '';
      document.getElementById('fb-telegram').value = b.telegram || '';

      await chargerProduits();
      await chargerStats();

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
            <button onclick="partagerStatut('${p.id}')">📲 Statut</button>
          </div>
        </div>
      `).join('') || '<p style="color:var(--texte-clair);">Aucun produit.</p>';
    }

    window.partagerStatut = async function(id) {
      const p = produits.find(x => x.id === id);
      const lien = new URL('boutique.html?b=' + boutique.slug, location.href).href;
      const c = document.createElement('canvas');
      c.width = 1080; c.height = 1920;
      const g = c.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1080, 1920);
      g.fillStyle = '#15803d'; g.fillRect(0, 0, 1080, 220);
      g.textAlign = 'center';
      g.fillStyle = '#ffffff'; g.font = 'bold 64px sans-serif';
      g.fillText(boutique.nom, 540, 135, 1000);
      if (p.photo_url) {
        try {
          const img = await new Promise((ok, ko) => {
            const i = new Image();
            i.crossOrigin = 'anonymous';
            i.onload = () => ok(i); i.onerror = ko;
            i.src = p.photo_url;
          });
          const e = Math.min(1000 / img.width, 1100 / img.height);
          g.drawImage(img, (1080 - img.width * e) / 2, 260 + (1100 - img.height * e) / 2, img.width * e, img.height * e);
        } catch (err) {}
      }
      g.fillStyle = '#0f172a'; g.font = 'bold 60px sans-serif';
      g.fillText(p.nom, 540, 1480, 1000);
      g.fillStyle = '#15803d'; g.font = 'bold 90px sans-serif';
      g.fillText(p.prix + ' F', 540, 1610);
      g.fillStyle = '#64748b'; g.font = '36px sans-serif';
      g.fillText('Commandez sur ma boutique :', 540, 1740);
      g.fillText(lien, 540, 1800, 1000);
      c.toBlob(async blob => {
        const file = new File([blob], 'statut.jpg', { type: 'image/jpeg' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text: p.nom + ' - ' + p.prix + ' F\n' + lien }); return; }
          catch (err) { if (err.name === 'AbortError') return; }
        }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'statut.jpg'; a.click();
      }, 'image/jpeg', 0.9);
    };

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
        whatsapp: num,
        facebook: document.getElementById('fb-facebook').value.trim() || null,
        tiktok: document.getElementById('fb-tiktok').value.trim() || null,
        instagram: document.getElementById('fb-instagram').value.trim() || null,
        telegram: document.getElementById('fb-telegram').value.trim() || null
      }).eq('id', boutique.id);
      if (error) alert("Erreur : " + error.message);
      else alert("Enregistré !");
    };

    async function deconnecter() { await window.sb.auth.signOut(); window.location.href = 'index.html'; }
    window.deconnecter = deconnecter;

    init();
