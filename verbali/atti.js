// ATTI COLLEGATI (v19b, 15/12/2026) = stesse regole di AttiCollegati.ps1 del PC.
// Dopo "Crea verbale", se la violazione prevede SEQUESTRO o FERMO del veicolo (Sanzione accessoria, art. 193,
// monopattini) o e' il FERMO FISCALE, l'app prepara gia' compilati con i dati del verbale:
//   sequestro/fermo + autocertificazione del custode (+ dissequestro 193 per l'art. 193; per il fermo fiscale la
//   comunicazione all'agente della riscossione). Ogni atto si puo' CORREGGERE nel riquadro prima di stampare,
//   e si puo' togliere dalla stampa. Si stampano in fondo al verbale, nello stesso PDF.
var ATTI = null;   // {m, nome, lista: [{chiave, titolo, mod, dati, si}]}

function attiModulo(fine){ for (var i = 0; i < MODULI.length; i++) if (/^Sequestro o Fermo/.test(MODULI[i].nome) && MODULI[i].nome.slice(-fine.length) === fine) return MODULI[i]; return null; }
function attiCampo(m, dati, sez, labels){
  for (var k = 0; k < labels.length; k++)
    for (var i = 0; i < m.campi.length; i++) {
      var c = m.campi[i];
      if (c.Type === 'Checkbox' || c.Label !== labels[k] || !sez.test(c.Section)) continue;
      var v = dati[c.Name]; if (v != null && String(v).trim()) return String(v).trim().toUpperCase();
    }
  return '';
}
function attiPersona(m, dati, sez){
  var c = function(l){ return attiCampo(m, dati, sez, l); };
  return {Nome: c(['Cognome e nome']), Nato: c(['Nato/a a', 'Nato a']), ProvN: c(['Prov. nascita']), DataN: c(['In data (nascita)', 'Data di nascita']),
          Res: c(['Residente a']), ProvR: c(['Prov. residenza']), Ind: c(['Indirizzo'])};
}
function attiData(m, dati){
  var g = attiCampo(m, dati, /accertamento/i, ['Giorno']), me = attiCampo(m, dati, /accertamento/i, ['Mese']).toLowerCase(), a = attiCampo(m, dati, /accertamento/i, ['Anno']);
  var mn = /^\d{1,2}$/.test(me) ? parseInt(me, 10) : MESI.indexOf(me) + 1;
  if (/^\d{1,2}$/.test(g) && mn >= 1 && /^\d{4}$/.test(a)) return due(parseInt(g, 10)) + '/' + due(mn) + '/' + a;
  var d = new Date(); return due(d.getDate()) + '/' + due(d.getMonth() + 1) + '/' + d.getFullYear();
}
// "sequestro", "fermo", "fiscale" oppure ""
function attiTipo(m, dati){
  var n = m.nome || '';
  if (/^Sequestro o Fermo/.test(n)) return '';
  if (/fermo fiscale/i.test(n)) return 'fiscale';
  if (/^Articolo 193\b/.test(n)) return 'sequestro';
  var acc = attiCampo(m, dati, /accessori/i, ['Sanzione accessoria']);
  if (/fermo amministrativo|fermo del veicolo|\bfermo\b/i.test(acc)) return 'fermo';
  if (/sequestro/i.test(acc)) return 'sequestro';
  return '';
}
function attiArticolo(m){
  var n = m.nome || '', r = /Articolo (\d+(?:-?bis|-?ter)?)-(\d+(?:bis|ter|quater)?)/.exec(n);
  if (r) return r[1] + '/' + r[2];
  r = /Articolo (\d+)/.exec(n); return r ? r[1] : '';
}

