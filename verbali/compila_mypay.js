// Compilatore MyPay per il CELLULARE (02/12/2026) = stessa cosa dell'estensione Chrome "Verbali CdS - Compila PagoPA" del PC.
// Sul telefono Chrome non accetta estensioni: lo lancia un SEGNALIBRO (preferito) "PagoPA compila"
//   javascript:(function(){var s=document.createElement('script');s.src='https://ambientalepoliziaprovincialecr-ai.github.io/corvidi-app/verbali/compila_mypay.js?'+Date.now();document.body.appendChild(s)})()
// L'app verbali apre MyPay con i dati dopo il # (#vpagopa=...): la parte dopo # non arriva mai al sito.
(function () {
  if (window.__vpagopaInCorso) return;
  var avviso = function (testo, ok) {
    var box = document.createElement('div');
    box.textContent = testo;
    box.style.cssText = 'position:fixed;top:12px;left:50%;transform:translateX(-50%);width:90%;max-width:520px;z-index:2147483647;padding:14px 18px;border-radius:8px;font:16px Arial,sans-serif;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.3);background:' + (ok ? '#1e6e3c' : '#b3261e');
    box.onclick = function () { box.remove(); };
    document.documentElement.appendChild(box);
    setTimeout(function () { box.remove(); }, ok ? 15000 : 30000);
  };
  if (!/pagamentinlombardia\.servizirl\.it/.test(location.hostname)) { avviso('PagoPA: questo segnalibro va usato sulla pagina MyPay aperta dall app verbali', false); return; }
  var m = location.hash.match(/[#&]vpagopa=([^&]+)/);
  var d = null;
  try {
    if (m) {
      var b = atob(decodeURIComponent(m[1]).replace(/-/g, '+').replace(/_/g, '/'));
      d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); })));
      try { sessionStorage.setItem('vpagopa', JSON.stringify(d)); } catch (e) { }
      // 07/12 v17: nome e codice fiscale via dall'indirizzo (non restano nella cronologia)
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { }
    } else {
      d = JSON.parse(sessionStorage.getItem('vpagopa') || 'null');   // il # e' gia' stato tolto: uso i dati salvati in questa scheda
    }
  } catch (e) { d = null; }
  if (!d || !d.voci || !d.voci.length) { avviso('PagoPA: non trovo i dati del verbale. Apri MyPay dal tasto PagoPA dell app verbali, poi usa il segnalibro.', false); return; }
  // 07/12 v17: un avviso gia' mandato al carrello (anche senza risposta dal sito) non si rimanda: niente pagamenti doppi
  var FATTI = 'vpagopa_fatti';
  var leggiFatti = function () { try { var f = JSON.parse(localStorage.getItem(FATTI) || '{}'), ora = Date.now(); for (var k in f) if (ora - f[k] > 6 * 3600000) delete f[k]; return f; } catch (e) { return {}; } };
  var chiaveVoce = function (v) { return d.cf + '|' + v.causale + '|' + v.importo; };
  var segnaFatto = function (v) { try { var f = leggiFatti(); f[chiaveVoce(v)] = Date.now(); localStorage.setItem(FATTI, JSON.stringify(f)); } catch (e) { } };
  var giaFatti = leggiFatti();
  var doppie = d.prova ? [] : d.voci.filter(function (v) { return giaFatti[chiaveVoce(v)]; });
  if (doppie.length) {
    var hh = new Date(giaFatti[chiaveVoce(doppie[0])]);
    try { sessionStorage.removeItem('vpagopa'); } catch (e) { }
    avviso('PagoPA: questo avviso (EUR ' + doppie[0].importo + ') l ho gia mandato al carrello alle ' + ('0' + hh.getHours()).slice(-2) + ':' + ('0' + hh.getMinutes()).slice(-2) + '. Controlla il CARRELLO: se c e gia non rifarlo. Se non c e, compila a mano.', false);
    return;
  }
  window.__vpagopaInCorso = true;
  if (!/(^|; )cookiebar=/.test(document.cookie)) document.cookie = 'cookiebar=CookieDisallowed; path=/; max-age=31536000';

  var sleep = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var byLabel = function (re) {
    var ff = document.querySelectorAll('mat-form-field');
    for (var i = 0; i < ff.length; i++) {
      var l = ff[i].querySelector('mat-label,label');
      if (l && re.test(l.innerText.trim())) { var inp = ff[i].querySelector('input'); if (inp) return inp; }
    }
    return null;
  };
  var byId = function (id) { return document.getElementById(id) || document.querySelector('[formcontrolname="' + id + '"]') || document.querySelector('input[name="' + id + '"]'); };
  var set = function (el, v) {
    el.focus();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('blur', { bubbles: true }));
  };
  var bottoni = function (sez) { return Array.prototype.slice.call((sez || document).querySelectorAll('button')); };
  var toasts = function () { return Array.prototype.slice.call(document.querySelectorAll('#toast-container .toast, .ngx-toastr')); };

  var compilaModulo = async function (v) {
    var mancano = [];
    [[/^Nome e Cognome\/Ragione/i, d.nome], [/^Codice Fiscale\/Partita/i, d.cf], [/^Verbale per infrazione/i, v.causale], [/^Importo/i, v.importo]].forEach(function (x) {
      var el = byLabel(x[0]); if (el) set(el, x[1]); else mancano.push(String(x[0]));
    });
    var giur = /^\d{11}$/.test(d.cf);
    var bt = bottoni().find(function (b) { return b.innerText.trim() === (giur ? 'Giuridica' : 'Fisica'); });
    if (bt) { bt.click(); await sleep(400); }
    [['sys_intestatario_anagrafica', d.nome], ['sys_intestatario_codiceIdentificativoUnivoco', d.cf], ['sys_intestatario_email', d.email]].forEach(function (x) {
      var el = byId(x[0]); if (el) set(el, x[1]); else mancano.push(x[0]);
    });
    return mancano;
  };

  var compila = async function () {
    var out = { voci: [], errore: '' };
    for (var k = 0; k < 60 && !byLabel(/^Importo/i); k++) await sleep(500);
    if (!byLabel(/^Importo/i)) { out.errore = 'la pagina MyPay non ha caricato il modulo'; return out; }
    for (var n = 0; n < d.voci.length; n++) {
      var v = d.voci[n];
      if (n > 0) {
        var reset = bottoni().find(function (b) { return /^\s*Reset\s*$/i.test(b.innerText); });
        if (reset) reset.click();
        for (k = 0; k < 20 && !bottoni().some(function (b) { return /Aggiungi al carrello/i.test(b.innerText); }); k++) await sleep(300);
        for (k = 0; k < 20 && !byLabel(/^Importo/i); k++) await sleep(300);
      }
      var mancano = await compilaModulo(v);
      if (mancano.length) { out.errore = 'campi non trovati: ' + mancano.join(', '); break; }
      if (d.prova) { out.voci.push({ importo: v.importo, ok: true, messaggio: 'prova: compilato, non aggiunto' }); continue; }
      await sleep(600);
      var add = bottoni().find(function (b) { return /Aggiungi al carrello/i.test(b.innerText); });
      if (!add) { out.errore = 'non trovo il tasto "Aggiungi al carrello"'; break; }
      if (add.disabled) {
        var errs = Array.prototype.slice.call(document.querySelectorAll('mat-error')).map(function (e) { return e.innerText.trim(); }).filter(Boolean);
        out.errore = 'il sito non accetta i dati: ' + (errs.join('; ') || 'campo non valido'); break;
      }
      toasts().forEach(function (t) { t.remove(); });
      segnaFatto(v);
      add.click();
      var t = null;
      for (k = 0; k < 60 && !t; k++) { await sleep(500); t = toasts()[0] || null; }
      var testo = t ? t.innerText.replace(/\s+/g, ' ').trim() : '';
      var ok = !!t && !/error|warning/i.test(t.className);
      out.voci.push({ importo: v.importo, ok: ok, messaggio: testo || 'nessuna risposta dal sito' });
      if (!ok && t) { try { var f2 = leggiFatti(); delete f2[chiaveVoce(v)]; localStorage.setItem(FATTI, JSON.stringify(f2)); } catch (e) { } }   // rifiutato dal sito: si puo' rifare
      if (!ok) { out.errore = t ? 'avviso da ' + v.importo + ' non aggiunto: ' + testo : 'il sito non ha risposto: controlla il CARRELLO prima di riprovare (l avviso da ' + v.importo + ' potrebbe essere gia dentro)'; break; }
      await sleep(800);
    }
    if (!out.errore && !d.prova) {
      try { sessionStorage.removeItem('vpagopa'); } catch (e) { }   // fatto: non rifarlo per sbaglio
      var link = bottoni().find(function (a) { return /Vai al carrello/i.test(a.innerText); }) ||
        Array.prototype.slice.call(document.querySelectorAll('a, button')).find(function (a) { return /^\s*\d*\s*Carrello\s*$/i.test(a.innerText); });
      if (link) link.click();
      var fc = function (nm) { return document.querySelector('input[formcontrolname="' + nm + '"]'); };
      for (k = 0; k < 40 && !fc('versante_anagrafica'); k++) await sleep(500);
      if (fc('versante_anagrafica')) {
        var giur = /^\d{11}$/.test(d.cf);
        var sez = fc('versante_anagrafica').closest('form') || document;
        var bt = bottoni(sez).find(function (b) { return b.innerText.trim() === (giur ? 'Giuridica' : 'Fisica'); });
        if (bt) { bt.click(); await sleep(400); }
        [['versante_anagrafica', d.nome], ['versante_codiceIdentificativoUnivoco', d.cf], ['versante_email', d.email]].forEach(function (x) {
          var el = fc(x[0]); if (el && !el.value) set(el, x[1]);
        });
      }
    }
    return out;
  };

  avviso('PagoPA: compilo...', true);
  compila().then(function (r) {
    window.__vpagopaInCorso = false;
    window.__vpagopaRisultato = r;
    if (r.errore) avviso('PagoPA: ' + r.errore + ' - completa a mano', false);
    else if (d.prova) avviso('PagoPA PROVA: modulo compilato (' + r.voci.map(function (v) { return 'EUR ' + v.importo; }).join(' + ') + '), niente nel carrello', true);
    else avviso('PagoPA: nel carrello EUR ' + r.voci.map(function (v) { return v.importo; }).join(' + ') + '. Premi Avanti, scrivi il codice arrivato a ' + d.email + ' e scarica il PDF dell avviso', true);
  }, function (e) { window.__vpagopaInCorso = false; avviso('PagoPA: errore ' + e + ' - completa a mano', false); });
})();
