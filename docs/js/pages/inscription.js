// Ce que l'admin demande à l'inscription
const champs = { selfie: 'requis', cip: 'requis', impots: 'facultatif', devanture: 'requis', position: 'requis' };
let inscriptionOuverte = true;
(async function() {
  if (!window.sb) return;
  const { data } = await window.sb.from('config').select('valeur').eq('cle', 'inscription').maybeSingle();
  let r = {};
  try { r = JSON.parse(data.valeur); } catch (e) {}
  if (r.ouverte === false) {
    inscriptionOuverte = false;
    document.getElementById('form-inscription').textContent = r.message || 'Les inscriptions sont fermées pour le moment.';
    return;
  }
  Object.assign(champs, r.champs || {});
  const ids = { selfie: 'file-selfie', cip: 'file-cni', impots: 'file-impots', devanture: 'file-boutique', position: 'carte' };
  Object.entries(ids).forEach(([k, id]) => {
    const e = document.getElementById(id);
    const bloc = e.closest('.champ');
    if (champs[k] !== 'requis') e.required = false;
    if (champs[k] === 'cache') {
      bloc.style.display = 'none';
      const titre = bloc.previousElementSibling;
      if (titre && titre.classList.contains('section-titre') && (k === 'position' || k === 'devanture')) titre.style.display = 'none';
    }
    const label = bloc.querySelector('label');
    if (label && champs[k] === 'facultatif') label.textContent = label.textContent.replace('*', '(facultatif)');
  });
})();

