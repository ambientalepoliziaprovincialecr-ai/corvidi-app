// ✨ SISTEMA TESTO CON IA (03/12/2026 v1.02)
// Il testo dettato va allo script Google "IA TESTO VERBALI", che lo passa a Gemini e lo restituisce in stile verbale.
// Prima dell'invio targhe, codici fiscali, telefoni ed e-mail vengono sostituiti da segnaposto [[T1]] e rimessi al ritorno.
var IA_URL = 'https://script.google.com/macros/s/AKfycbzwlUR9-7ihxvIzhOjzFSthZvpBjeeO9rReketK7mR8lwfDy1DEZ-fJIMjz7jgc4JXHbg/exec';
var iaOriginali = {};   // testo prima dell'IA, per "Torna al mio testo"

function iaMaschera(t){
  var mappa = {}, n = 0;
  function sost(re, pref){
    t = t.replace(re, function(m){ n++; var k = '[[' + pref + n + ']]'; mappa[k] = m; return k; });
  }
  // 07/12 v17: piu' dati nascosti (CF omocodici, documenti, fissi, numeri a gruppi, date, targhe vecchie e ciclomotori)
  sost(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, 'E');                                                              // e-mail
  sost(/\b[A-Za-z]{6}\s?[\dLMNPQRSTUVlmnpqrstuv]{2}\s?[A-Za-z]\s?[\dLMNPQRSTUVlmnpqrstuv]{2}\s?[A-Za-z]\s?[\dLMNPQRSTUVlmnpqrstuv]{3}\s?[A-Za-z]\b/g, 'C');   // codice fiscale (anche omocodico)
  sost(/\b[A-Za-z]{1,2}\s?\d{5,8}\s?[A-Za-z]{0,2}\b/g, 'D');                                                // documenti, targhe moto e vecchie (CA12345AB, CR5123456A, CR 123456)
  sost(/\b(?:[A-Za-z]{2}\d{3}[A-Za-z]{2}|[A-Z]{2}\s\d{3}\s?[A-Z]{2}|[A-Z]{2}\d{3}\s[A-Z]{2})\b/g, 'T');      // targa auto (AB123CD, AB 123 CD)
  sost(/\b(?=[A-Za-z0-9]{6}\b)(?=(?:[A-Za-z]*\d){2})(?=(?:\d*[A-Za-z]){2})[A-Za-z0-9]{6}\b/g, 'T');         // targa ciclomotore (X2B3CD)
  sost(/(\+|00)39[\s.\-\/]?\d(?:[\s.\-\/]?\d){7,10}\b/g, 'N');                                              // telefono con prefisso internazionale
  sost(/\b3\d{2}(?:[\s.\-\/]?\d){6,7}\b/g, 'N');                                                            // cellulare, anche a gruppi
  sost(/\b0\d{1,3}[\s.\-\/]?\d(?:[\s.\-]?\d){4,7}\b/g, 'N');                                               // telefono fisso
  sost(/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}\b/g, 'G');                                                    // date (nascita ecc.)
  sost(/\b\d{8,}\b/g, 'N');                                                                                 // altri numeri lunghi (P.IVA, documenti)
  return {testo: t, mappa: mappa};
}
function iaSmaschera(t, mappa){
  for (var k in mappa) t = t.split(k).join(mappa[k]);
  return t;
}

