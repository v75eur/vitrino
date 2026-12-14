// ============ LINKSH@P SUPABASE MODULE ============
(function() {
  if (!window.supabase || !window.LINKSH_CONFIG) return;
  window.sb = window.supabase.createClient(window.LINKSH_CONFIG.url, window.LINKSH_CONFIG.anonKey);

  // ---- Compression d'image ----
  window.compresserImage = function(file, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > maxWidth) { height = Math.round(height * (maxWidth / width)); width = maxWidth; }
        canvas.width = width; canvas.height = height;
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

  // ---- Upload d'une image compressée vers un bucket spécifique ----
  window.uploaderImage = async function(file, chemin, bucket = 'photos') {
    const compressed = await window.compresserImage(file);
    const { error } = await window.sb.storage.from(bucket).upload(chemin, compressed);
    if (error) throw error;
    const { data } = window.sb.storage.from(bucket).getPublicUrl(chemin);
    return data.publicUrl;
  };

  // ---- Enregistrer une visite ----
  window.enregistrerVisite = async function(boutiqueId) {
    if (!window.sb || !boutiqueId) return;
    try { await window.sb.from('evenements').insert({ boutique_id: boutiqueId, type: 'visite' }); } catch (e) {}
  };

  window.lireVisites = async function(boutiqueId) {
    if (!window.sb || !boutiqueId) return 0;
    const { count } = await window.sb.from('evenements').select('*', { count: 'exact', head: true }).eq('boutique_id', boutiqueId).eq('type', 'visite');
    return count || 0;
  };

  window.lireClics = async function(boutiqueId) {
    if (!window.sb || !boutiqueId) return 0;
    const { count } = await window.sb.from('evenements').select('*', { count: 'exact', head: true }).eq('boutique_id', boutiqueId).eq('type', 'clic');
    return count || 0;
  };
})();
