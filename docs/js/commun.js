const sb = window.supabase ? window.supabase.createClient(CONFIG.url, CONFIG.cle) : null;
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const prix = n => Number(n).toLocaleString('fr-FR') + ' F';
function numero(v){
  let n = String(v || '').replace(/[^0-9]/g, '');
  if (n.startsWith('229')) n = n.slice(3);
  if (n.length === 8 && !n.startsWith('01')) n = '01' + n;
  return n;
}
const email = v => numero(v) + '@' + CONFIG.domaine;
const slugifier = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'boutique';
function dire(texte){let b=$('.bulle');if(!b){b=document.createElement('div');b.className='bulle';document.body.append(b)}b.textContent=texte;b.hidden=false;clearTimeout(b.t);b.t=setTimeout(()=>b.hidden=true,4000)}
async function creerBoutique(uid,d){
  let slug=slugifier(d.nom);
  let {error}=await sb.from('v_boutiques').insert({...d,slug,proprietaire:uid});
  if(error&&error.code==='23505'){slug+='-'+Math.random().toString(36).slice(2,6);({error}=await sb.from('v_boutiques').insert({...d,slug,proprietaire:uid}))}
  if(error)throw error;
}
let invite=null;
const installee = () => matchMedia('(display-mode: standalone)').matches;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e});
async function installer(){
  if(installee())return dire('Vitrino est déjà installée.');
  if(!invite)return dire('Ouvre dans Chrome, puis menu ⋮ > Ajouter à l’écran d’accueil.');
  invite.prompt();await invite.userChoice;invite=null;
}
function porte(){
  if(installee()||sessionStorage.getItem('sans'))return;
  const v=document.createElement('div');v.className='porte';
  v.innerHTML='<img src="img/logo.svg" alt="" width="84" height="84"><h2>Installe Vitrino</h2><p>Ta boutique se gère dans l’application.</p><button class="btn">Installer</button><button class="lien">Continuer sans installer</button>';
  v.querySelector('.btn').onclick=installer;
  v.querySelector('.lien').onclick=()=>{sessionStorage.setItem('sans','1');v.remove()};
  addEventListener('appinstalled',()=>v.remove());
  document.body.append(v);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-installer]'))installer()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
