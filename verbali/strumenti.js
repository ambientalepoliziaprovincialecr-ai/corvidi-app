// Strumenti del modulo, come sul PC: Visure Portale, Copia da verbale fatto, PagoPA, memoria dei campi.
// Copie fedeli di PortaleMCTC.ps1 (visure), VerbaliControlli.ps1, VerbaliPagoPA.ps1, VerbaliMemoria.ps1.
'use strict';

var PORTALE_URL = 'https://www.ilportaledellautomobilista.it/web/portale-automobilista/homepage-professionista';
var PAGOPA_URL = 'https://pagamentinlombardia.servizirl.it/mypay4/cittadino/spontaneo?enteToChange=P_CR&codTipo=violazioni_cds_ic';
var PAGOPA_EMAIL = 'pagopacrpolprov@gmail.com';
// 02/12: segnalibro di Chrome che sul telefono fa quello che sul PC fa l'estensione (carica compila_mypay.js su MyPay)
var SEGNALIBRO_PAGOPA = "javascript:(function(){var s=document.createElement('script');s.src='https://ambientalepoliziaprovincialecr-ai.github.io/corvidi-app/verbali/compila_mypay.js?'+Date.now();document.body.appendChild(s)})()";
function apriMyPay(json, soloChrome){
  var b = new TextEncoder().encode(json), s = '';
  for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  var b64 = btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  var url = PAGOPA_URL + '#vpagopa=' + b64;
  // 02/12: sul telefono Android MyPay si apre in FIREFOX (con Tampermonkey compila da solo, senza segnalibro).
  // Se Firefox non c'e', Android apre l'indirizzo di riserva in Chrome (li' serve il segnalibro "PagoPA compila").
  if (!soloChrome && /Android/i.test(navigator.userAgent)) {
    location.href = 'intent:' + url + '#Intent;package=org.mozilla.firefox;S.browser_fallback_url=' + encodeURIComponent(url) + ';end';
    return;
  }
  // 14/12 v18d: sul PC dell'ufficio (kit "PAGOPA FIREFOX" installato) MyPay si apre in FIREFOX col protocollo verbalipagopa:
  if (pagopaFirefox() && !/Firefox\//.test(navigator.userAgent)) { location.href = 'verbalipagopa:' + url; return; }
  window.open(url, '_blank');
}
function pcFisso(){ return !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); }
function pagopaFirefox(){ try { return pcFisso() && localStorage.getItem('pagopa_firefox') === '1'; } catch(e){ return false; } }
function cambiaPagopaFirefox(on){ try { localStorage.setItem('pagopa_firefox', on ? '1' : '0'); } catch(e){} }
// il kit apre l'app con ?pagopa=firefox: si accende da solo e l'indirizzo torna pulito
(function(){ try { var m = location.search.match(/[?&]pagopa=(firefox|chrome)/); if (!m) return;
  cambiaPagopaFirefox(m[1] === 'firefox'); history.replaceState(null, '', location.pathname + location.hash); } catch(e){} })();
var traccePortale = {};

function oggiISO(){ var d = new Date(); return d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate()); }
function oraHHMM(){ var d = new Date(); return due(d.getHours()) + ':' + due(d.getMinutes()); }
function stato(t, tipo){ var s = $('statoModulo'); s.textContent = t; s.className = 'stato' + (tipo ? ' ' + tipo : ''); }
function campoEl(nome){ return document.getElementById('c_' + nome); }
function valoreCampo(c){ var el = campoEl(c.Name); return el ? String(el.value).trim() : ''; }
function scriviCampo(c, v){ var el = campoEl(c.Name); if (!el) return; el.value = v; el.classList.add('riempito'); }

// ── FOGLIO (finestra dal basso) ─────────────────────────
function apriFoglio(titolo, html){ $('foglioTitolo').textContent = titolo; $('foglioCorpo').innerHTML = html; $('foglio').style.display = 'flex'; }
function chiudiFoglio(){ $('foglio').style.display = 'none'; }
function copiaTesto(t, btn){
  var fatto = function(){ if (btn) { var o = btn.textContent; btn.textContent = '✔ copiato'; setTimeout(function(){ btn.textContent = o; }, 1500); } };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(fatto, function(){ prompt('Copia:', t); });
  else prompt('Copia:', t);
}

