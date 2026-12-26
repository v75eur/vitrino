// ---- RECHERCHE PRODUITS ----
    document.getElementById('recherche-produits').addEventListener('input', function() {
      const q = this.value.toLowerCase().trim();
      document.querySelectorAll('#grille-produits .produit-card').forEach(card => {
        const nom = (card.getAttribute('data-nom') || '').toLowerCase();
        card.style.display = nom.includes(q) ? '' : 'none';
      });
    });

    // ---- COPIER / PARTAGER ----
    function copierLien() {
      navigator.clipboard.writeText(location.href)
        .then(() => alert('Lien copié !'))
        .catch(() => alert('Impossible de copier.'));
    }
    window.copierLien = copierLien;

    async function partagerBoutique() {
      if (navigator.share) {
        try { await navigator.share({ title: 'Chez Awa - Linksh@p', url: location.href }); } catch(e) {}
      } else { copierLien(); }
    }
    window.partagerBoutique = partagerBoutique;

    // ---- CARTE ----
    const boutiqueLat = 6.3703, boutiqueLng = 2.3912;
    const carte = L.map('carte-client', { scrollWheelZoom: false, tap: true }).setView([boutiqueLat, boutiqueLng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, updateWhenIdle: true, keepBuffer: 2 }).addTo(carte);
    const marqueurBoutique = L.marker([boutiqueLat, boutiqueLng]).addTo(carte).bindPopup('<b>Chez Awa</b>');
    setTimeout(() => carte.invalidateSize(), 200);
    let marqueurClient = null, ligneItineraire = null, watchId = null;

    function pleinEcran() {
      document.getElementById('carte-client').classList.add('plein-ecran');
      document.body.classList.add('plein-ecran-actif');
      setTimeout(() => carte.invalidateSize(), 200);
    }
    function fermerPleinEcran() {
      document.getElementById('carte-client').classList.remove('plein-ecran');
      document.body.classList.remove('plein-ecran-actif');
      setTimeout(() => carte.invalidateSize(), 200);
    }
    function recentrerBoutique() { carte.setView([boutiqueLat, boutiqueLng], 16); marqueurBoutique.openPopup(); }
    window.pleinEcran = pleinEcran; window.fermerPleinEcran = fermerPleinEcran; window.recentrerBoutique = recentrerBoutique;

    async function localiser() {
      const statut = document.getElementById('statut-position');
      const infoEl = document.getElementById('itineraire-info');
      infoEl.style.display = 'none';
      if (!navigator.geolocation) { statut.textContent = "Géolocalisation non supportée."; return; }
      statut.textContent = "Recherche de ta position...";
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      let premierePosition = false;
      watchId = navigator.geolocation.watchPosition(async (pos) => {
        const userLat = pos.coords.latitude, userLng = pos.coords.longitude;
        if (marqueurClient) carte.removeLayer(marqueurClient);
        marqueurClient = L.marker([userLat, userLng], { icon: L.divIcon({ className: 'marqueur-client', html: '<div style="background:#15803d; width:18px; height:18px; border-radius:50%; border:3px solid white; box-shadow:0 0 8px rgba(0,0,0,0.4);"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }) }).addTo(carte).bindPopup('Votre position');
        if (!premierePosition) {
          premierePosition = true;
          carte.setView([userLat, userLng], 16);
          statut.textContent = "Position trouvée. Calcul de l'itinéraire...";
          await calculerItineraire(userLat, userLng);
        }
      }, (err) => {
        statut.textContent = err.code === 1 ? "Localisation refusée." : "Position indisponible.";
      }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
    }
    window.localiser = localiser;

    async function calculerItineraire(userLat, userLng) {
      const statut = document.getElementById('statut-position');
      const infoEl = document.getElementById('itineraire-info');
      const actionsEl = document.getElementById('itineraire-actions');
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${userLng},${userLat};${boutiqueLng},${boutiqueLat}?overview=full&geometries=geojson`;
        const res = await fetch(url);
        const data = await res.json();
        if (!data.routes || !data.routes[0]) { statut.textContent = "Itinéraire indisponible."; return; }
        const route = data.routes[0];
        const coords = route.geometry.coordinates.map(c => [c[1], c[0]]);
        if (ligneItineraire) carte.removeLayer(ligneItineraire);
        ligneItineraire = L.polyline(coords, { color: '#15803d', weight: 5, dashArray: '10, 10' }).addTo(carte);
        carte.fitBounds(ligneItineraire.getBounds(), { padding: [30, 30] });
        const distance = (route.distance / 1000).toFixed(2);
        const duree = Math.round(route.duration / 60);
        statut.textContent = "";
        infoEl.textContent = `🛣️ ${distance} km · environ ${duree} min en voiture`;
        infoEl.style.display = 'block';
        document.getElementById('lien-gmaps').href = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${boutiqueLat},${boutiqueLng}&travelmode=driving`;
        document.getElementById('lien-waze').href = `https://waze.com/ul?ll=${boutiqueLat},${boutiqueLng}&navigate=yes`;
        actionsEl.style.display = 'flex';
      } catch (e) { statut.textContent = "Erreur de calcul d'itinéraire."; }
    }

    async function capturerCarte() {
      const element = document.getElementById('zone-capture');
      const statut = document.getElementById('statut-position');
      statut.textContent = "Capture en cours...";
      try {
        const canvas = await html2canvas(element, { useCORS: true, allowTaint: true, backgroundColor: '#ffffff', scale: 2 });
        canvas.toBlob(blob => {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a'); a.href = url; a.download = 'linksh-location.png'; a.click();
          URL.revokeObjectURL(url);
          statut.textContent = "Image enregistrée !";
        }, 'image/png');
      } catch (e) { statut.textContent = "Erreur de capture."; }
    }
    window.capturerCarte = capturerCarte;

    async function partagerCarte() {
      const element = document.getElementById('zone-capture');
      const statut = document.getElementById('statut-position');
      statut.textContent = "Préparation du partage...";
      try {
        const canvas = await html2canvas(element, { useCORS: true, allowTaint: true, backgroundColor: '#ffffff', scale: 2 });
        canvas.toBlob(async blob => {
          const file = new File([blob], 'linksh-location.png', { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({ files: [file], title: 'Localisation Linksh@p', text: 'Chez Awa à Cotonou' });
              statut.textContent = "Partagé !";
            } catch (err) { if (err.name !== 'AbortError') statut.textContent = "Partage annulé."; }
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = 'linksh-location.png'; a.click();
            URL.revokeObjectURL(url);
            statut.textContent = "Partage non supporté, image téléchargée.";
          }
        }, 'image/png');
      } catch (e) { statut.textContent = "Erreur de partage."; }
    }
    window.partagerCarte = partagerCarte;
  
    // ---- OUVRIR DANS GOOGLE MAPS ----
    window.ouvrirGoogleMaps = function() {
      const url = `https://www.google.com/maps/dir/?api=1&destination=${boutiqueLat},${boutiqueLng}&travelmode=driving`;
      window.open(url, '_blank');
    };

    // ---- COPIER LE LIEN DE LA CARTE ----
    window.copierLienCarte = function() {
      const url = `https://www.openstreetmap.org/?mlat=${boutiqueLat}&mlon=${boutiqueLng}#map=16/${boutiqueLat}/${boutiqueLng}`;
      navigator.clipboard.writeText(url)
        .then(() => alert('Lien de la carte copié !'))
        .catch(() => alert('Impossible de copier le lien.'));
    };


    // Enregistrer la visite (si boutique réelle passée en paramètre ?b=ID)
    (async function() {
      const params = new URLSearchParams(location.search);
      const boutiqueId = params.get('id');
      if (boutiqueId && window.enregistrerVisite) {
        await window.enregistrerVisite(boutiqueId);
      }
      // Afficher le compteur si boutique réelle
      if (boutiqueId && window.lireVisites) {
        const n = await window.lireVisites(boutiqueId);
        const el = document.getElementById('compteur-visites');
        if (el) el.textContent = `👁️ ${n} visite${n > 1 ? 's' : ''}`;
      }
    })();


    
    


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
      window.location.href = 'https://wa.me/229' + num + '?text=' + msg;
    };
