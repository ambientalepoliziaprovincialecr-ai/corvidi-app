// 🖨 VERBALE FORMATO CARTACEO (12/12/2026 v1.00)
// Lo stesso verbale, impaginato come il modulo di carta della Polizia Locale (verbale 1541_001):
// FRONTE = il modulo con i dati scritti in blu sopra le righe, RETRO = QR PagoPA + Relazione di notifica.
// Il PDF si fa DENTRO il telefono (jsPDF): niente Google, funziona anche senza linea.
// Vale per i moduli "Verbale di contestazione" (Trasgressore / Veicolo / Proprietario / Violazione / Dichiarazioni).
var CARTACEO = {ver: '1.01'};
// v1.01 (15/12/2026): tutto in MAIUSCOLO, il testo si stringe per non uscire dal foglio (resto sul retro), testi modificabili prima di stampare

// ── testo dei paragrafi del modello GIA' compilato (campi riempiti, caselle ☒/☐) ──
function cartParagrafi(xml){
  var doc = new DOMParser().parseFromString(xml, 'application/xml');
  var body = doc.getElementsByTagNameNS('urn:oasis:names:tc:opendocument:xmlns:office:1.0', 'text')[0];
  var out = [];
  if (!body) return out;
  function testo(el){
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) { s += n.nodeValue; continue; }
      if (n.nodeType !== 1) continue;
      var t = n.localName;
      if (t === 's') s += ' ';
      else if (t === 'tab') s += ' ';
      else if (t === 'line-break') s += '\n';
      else if (t === 'frame' || t === 'note' || t === 'annotation') continue;   // stemma, QR, note: fuori dal testo
      else s += testo(n);
    }
    return s;
  }
  (function giro(el){
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 1) continue;
      if (n.localName === 'p' || n.localName === 'h') out.push(testo(n).replace(/[  ]+/g, ' ').replace(/ ?\n ?/g, '\n').trim());
      else if (n.localName !== 'frame') giro(n);
    }
  })(body);
  return out;
}

// il bottone si vede solo nei verbali di contestazione (260 moduli su 276)
function cartAdatto(m){
  function ha(re){ return m.campi.some(function(c){ return re.test(c.Section); }); }
  return ha(/violazione/i) && ha(/dichiaraz/i) && ha(/trasgressore/i) && ha(/veicolo/i) && ha(/proprietario/i);
}
// il modulo ha la struttura del verbale di contestazione?
function cartStandard(par){
  return ['TRASGRESSORE', 'VEICOLO', 'VIOLAZIONE', 'DICHIARAZIONI'].every(function(h){ return par.indexOf(h) >= 0; });
}

// valore di un campo cercato per sezione + etichetta
function cartCampo(m, dati, sez, lab){
  for (var i = 0; i < m.campi.length; i++) {
    var c = m.campi[i];
    if (c.Type === 'Checkbox') continue;
    if (sez.test(c.Section) && lab.test(c.Label)) return String(dati[c.Name] == null ? '' : dati[c.Name]).trim();
  }
  return '';
}
function cartConProv(a, p){ return a + (a && p ? ' (' + p + ')' : ''); }
function cartUnisci(){ return Array.prototype.slice.call(arguments).filter(function(x){ return x; }).join(' '); }

