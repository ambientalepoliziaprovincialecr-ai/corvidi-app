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
  sost(/\b[A-Za-z]{6}\s?\d{2}\s?[A-Za-z]\s?\d{2}\s?[A-Za-z]\s?\d{3}\s?[A-Za-z]\b/g, 'C');   // codice fiscale
  sost(/\b[A-Za-z]{2}\s?\d{3}\s?[A-Za-z]{2}\b/g, 'T');                                     // targa auto
  sost(/\b[A-Za-z]{2}\s?\d{5}\b/g, 'T');                                                   // targa moto
  sost(/[\w.+-]+@[\w-]+\.[\w.]+/g, 'E');                                                   // e-mail
  sost(/(\+39\s?)?\b3\d{2}[\s.]?\d{6,7}\b/g, 'N');                                        // cellulare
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
  apriFoglio('✨ Sistemo il testo...', '<p class="nota" id="iaAttesa">Attendi, di solito 10-40 secondi.</p>');
  var corpo = JSON.stringify({testo: m.testo, campo: etichetta, sessione: (window.accSessione ? accSessione() : '')});
  // se Google non risponde entro 60 secondi si riprova una volta da soli
  function chiedi(tentativo){
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function(){ if (ctrl) ctrl.abort(); }, 60000);
    return fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: corpo, signal: ctrl ? ctrl.signal : undefined})
      .then(function(r){ clearTimeout(timer); return r.json(); })
      .catch(function(e){
        clearTimeout(timer);
        if (tentativo === 1 && e && e.name === 'AbortError') {
          var a = document.getElementById('iaAttesa'); if (a) a.textContent = 'Google è lento, riprovo...';
          return chiedi(2);
        }
        throw (e && e.name === 'AbortError') ? new Error('Google non risponde, riprova tra poco') : e;
      });
  }
  chiedi(1)
    .then(function(j){
      if (j.accesso === false) { chiudiFoglio(); if (window.accEsci) accEsci(); throw new Error("Rifai l'accesso con Google"); }
      if (!j.ok) throw new Error(j.errore || 'errore');
      var nuovo = iaSmaschera(j.testo, m.mappa);
      window._iaProposta = {nome: nome, testo: nuovo, vecchio: ta.value};
      apriFoglio('✨ Testo sistemato',
        '<textarea id="iaProposta" style="width:100%;min-height:220px;border:1px solid var(--border);border-radius:9px;padding:10px;font-size:16px;font-family:inherit">' + esc(nuovo) + '</textarea>' +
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
  iaOriginali[p.nome] = p.vecchio;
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
