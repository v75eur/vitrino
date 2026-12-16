let userId = null;

    function afficherErreur(msg) {
      const el = document.getElementById('erreur');
      el.textContent = msg;
      el.style.display = 'block';
    }

    document.getElementById('form-connexion').addEventListener('submit', async e => {
      e.preventDefault();
      const el = document.getElementById('erreur');
      el.style.display = 'none';
      const btn = document.getElementById('btn-submit');
      btn.disabled = true; btn.textContent = "Connexion...";

      try {
        const identifiant = document.getElementById('identifiant').value.trim().toLowerCase();
        const mdp = document.getElementById('mdp').value;

        // Si c'est un numéro (10 chiffres), on cherche l'email_auth correspondant
        let email = identifiant;
        if (/^\d{10}$/.test(identifiant.replace(/\D/g, ''))) {
          const numero = identifiant.replace(/\D/g, '');
          // On essaie l'email technique interne
          email = numero + '@vitrino.auth';
        }

        const { data: authData, error: authErr } = await window.sb.auth.signInWithPassword({ email, password: mdp });
        if (authErr) throw new Error("Email ou mot de passe incorrect.");
        userId = authData.user.id;

        // Vérifier le profil du vendeur
        const { data: vendeur, error: vErr } = await window.sb.from('vendeurs').select('*').eq('id', userId).maybeSingle();
        if (vErr) throw new Error("Erreur chargement profil : " + vErr.message);
        if (!vendeur) {
          afficherErreur("Aucun profil vendeur trouvé. Refais ton inscription.");
          btn.disabled = false; btn.textContent = "Se connecter";
          return;
        }

        // Vérifier les champs obligatoires manquants ou obsolètes
        const emailAncienFormat = !vendeur.email || /^\d+@linkshp\./.test(vendeur.email) || !vendeur.email.includes('@gmail') && !vendeur.email.includes('@yahoo') && !vendeur.email.includes('@outlook');
        const numeroManquant = !vendeur.numero || vendeur.numero.length < 10;
        const doitMettreAJour = emailAncienFormat || numeroManquant;

        if (doitMettreAJour) {
          // Afficher l'écran de mise à jour
          document.getElementById('etape-connexion').style.display = 'none';
          document.getElementById('etape-maj').style.display = 'block';
          document.getElementById('maj-email').value = emailAncienFormat ? '' : vendeur.email;
          document.getElementById('maj-numero').value = vendeur.numero || '';
          return;
        }

        // Sinon, redirection vers le tableau de bord
        window.location.href = 'tableau.html';

      } catch (err) {
        afficherErreur(err.message);
      }
      btn.disabled = false; btn.textContent = "Se connecter";
    });

    document.getElementById('form-maj').addEventListener('submit', async e => {
      e.preventDefault();
      const el = document.getElementById('erreur-maj');
      el.style.display = 'none';
      const btn = document.getElementById('btn-maj');
      btn.disabled = true; btn.textContent = "Mise à jour...";

      try {
        const email = document.getElementById('maj-email').value.trim().toLowerCase();
        const numero = document.getElementById('maj-numero').value.replace(/\D/g, '');

        // Validations
        if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) throw new Error("Adresse email invalide.");
        if (!email.endsWith('@gmail.com') && !email.endsWith('@yahoo.com') && !email.endsWith('@outlook.com')) throw new Error("Utilise @gmail.com, @yahoo.com ou @outlook.com.");
        if (numero.length !== 10 || !numero.startsWith('01')) throw new Error("Numéro invalide (10 chiffres commençant par 01).");

        // Mettre à jour Supabase Auth (email) si changé
        const { data: userData } = await window.sb.auth.getUser();
        if (userData.user.email !== email) {
          const { error: authUpErr } = await window.sb.auth.updateUser({ email });
          if (authUpErr) throw new Error("Erreur changement email : " + authUpErr.message);
          el.textContent = "Un email de confirmation a été envoyé à ta nouvelle adresse. Vérifie ta boîte mail (Gmail).";
          el.style.background = '#fef3c7'; el.style.color = '#92400e'; el.style.display = 'block';
          setTimeout(() => { window.location.href = 'tableau.html'; }, 3000);
          return;
        }

        // Mettre à jour la table vendeurs
        const { error: vUpErr } = await window.sb.from('vendeurs').update({ email, numero }).eq('id', userId);
        if (vUpErr) throw new Error("Erreur mise à jour vendeur : " + vUpErr.message);

        window.location.href = 'tableau.html';

      } catch (err) {
        el.textContent = err.message;
        el.style.display = 'block';
      }
      btn.disabled = false; btn.textContent = "Mettre à jour mon profil";
    });
