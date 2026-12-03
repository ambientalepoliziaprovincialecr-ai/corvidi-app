// Verbali PL: tiene i file sul telefono per lavorare senza linea.
// Cambiare VERSIONE quando si aggiornano i modelli o la pagina.
var VERSIONE = 'verbali-v11b';
var FILE = ['./', './index.html', './moduli.json', './modelli1.zip', './modelli2.zip', './modelli3.zip', './jszip.min.js', './pdf.min.js', './pdf.worker.min.js', './visure.js', './ia.js', './accesso.js', './strumenti.js', './manifest.json', './icona192.png', './icona512.png'];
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
  // "Condividi -> Verbali PL" di un PDF: si tiene il file da parte e si apre l'app, che lo carica nel verbale aperto
  if (e.request.method === 'POST' && /\/ricevi-visura$/.test(new URL(e.request.url).pathname)) {
    e.respondWith(e.request.formData().then(function(fd){
      var files = fd.getAll('pdf');
      return caches.open('visure-in-arrivo').then(function(c){
        return Promise.all(files.map(function(f, i){
          if (!f || !f.size) return null;
          return c.put(new Request('./visura-in-arrivo/' + Date.now() + '_' + i + '_' + encodeURIComponent(f.name || 'visura.pdf')),
            new Response(f, {headers: {'Content-Type': 'application/pdf'}}));
        }));
      });
    }).catch(function(){}).then(function(){ return Response.redirect(new URL('./index.html?visura=1', self.registration.scope).href, 303); }));
    return;
  }
  if (e.request.method !== 'GET') return;
  if (/modelli\d\.zip|moduli\.json/.test(e.request.url)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function(r){ return r || fetch(e.request); }));
    return;
  }
  // pagina e programmi: sempre la versione nuova dal sito (niente copia vecchia del browser), se manca la linea quella salvata
  var richiesta = new URL(e.request.url).origin === self.location.origin ? new Request(e.request, {cache: 'no-cache'}) : e.request;
  e.respondWith(fetch(richiesta).then(function(r){
    if (r && r.ok) { var copia = r.clone(); caches.open(VERSIONE).then(function(c){ c.put(e.request, copia); }); }
    return r;
  }).catch(function(){ return caches.match(e.request, {ignoreSearch: true}); }));
});
