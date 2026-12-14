// ============ LIENSHP@ SUPABASE ============
(function() {
  if (!window.supabase || !window.LINKSH_CONFIG) return;
  window.sb = window.supabase.createClient(window.LINKSH_CONFIG.url, window.LINKSH_CONFIG.anonKey);

  // ---- Compression d'image (canvas → 800px, qualité 0.7) ----
  window.compresserImage = function(file, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round(height * (maxWidth / width));
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        canvas.toBlob(blob => {
          if (blob) resolve(new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), { type: 'image/jpeg' }));
          else reject(new Error("Compression échouée"));
        }, 'image/jpeg', quality);
      };
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  // ---- Enregistrer une visite (compteur réel) ----
  window.enregistrerVisite = async function(boutiqueId) {
    if (!window.sb) return;
    try {
      await window.sb.from('evenements').insert({ boutique_id: boutiqueId, type: 'visite' });
    } catch (e) { /* silencieux */ }
  };

  // ---- Lire le nombre total de visites ----
  window.lireVisites = async function(boutiqueId) {
    if (!window.sb) return 0;
    const { count } = await window.sb
      .from('evenements')
      .select('*', { count: 'exact', head: true })
      .eq('boutique_id', boutiqueId)
      .eq('type', 'visite');
    return count || 0;
  };

  // ---- Lire les clics ----
  window.lireClics = async function(boutiqueId) {
    if (!window.sb) return 0;
    const { count } = await window.sb
      .from('evenements')
      .select('*', { count: 'exact', head: true })
      .eq('boutique_id', boutiqueId)
      .eq('type', 'clic');
    return count || 0;
  };
})();