function validerNumeroBenin(v) {
      const chiffres = (v || '').replace(/\D/g, '');
      return chiffres.length === 10 && chiffres.startsWith('01');
    }

    function apercuImage(input, apercuId) {
      const el = document.getElementById(apercuId);
      if (!el) return;
      el.innerHTML = "";
      if (input.files && input.files[0]) {
        const f = input.files[0];
        if (f.type.startsWith('image/')) {
          const img = document.createElement('img');
          img.src = URL.createObjectURL(f);
          el.appendChild(img);
        } else {
          const div = document.createElement('div');
          div.style.cssText = 'background:#f8fafc; border:2px dashed #cbd5e1; border-radius:10px; padding:16px; text-align:center; font-size:13px; color:#475569; font-weight:600;';
          div.textContent = '📄 ' + f.name;
          el.appendChild(div);
        }
      }
      majJauge();
    }

    function verifierForce() {
      const mdp = document.getElementById('mdp').value;
      const bars = [document.getElementById('bar1'), document.getElementById('bar2'), document.getElementById('bar3')];
      const texte = document.getElementById('force-texte');
      let score = 0;
      if (mdp.length >= 8) score++;
      if (/[A-Z]/.test(mdp) && /[a-z]/.test(mdp)) score++;
      if (/[0-9]/.test(mdp) && /[^A-Za-z0-9]/.test(mdp)) score++;
      bars.forEach(b => { b.className = 'force-bar'; b.style.background = '#e2e8f0'; });
      if (mdp.length === 0) { texte.textContent = "Entrez un mot de passe"; texte.style.color = "#64748b"; }
      else if (score === 1) { bars[0].classList.add('faible'); texte.textContent = "Faible"; texte.style.color = "#ef4444"; }
      else if (score === 2) { bars[0].classList.add('moyen'); bars[1].classList.add('moyen'); texte.textContent = "Moyen"; texte.style.color = "#f59e0b"; }
      else if (score >= 3) { bars.forEach(b => b.classList.add('fort')); texte.textContent = "Fort"; texte.style.color = "#22c55e"; }
      majJauge();
    }

    let carte = L.map('carte', { scrollWheelZoom: false, tap: true }).setView([6.3703, 2.3912], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(carte);
    let marqueur = null;

    function maPosition() {
      const aide = document.getElementById('coords-aide');
      if (!navigator.geolocation) { aide.textContent = "❌ Géolocalisation non supportée."; return; }
      aide.textContent = "🔍 Recherche de ta position...";
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude.toFixed(6), lng = pos.coords.longitude.toFixed(6);
          document.getElementById('latitude').value = lat;
          document.getElementById('longitude').value = lng;
          document.getElementById('gps-utilise').value = 'oui';
          if (marqueur) carte.removeLayer(marqueur);
          marqueur = L.marker([lat, lng]).addTo(carte);
          carte.setView([lat, lng], 17);
          aide.textContent = `✅ Position : ${lat}, ${lng}`;
          aide.style.color = "#15803d";
          majJauge();
        },
        (err) => {
          aide.textContent = err.code === 1 ? "❌ Localisation refusée." : "❌ Position indisponible.";
          aide.style.color = "#dc2626";
        },
        { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 }
      );
    }

    carte.on('click', e => {
      const lat = e.latlng.lat.toFixed(6), lng = e.latlng.lng.toFixed(6);
      document.getElementById('latitude').value = lat;
      document.getElementById('longitude').value = lng;
      document.getElementById('coords-aide').textContent = `Position : ${lat}, ${lng}`;
      if (marqueur) carte.removeLayer(marqueur);
      marqueur = L.marker([lat, lng]).addTo(carte);
      majJauge();
    });

    function majJauge() {
      function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ''; }
      function fval(id) { const el = document.getElementById(id); return el && el.files && el.files[0] ? el.files[0] : null; }
      const champs = [
        val('prenom'), val('nom'),
        validerNumeroBenin(val('numero')),
        val('mdp').length >= 8,
        val('mdp2') === val('mdp') && val('mdp').length >= 8,
        val('boutique-nom'), val('categorie'),
        fval('file-boutique'), val('latitude'),
        fval('file-selfie'), fval('file-cni'),
        document.getElementById('accepte-conditions')?.checked
      ];
      const remplis = champs.filter(Boolean).length;
      const pourcent = Math.round((remplis / champs.length) * 100);
      const fill = document.getElementById('jauge-fill');
      const txt = document.getElementById('jauge-pourcent');
      if (fill) fill.style.width = pourcent + '%';
      if (txt) txt.textContent = pourcent + ' %';
    }

    document.getElementById('form-inscription').addEventListener('input', majJauge);
    document.getElementById('form-inscription').addEventListener('change', majJauge);

    document.getElementById('form-inscription').addEventListener('submit', async e => {
      e.preventDefault();
      const erreurEl = document.getElementById('erreur');
      erreurEl.style.display = 'none';
      function err(msg) { erreurEl.textContent = msg; erreurEl.style.display = 'block'; window.scrollTo(0, 0); }
      const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };

      if (!validerNumeroBenin(val('numero'))) return err("Numéro WhatsApp invalide (10 chiffres commençant par 01).");
      const emailVal = val('email').toLowerCase();
      if (emailVal && !/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(emailVal)) return err("Adresse email invalide.");
      const mdp = val('mdp');
      if (mdp.length < 8) return err("Mot de passe : 8 caractères minimum.");
      if (!/[A-Z]/.test(mdp) || !/[a-z]/.test(mdp) || !/[0-9]/.test(mdp)) return err("Mot de passe : majuscule, minuscule et chiffre requis.");
      if (mdp !== val('mdp2')) return err("Les mots de passe ne correspondent pas.");
      if (!val('prenom')) return err("Prénom requis.");
      if (!val('nom')) return err("Nom requis.");
      if (!val('boutique-nom')) return err("Nom de boutique requis.");
      if (!val('categorie')) return err("Choisis une catégorie.");
      if (champs.devanture === 'requis' && !document.getElementById('file-boutique').files[0]) return err("Photo de devanture requise.");
      if (champs.position === 'requis' && !val('latitude')) return err("Clique sur la carte pour placer ta boutique.");
      if (champs.position === 'requis' && document.getElementById('gps-utilise').value !== 'oui') return err("Utilise ta position GPS réelle (bouton '📍 Utiliser ma position actuelle').");
      if (champs.selfie === 'requis' && !document.getElementById('file-selfie').files[0]) return err("Selfie requis.");
      if (champs.cip === 'requis' && !document.getElementById('file-cni').files[0]) return err("Photo CIP requise.");
      if (!document.getElementById('accepte-conditions').checked) return err("Tu dois accepter les règles.");

      if (!window.sb) return err("Connexion Supabase indisponible.");

      if (!inscriptionOuverte) return err("Les inscriptions sont fermées.");
  const { data: banni } = await window.sb.rpc('numero_banni', { n: val('numero').replace(/\D/g, '') });
  if (banni === true) return err("Ce numéro ne peut pas s'inscrire.");

  const btn = document.getElementById('btn-submit');
      btn.disabled = true;
      const dateAcceptation = new Date();

      try {
        btn.textContent = "Création du compte...";
        const numero = val('numero').replace(/\D/g, '');
        const emailSaisi = val('email').toLowerCase();
        const email = emailSaisi || (numero + '@vitrino.auth');
        const { data: authData, error: authError } = await window.sb.auth.signUp({ email, password: mdp });
        let userId = authData?.user?.id;
        if (authError) {
          // Inscription interrompue : on reprend avec le même mot de passe
          if (!/already registered/i.test(authError.message)) throw new Error("Compte : " + authError.message);
          const { data: reprise, error: rErr } = await window.sb.auth.signInWithPassword({ email, password: mdp });
          if (rErr) throw new Error("Ce compte existe déjà. Reprends avec le même mot de passe ou contacte le 0160315458.");
          userId = reprise.user.id;
        }
        const { data: dejaVendeur, error: e1 } = await window.sb.from('vendeurs').select('id').eq('id', userId).maybeSingle();
        const { data: dejaBoutique, error: e2 } = await window.sb.from('boutiques').select('id').eq('vendeur_id', userId).limit(1);
        if (e1 || e2) throw new Error("Connexion faible, réessaie.");
        if (dejaVendeur && dejaBoutique.length) {
          alert("Ton inscription est déjà enregistrée. Connecte-toi.");
          window.location.href = "connexion.html";
          return;
        }
        await new Promise(r => setTimeout(r, 500));

        btn.textContent = "Upload selfie...";
        const selfie = document.getElementById('file-selfie').files[0];
    const selfieUrl = selfie && champs.selfie !== 'cache' ? await window.uploaderImage(selfie, `${userId}/selfie-${Date.now()}.jpg`, 'selfies') : null;

        btn.textContent = "Upload CIP...";
        const cniFile = document.getElementById('file-cni').files[0];
        let cniUrl = null;
        if (!cniFile || champs.cip === 'cache') {}
        else if (cniFile.type.startsWith('image/')) {
          cniUrl = await window.uploaderImage(cniFile, `${userId}/cni-${Date.now()}.jpg`, 'cip');
        } else {
          const chemin = `${userId}/cni-${Date.now()}.${cniFile.name.split('.').pop()}`;
          const { error: upErr } = await window.sb.storage.from('cip').upload(chemin, cniFile);
          if (upErr) throw new Error("Upload CIP : " + upErr.message);
          cniUrl = window.sb.storage.from('cip').getPublicUrl(chemin).data.publicUrl;
        }

        btn.textContent = "Upload devanture...";
        const devanture = document.getElementById('file-boutique').files[0];
    const devantureUrl = devanture && champs.devanture !== 'cache' ? await window.uploaderImage(devanture, `${userId}/devanture-${Date.now()}.jpg`, 'photos') : null;

        let impotsUrl = null;
        const impots = document.getElementById('file-impots').files[0];
        if (impots) {
          const chemin = `${userId}/impots-${Date.now()}.${impots.name.split('.').pop()}`;
          const { error: iErr } = await window.sb.storage.from('cip').upload(chemin, impots);
          if (iErr) throw new Error("Justificatif : " + iErr.message);
          impotsUrl = window.sb.storage.from('cip').getPublicUrl(chemin).data.publicUrl;
        }
        btn.textContent = "Création du vendeur...";
        const { error: vErr } = dejaVendeur ? {} : await window.sb.from('vendeurs').insert({
          id: userId,
          email: emailSaisi || null,
          email_auth: email,
          nom: val('nom'),
          prenom: val('prenom'),
          numero,
          selfie_url: selfieUrl,
          cni_url: cniUrl,
          statut: 'en_attente',
          conditions_acceptees: true,
          date_acceptation: dateAcceptation.toISOString(),
          localisation_verifiee: document.getElementById('gps-utilise').value === 'oui',
          impots_url: impotsUrl
        });
        if (vErr) throw new Error("Vendeur : " + vErr.message);

        btn.textContent = "Création de la boutique...";
        const nomBoutique = val('boutique-nom');
        const slug = nomBoutique.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'boutique-' + Date.now();
        const fiche_boutique = {
          vendeur_id: userId, nom: nomBoutique, slug,
          categorie: val('categorie'), description: val('description'),
          photo_url: devantureUrl,
          latitude: parseFloat(val('latitude')),
          longitude: parseFloat(val('longitude')),
          whatsapp: numero, valide: false
        };
      let { error: bErr } = dejaBoutique.length ? {} : await window.sb.from('boutiques').insert(fiche_boutique);
      // Nom déjà pris : on ajoute un suffixe au lien de la boutique
      if (bErr && bErr.code === '23505') {
        fiche_boutique.slug = slug + '-' + Math.random().toString(36).slice(2, 6);
        ({ error: bErr } = await window.sb.from('boutiques').insert(fiche_boutique));
      }
        if (bErr) throw new Error("Boutique : " + bErr.message);

        const fiche = document.createElement('a');
        fiche.href = URL.createObjectURL(new Blob([`Linksh@p\nBoutique : ${nomBoutique}\nIdentifiant : ${numero}\nEmail : ${emailSaisi || '-'}\nNe montre ce fichier à personne.\nContact : 0160315458\n`], { type: 'text/plain' }));
        fiche.download = 'identifiants-linkshp.txt';
        fiche.click();
        alert("✅ Vos informations ont été envoyées !\n\n📱 Le service vous contactera sur WhatsApp.\n\n📞 Contact : 0160315458");
        window.location.href = "connexion.html";
      } catch (e) {
        err("Erreur : " + e.message);
      } finally {
        btn.disabled = false; btn.textContent = "Envoyer ma demande";
      }
    });

    majJauge();