// raccoglie tutto quello che va sul foglio
function cartDati(m, dati, par){
  var S1 = /^1\b|accertamento/i, S2 = /^2\b|trasgressore/i, S3 = /^3\b|veicolo/i, S4 = /^4\b|proprietario/i,
      S6 = /dichiaraz/i, S7 = /estinzione/i, S8 = /punti/i, S9 = /accessori/i, TUTTE = /./;
  function c(s, l){ return cartCampo(m, dati, s, l); }
  var D = {
    numero: c(TUTTE, /^verbale n/i),
    anno: c(S1, /^anno$/i), giorno: c(S1, /^giorno$/i), mese: c(S1, /^mese$/i), ora: c(S1, /^ora$/i),
    comune: c(S1, /^comune di$/i), via: c(S1, /^della strada$/i), km: c(S1, /^al km/i), accertatori: c(S1, /sottoscritti/i),
    t_nome: c(S2, /^cognome e nome$/i), t_nato: cartConProv(c(S2, /^nato/i), c(S2, /^prov\. nascita/i)), t_il: c(S2, /^in data/i),
    t_res: cartConProv(c(S2, /^residente a$/i), c(S2, /^prov\. residenza/i)), t_ind: c(S2, /^indirizzo$/i), t_cf: c(S2, /^c\.f\.$/i),
    pat_cat: c(S2, /^pat\. categ/i), pat_n: c(S2, /^n\. patente/i), pat_il: c(S2, /^rilasciata il/i),
    pat_da: cartUnisci(c(S2, /^da \(/i), c(S2, /^di \(luogo/i)), cqc: c(S2, /^cqc/i),
    v_tipo: c(S3, /^tipo di veicolo$/i), v_modello: c(S3, /^denominazione/i), v_telaio: c(S3, /^telaio$/i),
    v_targa: c(S3, /^targa$/i), v_portata: c(S3, /^portata$/i), v_massa: c(S3, /^massa a p\.c\.$/i),
    r_tipo: c(S3, /^tipo di rimorchio/i), r_targa: c(S3, /^targa \(rim/i), r_portata: c(S3, /^portata \(rim/i), r_massa: c(S3, /^massa a p\.c\. \(rim/i),
    adibito: c(S3, /^adibito/i),
    o_nome: c(S4, /^cognome e nome$/i), o_nato: cartConProv(c(S4, /^nato/i), c(S4, /^prov\. nascita/i)), o_il: c(S4, /^in data/i),
    o_res: cartConProv(c(S4, /^residente a$/i), c(S4, /^prov\. residenza/i)), o_ind: c(S4, /^indirizzo$/i), o_cf: c(S4, /^c\.f\./i),
    o_qualita: c(S4, /qualit/i),
    dichiara: c(S6, /dichiara/i),
    importo: c(S7, /misura ridotta/i), importo30: c(S7, /5 giorni/i), spese: c(S7, /spese/i), gdp: c(S7, /giudice di pace/i),
    punti: [], accessorie: c(S9, /sanzione accessoria/i)
  };
  [1, 2].forEach(function(k){
    var a = c(S8, new RegExp('^articolo violato \\(' + k + '\\)', 'i')), p = c(S8, new RegExp('^punti \\(' + k + '\\)', 'i'));
    if (/\d/.test(p) && !/^0+$/.test(p.trim())) D.punti.push({art: a, punti: p});
  });
  D.acc_si = !!D.accessorie && !/^(nessuna|no|non prevista|-+|\/)\.?$/i.test(D.accessorie);
  // violazione: i paragrafi del modello fra VIOLAZIONE e DICHIARAZIONI (testo fisso + campi compilati)
  var i0 = par.indexOf('VIOLAZIONE'), i1 = par.indexOf('DICHIARAZIONI');
  var v = par.slice(i0 + 1, i1 > i0 ? i1 : par.length).filter(function(x){ return x; });
  D.articolo = '';
  if (v.length) {
    var mm = /^Ha violato la norma (?:dell['’]\s*)?(?:art\.?|articolo)\s*(.+?)\s+del(?:l['’])?\s*(Codice della Strada|C\.?\s?d\.?\s?S\.?|D\.?\s?lgs\.?.*)\.?$/i.exec(v[0]);
    if (mm) { D.articolo = mm[1]; v = v.slice(1); }
  }
  D.violazione = v.join('\n').replace(/ +([.,;:])/g, '$1').replace(/\.{2,}/g, '.').replace(/:\s*\./g, '.');
  return cartMaiuscolo(D);
}
// v1.01 (15/12): tutto quello che si scrive sul verbale va in MAIUSCOLO
function cartMaiuscolo(D){
  for (var k in D) if (typeof D[k] === 'string') D[k] = D[k].toUpperCase();
  (D.punti || []).forEach(function(p){ p.art = String(p.art || '').toUpperCase(); });
  return D;
}

// ── IL PDF ──
function cartPdf(D){
  var J = window.jspdf.jsPDF, doc = new J({unit: 'pt', format: 'a4'});
  var FONT = [['DejaVuSans', 'ar', 'normal'], ['DejaVuSans-Bold', 'ar', 'bold'], ['DejaVuSans-Oblique', 'ar', 'italic'], ['DejaVuSans-BoldOblique', 'ar', 'bolditalic'],
              ['DejaVuSansCondensed', 'an', 'normal'], ['DejaVuSansCondensed-Bold', 'an', 'bold'], ['DejaVuSansCondensed-Oblique', 'an', 'italic']];
  FONT.forEach(function(f){ doc.addFileToVFS(f[0] + '.ttf', CARTACEO_DATI[f[0]]); doc.addFont(f[0] + '.ttf', f[1], f[2]); });
  var NERO = [0, 0, 0], BLU = [13, 31, 115], ROSSO = [217, 13, 13], GR = [140, 140, 140], GR2 = [209, 209, 209], BIANCO = [255, 255, 255];
  var L = 52, R = 568;
  function font(f, s){ var k = {ar: ['ar', 'normal'], arb: ['ar', 'bold'], ari: ['ar', 'italic'], arbi: ['ar', 'bolditalic'], an: ['an', 'normal'], anb: ['an', 'bold'], ani: ['an', 'italic']}[f]; doc.setFont(k[0], k[1]); doc.setFontSize(s); }
  function larg(t, f, s){ font(f, s); return doc.getTextWidth(t); }
  function scrivi(x, y, t, f, s, col, opz){ font(f || 'ar', s || 9); doc.setTextColor.apply(doc, col || NERO); doc.text(String(t), x, y, opz || {}); }
  function linea(x1, x2, y, w, col){ doc.setLineWidth(w || 0.5); doc.setDrawColor.apply(doc, col || NERO); doc.line(x1, y, x2, y); }
  function rett(x1, y1, x2, y2, col){ doc.setFillColor.apply(doc, col); doc.rect(x1, y1, x2 - x1, y2 - y1, 'F'); }
  function cornice(x1, y1, x2, y2, w){ doc.setLineWidth(w || 0.6); doc.setDrawColor(0, 0, 0); doc.rect(x1, y1, x2 - x1, y2 - y1, 'S'); }
  function casella(x, y, piena){
    cornice(x, y - 7.5, x + 8, y + 0.5, 0.6);
    if (piena) { doc.setLineWidth(1.2); doc.setDrawColor.apply(doc, BLU); doc.line(x + 1.5, y - 6, x + 6.5, y - 1); doc.line(x + 6.5, y - 6, x + 1.5, y - 1); }
  }
  // valore in blu sopra la riga: il carattere si stringe se non ci sta
  function valore(x1, x2, y, v){
    if (!v) return;
    var s = 9.5; while (s > 2.5 && larg(v, 'anb', s) > (x2 - x1 - 4)) s -= 0.25;   // v1.01: si stringe finche' sta sulla riga
    scrivi(x1 + 2, y - 2, v, 'anb', s, BLU);
  }
  function riga(y, pezzi){
    var x = L + 4;
    pezzi.forEach(function(p){
      if (p[0]) { scrivi(x, y, p[0], 'ar', 8.5); x += larg(p[0], 'ar', 8.5) + 3; }
      linea(x, p[2], y + 1.5); valore(x, p[2], y, p[1]); x = p[2] + 5;
    });
  }
  function fascia(y1, y2, t){
    rett(28, y1, 46, y2, GR2);
    if (!t) return;
    var s = 7.5; while (larg(t, 'arb', s) > (y2 - y1 - 4) && s > 4) s -= 0.25;
    var w = larg(t, 'arb', s);
    scrivi(40.5, (y1 + y2) / 2 + w / 2, t, 'arb', s, BIANCO, {angle: 90});
  }
  function aCapo(t, f, s, w){
    var out = [];
    String(t || '').split('\n').forEach(function(par){
      var cur = '';
      par.split(' ').forEach(function(p){
        var prova = (cur + ' ' + p).trim();
        if (larg(prova, f, s) <= w || !cur) cur = prova; else { out.push(cur); cur = p; }
      });
      out.push(cur);
    });
    return out;
  }
  // v1.01: testo su 2 righe (larghezze w1 e w2): il carattere scende da s0 fino a 5.5 (ancora leggibile); quello che non ci sta va in "resto" (retro)
  function dueRighe(t, f, s0, w1, w2){
    var parole = String(t || '').replace(/\s+/g, ' ').trim().split(' ').filter(function(x){ return x; });
    var s, r, i;
    for (s = s0; s >= 5.5; s -= 0.25) {
      r = ['', '']; i = 0;
      [w1, w2].forEach(function(w, k){
        while (i < parole.length) {
          var prova = (r[k] + ' ' + parole[i]).trim();
          if (larg(prova, f, s) <= w || (!r[k] && larg(parole[i], f, s) <= w)) { r[k] = prova; i++; } else break;
        }
      });
      if (i >= parole.length) break;
    }
    if (s < 5.5) s = 5.5;
    // una parola lunghissima che non sta da sola: si taglia (il resto sul retro)
    return {r: r, s: s, resto: parole.slice(i).join(' ')};
  }
  var segue = [];   // v1.01: testi che non stanno sul fronte -> riquadro sul retro
  // testo che va a capo dentro un riquadro (colonne in basso)
  function blocco(x1, x2, y, t, f, s, passo, col){
    aCapo(t, f, s, x2 - x1).forEach(function(r, i){ scrivi(x1, y + passo * (i + 1), r, f, s, col || NERO); });
  }

  // ===== FRONTE =====
  cornice(28, 22, R + 4, 815, 0.6);
  doc.addImage(CARTACEO_DATI.testa, 'PNG', 55, 26, 345, 92);
  cornice(405, 30, R - 2, 112, 0.6);
  scrivi(412, 76, 'Verbale N.', 'ar', 10);
  var sn = 17; while (sn > 9 && larg(D.numero, 'arb', sn) > 95) sn -= 0.5;
  scrivi(468, 77, D.numero, 'arb', sn, ROSSO); linea(466, 560, 80);
  rett(28, 118, R + 4, 146, GR);
  var t1 = 'VERBALE DI CONTESTAZIONE', t2 = 'ACCERTAMENTO DI VIOLAZIONE ALLE NORME DEL CODICE DELLA STRADA';
  scrivi((28 + R + 4 - larg(t1, 'arb', 11)) / 2, 130, t1, 'arb', 11, BIANCO);
  var s2 = 11; while (larg(t2, 'arb', s2) > R - 40) s2 -= 0.25;
  scrivi((28 + R + 4 - larg(t2, 'arb', s2)) / 2, 143, t2, 'arb', s2, BIANCO);

  var y = 166; fascia(150, 222, 'DATA E LOCALITÀ');
  riga(y, [['Anno', D.anno, 160], ['giorno', D.giorno, 250], ['mese', D.mese, 420], ['ore', D.ora, R]]);
  y += 22; riga(y, [['Comune di', D.comune, 245], ['in via', D.via, 450], ['al km/n.c.', D.km, R]]);
  y += 22; riga(y, [['i sottoscritti', D.accertatori, 474]]); scrivi(479, y, 'hanno accertato che', 'ar', 8);

  y = 244; fascia(226, 298, 'TRASGRESSORE');
  riga(y, [['Cognome e nome', D.t_nome, 330], ['nato/a a', D.t_nato, 478], ['il', D.t_il, R]]);
  y += 22; riga(y, [['Residente a', D.t_res, 270], ['Indirizzo', D.t_ind, 440], ['C.F.', D.t_cf, R]]);
  y += 22; riga(y, [['Pat. categ.', D.pat_cat, 128], ['N.', D.pat_n, 230], ['Rilasciata il', D.pat_il, 335], ['da', D.pat_da, 478], ['CQC', D.cqc, R]]);

  y = 320; fascia(302, 374, 'VEICOLO');
  riga(y, [['Tipo di veicolo', D.v_tipo, 300], ['Targa', D.v_targa, 395], ['Portata', D.v_portata, 465], ['Massa a p.c.', D.v_massa, R]]);
  y += 22; riga(y, [['Tipo di rimorchio', D.r_tipo, 300], ['Targa', D.r_targa, 395], ['Portata', D.r_portata, 465], ['Massa a p.c.', D.r_massa, R]]);
  y += 22; riga(y, [['Adibito a', D.adibito, 185], ['Modello', D.v_modello, 425], ['Telaio', D.v_telaio, R]]);

  y = 396; fascia(378, 450, 'PROPRIETARIO');
  riga(y, [['Cognome e nome/Rag. Sociale', D.o_nome, 335], ['nato/a a', D.o_nato, 480], ['il', D.o_il, R]]);
  y += 22; riga(y, [['Residente a', D.o_res, 300], ['Indirizzo', D.o_ind, R]]);
  y += 22; riga(y, [['C.F./P. IVA', D.o_cf, 300], ['in qualità di', D.o_qualita, R]]);

  // violazione: righe come il cartaceo, il testo si rimpicciolisce per starci; se non basta continua sul retro
  fascia(454, 610, 'VIOLAZIONE');
  riga(472, [['ha violato la norma CDS D.lgs. 285/92 e s.m.i. ART.', D.articolo, R]]);
  var PASSI = [[10, 18], [9.5, 17], [9, 15.5], [8.5, 14], [8, 13], [7.5, 12], [7, 11], [6.5, 10], [6, 9.2], [5.5, 8.4], [5, 7.6]], righeV = [], sV = 10, pV = 18, resto = [];
  for (var k = 0; k < PASSI.length; k++) {
    sV = PASSI[k][0]; pV = PASSI[k][1]; righeV = aCapo(D.violazione, 'an', sV, R - L - 8);
    if (righeV.length * pV <= 606 - 480) break;
  }
  var maxR = Math.floor((606 - 480) / pV);
  if (righeV.length > maxR) { resto = righeV.slice(maxR - 1); righeV = righeV.slice(0, maxR - 1).concat(['(segue sul retro)']); }
  for (var yy = 480 + pV; yy <= 608; yy += pV) linea(L + 4, R, yy + 1.5, 0.4, GR);
  righeV.forEach(function(t, i){ scrivi(L + 6, 480 + pV * (i + 1), t, i === righeV.length - 1 && resto.length ? 'ani' : 'an', sV, BLU); });

  fascia(614, 652, 'DICHIARAZIONI');
  scrivi(L + 4, 630, 'il trasgressore dichiara', 'ar', 8.5);
  var xd = L + 4 + larg('il trasgressore dichiara', 'ar', 8.5) + 3;
  linea(xd, R, 631.5); linea(L + 4, R, 648.5, 0.4, GR);
  // v1.01: 2 righe (la prima piu' corta); il carattere scende finche' tutto ci sta, se non basta il resto va sul retro
  var dd = dueRighe(D.dichiara, 'anb', 9.5, R - xd - 4, R - L - 8);
  if (dd.r[0]) scrivi(xd + 2, 629, dd.r[0], 'anb', dd.s, BLU);
  if (dd.r[1]) scrivi(L + 6, 646, dd.r[1], 'anb', dd.s, BLU);
  if (dd.resto) segue.push(['SEGUE DICHIARAZIONI (dal fronte)', dd.resto]);

  var y0 = 656, C1 = [32, 214], C2 = [218, 398], C3 = [402, R];
  [[C1, 'MODALITÀ DI ESTINZIONE'], [C2, 'MODALITÀ DI RICORSO'], [C3, 'DECURTAZIONE PUNTI PATENTE']].forEach(function(c){
    rett(c[0][0], y0, c[0][1], y0 + 13, GR);
    scrivi((c[0][0] + c[0][1] - larg(c[1], 'arb', 7.5)) / 2, y0 + 9.5, c[1], 'arb', 7.5, BIANCO);
  });
  var est = 'Entro 60 gg. dalla contestazione o notificazione della violazione, è ammesso il pagamento in misura ridotta pari a € ' + (D.importo || '______') + '.\n' +
    'Riduzione del 30% se pagato entro 5 gg. dalla data di contestazione/notifica pari a € ' + (D.importo30 || '______') + '.' +
    (D.spese ? ' In caso di notificazione vanno aggiunti € ' + D.spese + ' per spese.' : '') + '\n' +
    'Pagamento a mezzo PagoPA tramite il seguente link: https://servizi.provincia.cremona.it/pagopastrada (oppure con il QR code sul retro).';
  var ric = 'Avverso il presente verbale, l\'interessato, qualora non sia stato effettuato il pagamento in misura ridotta, può proporre ricorso al Giudice di Pace di ' +
    (D.gdp || '__________') + ' entro 30 giorni dalla data di contestazione o di notificazione del verbale di accertata violazione oppure al Prefetto di Cremona entro 60 giorni dalla data di contestazione o di notificazione.';
  // testo delle colonne: il carattere scende finche' tutto sta fra y0+14 e 744
  var FONDO = 744;
  function adatta(x1, x2, ytop, pezzi){   // pezzi: [testo, font, colore, rientro casella (null = niente casella, true/false = spuntata)]
    for (var s = 6.8; s >= 4.6; s -= 0.2) {
      var passo = s * 1.22, h = 0;
      pezzi.forEach(function(p){ h += aCapo(p[0], p[1], s, x2 - x1 - (p[3] == null ? 0 : 11)).length * passo + 2; });
      if (ytop + h <= FONDO || s <= 4.7) break;
    }
    var y = ytop;
    pezzi.forEach(function(p){
      var rientro = p[3] == null ? 0 : 11, righe = aCapo(p[0], p[1], s, x2 - x1 - rientro);
      if (p[3] != null) casella(x1, y + passo + 0.5, p[3]);
      righe.forEach(function(t, i){ scrivi(x1 + rientro, y + passo * (i + 1), t, p[1], s, p[2] || NERO); });
      y += righe.length * passo + 2;
    });
  }
  adatta(C1[0], C1[1], y0 + 14, [[est, 'ani']]);
  adatta(C2[0], C2[1], y0 + 14, [[ric, 'ani']]);
  var pt = D.punti.length ? ('La violazione comporta la decurtazione di punti dalla patente di guida: ' + D.punti.map(function(p){ return 'Art. ' + (p.art || '___') + ' punti ' + p.punti; }).join('; ') + '.').toUpperCase()
                          : 'La violazione non comporta decurtazione di punti dalla patente di guida.';
  adatta(C3[0], C3[1], y0 + 14, [['(art. 126-bis C.d.S.)', 'ani'], [pt, D.punti.length ? 'anb' : 'ani', D.punti.length ? BLU : NERO, D.punti.length > 0],
    ['La decurtazione prevista per ciascuna violazione è stata raddoppiata perché il responsabile risulta munito di patente da meno di tre anni (rilasciata dopo l\'1-10-2003 e non già titolare di altra patente di cat. B o superiore).', 'ani', NERO, false]]);
  scrivi(L + 4, 752, 'Il responsabile del procedimento è il Comandante della Polizia Locale della Provincia di Cremona', 'arbi', 7.6);

  fascia(756, 778, '');
  scrivi(L + 4, 770, 'SANZIONI ACCESSORIE', 'ar', 8.5);
  var xa = L + 4 + larg('SANZIONI ACCESSORIE', 'ar', 8.5) + 4;
  var da = dueRighe(D.acc_si ? D.accessorie : '', 'anb', 8, 498 - xa, 498 - xa), ra = da.r.filter(function(x){ return x; }), sa = da.s;
  ra.forEach(function(t, i){ scrivi(xa, (ra.length > 1 ? 766 : 770) + i * (sa + 1), t, 'anb', sa, BLU); });
  if (da.resto) segue.push(['SEGUE SANZIONI ACCESSORIE (dal fronte)', da.resto]);
  linea(xa, 500, 777.5);
  casella(506, 772, D.acc_si); scrivi(517, 772, 'SÌ', 'ar', 8.5); casella(535, 772, !D.acc_si); scrivi(546, 772, 'NO', 'ar', 8.5);

  rett(240, 780, 360, 790, GR2);
  scrivi(300 - larg('Fatto, letto e sottoscritto', 'arb', 6.8) / 2, 787.5, 'Fatto, letto e sottoscritto', 'arb', 6.8, BIANCO);
  [[120, 'IL TRASGRESSORE'], [300, "L'OBBLIGATO IN SOLIDO"], [480, 'GLI ACCERTATORI']].forEach(function(f){
    scrivi(f[0] - larg(f[1], 'arb', 8.5) / 2, 800, f[1], 'arb', 8.5); linea(f[0] - 75, f[0] + 75, 811);
  });

  // ===== RETRO =====
  doc.addPage();
  cornice(40, 40, 555, 250, 0.8);
  scrivi(60, 68, 'PAGAMENTO CON PagoPA', 'arb', 14);
  var dataV = [D.giorno, D.mese, D.anno].filter(function(x){ return x; }).join(' ');
  scrivi(60, 88, 'Verbale N. ' + (D.numero || '____') + (dataV ? ' del ' + dataV : '') + (D.v_targa ? '  -  targa ' + D.v_targa : ''), 'ar', 9.5);
  ['1. Inquadra il QR code con la fotocamera del telefono:', '    si apre il sito della Provincia dove si genera il PagoPA.',
   '2. Oppure vai su https://servizi.provincia.cremona.it/pagopastrada',
   '3. Importo entro 5 giorni: € ' + (D.importo30 || '______') + '  -  entro 60 giorni: € ' + (D.importo || '______'),
   '    (in caso di notificazione vanno aggiunte le spese).'].forEach(function(t, i){ scrivi(60, 118 + i * 17, t, 'ar', 9.5); });
  doc.addImage(CARTACEO_DATI.qr, 'PNG', 400, 58, 140, 176);

  var y2 = 300, tR = 'RELAZIONE DI NOTIFICA N° REG. ____________';
  scrivi((595.28 - larg(tR, 'arb', 13)) / 2, y2, tR, 'arb', 13);
  var RIGHE = [['Il sottoscritto', 1], ['dichiara di aver notificato in data ____________________ copia del presente atto n.', 1], ['al/alla Sig./Sig.ra', 1],
    ['☐consegnandone copia nelle mani proprie presso l\'abitazione in via', 1], ['☐consegna nelle mani proprie in luogo libero', 1],
    ['☐effettuato consegna, in busta chiusa e sigillata recante il numero cronologico ______, a norma art. 139 C.P.C.,', 0],
    ['    a soggetto atto a ricevere che firma ricevuta a parte.', 0], ['☐di essersi recato in via', 1], ['    presso la residenza del/della Sig./Sig.ra', 1],
    ['e di aver, in assenza - rifiuto o per irreperibilità del destinatario e in mancanza di persone atte a ricevere la co-', 0],
    ['pia, a norma di legge, depositato la copia stessa nella CASA COMUNALE di', 1],
    ['e affisso avviso in busta chiusa e sigillata, recante il numero cronologico ______________, alla porta', 0],
    ['dell\'abitazione - ufficio - azienda ai sensi dell\'art. 140 del C.P.C., dandogliene notizia a mezzo raccomandata A.R.', 0]];
  RIGHE.forEach(function(r){
    y2 += 23; var t = r[0], x = 45;
    if (t.charAt(0) === '☐') { casella(45, y2, false); t = t.slice(1); x = 57; }
    var s = 9; while (larg(t, 'ar', s) > 555 - x && s > 6) s -= 0.25;
    scrivi(x, y2, t, 'ar', s);
    if (r[1]) linea(x + larg(t, 'ar', s) + 4, 555, y2 + 1.5);
  });
  y2 += 40; scrivi(45, y2, 'Data', 'ari', 9); linea(72, 200, y2 + 1.5);
  y2 += 25; scrivi(45, y2, 'IL RICEVENTE', 'arb', 8.5); linea(118, 300, y2 + 1.5); scrivi(340, y2, 'IL NOTIFICATORE', 'arb', 8.5); linea(428, 555, y2 + 1.5);

  // testi che non stavano sul fronte (violazione, dichiarazioni, sanzioni accessorie): il carattere scende finche' stanno nel riquadro
  if (resto.length) segue.unshift(['SEGUE VIOLAZIONE (dal fronte)', resto.join(' ')]);
  if (segue.length) {
    y2 += 30; cornice(40, y2, 555, 815, 0.6);
    var alto = 815 - y2 - 10, sR, passoR, blocchi;
    for (sR = Math.min(sV, 9); sR >= 3; sR -= 0.25) {
      passoR = sR + 2.5;
      blocchi = segue.map(function(b){ return aCapo(b[1], 'an', sR, 495); });
      var h = 0; blocchi.forEach(function(bl){ h += 14 + bl.length * passoR + 6; });
      if (h <= alto) break;
    }
    var yR = y2 + 4;
    segue.forEach(function(b, k){
      yR += 12; scrivi(48, yR, b[0], 'arb', 9);
      blocchi[k].forEach(function(t){ yR += passoR; scrivi(48, yR, t, 'an', sR, BLU); });
      yR += 8;
    });
  }
  return doc.output('blob');
}

// ── dal modulo + dati ai dati del foglio (D) ──
function cartLeggiD(m, dati){
  if (!window.jspdf || !window.CARTACEO_DATI) return Promise.reject(new Error('programma PDF non caricato: apri l\'app una volta con la linea'));
  var f = null;
  for (var k = 0; k < ZIP_MODELLI.length && !f; k++) f = ZIP_MODELLI[k].file(m.file);
  if (!f) return Promise.reject(new Error('modello mancante ' + m.file));
  return f.async('arraybuffer').then(function(buf){ return JSZip.loadAsync(buf); })
  .then(function(z){ return z.file('content.xml').async('string'); })
  .then(function(xml){
    var par = cartParagrafi(spunteInTesto(compilaContent(xml, dati)));
    if (!cartStandard(par)) throw new Error('questo modulo non è un verbale di contestazione: usa "Stampa (PDF)"');
    return cartDati(m, dati, par);
  });
}
function cartNome(nomeOdt){ return String(nomeOdt || 'Verbale.odt').replace(/\.odt$/i, '') + '_cartaceo.pdf'; }
function creaCartaceo(m, dati, nomeOdt){
  return cartLeggiD(m, dati).then(function(D){ return new File([cartPdf(D)], cartNome(nomeOdt), {type: 'application/pdf'}); });
}

// v1.01 (15/12): TESTI MODIFICABILI prima della stampa. Si salvano nel verbale (dati.__cart) cosi' "Apri di nuovo" li ritrova.
var CART_TESTI = [['articolo', 'Articolo violato', 1], ['violazione', 'Testo della violazione', 9], ['dichiara', 'Dichiarazioni del trasgressore', 3], ['accessorie', 'Sanzioni accessorie', 2]];
var cartCorrente = null;   // {m, dati, nome, D}
function cartPrepara(m, dati, nomeOdt){
  var box = document.getElementById('esitoTesti');
  cartCorrente = null;
  box.innerHTML = '<div class="ct-attesa">⏳ Preparo il testo del verbale...</div>';
  box.style.display = '';
  return cartLeggiD(m, dati).then(function(D){
    var salvati = dati && dati.__cart;
    if (salvati) CART_TESTI.forEach(function(t){ if (typeof salvati[t[0]] === 'string') D[t[0]] = salvati[t[0]].toUpperCase(); });
    cartCorrente = {m: m, dati: dati, nome: nomeOdt, D: D};
    var h = '<div class="ct-nota">Controlla il testo: puoi correggerlo qui. Sul verbale va tutto in MAIUSCOLO e il carattere si stringe da solo per stare nel foglio.</div>';
    CART_TESTI.forEach(function(t){
      var v = D[t[0]] || '';
      h += '<label class="ct-campo"><span>' + t[1] + '</span>' + (t[2] > 1
        ? '<textarea id="ct_' + t[0] + '" rows="' + t[2] + '">' + esc(v) + '</textarea>'
        : '<input type="text" id="ct_' + t[0] + '" value="' + esc(v) + '">') + '</label>';
    });
    box.innerHTML = h;
  }).catch(function(e){
    box.innerHTML = '<div class="ct-attesa">Formato cartaceo non riuscito (' + esc(e.message || e) + ').</div>';
    throw e;
  });
}
// legge i testi corretti, li mette in maiuscolo e li ricorda nel verbale fatto
function cartTestiCorretti(){
  var c = cartCorrente, salva = {};
  CART_TESTI.forEach(function(t){
    var el = document.getElementById('ct_' + t[0]);
    if (!el) return;
    var v = el.value.toUpperCase().replace(/[ \t]+\n/g, '\n').trim();
    c.D[t[0]] = v; salva[t[0]] = v;
  });
  c.D.acc_si = !!c.D.accessorie && !/^(NESSUNA|NO|NON PREVISTA|-+|\/)\.?$/.test(c.D.accessorie);
  if (c.dati) c.dati.__cart = salva;
  try {
    var f = leggiLS('verbali_fatti', []);
    for (var i = 0; i < f.length; i++) if (f[i].file === c.nome) { f[i].dati = f[i].dati || {}; f[i].dati.__cart = salva; scriviLS('verbali_fatti', f); break; }
  } catch(e){}
  return c.D;
}

// bottone "🖨 Stampa verbale (fronte e retro)"
function stampaCartaceo(){
  var b = document.getElementById('esitoCartaceo');
  if (!cartCorrente) return;
  if (b) { b.disabled = true; b.textContent = '⏳ Preparo il verbale...'; }
  Promise.resolve().then(function(){
    var D = cartTestiCorretti();
    var file = new File([cartPdf(D)], cartNome(cartCorrente.nome), {type: 'application/pdf'});
    if (b && window.ATTI && ATTI.lista.length) b.textContent = '⏳ Preparo verbale e atti collegati (10-20 secondi)...';
    return window.attiUnisci ? attiUnisci(file, cartCorrente.nome) : {file: file, avviso: ''};   // v19b: atti collegati in fondo
  }).then(function(r){
    var file = r.file;
    if (r.avviso) alert(r.avviso);
    STAMPA.pdf = file; STAMPA.nome = file.name;
    chiudiEsito();
    apriPdf(URL.createObjectURL(file), file.name, true);
    $('ltScarica').setAttribute('download', file.name);
  }).catch(function(e){
    $('esitoTesto').textContent = 'Formato cartaceo non riuscito (' + (e.message || e) + ').';
  }).then(function(){ if (b) { b.disabled = false; b.textContent = '🖨 Stampa verbale (fronte e retro)'; } });
}