// prepara gli atti (dati gia' compilati) per il verbale m con i dati "dati"
function attiPrepara(m, dati){
  var tipo = attiTipo(m, dati);
  if (!tipo) return [];
  var A = function(sez, l){ return attiCampo(m, dati, sez, l); };
  var data = attiData(m, dati), ora = A(/accertamento/i, ['Ora']), km = A(/accertamento/i, ['Al km/n.c.']), strada = A(/accertamento/i, ['Della strada']);
  var comune = A(/accertamento/i, ['Comune di']), provComune = 'CR', r = /^(.+?)\s*\(([A-Z]{2})\)$/.exec(comune);
  if (r) { comune = r[1]; provComune = r[2]; }
  var agenti = A(/accertamento/i, ['I sottoscritti (accertatori)']), numero = A(/^Verbale$|./, ['Verbale n.']);
  var localita = [strada, km ? 'KM ' + km : ''].filter(Boolean).join(' ');
  var tipoV = A(/Veicolo/i, ['Tipo di veicolo']), targa = A(/Veicolo/i, ['Targa']), telaio = A(/Veicolo/i, ['Telaio']);
  var modello = A(/Veicolo/i, ['Denominazione commerciale']), marca = A(/Veicolo/i, ['Marca']);
  if (marca && modello && modello.indexOf(marca) === 0) modello = modello.slice(marca.length).trim();
  var art = attiArticolo(m), mono = /Monopattino/.test(m.nome);
  if (mono) { art = '1 C. 75-QUATER E 75-VICIES L. 160/2019'; if (!tipoV) tipoV = /altri dispositivi/.test(m.nome) ? "DISPOSITIVO DI MICROMOBILITA' ELETTRICA" : 'MONOPATTINO'; }
  var tr = attiPersona(m, dati, /Trasgressore|conducente/i), pr = attiPersona(m, dati, /Proprietario/i);
  var lista = [];

  if (tipo === 'fiscale') {
    var fermo = A(/Violazione/i, [m.campi.filter(function(c){ return /^Agente della riscossione/.test(c.Label); }).map(function(c){ return c.Label; })[0] || '-']);
    var dest = (!fermo || /entrate/i.test(fermo)) ? 'AGENZIA DELLE ENTRATE-RISCOSSIONE' : fermo;
    var p2 = pr.Nome ? pr : tr, resid = function(p){ return [p.Res, p.ProvR ? '(' + p.ProvR + ')' : ''].filter(Boolean).join(' '); };
    lista.push({chiave: 'fiscale', titolo: 'Comunicazione all\'agente della riscossione', mod: attiModulo('Comunicazione fermo fiscale'), dati: {
      '__Fieldmark__CFF_c1': dest, '__Fieldmark__CFF_g1': data, '__Fieldmark__CFF_g2': ora,
      '__Fieldmark__CFF_g3': [strada, km ? 'KM ' + km : '', comune].filter(Boolean).join(', '), '__Fieldmark__CFF_n': numero, '__Fieldmark__CFF_d': data,
      '__Fieldmark__CFF_v1': tipoV, '__Fieldmark__CFF_v2': [marca, modello].filter(Boolean).join(' '), '__Fieldmark__CFF_v3': targa, '__Fieldmark__CFF_v4': telaio,
      '__Fieldmark__CFF_x1': fermo || dest,
      '__Fieldmark__CFF_o1': p2.Nome, '__Fieldmark__CFF_o2': p2.Nato, '__Fieldmark__CFF_o3': p2.DataN, '__Fieldmark__CFF_o4': resid(p2), '__Fieldmark__CFF_o5': p2.Ind,
      '__Fieldmark__CFF_t1': tr.Nome, '__Fieldmark__CFF_t2': tr.Nato, '__Fieldmark__CFF_t3': tr.DataN, '__Fieldmark__CFF_t4': resid(tr), '__Fieldmark__CFF_t5': tr.Ind,
      '__Fieldmark__CFF_d2': data, '__Fieldmark__CFF_f1': agenti}});
    return lista.filter(function(x){ return x.mod; });
  }

  // custode = SEMPRE il conducente; luogo = sua residenza, salvo altro luogo scritto nel verbale
  var cust = tr, eProp = !!(pr.Nome && tr.Nome && pr.Nome === tr.Nome);
  var luogoCust = A(/Violazione/i, ['Che lo custodirà (luogo/modalità)']);
  var luogoRes = (tr.Ind || tr.Res) ? 'PRESSO LA PROPRIA RESIDENZA IN ' + [tr.Ind, tr.Res].filter(Boolean).join(' - ') + (tr.ProvR ? ' (' + tr.ProvR + ')' : '') : '';
  var presso = 'RESIDENZA DEL CONDUCENTE', lCom = tr.Res, lProv = tr.ProvR, lVia = tr.Ind;
  if (luogoCust && luogoCust !== luogoRes && !/^(PRESSO LA )?(PROPRIA )?RESIDENZA/.test(luogoCust)) { presso = luogoCust; lCom = ''; lProv = ''; lVia = ''; }
  var seq = tipo === 'sequestro';
  var s = {control1: seq, control2: !seq,
    '__Fieldmark__434_1579785743': data, '__Fieldmark__435_1579785743': ora, '__Fieldmark__436_1579785743': localita, '__Fieldmark__437_1579785743': comune,
    '__Fieldmark__440_1579785743': provComune, '__Fieldmark__441_1579785743': agenti,
    '__Fieldmark__450_1579785743': tipoV, '__Fieldmark__453_1579785743': marca, '__Fieldmark__454_1579785743': modello, '__Fieldmark__455_1579785743': targa,
    '__Fieldmark__456_1579785743': telaio, '__Fieldmark__457_1579785743': art, '__Fieldmark__458_1579785743': numero, '__Fieldmark__462_1579785743': data,
    '__Fieldmark__464_1579785743': tr.Nome, '__Fieldmark__465_1579785743': tr.Nato, '__Fieldmark__481_1579785743': tr.ProvN, '__Fieldmark__484_1579785743': tr.DataN,
    '__Fieldmark__486_1579785743': pr.Nome, '__Fieldmark__487_1579785743': pr.Nato, '__Fieldmark__488_1579785743': pr.ProvN, '__Fieldmark__491_1579785743': pr.DataN,
    '__Fieldmark__497_1579785743': cust.Nome, '__Fieldmark__509_1579785743': cust.Nato, '__Fieldmark__521_1579785743': cust.ProvN, '__Fieldmark__524_1579785743': cust.DataN,
    '__Fieldmark__527_1579785743': cust.Res, '__Fieldmark__528_1579785743': cust.ProvR, '__Fieldmark__531_1579785743': cust.Ind,
    control3: true, control4: eProp,
    '__Fieldmark__559_1579785743': presso, '__Fieldmark__560_1579785743': lCom, '__Fieldmark__561_1579785743': lProv, '__Fieldmark__562_1579785743': lVia};
  if (seq) s.control15 = true;   // il documento di circolazione viene trattenuto
  if (mono) { s.control15 = false; s.control16 = true; s['__Fieldmark__558_1579785743'] = 'IL MEZZO NON HA DOCUMENTO DI CIRCOLAZIONE'; s.MonoContr = targa; }
  lista.push({chiave: 'seq', titolo: mono ? 'Sequestro del monopattino' : (seq ? 'Verbale di sequestro' : 'Verbale di fermo'),
    mod: attiModulo(mono ? 'Sequestro monopattino' : 'Sequestro amministrativo'), dati: s});

  var a = {'__Fieldmark__437_2612749712': cust.Nome, '__Fieldmark__439_2612749712': cust.Nato, '__Fieldmark__440_2612749712': cust.ProvN,
    '__Fieldmark__441_2612749712': cust.DataN, '__Fieldmark__442_2612749712': cust.Res, '__Fieldmark__443_2612749712': cust.ProvR, '__Fieldmark__445_2612749712': cust.Ind,
    '__Fieldmark__446_2612749712': tipoV, '__Fieldmark__447_2612749712': marca, '__Fieldmark__450_2612749712': modello, '__Fieldmark__451_2612749712': targa,
    control1: !seq, control2: seq, '__Fieldmark__455_2612749712': data, '__Fieldmark__458_2612749712': numero, '__Fieldmark__459_2612749712': data, '__Fieldmark__460_2612749712': data};
  if (seq) a['__Fieldmark__454_2612749712'] = art + ' - 213'; else a['__Fieldmark__453_2612749712'] = art + ' - 214';
  lista.push({chiave: 'auto', titolo: 'Autocertificazione del custode', mod: attiModulo('Autocertificazione'), dati: a});

  // art. 193: verbale di DISSEQUESTRO gia' compilato, righe vuote per quello che si sa solo al dissequestro
  if (seq && !mono && /^193/.test(art)) {
    var usaPr = !!(pr.Nome && !eProp), it = usaPr ? pr : tr, docI = '', docDa = '', docIl = '';
    if (!usaPr) {
      var np = A(/Trasgressore|conducente/i, ['N. patente']), cat = A(/Trasgressore|conducente/i, ['Pat. categ.']);
      if (np) docI = ['PATENTE', cat ? 'CAT. ' + cat : '', 'N. ' + np].filter(Boolean).join(' ');
      docDa = A(/Trasgressore|conducente/i, ['Da (autorità)']); docIl = A(/Trasgressore|conducente/i, ['Rilasciata il']);
    }
    var luogoTxt = presso === 'RESIDENZA DEL CONDUCENTE' ? ['RESIDENZA DEL CONDUCENTE', lVia, lCom, lProv ? '(' + lProv + ')' : ''].filter(Boolean).join(' ') : presso;
    var L1 = '____________', L2 = '______________________________';
    lista.push({chiave: 'diss', titolo: 'Verbale di dissequestro 193 (da completare al dissequestro)', mod: attiModulo('Dissequestro 193 (assicurazione)'), dati: {
      '__Fieldmark__D193_v1': tipoV, '__Fieldmark__D193_v2': [marca, modello].filter(Boolean).join(' '), '__Fieldmark__D193_v3': targa, '__Fieldmark__D193_v4': telaio,
      '__Fieldmark__D193_g1': L1, '__Fieldmark__D193_g2': L1, '__Fieldmark__D193_g3': L2,
      '__Fieldmark__D193_i1': it.Nome, '__Fieldmark__D193_i2': it.Nato, '__Fieldmark__D193_i3': it.ProvN, '__Fieldmark__D193_i4': it.DataN,
      '__Fieldmark__D193_i5': it.Res, '__Fieldmark__D193_i6': it.ProvR, '__Fieldmark__D193_i7': it.Ind,
      '__Fieldmark__D193_i8': usaPr ? 'PROPRIETARIO' : (eProp ? 'PROPRIETARIO E CUSTODE' : 'CONDUCENTE E CUSTODE'),
      '__Fieldmark__D193_i9': docI || L2, '__Fieldmark__D193_i10': docDa || L2, '__Fieldmark__D193_i11': docIl || L1,
      '__Fieldmark__D193_s1': numero, '__Fieldmark__D193_s2': data, '__Fieldmark__D193_s3': /^193\/(.+)$/.test(art) ? art.split('/')[1] : '2',
      '__Fieldmark__D193_s5': cust.Nome, '__Fieldmark__D193_s6': luogoTxt,
      '__Fieldmark__D193_p1': L1, '__Fieldmark__D193_p2': L1, '__Fieldmark__D193_p3': L2,
      '__Fieldmark__D193_a1': L2, '__Fieldmark__D193_a2': L2, '__Fieldmark__D193_a3': L1, '__Fieldmark__D193_a4': L1,
      '__Fieldmark__D193_a5': 'CERTIFICATO DI ASSICURAZIONE E QUIETANZA DI PAGAMENTO DEL PREMIO ESIBITI',
      '__Fieldmark__D193_e1': "VEICOLO CUSTODITO DAL CUSTODE A PROPRIE SPESE IN LUOGO NON SOGGETTO A PUBBLICO PASSAGGIO, NESSUNA SPESA A CARICO DELL'AMMINISTRAZIONE",
      '__Fieldmark__D193_d1': 'IL DOCUMENTO DI CIRCOLAZIONE RITIRATO AL MOMENTO DEL SEQUESTRO',
      '__Fieldmark__D193_f1': provComune === 'MN' ? 'MANTOVA' : 'CREMONA', '__Fieldmark__D193_f3': L2, '__Fieldmark__D193_f2': it.Nome}});
  }
  return lista.filter(function(x){ return x.mod; }).map(function(x){
    for (var k in x.dati) if (typeof x.dati[k] === 'string') x.dati[k] = x.dati[k].toUpperCase();
    return x;
  });
}

