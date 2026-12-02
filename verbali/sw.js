// Verbali PL: tiene i file sul telefono per lavorare senza linea.
// Cambiare VERSIONE quando si aggiornano i modelli o la pagina.
var VERSIONE = 'verbali-v2';
var FILE = ['./', './index.html', './moduli.json', './modelli1.zip', './modelli2.zip', './modelli3.zip', './jszip.min.js', './pdf.min.js', './pdf.worker.min.js', './visure.js', './strumenti.js', './manifest.json', './icona192.png', './icona512.png'];
self.addEventListener('install', function(e){
  e.waitUntil(caches.open(VERSIONE).then(function(c){ return c.addAll(FILE); }).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(k){
    return Promise.all(k.filter(function(n){ return n.indexOf('verbali-') === 0 && n !== VERSIONE; }).map(function(n){ return caches.delete(n); }));
  }).then(function(){ return self.clients.claim(); }));
});
// modelli1-3.zip (22 MB) e moduli.json: sempre dalla copia sul telefono (si riscaricano solo cambiando VERSIONE).
// Il resto: prima la rete (cosi' arrivano gli aggiornamenti), se manca la linea la copia salvata.
self.addEventListener('fetch', function(e){
  if (e.request.method !== 'GET') return;
  if (/modelli\d\.zip|moduli\.json/.test(e.request.url)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function(r){ return r || fetch(e.request); }));
    return;
  }
  e.respondWith(fetch(e.request).then(function(r){
    if (r && r.ok) { var copia = r.clone(); caches.open(VERSIONE).then(function(c){ c.put(e.request, copia); }); }
    return r;
  }).catch(function(){ return caches.match(e.request, {ignoreSearch: true}); }));
});
