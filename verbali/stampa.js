// 🖨 STAMPA DIRETTA IN PDF (07/12/2026 v1.00)
// Il verbale (.odt) va allo script Google "IA TESTO VERBALI", che lo trasforma in PDF con Google Drive e lo cancella subito.
// Il PDF si apre nel lettore dell'app e "Stampa" usa la stampa di Android/iPhone: niente Collabora, niente app in più.
// Senza linea resta il vecchio modo (Apri con Collabora).
var STAMPA = {pdf: null, nome: '', wake: null};

// le caselle di spunta (controlli del modulo) Google non le tiene: prima di mandarle diventano ☒ / ☐
function spunteInTesto(xml){
  var stati = {};
  xml.replace(/<form:checkbox\b[^>]*>/g, function(t){
    var id = (/\bform:id="([^"]+)"/.exec(t) || /\bxml:id="([^"]+)"/.exec(t) || [])[1];
    if (id) stati[id] = /form:current-state="checked"/.test(t);
    return t;
  });
  return xml.replace(/<draw:control\b[^>]*\bdraw:control="([^"]+)"[^>]*\/>/g, function(t, id){
    if (!(id in stati)) return t;
    return '<text:span text:style-name="VerbaleBoldFill">' + (stati[id] ? '☒' : '☐') + '</text:span>';
  });
}

// il logo della Provincia: Google mette parte dell'indirizzo a SINISTRA del logo (spezza l'intestazione).
// Con il logo al bordo sinistro il testo resta tutto alla sua destra, in ordine (provato su Google 07/12)
function logoPerPdf(xml){
  var i = xml.indexOf('PROVINCIA DI CREMONA');
  var m = /<draw:frame draw:style-name="[^"]+"[^>]*>\s*<draw:image/.exec(xml);
  if (!m || i < 0 || m.index > i) return xml;
  return xml.slice(0, m.index) + m[0].replace(/svg:x="[^"]*"/, 'svg:x="0cm"') + xml.slice(m.index + m[0].length);
}
function perPdf(xml){ return logoPerPdf(spunteInTesto(xml)); }

function b64DaBlob(blob){
  return new Promise(function(ok, no){
    var r = new FileReader();
    r.onload = function(){ ok(String(r.result).split(',')[1] || ''); };
    r.onerror = function(){ no(new Error('lettura file')); };
    r.readAsDataURL(blob);
  });
}
function blobDaB64(b64, tipo){
  var s = atob(b64), u = new Uint8Array(s.length);
  for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new Blob([u], {type: tipo});
}

// crea il PDF del verbale (serve la linea); m e dati come creaOdt
function creaPdf(m, dati, nomeOdt){
  if (!navigator.onLine) return Promise.reject(new Error('senza linea'));
  return creaOdt(m, dati, null, {pdf: true}).then(b64DaBlob).then(function(b64){
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function(){ if (ctrl) ctrl.abort(); }, 60000);
    return fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
      body: JSON.stringify({azione: 'pdf', odt: b64, sessione: (window.accSessione ? accSessione() : '')}),
      signal: ctrl ? ctrl.signal : undefined})
      .then(function(r){ clearTimeout(timer); return r.json(); })
      .catch(function(e){ clearTimeout(timer); throw (e && e.name === 'AbortError') ? new Error('Google non risponde') : e; });
  }).then(function(j){
    if (j.accesso === false && !/riprova|non riuscito/i.test(j.errore || '')) { if (window.accEsci) accEsci(); throw new Error("rifai l'accesso con Google"); }
    if (!j.ok || !j.pdf) throw new Error(j.errore || 'PDF non arrivato');
    var nome = String(nomeOdt || 'Verbale.odt').replace(/\.odt$/i, '') + '.pdf';
    return new File([blobDaB64(j.pdf, 'application/pdf')], nome, {type: 'application/pdf'});
  });
}

// bottone "🖨 Stampa" dopo Crea verbale (o da Verbali fatti)
function stampaVerbale(m, dati, nomeOdt){
  var b = document.getElementById('esitoStampa');
  if (!navigator.onLine) {
    $('esitoTesto').textContent = 'Senza linea il PDF non si può fare: tocca "Apri con Collabora" e stampa da lì.';
    return;
  }
  if (b) { b.disabled = true; b.textContent = '⏳ Preparo il PDF (5-15 secondi)...'; }
  creaPdf(m, dati, nomeOdt).then(function(file){
    STAMPA.pdf = file; STAMPA.nome = file.name;
    chiudiEsito();
    var url = URL.createObjectURL(file);
    apriPdf(url, file.name, true);
    $('ltScarica').setAttribute('download', file.name);
  }).catch(function(e){
    $('esitoTesto').textContent = 'PDF non riuscito (' + (e.message || e) + '). Riprova, oppure tocca "Apri con Collabora".';
  }).then(function(){ if (b) { b.disabled = false; b.textContent = '🖨 Stampa (PDF)'; } });
}

// tiene lo schermo acceso mentre il telefono manda il foglio alla stampante
function tieniSchermoAcceso(secondi){
  try {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request('screen').then(function(w){
      if (STAMPA.wake) { try { STAMPA.wake.release(); } catch(e){} }
      STAMPA.wake = w;
      setTimeout(function(){ try { w.release(); } catch(e){} if (STAMPA.wake === w) STAMPA.wake = null; }, secondi * 1000);
    }).catch(function(){});
  } catch(e){}
}

// stampa del PDF aperto nel lettore: ogni pagina diventa un'immagine A4 e parte la stampa del telefono
function stampaLettore(){
  if (!LT.pdf) return;
  var pdf = LT.pdf, n = pdf.numPages, gen = LT.gen;
  var area = document.getElementById('areaStampa');
  if (!area) { area = document.createElement('div'); area.id = 'areaStampa'; document.body.appendChild(area); }
  area.innerHTML = '';
  ltStato('Preparo la stampa...');
  var DPI = 200, fatte = [];
  function pagina(i){
    if (i > n) return Promise.resolve();
    return pdf.getPage(i).then(function(p){
      var v1 = p.getViewport({scale: 1}), vp = p.getViewport({scale: DPI / 72});
      var c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      return p.render({canvasContext: ctx, viewport: vp}).promise.then(function(){
        var img = new Image(); img.src = c.toDataURL('image/jpeg', 0.9); img.alt = 'pagina ' + i;
        img.style.width = (v1.width / 72 * 25.4).toFixed(1) + 'mm';
        fatte.push(new Promise(function(ok){ if (img.complete) ok(); else { img.onload = ok; img.onerror = ok; } }));
        area.appendChild(img);
        c.width = 0; c.height = 0;
        return pagina(i + 1);
      });
    });
  }
  pagina(1).then(function(){ return Promise.all(fatte); }).then(function(){
    if (gen !== LT.gen) return;
    tieniSchermoAcceso(180);
    ltStato('🖨 Scegli la stampante HP. Consiglio: Bianco e nero. NON toccare il telefono finché il foglio non è uscito tutto.');
    setTimeout(function(){ window.print(); }, 50);
  }).catch(function(e){ ltStato('Stampa non riuscita: ' + (e.message || e)); });
}
window.addEventListener('afterprint', function(){ var a = document.getElementById('areaStampa'); if (a) setTimeout(function(){ a.innerHTML = ''; }, 1000); });
