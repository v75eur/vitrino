// Arrêt temporaire du site, décidé depuis l'admin
(async function() {
  if (!window.sb) return;
  const { data } = await window.sb.from('config').select('valeur').eq('cle', 'site').maybeSingle();
  let r = {};
  try { r = JSON.parse(data.valeur); } catch (e) {}
  if (!r.arret) return;
  const voile = document.createElement('div');
  voile.style.cssText = 'position:fixed; inset:0; z-index:9999; background:#fff; display:flex; align-items:center; justify-content:center; text-align:center; padding:24px; font-size:20px; font-weight:700; color:#0f172a;';
  voile.textContent = r.message || 'Linksh@p est en pause. Revenez bientôt.';
  document.body.appendChild(voile);
})();
