// ==UserScript==
// @name         Verbali PL - Compila PagoPA
// @namespace    verbali-pl-cremona
// @version      1.0
// @description  Compila MyPay (violazioni CdS) con i dati del verbale aperto dall'app Verbali PL. Come l'estensione del PC.
// @match        https://pagamentinlombardia.servizirl.it/mypay4/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
// 02/12/2026: per Firefox sul telefono (Tampermonkey). Parte da solo se l'indirizzo ha i dati del verbale (#vpagopa=...)
// e carica il compilatore aggiornato dall'app (compila_mypay.js), lo stesso del segnalibro di Chrome.
(function () {
  if (!/[#&]vpagopa=/.test(location.hash)) return;
  var s = document.createElement('script');
  s.src = 'https://ambientalepoliziaprovincialecr-ai.github.io/corvidi-app/verbali/compila_mypay.js?' + Date.now();
  (document.body || document.documentElement).appendChild(s);
})();
