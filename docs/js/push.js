(async () => {
const page = location.pathname.split('/').pop().replace('.html', '');
const CLE = 'BMpKFfyg2vBQl1TwYVyqYypLEawJeu0WA6BfyyOT1BJW2j8Yy5M3hz3IMoQiXYJoGjct2Ek9d2ENaBe7kx--hGw';
const el = (tag, parent, texte) => { const e = document.createElement(tag); e.textContent = texte || ''; e.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin:6px 0;padding:10px;border-radius:8px;border:1px solid #cbd5e1'; parent.appendChild(e); return e; };
const sw = 'serviceWorker' in navigator ? await navigator.serviceWorker.register('sw.js') : null;
let invite = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); invite = e; });

if (page === 'tableau' || page === 'admin') {
  const z = document.createElement('div'); z.style.margin = '12px'; document.body.prepend(z);
  el('button', z, '📲 Installer mon application').onclick = () => invite ? invite.prompt() : alert('Ouvre le menu du navigateur puis « Ajouter à l\'écran d\'accueil ».');
  el('button', z, '🔔 Activer les notifications').onclick = async () => {
    try {
      if (!sw || !window.PushManager) throw new Error('Ce navigateur ne gère pas les notifications.');
      if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications refusées dans le navigateur.');
      const reg = await navigator.serviceWorker.ready;
      const cle = Uint8Array.from(atob(CLE.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: cle });
      const { error } = await window.sb.rpc('enregistrer_push', { s: sub.toJSON() });
      if (error) throw error;
      alert('✅ Notifications activées');
    } catch (e) { alert(e.message); }
  };
}
if (page === 'admin') {
  const { data: admin } = await window.sb.rpc('is_admin');
  if (!admin) return;
  const zone = document.getElementById('admin-push-zone') || document.body;
  const z = document.createElement('div'); z.style.margin = '0'; zone.appendChild(z);
  z.style.cssText = 'padding:14px;border:2px solid #15803d;border-radius:12px;background:#fff;color:#0f172a;';
  el('h3', z, '🔔 Message à tous les vendeurs');
  const titre = el('input', z), message = el('textarea', z), b = el('button', z, 'Envoyer');
  titre.placeholder = 'Titre'; message.placeholder = 'Message';
  b.onclick = async () => {
    if (!message.value.trim() || !confirm('Envoyer à tous ?')) return;
    b.disabled = true;
    const { data, error } = await window.sb.functions.invoke('envoyer', { body: { titre: titre.value, message: message.value } });
    alert(error ? 'Erreur : ' + error.message : '✅ Envoyé à ' + data.envoyes + ' appareil(s)');
    b.disabled = false;
  };
}
})();