// riquadro nell'esito: un blocco per atto, con tutti i campi del modulo correggibili
function attiMostra(m, dati, nomeVerbale){
  var box = document.getElementById('esitoAtti');
  ATTI = null; box.innerHTML = ''; box.style.display = 'none';
  var lista = attiPrepara(m, dati);
  if (!lista.length) return;
  var salvati = dati && dati.__atti;   // correzioni gia' fatte (riaperto da "Verbali fatti")
  if (salvati) lista.forEach(function(x){ var s = salvati[x.chiave]; if (s) { x.dati = s.dati || x.dati; x.si = s.si !== false; } });
  ATTI = {m: m, nome: nomeVerbale, lista: lista};
  var h = '<div class="ct-nota" style="margin-top:4px"><b>📎 Atti collegati</b> (già compilati con i dati del verbale): tocca per controllarli e correggerli. Si stampano in fondo al verbale.</div>';
  lista.forEach(function(x, i){
    h += '<details class="atto"><summary><label onclick="event.stopPropagation()"><input type="checkbox" id="atto_si_' + i + '"' + (x.si === false ? '' : ' checked') + '> </label><b>' + esc(x.titolo) + '</b></summary>';
    var sez = '';
    x.mod.campi.forEach(function(c){
      if (c.Section !== sez) { sez = c.Section; h += '<div class="atto-sez">' + esc(sez) + '</div>'; }
      var id = 'atto_' + i + '_' + c.Name, v = x.dati[c.Name];
      if (c.Type === 'Checkbox') h += '<label class="atto-cb"><input type="checkbox" id="' + id + '"' + (v === true ? ' checked' : '') + '> ' + esc(c.Label) + '</label>';
      else h += '<label class="ct-campo"><span>' + esc(c.Label) + '</span><input type="text" id="' + id + '" value="' + esc(v == null ? '' : String(v)) + '"></label>';
    });
    h += '</details>';
  });
  box.innerHTML = h; box.style.display = '';
}
// legge le correzioni (MAIUSCOLO) e le ricorda nel verbale fatto; restituisce gli atti da stampare
function attiCorretti(){
  if (!ATTI) return [];
  var salva = {};
  ATTI.lista.forEach(function(x, i){
    var si = document.getElementById('atto_si_' + i); x.si = !si || si.checked;
    x.mod.campi.forEach(function(c){
      var el = document.getElementById('atto_' + i + '_' + c.Name); if (!el) return;
      x.dati[c.Name] = c.Type === 'Checkbox' ? el.checked : String(el.value).toUpperCase().trim();
    });
    salva[x.chiave] = {si: x.si, dati: x.dati};
  });
  try {
    var f = leggiLS('verbali_fatti', []);
    for (var k = 0; k < f.length; k++) if (f[k].file === ATTI.nome) { f[k].dati = f[k].dati || {}; f[k].dati.__atti = salva; scriviLS('verbali_fatti', f); break; }
  } catch(e){}
  return ATTI.lista.filter(function(x){ return x.si; });
}
// 'verbale.pdf' + atti: ogni atto diventa PDF (Google, come "Stampa (PDF)"), poi tutte le pagine in un solo PDF
function attiUnisci(filePdf, nomeVerbale){
  var lista = attiCorretti();
  if (!lista.length) return Promise.resolve({file: filePdf, avviso: ''});
  if (!navigator.onLine) return Promise.resolve({file: filePdf, avviso: 'Senza linea gli atti collegati non si possono aggiungere: stampa il verbale ora e gli atti quando torna la linea (Verbali fatti → Apri di nuovo).'});
  return Promise.all(lista.map(function(x){ return creaPdf(x.mod, x.dati, x.mod.file); })).then(function(pdfs){
    return unisciPdf([filePdf].concat(pdfs), filePdf.name).then(function(f){ return {file: f, avviso: ''}; });
  }).catch(function(e){
    return {file: filePdf, avviso: 'Atti collegati NON aggiunti (' + (e.message || e) + '): stampato solo il verbale. Riprova con "Apri di nuovo" da Verbali fatti.'};
  });
}
// unisce piu' PDF in uno: ogni pagina diventa un'immagine A4 a 200 dpi (la stampa dell'app fa gia' cosi')
function unisciPdf(files, nome){
  var J = window.jspdf.jsPDF, doc = null;
  var catena = Promise.resolve();
  files.forEach(function(f){
    catena = catena.then(function(){ return f.arrayBuffer(); }).then(function(buf){ return pdfjsLib.getDocument({data: buf}).promise; }).then(function(pdf){
      var p = Promise.resolve();
      for (var n = 1; n <= pdf.numPages; n++) (function(n){
        p = p.then(function(){ return pdf.getPage(n); }).then(function(pg){
          var vp1 = pg.getViewport({scale: 1}), sc = 200 / 72, vp = pg.getViewport({scale: sc});
          var c = document.createElement('canvas'); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
          var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
          return pg.render({canvasContext: ctx, viewport: vp}).promise.then(function(){
            var w = vp1.width, h = vp1.height, or = w > h ? 'l' : 'p';
            if (!doc) doc = new J({unit: 'pt', format: [w, h], orientation: or}); else doc.addPage([w, h], or);
            doc.addImage(c.toDataURL('image/jpeg', 0.85), 'JPEG', 0, 0, w, h);
          });
        });
      })(n);
      return p;
    });
  });
  return catena.then(function(){ return new File([doc.output('blob')], nome, {type: 'application/pdf'}); });
}

