(() => {
if (location.pathname.endsWith('/tableau.html')) {
  if (matchMedia('(display-mode: standalone)').matches) return;
  const z = document.createElement('div');
  z.style.cssText = 'margin:12px;padding:12px;border:2px solid #15803d;border-radius:12px;background:#f0fdf4;color:#0f172a;white-space:pre-line';
  z.textContent = '📲 Installe ton application Linksh@p\n1. Ouvre cette page avec Chrome.\n2. Touche « Installer mon application » (ou menu ⋮ puis « Ajouter à l’écran d’accueil »).\n3. Ouvre l’application et touche « Activer les notifications ».';
  document.body.prepend(z);
  return;
}
const zone = document.getElementById('boutique-contenu');
let fait = false;
const poser = () => {
  if (fait || !zone || !boutique) return;
  fait = true;
  const abs = u => new URL(u, location.href).href;
  const lien = abs('boutique.html?b=' + encodeURIComponent(boutique.slug));
  const m = { name: boutique.nom, short_name: boutique.nom.slice(0, 12), id: lien, start_url: lien, scope: abs('./'), display: 'standalone', theme_color: '#15803d', background_color: '#ffffff', icons: [{ src: abs('img/logo.svg'), sizes: 'any', type: 'image/svg+xml' }] };
  const l = document.querySelector('link[rel=manifest]');
  if (l) l.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(m));
};
if (zone) new MutationObserver(poser).observe(zone, { attributes: true });
poser();
})();
