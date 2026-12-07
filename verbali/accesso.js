// ACCESSO OPERATORI (03/12/2026 v1.00)
// L'app si apre solo dopo l'accesso con l'account Google di un operatore in "Operatori Autorizzati"
// (stesso elenco e stesso controllo delle altre app: script Corvidi, azione verificaLogin).
// Dopo l'accesso il telefono resta autorizzato 30 giorni, anche senza linea.
var ACC_URL = 'https://script.google.com/macros/s/AKfycbxL49RBHln0W11KTM90AeJblxpsu4vigg7H_mnzKBw4tdLEfS1wIWkCR4LU9AOStOpIJQ/exec';
var ACC_CLIENT = '226909521211-tk40j8dfcr6dr428uqb4sd4s2lt5qbi6.apps.googleusercontent.com';
var ACC_CHIAVE = 'verbali_sessione_v1';

function accLeggi(){
  try {
    var o = JSON.parse(localStorage.getItem(ACC_CHIAVE) || 'null');
    if (o && o.t && o.s > Date.now()) return o;
  } catch(e){}
  return null;
}
function accSessione(){ var o = accLeggi(); return o ? o.t : ''; }
function accSalva(t, nome){
  try { localStorage.setItem(ACC_CHIAVE, JSON.stringify({t: t, s: Date.now() + 29 * 24 * 60 * 60 * 1000, nome: nome || ''})); } catch(e){}
}
function accEsci(){ try { localStorage.removeItem(ACC_CHIAVE); } catch(e){} accMostra(); }

// sessione gia' fatta nell'app Corvidi (stesso sito, stesso script): vale anche qui
function accDaCorvidi(){
  try {
    var o = JSON.parse(localStorage.getItem('corvidi_sessione_v1') || 'null');
    if (o && o.t && o.s > Date.now()) return o.t;
  } catch(e){}
  return '';
}
// accesso Google recente di un'altra app (dura un'ora): si scambia con una sessione di 30 giorni
function accTokenCondiviso(){
  try {
    var t = localStorage.getItem('pp_shared_idtoken');
    if (t && Date.now() < parseInt(localStorage.getItem('pp_shared_idtoken_scadenza') || '0', 10)) return t;
  } catch(e){}
  return '';
}

function accMsg(t, err){ var m = document.getElementById('accMsg'); if (m) { m.textContent = t || ''; m.style.color = err ? '#a01e1e' : '#5b6b63'; } }

function accMostra(){
  var d = document.getElementById('accesso');
  if (!d) {
    d = document.createElement('div'); d.id = 'accesso';
    d.style.cssText = 'position:fixed;inset:0;z-index:100;background:#eef1f0;display:flex;align-items:center;justify-content:center;padding:20px';
    d.innerHTML = '<div style="background:#fff;border-radius:16px;padding:24px 20px;max-width:380px;width:100%;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.12)">' +
      '<div style="font-size:11px;font-weight:700;letter-spacing:1px;color:#2b5c6b">PROVINCIA DI CREMONA · POLIZIA LOCALE</div>' +
      '<h2 style="font-size:22px;margin:8px 0 6px;color:#2b5c6b">🔒 Verbali PL</h2>' +
      '<p style="font-size:14px;color:#5b6b63;line-height:1.45;margin-bottom:16px">Accedi con l\'account Google che usi per le altre app della Polizia Provinciale. Il telefono resta autorizzato per 30 giorni.</p>' +
      '<div id="accBottone" style="display:flex;justify-content:center;min-height:44px"></div>' +
      '<p id="accMsg" style="font-size:13px;margin-top:12px;min-height:18px"></p></div>';
    document.body.appendChild(d);
  }
  d.style.display = 'flex';
  if (!navigator.onLine) { accMsg('Per il primo accesso serve la linea internet.', true); return; }
  accMsg('');
  accCaricaGoogle();
}
function accNascondi(){ var d = document.getElementById('accesso'); if (d) d.style.display = 'none'; }

function accCaricaGoogle(){
  function pronto(){
    google.accounts.id.initialize({client_id: ACC_CLIENT, callback: function(r){ accVerifica(r.credential, true); }, auto_select: !localStorage.getItem('verbali_no_auto')});   // 07/12: dopo "Esci" niente accesso automatico
    google.accounts.id.renderButton(document.getElementById('accBottone'), {theme: 'outline', size: 'large', text: 'signin_with', width: 280});
    if (!localStorage.getItem('verbali_no_auto')) { try { google.accounts.id.prompt(); } catch(e){} }
  }
  if (window.google && google.accounts && google.accounts.id) return pronto();
  if (document.getElementById('accGsi')) return;
  var s = document.createElement('script'); s.id = 'accGsi'; s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
  s.onload = pronto; s.onerror = function(){ accMsg('Google non raggiungibile, controlla la linea.', true); };
  document.head.appendChild(s);
}

// chiede allo script Corvidi se il token (Google o sessione) e' di un operatore autorizzato
function accVerifica(token, mostraErrori){
  accMsg('Controllo l\'account...');
  return fetch(ACC_URL + '?action=verificaLogin&idToken=' + encodeURIComponent(token))
    .then(function(r){ return r.json(); })
    .then(function(v){
      if (v.ok) {
        accSalva(v.sessione || token, v.nome);
        try { localStorage.removeItem('verbali_no_auto'); } catch(e){}
        accNascondi();
        return true;
      }
      if (mostraErrori) accMsg('❌ ' + (v.message || 'Account non autorizzato'), true);
      return false;
    })
    .catch(function(){ if (mostraErrori) accMsg('❌ Errore di collegamento, riprova.', true); return false; });
}

function accAvvio(){
  if (accLeggi()) return;   // gia' autorizzato su questo telefono
  var t = accDaCorvidi() || accTokenCondiviso();
  if (t && navigator.onLine) {
    accMostra(); accMsg('Controllo l\'account...');
    accVerifica(t, false).then(function(ok){ if (!ok) { accMsg(''); accCaricaGoogle(); } });
    return;
  }
  accMostra();
}
accAvvio();
