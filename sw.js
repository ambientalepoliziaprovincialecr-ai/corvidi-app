// 16/12/2026 APP VERBALI SOSPESA: questo service worker sostituisce quello dell'app.
// Al primo controllo il telefono lo scarica: cancella i file salvati dell'app (NON i verbali fatti),
// si toglie da solo e ricarica la pagina, che ora mostra l'avviso "App Verbali sospesa".
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(k){
      return Promise.all(k.filter(function(n){ return /^(verbali|visure-in-arrivo)/.test(n); }).map(function(n){ return caches.delete(n); }));
    }).then(function(){ return self.registration.unregister(); })
    .then(function(){ return self.clients.matchAll({type: 'window'}); })
    .then(function(cc){ cc.forEach(function(c){ if (/\/verbali\/|\/corvidi-app\/(index\.html)?([?#]|$)/.test(c.url)) { try { c.navigate(c.url); } catch(e){} } }); })   // solo le pagine di Verbali, mai le altre app
    .catch(function(){})
  );
});