// ── DISSEQUESTRO / FINE FERMO dai VERBALI FATTI (v19c, 15/12) = "DATI DA UN SEQUESTRO" del PC ──
// Nei moduli "Dissequestro 193 (assicurazione)" e "Dissequestro e nulla-osta" un bottone richiama un verbale fatto
// con sequestro o fermo (su questo telefono/PC) e riempie il modulo: si completa il resto e si stampa.
function attiDiPratica(v){
  var m = MODULI[v.id]; if (!m || !v.dati) return null;
  var lista = attiPrepara(m, v.dati), s = v.dati.__atti;
  if (!lista.length) return null;
  if (s) lista.forEach(function(x){ if (s[x.chiave] && s[x.chiave].dati) x.dati = s[x.chiave].dati; });
  var o = {}; lista.forEach(function(x){ o[x.chiave] = x; });
  return {m: m, atti: o};
}
function attiBottoneDiss(m){
  var n = m.nome || '';
  if (!/^Sequestro o Fermo · (Dissequestro 193|Dissequestro e nulla-osta)/.test(n)) return;
  var d = document.createElement('div');
  d.style.cssText = 'margin:8px 0 12px';
  d.innerHTML = '<button type="button" class="btn pieno largo" onclick="attiScegliPratica()">📂 Dati da un verbale fatto (sequestro o fermo)</button>' +
    '<button type="button" class="btn largo" style="margin-top:6px" onclick="document.getElementById(\'filePratica\').click()">📥 Apri pratica ricevuta da un collega</button>' +
    '<input type="file" id="filePratica" accept=".json,application/json" style="display:none" onchange="attiCaricaPratica(this)">' +
    '<p class="nota" style="margin:4px 0 0">Richiama il verbale fatto con questo telefono/PC: i dati del veicolo, della persona e del sequestro/fermo vanno da soli nel modulo. Tu completi il resto (data, pagamento, assicurazione, firme) e stampi.</p>';
  document.getElementById('sbModulo').appendChild(d);
  attiControllaArrivi();
}
function attiScegliPratica(){
  var f = leggiLS('verbali_fatti', []), h = '';
  f.forEach(function(v, i){
    var p = null; try { p = attiDiPratica(v); } catch(e){}
    if (!p || p.atti.fiscale || !p.atti.seq) return;
    var fermo = p.atti.seq.dati.control2 === true;
    h += '<div style="display:flex;gap:6px;margin-bottom:6px"><button class="btn largo" style="text-align:left;flex:1" onclick="attiUsaPratica(' + i + ')"><b>' + (fermo ? '⛔ FERMO' : '🔒 SEQUESTRO') + ' · ' + esc(v.targa || '') + '</b><br><small>' +
      esc(v.quando + ' · ' + v.num + ' ' + v.nomeMod + (v.chi ? ' · ' + v.chi : '')) + (v.daCollega ? ' · ricevuta' : '') + '</small></button>' +
      '<button class="btn piccolo" title="Manda a un collega" onclick="attiMandaPratica(' + i + ')">✉️ Manda<br>a collega</button></div>';
  });
  apriFoglio('Scegli il verbale', h || '<p class="nota">Nessun verbale con sequestro o fermo fatto su questo telefono/PC. I dati restano solo sul dispositivo dove hai fatto il verbale (per un anno).</p>');
}
function attiUsaPratica(i){
  var v = leggiLS('verbali_fatti', [])[i], p = v && attiDiPratica(v), m = modCorrente;
  if (!p || !m) return;
  var S = p.atti.seq.dati, val = {}, oggi = new Date();
  var vuoto = function(x){ return /^_+$/.test(String(x || '')) ? '' : x; };
  if (/Dissequestro 193/.test(m.nome)) {
    var D = p.atti.diss ? p.atti.diss.dati : null;
    if (!D) { stato('Questo verbale non è un 193: usa il modulo "Dissequestro e nulla-osta"', 'err'); chiudiFoglio(); return; }
    for (var k in D) val[k] = vuoto(D[k]);
    // veicolo dal sequestro (se corretto li', vale quello)
    [['v1', '450'], ['v3', '455'], ['v4', '456']].forEach(function(x){ var w = S['__Fieldmark__' + x[1] + '_1579785743']; if (w) val['__Fieldmark__D193_' + x[0]] = w; });
    var mm = [S['__Fieldmark__453_1579785743'], S['__Fieldmark__454_1579785743']].filter(Boolean).join(' '); if (mm) val['__Fieldmark__D193_v2'] = mm;
    val['__Fieldmark__D193_g1'] = due(oggi.getDate()) + '/' + due(oggi.getMonth() + 1) + '/' + oggi.getFullYear();
    val['__Fieldmark__D193_g2'] = due(oggi.getHours()) + ':' + due(oggi.getMinutes());
    if (!val['__Fieldmark__D193_g3']) val['__Fieldmark__D193_g3'] = S['__Fieldmark__441_1579785743'] || '';
  } else {
    var fermo = S.control2 === true, art = S['__Fieldmark__457_1579785743'] || '', num = S['__Fieldmark__458_1579785743'] || '';
    val['__Fieldmark__921_3357982249'] = [S['__Fieldmark__450_1579785743'], S['__Fieldmark__453_1579785743'], S['__Fieldmark__454_1579785743']].filter(Boolean).join(' ');
    val['__Fieldmark__926_3357982249'] = [S['__Fieldmark__455_1579785743'], S['__Fieldmark__456_1579785743']].filter(Boolean).join(' / ');
    val['__Fieldmark__929_3357982249'] = String(oggi.getDate());
    val['__Fieldmark__933_3357982249'] = MESI[oggi.getMonth()].toUpperCase();
    val['__Fieldmark__934_3357982249'] = String(oggi.getFullYear());
    val['__Fieldmark__937_3357982249'] = due(oggi.getHours()) + ':' + due(oggi.getMinutes());
    val['__Fieldmark__938_3357982249'] = S['__Fieldmark__441_1579785743'] || '';
    val['__Fieldmark__939_3357982249'] = S['__Fieldmark__497_1579785743'] || '';
    val['__Fieldmark__940_3357982249'] = S['__Fieldmark__509_1579785743'] || '';
    val['__Fieldmark__941_3357982249'] = S['__Fieldmark__521_1579785743'] || '';
    val['__Fieldmark__942_3357982249'] = S['__Fieldmark__524_1579785743'] || '';
    val['__Fieldmark__945_3357982249'] = S['__Fieldmark__527_1579785743'] || '';
    val['__Fieldmark__946_3357982249'] = S['__Fieldmark__528_1579785743'] || '';
    val['__Fieldmark__950_3357982249'] = S['__Fieldmark__434_1579785743'] || S['__Fieldmark__462_1579785743'] || '';
    val['__Fieldmark__951_3357982249'] = (fermo ? '214' : '213') + ' (VIOLAZIONE ART. ' + art + ', VERBALE N. ' + num + ')';
    val['__Fieldmark__958_3357982249'] = S['__Fieldmark__497_1579785743'] || '';
    if (/^193/.test(art)) val.control2 = true;
    if (S.control15 === true) val.control3 = true;   // il documento ritirato si restituisce
  }
  var n = 0;
  m.campi.forEach(function(c){
    if (!(c.Name in val)) return;
    var el = campoEl(c.Name); if (!el) return;
    if (c.Type === 'Checkbox') { el.checked = val[c.Name] === true; }
    else if (val[c.Name] !== '') { scriviCampo(c, String(val[c.Name]).toUpperCase()); n++; }
  });
  try { salvaBozza(); } catch(e){}
  chiudiFoglio();
  stato('Dati del verbale ' + (S['__Fieldmark__458_1579785743'] || '') + ' inseriti (' + n + ' campi): completa il resto e premi Crea verbale', 'ok');
}
// i verbali con sequestro o fermo restano un ANNO (gli altri 60 giorni): servono per il dissequestro / fine fermo
function attiConserva(v){ if (!MODULI.length) return true;   // moduli non ancora caricati: per ora si tiene
  try { var m = MODULI[v.id]; return !!(m && v.dati && attiTipo(m, v.dati)); } catch(e){ return false; } }