// ── MEMORIA (= VerbaliMemoria.ps1) ──────────────────────
function memTipo(c){
  var l = c.Label, s = c.Section;
  if (/Cognome/i.test(l)) return null;
  if (/sottoscritt|Agenti|accertatori/i.test(l)) return 'Elenco';
  if (/^Giudice di Pace|^(Inviata alla )?Prefettura di$/i.test(l)) return 'Elenco';
  if (/spese di notifica/i.test(l)) return null;   // 07/12 v17: le spese NON si ricordano (contestazione immediata = niente spese)
  if (/^Euro|€/i.test(l)) return 'Importo';
  if (/accertamento|ispezione|intervento|sopralluogo/i.test(s) && /^(Al km\/n\.c\.|Della strada|Comune di|In località|Sita nel comune di|Luogo\/Via \(in\))$/i.test(l)) return 'Oggi';
  return null;
}
function memChiave(c){
  var l = c.Label;
  if (/sottoscritt|Agenti|accertatori/i.test(l)) return 'Agenti';
  if (/Prefettura/i.test(l)) return 'Prefettura';
  if (/Giudice di Pace/i.test(l)) return 'Giudice di Pace';
  if (/comune/i.test(l)) return 'Comune';
  if (/strada|località|Via/i.test(l)) return 'Strada / località';
  return l;
}
function leggiMemoria(){
  var m = leggiLS('memoria_verbali', null) || {};
  m.Elenco = m.Elenco || {}; m.Importi = m.Importi || {}; m.Oggi = m.Oggi || {};
  if (m.OggiData !== oggiISO()) { m.Oggi = {}; m.OggiData = ''; }
  return m;
}
function valoreMemoria(m, modulo, c){
  var t = memTipo(c); if (!t) return '';
  if (t === 'Elenco') return (m.Elenco[memChiave(c)] || [])[0] || '';
  if (t === 'Importo') return (m.Importi[modulo.cartellaKey] || {})[c.Label] || '';
  if (t === 'Oggi') return m.Oggi[memChiave(c)] || '';
  return '';
}
function salvaMemoria(modulo, dati){
  var m = leggiMemoria();
  if (m.OggiData !== oggiISO()) { m.Oggi = {}; m.OggiData = oggiISO(); }
  if (!m.Importi[modulo.cartellaKey]) m.Importi[modulo.cartellaKey] = {};
  modulo.campi.forEach(function(c){
    var t = memTipo(c); if (!t) return;
    var v = String(dati[c.Name] == null ? '' : dati[c.Name]).trim(); if (v === '') return;
    if (t === 'Elenco') {
      var k = memChiave(c), lista = [v].concat((m.Elenco[k] || []).filter(function(x){ return x && x !== v; }));
      m.Elenco[k] = lista.slice(0, 20);
    } else if (t === 'Importo') m.Importi[modulo.cartellaKey][c.Label] = v;
    else if (t === 'Oggi') m.Oggi[memChiave(c)] = v;
  });
  scriviLS('memoria_verbali', m);
}
function datalistMemoria(){
  var m = leggiMemoria(), h = '';
  for (var k in m.Elenco) {
    h += '<datalist id="dl_' + esc(k.replace(/\W/g, '_')) + '">';
    (m.Elenco[k] || []).forEach(function(v){ h += '<option value="' + esc(v) + '">'; });
    h += '</datalist>';
  }
  return h;
}

