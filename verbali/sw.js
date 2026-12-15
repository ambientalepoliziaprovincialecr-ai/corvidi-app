// Verbali PL: tiene i file sul telefono per lavorare senza linea.
// Cambiare VERSIONE quando si aggiornano la pagina, i programmi o moduli.json.
// Cambiare MODELLI solo quando cambiano modelli1/2/3.zip (22 MB): cosi' gli aggiornamenti normali non li riscaricano.
var VERSIONE = 'verbali-v19d';
var MODELLI = 'verbalimodelli-1';
var ZIP = ['./modelli1.zip', './modelli2.zip', './modelli3.zip'];
// 05/12 v15: documenti PDF (guide + prontuario 4 MB) in una cache a parte: cambiare DOC solo se cambiano i PDF
var DOC = 'verbalidoc-1';
var SB = 'sb-2';   // 14/12: cambiare quando cambiano i PDF della sospensione breve
var DOCS = ['./doc/guida_monopattini.pdf', './doc/guida_sequestro.pdf', './doc/prontuario_cds_2026.pdf', './doc/sb/sospensione_breve_tutte.pdf'].concat(["6", "143", "145", "146", "147", "148", "149", "154", "171", "172", "173", "174", "176", "186-bis", "191"].map(function(a){ return './doc/sb/sospensione_breve_art' + a + '.pdf'; }));
var FILE = ['./', './index.html', './moduli.json', './jszip.min.js', './pdf.min.js', './pdf.worker.min.js', './visure.js', './ia.js', './accesso.js', './strumenti.js', './comuni_gdp.js', './stampa.js', './jspdf.umd.min.js', './cartaceo_dati.js', './cartaceo.js', './atti.js', './guida_pagopa.html', './compila_mypay.user.js', './manifest.json', './icona192.png', './icona512.png', './guida_monopattini.png', './guida_sequestro.png'];
var ATTESA_RETE = 3000; // con poca linea, dopo 3 secondi si usa la copia sul telefono

self.addEventListener('install', function(e){
  e.waitUntil(Promise.all([
    // 07/12 v17: sempre la copia nuova dal sito (non quella vecchia tenuta dal browser)
    caches.open(VERSIONE).then(function(c){ return c.addAll(FILE.map(function(u){ return new Request(u, {cache: 'reload'}); })); }),
    // i modelli: se ci sono gia' non si toccano; al primo passaggio dalla v11b si copiano dalla cache vecchia 'verbali-...'
    // (stessi file); se cambia MODELLI si riscaricano dal sito
    // i PDF: se il download non riesce l'app si installa lo stesso, si prendono alla prima apertura
    // 14/12 v18e: i PDF della sospensione breve cambiati (riquadro BREVE o PREFETTO?): si riscaricano solo quelli (SB), il prontuario resta
    caches.open(DOC).then(function(d){
      return d.match('./doc/sb/__ver').then(function(v){ return v ? v.text() : ''; }).then(function(ver){
        var rinnova = (ver !== SB), tuttiOk = true;
        return Promise.all(DOCS.map(function(u){
          var vecchio = rinnova && u.indexOf('/sb/') >= 0;
          return (vecchio ? Promise.resolve(null) : d.match(u)).then(function(gia){ return gia || d.add(new Request(u, {cache: 'reload'})); }).catch(function(){ tuttiOk = false; });
        })).then(function(){ if (rinnova && tuttiOk) return d.put('./doc/sb/__ver', new Response(SB)); });
      });
    }),
    caches.open(MODELLI).then(function(m){
      return caches.keys().then(function(nomi){
        var vecchie = nomi.filter(function(n){ return n.indexOf('verbali-') === 0; });
        var primaVolta = !nomi.some(function(n){ return n.indexOf('verbalimodelli-') === 0; });   // modelli cambiati: sempre dal sito
        return Promise.all(ZIP.map(function(z){
          return m.match(z).then(function(gia){
            if (gia) return null;
            var cerca = vecchie.reduce(function(p, n){
              return p.then(function(r){ return r || caches.open(n).then(function(c){ return c.match(z, {ignoreSearch: true}); }); });
            }, Promise.resolve(null));
            // 07/12 v17: se la pagina li ha appena scaricati li prende dalla memoria del browser (niente secondo download da 22 MB)
            return cerca.then(function(vecchio){ return vecchio ? m.put(z, vecchio) : m.add(new Request(z, {cache: primaVolta ? 'force-cache' : 'reload'})); });
          });
        }));
      });
    })
  ]).then(function(){ return self.skipWaiting(); }));
});
self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(k){
    return Promise.all(k.filter(function(n){
      return (n.indexOf('verbali-') === 0 && n !== VERSIONE) || (n.indexOf('verbalimodelli-') === 0 && n !== MODELLI) || (n.indexOf('verbalidoc-') === 0 && n !== DOC);
    }).map(function(n){ return caches.delete(n); }));
  }).then(function(){ return self.clients.claim(); }));
});

function conTempo(p, ms){
  return new Promise(function(ok, no){
    var t = setTimeout(function(){ no(new Error('lento')); }, ms);
    p.then(function(r){ clearTimeout(t); ok(r); }, function(err){ clearTimeout(t); no(err); });
  });
}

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
  // modelli (22 MB) e moduli.json: sempre dalla copia sul telefono
  if (/modelli\d\.zip/.test(e.request.url)) {
    e.respondWith(caches.open(MODELLI).then(function(m){
      return m.match(e.request, {ignoreSearch: true}).then(function(r){
        return r || caches.match(e.request, {ignoreSearch: true}).then(function(v){
          return v || fetch(e.request).then(function(n){ if (n && n.ok) m.put(e.request, n.clone()); return n; });
        });
      });
    }));
    return;
  }
  if (/\/doc\/.+\.pdf/.test(e.request.url)) {
    e.respondWith(caches.open(DOC).then(function(d){
      return d.match(e.request, {ignoreSearch: true}).then(function(r){
        return r || fetch(e.request).then(function(n){ if (n && n.ok) d.put(e.request, n.clone()); return n; });
      });
    }));
    return;
  }
  if (/moduli\.json/.test(e.request.url)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(function(r){ return r || fetch(e.request); }));
    return;
  }
  // pagina e programmi: prima la versione nuova dal sito; se la linea e' assente o troppo lenta (3 s) la copia salvata.
  // La richiesta al sito continua comunque e aggiorna la copia per la volta dopo.
  var stesso = new URL(e.request.url).origin === self.location.origin;
  // 07/12 v17: le richieste esterne (accesso Google, script, IA) NON si tengono: una vecchia risposta "accesso ok"
  // non deve mai far entrare senza linea
  if (!stesso) return;
  var richiesta = new Request(e.request, {cache: 'no-cache'});
  var rete = fetch(richiesta).then(function(r){
    if (r && r.ok) { var copia = r.clone(); caches.open(VERSIONE).then(function(c){ c.put(e.request, copia); }); }
    return r;
  });
  e.respondWith(conTempo(rete, ATTESA_RETE).catch(function(){
    return caches.match(e.request, {ignoreSearch: true}).then(function(c){ return c || rete; });
  }));
  e.waitUntil(rete.then(function(){}, function(){}));
});