// ── PRATICA A UN COLLEGA (v19c): il verbale fatto (dati + atti corretti) diventa un file .json da mandare per mail;
//    il collega lo apre con "📥 Apri pratica ricevuta" nel modulo di dissequestro e finisce lui.
// v19c: la pratica va NELL'APP del collega (script Google, cartella Drive dell'ufficio); il file resta come riserva
function attiMandaPratica(i){
  var v = leggiLS('verbali_fatti', [])[i]; if (!v) return;
  apriFoglio('Manda la pratica a un collega',
    '<p class="nota" style="margin-top:0"><b>' + esc((v.targa || '') + ' · ' + v.num + ' ' + v.nomeMod + (v.chi ? ' · ' + v.chi : '')) + '</b></p>' +
    '<p class="nota">Spunta il collega (anche più di uno): la pratica gli arriva nell\'app VERBALI, nei <b>Verbali fatti</b>, e lui la finisce dal modulo di dissequestro.</p>' +
    '<input type="search" id="praticaCerca" placeholder="🔍 Cerca per nome o email" oninput="attiFiltraColleghi()" style="width:100%;padding:9px;font-size:16px;border:1px solid var(--border);border-radius:9px;text-transform:none">' +
    '<div id="praticaLista" style="max-height:45vh;overflow:auto;margin:8px 0;border:1px solid var(--border);border-radius:9px;padding:4px 8px"><p class="nota">⏳ Carico l\'elenco dei colleghi...</p></div>' +
    '<details><summary class="nota">Non è nell\'elenco? Scrivi l\'email</summary><input type="email" id="praticaA" autocomplete="email" placeholder="nome.cognome@gmail.com" style="width:100%;padding:9px;font-size:16px;border:1px solid var(--border);border-radius:9px;text-transform:none;margin-top:6px"></details>' +
    '<button class="btn pieno largo" style="margin-top:8px" onclick="attiInviaPratica(' + i + ')">📨 Invia ai colleghi spuntati</button>' +
    '<div id="praticaEsito" class="nota" style="margin-top:6px"></div>' +
    '<button class="btn piccolo" style="margin-top:10px" onclick="attiMandaFile(' + i + ')">oppure manda come file allegato a una mail</button>');
  var salvati = leggiLS('colleghi_elenco', null);
  if (salvati && salvati.length) attiDisegnaColleghi(salvati);
  if (!navigator.onLine) { if (!salvati) $('praticaLista').innerHTML = '<p class="nota">Senza linea l\'elenco non si carica: scrivi l\'email qui sotto.</p>'; return; }
  fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
    body: JSON.stringify({azione: 'colleghi', sessione: (window.accSessione ? accSessione() : '')})})
  .then(function(r){ return r.json(); }).then(function(j){
    if (!j.ok || !j.colleghi) throw new Error(j.errore || 'elenco non arrivato');
    scriviLS('colleghi_elenco', j.colleghi);
    if ($('praticaLista')) attiDisegnaColleghi(j.colleghi);
  }).catch(function(e){
    if (!salvati && $('praticaLista')) $('praticaLista').innerHTML = '<p class="nota">Elenco non disponibile (' + esc(e.message || e) + '): scrivi l\'email qui sotto.</p>';
  });
}
function attiDisegnaColleghi(lista){
  var box = $('praticaLista'); if (!box) return;
  var spuntati = {}; box.querySelectorAll('input:checked').forEach(function(c){ spuntati[c.value] = 1; });
  var usati = leggiLS('colleghi_pratiche', []);
  lista = lista.slice().sort(function(a, b){ var x = usati.indexOf(a.email), y = usati.indexOf(b.email); if (x < 0) x = 999; if (y < 0) y = 999; return x - y || a.nome.localeCompare(b.nome); });
  box.innerHTML = lista.map(function(c){
    return '<label class="collega" style="display:flex;gap:10px;align-items:center;padding:7px 2px;border-bottom:1px solid var(--border)"><input type="checkbox" value="' + esc(c.email) + '"' + (spuntati[c.email] ? ' checked' : '') + ' style="width:22px;height:22px">' +
      '<span><b>' + esc(c.nome) + '</b><br><small style="color:var(--muted)">' + esc(c.email) + '</small></span></label>';
  }).join('') || '<p class="nota">Nessun collega nell\'elenco.</p>';
  attiFiltraColleghi();
}
function attiFiltraColleghi(){
  var q = String(($('praticaCerca') || {}).value || '').toLowerCase().trim();
  document.querySelectorAll('#praticaLista .collega').forEach(function(l){ l.style.display = !q || l.textContent.toLowerCase().indexOf(q) >= 0 ? 'flex' : 'none'; });
}
function attiInviaPratica(i){
  var v = leggiLS('verbali_fatti', [])[i], out = $('praticaEsito');
  if (!v) return;
  var a = [];
  document.querySelectorAll('#praticaLista input:checked').forEach(function(c){ a.push(c.value); });
  var scritta = String(($('praticaA') || {}).value || '').trim().toLowerCase();
  if (scritta) { if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(scritta)) { out.textContent = 'L\'email scritta non è valida'; return; } if (a.indexOf(scritta) < 0) a.push(scritta); }
  if (!a.length) { out.textContent = 'Spunta almeno un collega'; return; }
  if (!navigator.onLine) { out.textContent = 'Serve la linea per mandare la pratica'; return; }
  out.textContent = '⏳ Invio...';
  var ok = [], ko = [];
  a.reduce(function(p, em){
    return p.then(function(){
      return fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({azione: 'pratica_invia', a: em, pratica: v, sessione: (window.accSessione ? accSessione() : '')})})
      .then(function(r){ return r.json(); }).then(function(j){ if (!j.ok) throw new Error(j.errore || 'non riuscito'); ok.push(em); })
      .catch(function(e){ ko.push(em + ' (' + (e.message || e) + ')'); });
    });
  }, Promise.resolve()).then(function(){
    var noti = leggiLS('colleghi_pratiche', []).filter(function(e){ return ok.indexOf(e) < 0; }); scriviLS('colleghi_pratiche', ok.concat(noti).slice(0, 20));
    var elenco = leggiLS('colleghi_elenco', []), nome = function(e){ for (var k = 0; k < elenco.length; k++) if (elenco[k].email === e) return elenco[k].nome; return e; };
    out.innerHTML = (ok.length ? '✅ <b>Mandata a ' + esc(ok.map(nome).join(', ')) + '</b>: la trova nell\'app VERBALI alla prossima apertura.' : '') +
      (ko.length ? '<br>❌ Non mandata a: ' + esc(ko.join(', ')) : '');
  });
}
// all'apertura dell'app (con la linea e l'accesso fatto): arrivano le pratiche mandate dai colleghi
function attiControllaArrivi(){
  if (!navigator.onLine || !window.accSessione || !accSessione() || !MODULI.length) return;
  fetch(IA_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
    body: JSON.stringify({azione: 'pratiche_mie', sessione: accSessione()})})
  .then(function(r){ return r.json(); }).then(function(j){
    if (!j.ok || !j.pratiche || !j.pratiche.length) return;
    var fatti = leggiLS('verbali_fatti', []), h = '';
    j.pratiche.forEach(function(x){
      var v = x.pratica; if (!v || !v.dati || !MODULI[v.id]) return;
      v.t = Date.now(); v.daCollega = true; v.da = x.da || '';
      fatti = fatti.filter(function(y){ return !(y.file === v.file && y.targa === v.targa); });
      fatti.unshift(v);
      h += '<p class="nota"><b>' + esc((v.targa || '') + ' · ' + v.num + ' ' + v.nomeMod) + '</b><br>' + esc((v.chi || '') + ' · da ' + (x.da || 'un collega')) + '</p>';
    });
    if (!h) return;
    scriviLS('verbali_fatti', fatti);
    if (typeof disegnaFatti === 'function') disegnaFatti();
    apriFoglio('📥 Pratiche ricevute', h + '<p class="nota">Sono nei <b>Verbali fatti</b>. Per finirle apri il modulo <b>Dissequestro 193</b> o <b>Dissequestro e nulla-osta</b> e tocca <b>📂 Dati da un verbale fatto</b>.</p>' +
      '<button class="btn pieno largo" onclick="attiApriDiss()">Apri il dissequestro</button>');
  }).catch(function(){});
}
function attiApriDiss(){
  var v = leggiLS('verbali_fatti', [])[0], p = v && attiDiPratica(v);
  var fine = (p && p.atti.diss) ? 'Dissequestro 193 (assicurazione)' : 'Dissequestro e nulla-osta';
  var m = attiModulo(fine); chiudiFoglio();
  if (m) { apriModulo(m.id); attiUsaPratica(0); }
}
function attiMandaFile(i){
  var v = leggiLS('verbali_fatti', [])[i]; if (!v) return;
  var nome = ('PRATICA_' + (v.targa || 'VEICOLO') + '_' + String(v.file || '').replace(/\.odt$/i, '')).replace(/[^A-Za-z0-9_-]+/g, '_') + '.json';
  var pr = {tipo: 'pratica-verbali-pl', versione: 1, creata: new Date().toISOString(), verbale: v};
  var file = new File([JSON.stringify(pr)], nome, {type: 'application/json'});
  var testo = 'Pratica ' + (v.targa || '') + ' - ' + v.num + ' ' + v.nomeMod + (v.chi ? ' - ' + v.chi : '') +
    '.\nApri l\'app VERBALI, modulo "Dissequestro 193" o "Dissequestro e nulla-osta", tocca "Apri pratica ricevuta" e scegli il file allegato.';
  if (navigator.canShare && navigator.canShare({files: [file]})) {
    navigator.share({files: [file], title: 'Pratica ' + (v.targa || ''), text: testo}).catch(function(e){ if (e && e.name !== 'AbortError') attiScaricaPratica(file, testo); });
  } else attiScaricaPratica(file, testo);
}
function attiScaricaPratica(file, testo){
  var u = URL.createObjectURL(file), a = document.createElement('a');
  a.href = u; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(u); }, 60000);
  apriFoglio('Manda la pratica', '<p class="nota" style="margin-top:0">Il file <b>' + esc(file.name) + '</b> è nella cartella <b>Download</b>.</p>' +
    '<p class="nota">Ora si apre la mail: scrivi l\'indirizzo del collega e <b>allega il file</b> dalla cartella Download.</p>' +
    '<a class="btn pieno largo" style="display:block;text-align:center;text-decoration:none" href="mailto:?subject=' + encodeURIComponent('Pratica ' + file.name.replace(/\.json$/, '')) + '&body=' + encodeURIComponent(testo) + '">✉️ Apri la mail</a>');
}
function attiCaricaPratica(inp){
  var f = inp.files && inp.files[0]; inp.value = '';
  if (!f) return;
  f.text().then(function(t){
    var pr = JSON.parse(t), v = pr && pr.verbale;
    if (!pr || pr.tipo !== 'pratica-verbali-pl' || !v || !v.dati || !MODULI[v.id]) throw new Error('non è una pratica dell\'app VERBALI');
    if (!attiDiPratica(v)) throw new Error('il verbale non ha sequestro o fermo');
    v.t = Date.now(); v.daCollega = true;
    var fatti = leggiLS('verbali_fatti', []).filter(function(x){ return !(x.file === v.file && x.targa === v.targa); });
    fatti.unshift(v);
    if (!scriviLS('verbali_fatti', fatti)) throw new Error('memoria del telefono piena');
    attiUsaPratica(0);
  }).catch(function(e){ stato('Pratica non aperta: ' + (e.message || e), 'err'); });
}