function iaSistema(nome){
  var ta = document.getElementById('c_' + nome);
  if (!ta) return;
  var testo = ta.value.trim();
  if (!testo) { stato('Scrivi o detta prima il testo, poi premi ✨', 'err'); return; }
  if (!navigator.onLine) { stato('Per l\'IA serve la linea internet', 'err'); return; }
  if (IA_URL.indexOf('https://') !== 0) { stato('IA non ancora collegata', 'err'); return; }
  var etichetta = (ta.previousElementSibling && ta.previousElementSibling.textContent) || '';
  var m = iaMaschera(testo);
  apriFoglio('✨ Sistemo il testo...', '<p class="nota" id="iaAttesa">Attendi, di solito 10-40 secondi.</p><p class="nota">Targhe, codici fiscali, documenti, telefoni e date non vengono mandati all’IA. I nomi sì: se puoi scrivili dopo.</p>');
  var corpo = JSON.stringify({testo: m.testo, campo: etichetta, sessione: (window.accSessione ? accSessione() : '')});
  // 07/12 v17: una sola richiesta, attesa massima 90 secondi (un secondo invio faceva lavorare Gemini due volte)
  function chiedi(tentativo){
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function(){ if (ctrl) ctrl.abort(); }, 90000);
    return fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: corpo, signal: ctrl ? ctrl.signal : undefined})
      .then(function(r){ clearTimeout(timer); return r.json(); })
      .catch(function(e){
        clearTimeout(timer);
        throw (e && e.name === 'AbortError') ? new Error('Google non risponde, riprova tra poco') : e;
      });
  }
  chiedi(1)
    .then(function(j){
      // 07/12 v17: fuori SOLO se l'accesso e' davvero negato, non per un errore di un momento dello script
      if (j.accesso === false && !/riprova|non riuscito/i.test(j.errore || '')) { chiudiFoglio(); if (window.accEsci) accEsci(); throw new Error("Rifai l'accesso con Google"); }
      if (!j.ok) throw new Error(j.errore || 'errore');
      var nuovo = iaSmaschera(j.testo, m.mappa);
      var persi = Object.keys(m.mappa).filter(function(k){ return String(j.testo).indexOf(k) < 0; }).map(function(k){ return m.mappa[k]; });
      window._iaProposta = {nome: nome, testo: nuovo, vecchio: ta.value};
      apriFoglio('✨ Testo sistemato',
        '<textarea id="iaProposta" style="width:100%;min-height:220px;border:1px solid var(--border);border-radius:9px;padding:10px;font-size:16px;font-family:inherit">' + esc(nuovo) + '</textarea>' +
        (persi.length ? '<p class="nota" style="color:var(--err);font-weight:700;font-size:14px">⚠️ L’IA ha tolto questi dati: ' + esc(persi.join(', ')) + ' — rimettili a mano o tieni il tuo testo.</p>' : '') +
        '<p class="nota" style="margin:8px 2px">Controlla che sia tutto giusto: puoi correggerlo qui sopra. L\'IA non deve aver aggiunto niente che non hai visto.</p>' +
        '<button class="btn pieno largo" onclick="iaUsa()">✅ Usa questo testo</button>' +
        '<button class="btn largo" onclick="chiudiFoglio()">✖ Tieni il mio</button>');
    })
    .catch(function(e){
      apriFoglio('✨ IA non disponibile', '<p class="nota">' + esc(e.message || e) + '</p><button class="btn largo" onclick="chiudiFoglio()">Chiudi</button>');
    });
}

function iaUsa(){
  var p = window._iaProposta; if (!p) return;
  var ta = document.getElementById('c_' + p.nome); if (!ta) return;
  if (iaOriginali[p.nome] == null) iaOriginali[p.nome] = p.vecchio;   // "Torna al mio testo" = sempre quello scritto dall'agente
  var pr = document.getElementById('iaProposta');
  ta.value = pr ? pr.value : p.testo;
  salvaBozza();
  chiudiFoglio();
  var b = document.getElementById('iaTorna_' + p.nome);
  if (!b) {
    b = document.createElement('button');
    b.type = 'button'; b.id = 'iaTorna_' + p.nome; b.className = 'btn piccolo visura-campo';
    b.textContent = '↩️ Torna al mio testo';
    b.onclick = function(){ iaTorna(p.nome); };
    ta.parentNode.appendChild(b);
  }
  stato('✅ Testo sistemato dall\'IA', 'ok');
}

function iaTorna(nome){
  var ta = document.getElementById('c_' + nome);
  if (!ta || iaOriginali[nome] == null) return;
  ta.value = iaOriginali[nome];
  delete iaOriginali[nome];
  salvaBozza();
  var b = document.getElementById('iaTorna_' + nome); if (b) b.remove();
  stato('↩️ Rimesso il tuo testo', 'ok');
}
