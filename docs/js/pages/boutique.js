let boutique = null, produits = [], carte = null, marqueur = null, marqueurClient = null, ligneItineraire = null;

    async function init() {
      const slug = new URLSearchParams(location.search).get('b');
      if (!slug) { document.getElementById('chargement').textContent = "Boutique introuvable."; return; }
      if (!window.sb) { document.getElementById('chargement').textContent = "Service indisponible."; return; }

      const { data: b } = await window.sb.from('boutiques').select('*').eq('slug', slug).eq('valide', true).maybeSingle();
      if (!b) { document.getElementById('chargement').textContent = "Cette boutique n'existe pas ou n'est pas encore validée."; return; }
      if (b.bloque) { document.getElementById('chargement').textContent = "Cette boutique est temporairement suspendue."; return; }
      boutique = b;

      // ---- Manifest PWA dynamique : icône + nom de la boutique ----
      try {
        const iconUrl = new URL(b.photo_url || 'img/logo-512.png', location.href).href;
        const startUrl = new URL('boutique.html?b=' + encodeURIComponent(b.slug), location.href).href;
        const manifest = {
          name: b.nom,
          short_name: (b.nom || 'Boutique').slice(0, 12),
          description: b.description || ('Boutique ' + b.nom + ' sur Linksh@p'),
          start_url: startUrl,
          scope: new URL('./', location.href).href,
          display: 'standalone',
          background_color: '#ffffff',
          theme_color: '#15803d',
          orientation: 'portrait',
          icons: [
            { src: iconUrl, sizes: '512x512', type: 'image/jpeg', purpose: 'any' },
            { src: new URL('img/logo-maskable-512.png', location.href).href, sizes: '512x512', type: 'image/png', purpose: 'maskable' }
          ]
        };
        const lien = document.querySelector('link[rel="manifest"]');
        if (lien) {
          lien.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(manifest));
        }
      } catch (e) { /* pas bloquant */ }

      document.title = b.nom + ' - Linksh@p';
      document.getElementById('nom-boutique').textContent = b.nom;
      document.getElementById('lieu-categorie').textContent = b.categorie || '';
      document.getElementById('description-boutique').textContent = b.description || '';
      if (b.photo_url) document.getElementById('photo-devanture').src = b.photo_url;

      const num = (b.whatsapp || '').replace(/\D/g, '');
      document.getElementById('btn-whatsapp').href = `https://wa.me/229${num}?text=${encodeURIComponent('Bonjour ' + b.nom)}`;
      document.getElementById('btn-appel').href = `tel:+229${num}`;

      const { data: p } = await window.sb.from('produits').select('*').eq('boutique_id', b.id).eq('suspendu', false).order('cree_le', { ascending: false });
      produits = p || [];
      afficherProduits();

      // Visite
      await window.enregistrerVisite(b.id);
      const n = await window.lireVisites(b.id);
      document.getElementById('compteur-visites').textContent = `👁️ ${n} visite${n > 1 ? 's' : ''}`;

      // Carte
      if (b.latitude && b.longitude) {
        document.getElementById('bloc-carte').style.display = 'block';
        carte = L.map('carte-client', { scrollWheelZoom: false }).setView([b.latitude, b.longitude], 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(carte);
        marqueur = L.marker([b.latitude, b.longitude]).addTo(carte).bindPopup(b.nom);
        setTimeout(() => carte.invalidateSize(), 200);
      }

      document.getElementById('chargement').style.display = 'none';
      document.getElementById('boutique-contenu').style.display = 'block';
    }

    let filtreEtiquette = 'tous';

    function afficherFiltres() {
      const el = document.getElementById('filtres-etiquettes');
      const etiquettes = ['tous', ...new Set(produits.map(p => p.etiquette).filter(Boolean))];
      if (etiquettes.length <= 1) { el.innerHTML = ''; return; }
      el.innerHTML = etiquettes.map(e => `
        <button onclick="changerFiltre('${e}')" style="padding:6px 14px; border-radius:999px; border:1px solid ${filtreEtiquette === e ? 'var(--primaire)' : 'var(--bordure)'}; background:${filtreEtiquette === e ? 'var(--primaire)' : 'white'}; color:${filtreEtiquette === e ? 'white' : 'var(--texte)'}; font-size:13px; font-weight:600; cursor:pointer;">
          ${e === 'tous' ? 'Tous' : e}
        </button>
      `).join('');
    }
    window.afficherFiltres = afficherFiltres;

    window.changerFiltre = function(e) {
      filtreEtiquette = e;
      afficherFiltres();
      afficherProduits();
    };

    function afficherProduits() {
      const grille = document.getElementById('grille-produits');
      afficherFiltres();
      const listeFiltree = filtreEtiquette === 'tous' ? produits : produits.filter(p => p.etiquette === filtreEtiquette);
      if (listeFiltree.length === 0) { grille.innerHTML = '<p class="message-vide">Aucun produit pour ce filtre.</p>'; return; }
      grille.innerHTML = listeFiltree.map(p => `
        <div class="produit-card" data-nom="${(p.nom || '').toLowerCase()}">
          <div class="produit-img-wrapper">
            ${p.photo_url ? `<img loading="lazy" src="${p.photo_url}" alt="${p.nom}">` : '<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:40px;">📦</div>'}
            ${p.etiquette ? `<span class="etiquette-produit ${p.etiquette === 'Promo' ? 'promo' : 'nouveau'}">${p.etiquette}</span>` : ''}
          </div>
          <div class="produit-contenu">
            <h3 class="produit-titre">${p.nom}</h3>
            ${p.description ? `<p class="produit-desc">${p.description}</p>` : ''}
            <div class="produit-prix">${p.prix} F</div>
            <div class="action-group">
              <a href="javascript:void(0)" onclick="commander('${p.id}')" class="btn-action btn-whatsapp">Commander ou négocier</a>
              ${p.etiquette === 'Épuisé' ? '' : `<button class="btn-action btn-video" onclick="ajouterPanier('${p.id}')">🛒 Ajouter au panier</button>`}
              ${p.video_url ? `<a href="${p.video_url}" target="_blank" class="btn-action btn-video">Voir la vidéo</a>` : ''}
            </div>
          </div>
        </div>
      `).join('');
    }

    // Message de commande : produit, prix et lien
    window.commander = function(id) {
      const p = produits.find(x => String(x.id) === id);
      if (!p) return;
      window.enregistrerClic(p.id);
      const lien = new URL('boutique.html?b=' + encodeURIComponent(boutique.slug), location.href).href;
      window.ouvrirWhatsApp(boutique.whatsapp, `Bonjour, je veux : ${p.nom}\nPrix : ${p.prix} F\n${lien}`);
    };

    // Panier : plusieurs produits dans un seul message WhatsApp
    const panier = {};
    const lignesPanier = () => Object.entries(panier).map(([id, q]) => ({ p: produits.find(x => String(x.id) === id), q }));
    const totalPanier = () => lignesPanier().reduce((t, l) => t + l.p.prix * l.q, 0);

    function majPanier() {
      let barre = document.getElementById('barre-panier');
      if (!barre) {
        barre = document.createElement('div');
        barre.id = 'barre-panier';
        barre.style.cssText = 'position:fixed; left:12px; right:12px; bottom:12px; z-index:200; display:flex; gap:8px;';
        barre.innerHTML = '<button id="envoyer-panier" class="btn btn-principal" style="flex:1;"></button><button id="vider-panier" class="btn btn-secondaire" style="width:auto;">Vider</button>';
        document.body.appendChild(barre);
        document.getElementById('envoyer-panier').onclick = envoyerPanier;
        document.getElementById('vider-panier').onclick = () => { Object.keys(panier).forEach(k => delete panier[k]); majPanier(); };
      }
      const n = Object.values(panier).reduce((a, b) => a + b, 0);
      barre.style.display = n ? 'flex' : 'none';
      document.body.style.paddingBottom = n ? '90px' : '';
      document.getElementById('envoyer-panier').textContent = `🛒 Commander (${n}) · ${totalPanier()} F`;
    }

    window.ajouterPanier = function(id) {
      panier[id] = (panier[id] || 0) + 1;
      majPanier();
    };

    function envoyerPanier() {
      const lignes = lignesPanier();
      lignes.forEach(l => window.enregistrerClic(l.p.id));
      const lien = new URL('boutique.html?b=' + encodeURIComponent(boutique.slug), location.href).href;
      const detail = lignes.map(l => `- ${l.q} x ${l.p.nom} (${l.p.prix} F)`).join('\n');
      window.ouvrirWhatsApp(boutique.whatsapp, `Bonjour, je veux :\n${detail}\nTotal : ${totalPanier()} F\n${lien}`);
    }

    document.getElementById('recherche').addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      document.querySelectorAll('#grille-produits .produit-card').forEach(c => {
        c.style.display = (c.dataset.nom || '').includes(q) ? '' : 'none';
      });
    });

    function copierLien() { navigator.clipboard.writeText(location.href).then(() => alert('Lien copié !')); }
    window.copierLien = copierLien;
    async function partagerBoutique() {
      if (navigator.share) { try { await navigator.share({ title: boutique.nom, url: location.href }); } catch(e) {} }
      else copierLien();
    }
    window.partagerBoutique = partagerBoutique;
    function recentrerBoutique() { if (carte) carte.setView([boutique.latitude, boutique.longitude], 16); }
    window.recentrerBoutique = recentrerBoutique;
    function ouvrirGoogleMaps() { window.open(`https://www.google.com/maps/dir/?api=1&destination=${boutique.latitude},${boutique.longitude}`); }
    window.ouvrirGoogleMaps = ouvrirGoogleMaps;

    function localiser() {
      const statut = document.getElementById('statut-position');
      if (!navigator.geolocation) { statut.textContent = "❌ Géolocalisation non supportée."; return; }
      statut.textContent = "🔍 Recherche de ta position... (10-30 secondes)";

      let tentatives = 0;
      function essayer() {
        tentatives++;
        navigator.geolocation.getCurrentPosition(async pos => {
          const lat = pos.coords.latitude, lng = pos.coords.longitude;
          const precision = Math.round(pos.coords.accuracy);
          if (marqueurClient) carte.removeLayer(marqueurClient);
          marqueurClient = L.marker([lat, lng]).addTo(carte).bindPopup('Votre position');
          try {
            const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${lng},${lat};${boutique.longitude},${boutique.latitude}?overview=full&geometries=geojson`);
            const data = await res.json();
            if (data.routes && data.routes[0]) {
              const coords = data.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
              if (ligneItineraire) carte.removeLayer(ligneItineraire);
              ligneItineraire = L.polyline(coords, { color: '#15803d', weight: 5, dashArray: '10, 10' }).addTo(carte);
              carte.fitBounds(ligneItineraire.getBounds(), { padding: [30, 30] });
              const d = (data.routes[0].distance / 1000).toFixed(2);
              const t = Math.round(data.routes[0].duration / 60);
              document.getElementById('itineraire-info').textContent = `🛣️ ${d} km · environ ${t} min (précision : ${precision}m)`;
              document.getElementById('itineraire-info').style.display = 'block';
              statut.textContent = '';
            }
          } catch (e) { statut.textContent = "❌ Erreur d'itinéraire."; }
        }, (err) => {
          if (tentatives < 2) {
            setTimeout(essayer, 2000);
          } else {
            statut.textContent = err.code === 1 ? "❌ Localisation refusée." : "❌ Position indisponible. Vérifie le GPS.";
          }
        }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
      }
      essayer();
    }
    window.localiser = localiser;

    init();
  
    // ---- Enregistrer un clic (contact WhatsApp) ----
    window.enregistrerClic = async function(produitId) {
      if (!boutique) return;
      try {
        await window.sb.from('evenements').insert({
          boutique_id: boutique.id,
          type: 'clic',
          details: produitId
        });
      } catch (e) {}
    };


    


    // ============ OUVRIR WHATSAPP (direct, sans demande) ============
    window.ouvrirWhatsApp = function(numero, message) {
      // Afficher un message d'aide une seule fois (stocké dans localStorage)
      if (!localStorage.getItem('whatsapp_aide_vue')) {
        localStorage.setItem('whatsapp_aide_vue', '1');
        const aide = document.createElement('div');
        aide.style.cssText = 'position:fixed; bottom:90px; left:50%; transform:translateX(-50%); background:#1e293b; color:white; padding:14px 20px; border-radius:12px; font-size:13px; font-weight:600; z-index:99999; max-width:340px; text-align:center; box-shadow:0 8px 24px rgba(0,0,0,0.4); line-height:1.5;';
        aide.innerHTML = '💬 WhatsApp va s\'ouvrir.<br>Si Chrome demande <b>"Ouvrir WhatsApp ?"</b>, cliquez sur <b>"Ouvrir"</b> et cochez <b>"Toujours autoriser"</b> pour que ce soit automatique ensuite.';
        document.body.appendChild(aide);
        setTimeout(() => aide.remove(), 8000);
      }

      const num = (numero || '').replace(/\D/g, '');
      if (!num) return alert('Numéro invalide.');
      const msg = encodeURIComponent(message || 'Bonjour');
      // wa.me ouvre directement WhatsApp si l'app est installée
      setTimeout(() => { window.location.href = 'https://wa.me/229' + num + '?text=' + msg; }, 400);
    };
