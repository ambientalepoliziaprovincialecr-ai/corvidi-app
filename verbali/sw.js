// Pulizia: toglie dai telefoni i file salvati di una vecchia pagina non piu' in uso e si toglie da solo.
self.addEventListener('install', function(){ self.skipWaiting(); });
self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(k){
      return Promise.all(k.filter(function(n){ return /^(verbali|visure-in-arrivo)/.test(n); }).map(function(n){ return caches.delete(n); }));
    }).then(function(){ return self.registration.unregister(); })
    .then(function(){ return self.clients.matchAll({type: 'window'}); })
    .then(function(cc){ cc.forEach(function(c){ if (/\/verbali\/|\/corvidi-app\/(index\.html)?([?#]|$)/.test(c.url)) { try { c.navigate(c.url); } catch(e){} } }); })
    .catch(function(){})
  );
});
