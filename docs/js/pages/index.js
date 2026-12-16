// ---- PLACES DISPONIBLES ----
    (async function() {
      const el = document.getElementById('places-dispo');
      try {
        if (!window.sb) { el.textContent = 'Places disponibles : information indisponible.'; return; }
        const { data: cfg } = await window.sb.from('config').select('valeur').eq('cle', 'max_vendeurs').maybeSingle();
        const max = cfg ? parseInt(cfg.valeur) : 80;
        const { count } = await window.sb.from('vendeurs').select('*', { count: 'exact', head: true });
        const inscrits = count || 0;
        const restantes = Math.max(0, max - inscrits);
        if (restantes === 0) {
          el.textContent = '⚠️ Toutes les places sont prises pour le moment.';
          el.style.background = '#fee2e2'; el.style.color = '#dc2626'; el.style.borderColor = '#fecaca';
        } else {
          el.textContent = `✅ ${restantes} place${restantes > 1 ? 's' : ''} disponible${restantes > 1 ? 's' : ''} sur ${max} vendeurs`;
        }
      } catch (e) {
        el.textContent = 'Places disponibles : information indisponible.';
      }
    })();

    // ---- CASE A COCHER : affiche/masque les boutons ----
    const accepteRegles = document.getElementById('accepte-regles');
    const actionsHero = document.getElementById('actions-hero');
    const msgCase = document.getElementById('msg-case');

    function majBoutons() {
      if (accepteRegles.checked) {
        actionsHero.style.opacity = '1';
        actionsHero.style.pointerEvents = 'auto';
        msgCase.style.display = 'none';
        sessionStorage.setItem('regles_acceptees', '1');
      } else {
        actionsHero.style.opacity = '0.3';
        actionsHero.style.pointerEvents = 'none';
        msgCase.style.display = 'block';
        sessionStorage.removeItem('regles_acceptees');
      }
    }

    accepteRegles.addEventListener('change', majBoutons);

    // Si déjà accepté dans cette session
    if (sessionStorage.getItem('regles_acceptees') === '1') {
      accepteRegles.checked = true;
    }
    majBoutons();
