/* Cache offline do Futebol Carreira: com internet busca sempre a versão nova;
   sem internet abre a última versão baixada. */
const CACHE = 'fc-cache-v36';
const CORE = ['./','index.html','manifest.json','icon.svg','css/fonts.css','css/style.css',
  'js/icons.js','js/realdata.js','js/data.js','js/core.js','js/theme.js','js/attrs.js','js/scout.js','js/world.js','js/comps.js','js/calendar.js','js/awards.js','js/screens-start.js',
  'js/screens-coach.js','js/screens-player.js','js/screens-calendar.js','js/career.js','js/estaduais.js','js/fichas.js','js/negocia.js','js/perfil.js','js/sorteio.js','js/arrastar.js','js/rodada.js','js/var.js','js/match.js','js/match2d.js','js/match-extra.js', 'js/hub2.js', 'js/trophy3d.js', 'js/realplayers.js', 'js/customart.js', 'js/weather.js', 'js/watch.js', 'js/decide.js', 'js/worldmarket.js',
  'fonts/barlow-latin-400-normal.woff2','fonts/barlow-latin-500-normal.woff2','fonts/barlow-latin-600-normal.woff2','fonts/barlow-latin-700-normal.woff2',
  'fonts/barlow-condensed-latin-600-normal.woff2','fonts/barlow-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(()=>{})); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const req = e.request; if(req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(req.url, {cache:'no-cache'}).then(res => {
    if(res && res.ok){ const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); }
    return res;
  }).catch(() => caches.match(req, {ignoreSearch:true}).then(r => r || caches.match('index.html'))));
});