// ── GIUDICE DI PACE dal comune del fatto (= Set-CLGiudice di ComuniLocalita.ps1) ──
var gdpManuale = false;
function gdpNorm(x){ return String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
var GDP_SENZA_ACCENTI = null;   // 07/12 v17: "CA DE STAOLI" o "CROTTA D’ADDA" (apostrofo dell'iPhone) trovano lo stesso il comune
function gdpComune(v){
  if (typeof GDP_COMUNI === 'undefined' || typeof GDP_LOCALITA === 'undefined') return '';   // file dei comuni non caricato: niente blocchi
  v = String(v || '').trim().toUpperCase().replace(/\s+/g, ' ').replace(/[’‘`´]/g, "'");
  var r = gdpComuneEsatto(v); if (r) return r;
  if (!GDP_SENZA_ACCENTI) {
    GDP_SENZA_ACCENTI = {};
    for (var k1 in GDP_COMUNI) GDP_SENZA_ACCENTI[gdpNorm(k1)] = k1;
    for (var k2 in GDP_LOCALITA) if (!GDP_SENZA_ACCENTI[gdpNorm(k2)]) GDP_SENZA_ACCENTI[gdpNorm(k2)] = GDP_LOCALITA[k2];
  }
  var mm = gdpNorm(v).match(/\(([^)]+)\)\s*$/);
  if (mm && GDP_SENZA_ACCENTI[mm[1].trim()] && GDP_COMUNI[GDP_SENZA_ACCENTI[mm[1].trim()]]) return GDP_SENZA_ACCENTI[mm[1].trim()];
  return GDP_SENZA_ACCENTI[gdpNorm(v)] || '';
}
function gdpComuneEsatto(v){
  var mm = v.match(/\(([^)]+)\)\s*$/);            // "FRAZIONE (COMUNE)"
  if (mm && GDP_COMUNI[mm[1].trim()]) return mm[1].trim();
  if (GDP_COMUNI[v]) return v;
  if (GDP_LOCALITA[v]) return GDP_LOCALITA[v];
  return '';
}
function eComuneFatto(c){ return (c.Label === 'Comune di' || c.Label === 'Comune') && /accertamento|Sopralluogo/i.test(c.Section); }
function applicaGdp(valoreComune){
  if (gdpManuale || !modCorrente) return;
  var com = gdpComune(valoreComune); if (!com) return;
  var g = GDP_COMUNI[com], cambiato = false;
  modCorrente.campi.forEach(function(c){
    var el = document.getElementById('c_' + c.Name); if (!el) return;
    if (c.Label === 'Giudice di Pace di' && el.value !== g[0]) { el.value = g[0]; cambiato = true; }
    else if (/^(Inviata alla )?Prefettura di$/i.test(c.Label) && (g[1] === 'CR' || g[1] === 'MN')) {
      var pf = g[1] === 'MN' ? 'MANTOVA' : 'CREMONA';
      if (el.value !== pf) { el.value = pf; cambiato = true; }
    }
  });
  if (cambiato && typeof salvaBozza === 'function') salvaBozza();
}
function gdpApertura(m, bozza){
  gdpManuale = false;   // il giudice competente dipende dal comune del fatto: all'apertura lo rimetto sempre giusto
  m.campi.forEach(function(c){ if (eComuneFatto(c)) { var el = document.getElementById('c_' + c.Name); if (el && el.value) applicaGdp(el.value); } });
}
document.addEventListener('input', function(e){
  var t = e.target;
  if (!modCorrente || !t || !t.id || t.id.indexOf('c_') !== 0) return;
  var nome = t.id.slice(2), c = null;
  for (var i = 0; i < modCorrente.campi.length; i++) if (modCorrente.campi[i].Name === nome) { c = modCorrente.campi[i]; break; }
  if (!c) return;
  if (c.Label === 'Giudice di Pace di') { gdpManuale = true; return; }   // scritto a mano: non lo cambio piu'
  if (eComuneFatto(c)) applicaGdp(t.value);
}, true);

// ── COMUNI E LOCALITA' (= ComuniLocalita.ps1 del PC, 03/12) ──
// tendina con i 113 comuni della provincia di Cremona + frazioni "LOCALITA' (COMUNE)";
// se si sceglie una localita': nel campo Comune resta il comune e la localita' va nel campo In localita' (o in coda alla strada)
var ETICHETTE_LUOGO = ['Comune di', 'Dal Comune di', 'Comune', 'Residente a', 'Nato/a a', 'Nato a', 'Località', 'In località'];
var dlLuoghi = null;
function datalistLuoghi(){
  if (dlLuoghi === null) {
    var h = '<datalist id="dl_luoghi_cr">';
    (typeof CL_CREMONA !== 'undefined' ? CL_CREMONA : []).forEach(function(n){ h += '<option value="' + esc(n) + '">'; });
    (typeof CL_LOCALITA !== 'undefined' ? CL_LOCALITA : []).forEach(function(l){ h += '<option value="' + esc(l[0] + ' (' + l[1] + ')') + '">'; });
    dlLuoghi = h + '</datalist>';
  }
  return dlLuoghi;
}
function campoSezione(sez, etichette){
  for (var i = 0; i < modCorrente.campi.length; i++) { var c = modCorrente.campi[i]; if (c.Section === sez && etichette.indexOf(c.Label) >= 0) return campoEl(c.Name); }
  return null;
}
function risolviLuogo(c, el){
  var v = String(el.value || '').trim().toUpperCase().replace(/\s+/g, ' ').replace(/[’`]/g, "'");
  var mm = v.match(/^(.+?) \((.+)\)$/); if (!mm || typeof CL_LOCALITA === 'undefined') return;
  var loc = null, com = null;
  for (var i = 0; i < CL_LOCALITA.length; i++) if (CL_LOCALITA[i][0] === mm[1] && CL_LOCALITA[i][1] === mm[2]) { loc = mm[1]; com = mm[2]; break; }
  if (!loc) return;
  if (c.Label === 'Località' || c.Label === 'In località') {
    el.value = loc;
    var tc = campoSezione(c.Section, ['Comune di', 'Comune']);
    if (tc && !tc.value.trim()) { tc.value = com; }
  } else {
    el.value = com;
    var tl = campoSezione(c.Section, ['Località', 'In località']);
    if (tl) { if (!tl.value.trim()) tl.value = loc + ','; }
    else {
      var ts = campoSezione(c.Section, ['Della strada']);
      if (ts && ts.value.toUpperCase().indexOf(loc) < 0) ts.value = [ts.value.trim().replace(/,$/, ''), 'LOCALITÀ ' + loc + ','].filter(function(x){ return x; }).join(' ');
    }
  }
  modCorrente.campi.forEach(function(k){ if (eComuneFatto(k)) { var e2 = campoEl(k.Name); if (e2 && e2.value) applicaGdp(e2.value); } });
  if (typeof salvaBozza === 'function') salvaBozza();
}
document.addEventListener('change', function(e){
  var t = e.target;
  if (!modCorrente || !t || !t.id || t.id.indexOf('c_') !== 0) return;
  var nome = t.id.slice(2);
  for (var i = 0; i < modCorrente.campi.length; i++) { var c = modCorrente.campi[i]; if (c.Name === nome) { if (ETICHETTE_LUOGO.indexOf(c.Label) >= 0) risolviLuogo(c, t); return; } }
}, true);

// ── VISURE PORTALE (= PortaleMCTC.ps1) ──────────────────
function valoreDaEtichette(labels){
  var m = modCorrente;
  for (var i = 0; i < labels.length; i++)
    for (var j = 0; j < m.campi.length; j++)
      if (m.campi[j].Label === labels[i]) { var v = valoreCampo(m.campi[j]); if (v) return v; }
  return '';
}
function apriVisure(){
  var targa = valoreDaEtichette(['Targa', 'Veicolo targato', 'Targa/Telaio']);
  var patente = valoreDaEtichette(['N. patente', 'Numero patente']);
  // 12/12 v18b: sul PC il metodo NUOVO (terminale MCTC) va IN CIMA; il PDF del Portale sotto (prima l'utente vedeva solo il PDF -> cartella Download)
  var pc = !/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent), h = '';
  if (pc) h += '<div style="border:2px solid #1f6feb;border-radius:10px;padding:10px 12px;margin-bottom:16px">' +
    '<p style="margin:0 0 6px"><b>🖥 VISURA DAL TERMINALE MCTC (metodo nuovo)</b></p>' +
    '<ol class="passi-visura" style="margin:0 0 8px"><li>Accendi la <b>VPN Cisco</b> e apri l\'icona <b>MCTC Motorizzazione</b> (PuTTY)</li>' +
    '<li>Fai la visura: <b>INFV</b> (targa), <b>INFP</b> (patente) o <b>NFA</b> (codice fiscale)</li>' +
    '<li>In PuTTY: <b>tasto destro sulla barra in alto</b> (dove c\'è il titolo) → <b>Copy All to Clipboard</b></li>' +
    '<li>Torna qui e tocca il bottone blu: i dati vanno da soli nel verbale</li></ol>' +
    '<button class="btn pieno largo" onclick="incollaVisuraMctc()">📋 Compila dal terminale MCTC</button>' +
    '<textarea id="testoMctc" rows="3" style="width:100%;font-family:monospace;font-size:12px;margin-top:6px" onpaste="setTimeout(incollaVisuraMctc, 0)" placeholder="' + (/Firefox\//.test(navigator.userAgent) ? 'FIREFOX: clicca qui e premi Ctrl+V: i dati vanno da soli nel verbale' : '(se il bottone non legge da solo: clicca qui e premi Ctrl+V: i dati vanno da soli nel verbale)') + '"></textarea>' +
    '<div id="msgMctc" style="display:none;color:#b42318;font-weight:700;font-size:14px;margin:4px 0 6px"></div>' +
    '<button class="btn largo" onclick="apriCodiciCed()">📖 Codici CED (promemoria)</button></div>' +
    '<p class="nota" style="margin:0 0 6px"><b>Oppure</b> con il PDF del Portale dell\'Automobilista:</p>';
  h += '<ol class="passi-visura"><li>Accendi la <b>VPN Cisco</b></li><li>Apri il Portale e fai la visura</li><li>Scarica il PDF</li>' +
    '<li>Apri il PDF scaricato (notifica o cartella Download) e tocca <b>Condividi → Verbali PL</b>: torni qui con i dati già nel verbale</li></ol>' +
    '<p class="nota">Oppure torna qui tu e tocca <b>Carica PDF visura</b>.</p>';
  if (targa) h += '<button class="btn largo" onclick="apriPortale(\'' + esc(targa).replace(/'/g, '') + '\')">🚗 Copia targa ' + esc(targa) + ' e apri Portale</button>';
  if (patente) h += '<button class="btn largo" onclick="apriPortale(\'' + esc(patente).replace(/'/g, '') + '\')">🪪 Copia patente ' + esc(patente) + ' e apri Portale</button>';
  h += '<button class="btn largo" onclick="apriPortale(\'\')">🌐 Apri solo il Portale</button>';
  h += '<button class="btn ' + (pc ? '' : 'pieno ') + 'largo" onclick="$(\'filePdf\').click()">📄 Carica PDF visura (patente o carta di circolazione)</button>';
  if (!targa && !patente) h += '<p class="nota">Scrivi prima la targa o il numero di patente nel modulo: il bottone la copia per incollarla nel Portale.</p>';
  apriFoglio('Visure Portale Automobilista', h);
}
// 08/12: promemoria codici della maschera CED MCTC (guida Soprov "Gestione maschera CED MCTC" + tracciati MCTC)
function apriCodiciCed(){
  var r = function(a, b){ return '<tr><td style="padding:3px 8px 3px 0;vertical-align:top"><b>' + a + '</b></td><td style="padding:3px 0">' + b + '</td></tr>'; };
  var h = '<p class="nota" style="margin-top:0"><b>Tipo veicolo</b> (prima della targa, in INFO)</p><table style="font-size:14px;border-collapse:collapse">' +
    r('A', 'autoveicolo (auto, autocarro, autobus)') + r('M', 'motoveicolo') + r('R', 'rimorchio') + r('C', 'ciclomotore') +
    r('S', 'macchina agricola semovente') + r('T', 'macchina agricola trainata') + r('V', 'macchina agricola operatrice') +
    r('P / N / Z', 'macchina operatrice semovente / trainata / non circolante → INFQ') +
    r('U / X / Y', 'agricola semovente / trainante / rimorchio agricolo → INFQ') +
    r('E F G H', '<b>targa di prova</b>: targa SENZA la lettera P → INPV') + '</table>' +
    '<p class="nota"><b>Mappe da scrivere in alto a sinistra</b></p><table style="font-size:14px;border-collapse:collapse">' +
    r('INFO', 'ricerche generiche (maschera principale)') + r('INF4', 'duplicabilità patente / carta di circolazione') +
    r('IQTV', 'ricerca per telaio (anche ultime 8 cifre)') + r('ALBV / GCON', 'imprese conto terzi / contitolari') +
    r('INTE', 'Albo Autotrasporto') + r('DISC', '<b>uscire</b> correttamente dal sistema') + '</table>' +
    '<p class="nota"><b>Mappe che escono da INFO</b></p><table style="font-size:14px;border-collapse:collapse">' +
    r('INFV', 'veicolo + proprietario (S = residenza aggiornata → INFU; Invio → INFL locatari/comproprietari)') +
    r('INFZ', 'intestatario + dati tecnici (da targa)') + r('INFP', 'patente (SNFP sinonimi) · <b>F7</b> categorie') +
    r('INFB', 'persona e veicoli posseduti (codice fiscale)') + r('PRA4', 'estratto cronologico proprietà (tipo + targa)') +
    r('INSA / INSO', 'società / sinonimi') + r('INFX · INCC · INRC', 'ciclomotore: dati tecnici · intestatari · revisione') +
    r('INFG', 'certificato idoneità guida ciclomotore') + r('INFK', 'CQC') + r('INOM', 'omologazione') +
    r('INMP / INOS', 'certificato ADR / osservazioni') + r('INPV', 'targa di prova') + '</table>' +
    '<p class="nota"><b>Tasti:</b> TAB campo dopo · MAIUSC+TAB indietro · <b>F1 aiuto</b> (mostra i valori validi del campo) · ' +
    'Invio o ESC torna a INFO · codice funzione di solito <b>SI</b>.</p>';
  apriFoglio('Codici CED Motorizzazione', h);
}
function incollaVisuraMctc(){
  var el = $('testoMctc'), testo = el ? el.value : '';
  var fai = function(t){
    if (!modCorrente) return;
    if (!String(t || '').trim()) {
      // 15/12 v19b: Firefox non lascia leggere gli appunti (o si e' ignorato il pulsantino "Incolla"): Ctrl+V nella casella
      var ca = $('testoMctc');
      if (ca) { ca.focus(); ca.style.outline = '3px solid #1f6feb'; }
      var mm = $('msgMctc');
      if (mm) { mm.textContent = '👆 Il browser non ha dato gli appunti: clicca nella casella blu qui sopra e premi Ctrl+V. I dati vanno da soli nel verbale.'; mm.style.display = ''; }
      else stato('Incolla prima il testo copiato da PuTTY', 'err');
      return;
    }
    var valori = leggiDati(), r = Visure.importaTerminale(t, modCorrente.campi, valori, traccePortale);
    if (!r.Tipo) { stato('Visura MCTC: ' + r.Avvisi.join(', '), 'err'); return; }
    chiudiFoglio();
    modCorrente.campi.forEach(function(c){
      if (c.Type === 'Checkbox' || valori[c.Name] == null) return;
      var e = campoEl(c.Name);
      if (e && e.value !== valori[c.Name]) scriviCampo(c, valori[c.Name]);
    });
    // 08/12 v17h: saldo punti (patente INFP o anagrafica) con la data della visura, solo nell'app
    var sp = document.getElementById('c___saldo');
    if (sp && r.Saldo) { var o = new Date(); sp.value = r.Saldo + ' PUNTI AL ' + ('0' + o.getDate()).slice(-2) + '/' + ('0' + (o.getMonth() + 1)).slice(-2) + '/' + o.getFullYear(); sp.classList.add('riempito'); }
    salvaBozza();
    var msg = 'Visura MCTC: ' + r.Tipo + ' (' + r.Campi + ' campi)' + (r.Saldo ? ' · saldo ' + r.Saldo + ' punti' : '') + (r.Tolti ? ' al posto della precedente' : '');
    stato(msg + (r.Avvisi.length ? ' - ' + r.Avvisi.join(', ') : ''), r.Avvisi.length > 1 ? 'err' : 'ok');
  };
  if (testo.trim() || !navigator.clipboard || !navigator.clipboard.readText) { fai(testo); return; }
  navigator.clipboard.readText().then(fai, function(){ fai(''); });
}
function apriPortale(valore){
  if (valore) copiaTesto(valore);
  scriviLS('attesa_visura', Date.now());   // al ritorno nell'app si propone subito di caricare il PDF
  chiudiFoglio();
  window.open(PORTALE_URL, '_blank');
}
// Ritorno dal Portale: bottone grande per caricare il PDF appena scaricato (Android lo mostra tra i "Recenti")
function proponiCaricaVisura(){
  var t = leggiLS('attesa_visura', 0);
  if (!modCorrente || !t || Date.now() - t > 60 * 60 * 1000) return;
  if ($('foglio').style.display === 'flex') return;
  apriFoglio('Bentornato nel verbale', '<p class="nota" style="margin-top:0;font-size:15px">Hai scaricato la visura dal Portale? Toccala qui sotto: nella lista è in cima, tra i file <b>Recenti</b> o in <b>Download</b>.</p>' +
    '<button class="btn pieno largo" style="min-height:64px;font-size:18px" onclick="scegliVisuraDopoPortale()">📄 Carica la visura appena scaricata</button>' +
    '<button class="btn largo" onclick="nonOraVisura()">Non ora</button>');
}
function caricaVisure(files){
  if (!files || !files.length || !modCorrente) return;
  try { localStorage.removeItem('attesa_visura'); } catch(e){}
  chiudiFoglio();
  if (!window.pdfjsLib) { stato('Lettore PDF non caricato: riprova con la linea', 'err'); return; }
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js';
  stato('Lettura PDF in corso…');
  var lista = Array.prototype.slice.call(files), msg = [], ok = true;
  var valori = leggiDati();
  lista.reduce(function(p, f){
    return p.then(function(){ return f.arrayBuffer(); }).then(function(b){ return Visure.leggiPdf(b); }).then(function(doc){
      var r = Visure.importa(doc, modCorrente.campi, valori, traccePortale);
      if (!r.Tipo) { ok = false; msg.push(f.name + ': non è un PDF del Portale'); return; }
      var t = r.Tipo + ' (' + r.Campi + ' campi)';
      if (r.Tolti) t += ' al posto del PDF precedente';
      if (r.Avvisi.length) { t += ' - ' + r.Avvisi.join(', '); ok = false; }
      msg.push(t);
    }).catch(function(e){ ok = false; msg.push(f.name + ': errore ' + e.message); });
  }, Promise.resolve()).then(function(){
    modCorrente.campi.forEach(function(c){
      if (c.Type === 'Checkbox' || valori[c.Name] == null) return;
      var el = campoEl(c.Name);
      if (el && el.value !== valori[c.Name]) scriviCampo(c, valori[c.Name]);
    });
    salvaBozza();
    stato('Visura: ' + msg.join(' · '), ok ? 'ok' : 'err');
    $('filePdf').value = '';
  });
}

// ── COPIA DA VERBALE FATTO (= VerbaliControlli.ps1) ─────
function ctrlGruppo(section){
  var s = section.replace(/^\d+\s*·\s*/, '');
  if (/^(Trasgressore|Trasgressore \(a carico di\)|Interessato|Dati del conducente|Intestatario patente|Persona presente|Dati del proprietario\/conducente|Dichiarante|Patente ritirata|Patente restituita|Dichiarazione patente)$/i.test(s)) return 'Persona';
  if (/^(Proprietario o solidale|Obbligato in solido|Proprietario)$/i.test(s)) return 'Obbligato';
  if (/^Proprietario del rimorchio/i.test(s)) return 'Rimorchio';
  if (/^(Veicolo|Veicolo e provvedimento)$/i.test(s)) return 'Veicolo';
  if (/^Dati dell.(accertamento|ispezione|intervento|atto e verbalizzant[ei])$|^Intestazione$/i.test(s)) return 'Accertamento';
  return null;
}
function ctrlChiave(g, l){
  if (/^(Verbale n\.|Data verbale|Art\.|Motivo|Al fine di|Nella sua qualità di|Identificat)/i.test(l)) return null;
  if (/^(Cognome e nome|Nome interessato|Intestata a|A \(nome\)|Restituisce al)/i.test(l)) return 'Nome';
  if (/^(Nato\/a a|Nato a|A \(luogo\))$/i.test(l)) return 'NatoA';
  if (/^(In data \(nascita\)|Data di nascita|Nato\/a in data|Nato\/a il|Il \(data di nascita\))$/i.test(l)) return 'NatoIl';
  if (/^(Indirizzo|In via|In \(via\/piazza\)|Via\/piazza)$/i.test(l)) return 'Indirizzo';
  if (/^(Categoria|Patente categoria)$/i.test(l)) return 'Pat. categ.';
  if (/^Numero patente$/i.test(l)) return 'N. patente';
  if (/^Rilasciata in data$/i.test(l)) return 'Rilasciata il';
  if (/^(Rilasciata da|Rilasciato\/a da|Rilasciato da)$/i.test(l)) return 'AutoritaCompleta';
  if (/^Luogo rilascio$/i.test(l)) return 'Di (luogo)';
  if (/^(Tipo di veicolo|Tipo veicolo)$/i.test(l)) return 'TipoVeicolo';
  if (/^(Ora|Alle ore|Ore)$/i.test(l)) return 'Ora';
  if (/^(Comune di|Sita nel comune di)$/i.test(l)) return 'Comune';
  if (/^(Della strada|In località|Località|Luogo\/Via \(in\))$/i.test(l)) return 'Strada';
  if (/sottoscritt|Agenti|accertatori|Verbalizzant/i.test(l)) return 'Agenti';
  if (/^(In data|Data)$/i.test(l)) return 'Data';
  return l;
}
function leggiControlliOggi(){
  var j = leggiLS('verbali_di_oggi', null);
  if (!j || j.Data !== oggiISO()) { try { localStorage.removeItem('verbali_di_oggi'); } catch(e){} return []; }
  return j.Verbali || [];
}
function salvaControllo(modulo, dati){
  var valori = {}, nome = '', targa = '';
  modulo.campi.forEach(function(c){
    if (c.Type === 'Checkbox') return;
    var g = ctrlGruppo(c.Section); if (!g) return;
    var k = ctrlChiave(g, c.Label); if (!k) return;
    var v = String(dati[c.Name] == null ? '' : dati[c.Name]).trim(); if (v === '') return;
    if (!(g + '|' + k in valori)) valori[g + '|' + k] = v;
    if (g === 'Persona' && k === 'Nome' && !nome) nome = v;
    if (g === 'Obbligato' && k === 'Nome' && !nome) nome = v;
    if (g === 'Veicolo' && k === 'Targa' && !targa) targa = v;
  });
  if (!valori['Accertamento|Data'] && valori['Accertamento|Giorno'] && valori['Accertamento|Mese'] && valori['Accertamento|Anno']) {
    var nm = MESI.indexOf(valori['Accertamento|Mese'].toLowerCase()) + 1;
    if (nm > 0) valori['Accertamento|Data'] = due(parseInt(valori['Accertamento|Giorno'], 10)) + '/' + due(nm) + '/' + valori['Accertamento|Anno'];
  }
  if (!valori['Persona|AutoritaCompleta'] && valori['Persona|Da (autorità)'])
    valori['Persona|AutoritaCompleta'] = valori['Persona|Di (luogo)'] ? valori['Persona|Da (autorità)'] + ' DI ' + valori['Persona|Di (luogo)'] : valori['Persona|Da (autorità)'];
  if (!Object.keys(valori).some(function(k){ return /^(Persona|Obbligato|Veicolo)\|/.test(k); })) return;
  var ora = oraHHMM(), parti = [nome, targa].filter(function(x){ return x; });
  var nomeMod = modulo.num + ' - ' + modulo.nome;
  var titolo = (parti.join(' – ') + ' – ' + nomeMod + ' – ore ' + ora).replace(/^[ –]+|[ –]+$/g, '');
  var chiave = parti.join('|') + '|' + nomeMod;
  var lista = [{ Titolo: titolo, Modulo: nomeMod, Ora: ora, Valori: valori }].concat(leggiControlliOggi().filter(function(c){
    var p2 = [c.Valori['Persona|Nome'], c.Valori['Veicolo|Targa']].filter(function(x){ return x; });
    if (!p2.length) p2 = [c.Valori['Obbligato|Nome'], c.Valori['Veicolo|Targa']].filter(function(x){ return x; });
    return (p2.join('|') + '|' + c.Modulo) !== chiave;
  })).slice(0, 30);
  scriviLS('verbali_di_oggi', { Data: oggiISO(), Verbali: lista });
}
function apriCopiaVerbale(){
  var lista = leggiControlliOggi();
  if (!lista.length) { stato('Nessun verbale fatto oggi da copiare'); return; }
  var h = '<p class="nota" style="margin-top:0">Riempie solo le caselle vuote (più data e ora) con persona, veicolo e luogo del verbale scelto.</p>';
  lista.forEach(function(c, i){ h += '<button class="voce" onclick="copiaVerbale(' + i + ')"><b>' + esc(c.Titolo) + '</b></button>'; });
  apriFoglio('Copia da verbale fatto oggi', h);
}
function copiaVerbale(i){
  var c = leggiControlliOggi()[i]; if (!c) return;
  chiudiFoglio();
  var n = 0, m = modCorrente;
  m.campi.forEach(function(fd){
    if (fd.Type === 'Checkbox' || !campoEl(fd.Name)) return;
    var g = ctrlGruppo(fd.Section); if (!g) return;
    var k = ctrlChiave(g, fd.Label); if (!k) return;
    var dataOra = g === 'Accertamento' && /^(Giorno|Mese|Anno|Ora|Data)$/i.test(k);
    if (valoreCampo(fd) !== '' && !dataOra) return;
    if (k === 'AutoritaCompleta' && m.campi.some(function(x){ return x.Section === fd.Section && x.Label === 'Luogo rilascio'; })) k = 'Da (autorità)';
    var v = c.Valori[g + '|' + k];
    if (v) { scriviCampo(fd, v); n++; }
  });
  salvaBozza();
  stato('Copiati ' + n + ' campi da: ' + c.Titolo + '  (controlla e completa)', n ? 'ok' : '');
}

// ── PAGOPA (= VerbaliPagoPA.ps1) ─────────────────────────
function pagoValore(sezRe, labels){
  var m = modCorrente;
  for (var i = 0; i < labels.length; i++)
    for (var j = 0; j < m.campi.length; j++) {
      var c = m.campi[j];
      if (c.Type === 'Checkbox' || c.Label !== labels[i]) continue;
      if (sezRe && !new RegExp(sezRe, 'i').test(c.Section)) continue;
      var v = valoreCampo(c); if (v) return v;
    }
  return '';
}
function pagoImporto(t){
  t = String(t || '').replace(/[€\s]/g, '').replace(/Euro/gi, '');
  if (!t) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '');
  t = t.replace(/,/g, '.');
  var n = parseFloat(t);
  return (isFinite(n) && n > 0 && /^[\d.]+$/.test(t)) ? n : null;
}
function pagoData(){
  var anno = pagoValore('accertamento', ['Anno']), gg = pagoValore('accertamento', ['Giorno']), mese = pagoValore('accertamento', ['Mese']), m = 0;
  if (/^\d{1,2}$/.test(mese)) m = parseInt(mese, 10); else m = MESI.indexOf(mese.toLowerCase()) + 1;
  if (/^\d{4}$/.test(anno) && /^\d{1,2}$/.test(gg) && m >= 1) return due(parseInt(gg, 10)) + '/' + due(m) + '/' + anno;
  var d = new Date(); return due(d.getDate()) + '/' + due(d.getMonth() + 1) + '/' + d.getFullYear();
}
function haImporti(m){ return m.campi.some(function(c){ return c.Label === 'Euro (entro 5 giorni)' || c.Label === 'Euro (misura ridotta, entro 60 gg)'; }); }
function apriPagoPA(){
  var numero = pagoValore('', ['Verbale n.']);
  var nome = pagoValore('Trasgressore', ['Cognome e nome']) || pagoValore('conducente', ['Cognome e nome']);
  var cf = (pagoValore('Trasgressore', ['C.F.']) || pagoValore('conducente', ['C.F.'])).replace(/\s/g, '').toUpperCase();
  var i5 = pagoImporto(pagoValore('', ['Euro (entro 5 giorni)'])), i60 = pagoImporto(pagoValore('', ['Euro (misura ridotta, entro 60 gg)']));
  var spese = pagoImporto(pagoValore('', ['Euro (spese di notifica)']));
  var manca = [];
  if (!nome) manca.push('cognome e nome del conducente');
  if (!/^([A-Z0-9]{16}|\d{11})$/.test(cf)) manca.push('C.F. del conducente (16 caratteri o P.IVA 11 cifre)');
  if (!i5 && !i60) manca.push('importi');
  if (!numero) manca.push('numero del verbale');   // 07/12 v17: senza numero il pagamento non si collega al verbale
  if (manca.length) { stato('Per il PagoPA manca: ' + manca.join(', '), 'err'); return; }
  var data = pagoData(), fmt = function(n){ return n.toFixed(2).replace('.', ','); };
  function riga(etichetta, valore){
    return '<div class="riga-copia"><div><small>' + esc(etichetta) + '</small><b>' + esc(valore) + '</b></div><button class="btn piccolo" onclick="copiaTesto(this.dataset.v, this)" data-v="' + esc(valore) + '">Copia</button></div>';
  }
  // 02/12: MyPay si apre con i dati dopo il # (come il tasto del PC) e il segnalibro "PagoPA compila" li scrive nel sito (compila_mypay.js)
  var h = '<p class="nota" style="margin-top:0">Tocca il PagoPA da fare (uno alla volta: ogni carrello è un pagamento). Sul telefono si apre <b>Firefox</b> e MyPay si compila da solo (anche la mail) e mette nel carrello: tu premi Avanti, scrivi il codice arrivato alla mail e scarichi il PDF.</p>';
  [[i5, 'entro 5 giorni'], [i60, 'entro 60 giorni']].forEach(function(v){
    if (!v[0]) return;
    var tot = v[0] + (spese ? spese : 0);
    var dati = { nome: nome.toUpperCase(), cf: cf, email: PAGOPA_EMAIL, voci: [{ causale: 'Verbale n. ' + numero + ' del ' + data + ' - ' + v[1], importo: fmt(tot) }] };
    h += '<button class="btn pieno largo" style="margin-top:8px" onclick="apriMyPay(this.dataset.d)" data-d="' + esc(JSON.stringify(dati)) + '">💶 MyPay ' + v[1] + ' - € ' + fmt(tot) + (spese ? ' (di cui spese € ' + fmt(spese) + ')' : '') + '</button>';
    if (/Android/i.test(navigator.userAgent)) h += '<button class="btn piccolo" style="margin-top:4px" onclick="apriMyPay(this.dataset.d, true)" data-d="' + esc(JSON.stringify(dati)) + '">oppure apri in Chrome (segnalibro PagoPA compila)</button>';
  });
  if (pcFisso()) h += '<label class="nota" style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox"' + (pagopaFirefox() ? ' checked' : '') + ' onchange="cambiaPagopaFirefox(this.checked)"> Apri MyPay in <b>Firefox</b> (solo PC con il kit "PagoPA Firefox" installato)</label>';
  h += '<details style="margin-top:12px"><summary><b>Dati da copiare a mano</b> (se il segnalibro non c\'è)</summary>';
  h += riga('Nome e Cognome / Ragione sociale', nome.toUpperCase()) + riga('Codice Fiscale / Partita IVA', cf) + riga('Email', PAGOPA_EMAIL);
  [[i5, 'entro 5 giorni'], [i60, 'entro 60 giorni']].forEach(function(v){
    if (!v[0]) return;
    var tot = v[0] + (spese ? spese : 0);
    h += '<h4 class="sotto">PagoPA ' + v[1] + '</h4>' + riga('Verbale per infrazione (causale)', 'Verbale n. ' + numero + ' del ' + data + ' - ' + v[1]) + riga('Importo', fmt(tot));
  });
  h += '</details>';
  h += '<a class="btn largo" style="margin-top:12px;display:block;text-align:center;text-decoration:none" href="guida_pagopa.html" target="_blank">📖 Guida: PagoPA dal telefono (Firefox, una volta sola)</a>';
  h += '<details style="margin-top:8px"><summary><b>Installare il segnalibro "PagoPA compila"</b> (una volta sola)</summary>' +
       '<p class="nota">In Chrome: menu ⋮ → ☆ (aggiungi ai preferiti) su una pagina qualsiasi → Modifica. Nome: <b>PagoPA compila</b>. Al posto dell\'indirizzo incolla questo codice e salva.</p>' +
       '<button class="btn pieno largo" onclick="copiaTesto(SEGNALIBRO_PAGOPA, this)">📋 Copia il codice del segnalibro</button></details>';
  apriFoglio('PagoPA', h);
}
function scegliVisuraDopoPortale(){ try { localStorage.removeItem('attesa_visura'); } catch(e){} $('filePdf').click(); }
function nonOraVisura(){ try { localStorage.removeItem('attesa_visura'); } catch(e){} chiudiFoglio(); }
