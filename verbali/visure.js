// Lettura dei PDF del Portale dell'Automobilista (patente / carta di circolazione).
// Copia fedele di PortaleMCTC.ps1 del PC (Get-MctcDocument, Get-MctcValue, Read-MctcPersona, Import-PortalePdf).
// Uso: Visure.leggiPdf(arrayBuffer) -> doc ; Visure.importa(doc, campi, valori, tracce) -> esito
(function (global) {
  'use strict';

  var PROVINCE = {"AGRIGENTO": "AG", "ALESSANDRIA": "AL", "ANCONA": "AN", "AOSTA": "AO", "VALLEDAOSTA": "AO", "AREZZO": "AR", "ASCOLIPICENO": "AP", "ASTI": "AT", "AVELLINO": "AV", "BARI": "BA", "BARLETTAANDRIATRANI": "BT", "BELLUNO": "BL", "BENEVENTO": "BN", "BERGAMO": "BG", "BIELLA": "BI", "BOLOGNA": "BO", "BOLZANO": "BZ", "BOLZANOBOZEN": "BZ", "BRESCIA": "BS", "BRINDISI": "BR", "CAGLIARI": "CA", "CALTANISSETTA": "CL", "CAMPOBASSO": "CB", "CASERTA": "CE", "CATANIA": "CT", "CATANZARO": "CZ", "CHIETI": "CH", "COMO": "CO", "COSENZA": "CS", "CREMONA": "CR", "CROTONE": "KR", "CUNEO": "CN", "ENNA": "EN", "FERMO": "FM", "FERRARA": "FE", "FIRENZE": "FI", "FOGGIA": "FG", "FORLICESENA": "FC", "FORLI": "FC", "FROSINONE": "FR", "GENOVA": "GE", "GORIZIA": "GO", "GROSSETO": "GR", "IMPERIA": "IM", "ISERNIA": "IS", "LASPEZIA": "SP", "SPEZIA": "SP", "LAQUILA": "AQ", "AQUILA": "AQ", "LATINA": "LT", "LECCE": "LE", "LECCO": "LC", "LIVORNO": "LI", "LODI": "LO", "LUCCA": "LU", "MACERATA": "MC", "MANTOVA": "MN", "MASSACARRARA": "MS", "MASSA": "MS", "MATERA": "MT", "MESSINA": "ME", "MILANO": "MI", "MODENA": "MO", "MONZAEDELLABRIANZA": "MB", "MONZABRIANZA": "MB", "MONZA": "MB", "NAPOLI": "NA", "NOVARA": "NO", "NUORO": "NU", "ORISTANO": "OR", "PADOVA": "PD", "PALERMO": "PA", "PARMA": "PR", "PAVIA": "PV", "PERUGIA": "PG", "PESAROEURBINO": "PU", "PESAROURBINO": "PU", "PESARO": "PU", "PESCARA": "PE", "PIACENZA": "PC", "PISA": "PI", "PISTOIA": "PT", "PORDENONE": "PN", "POTENZA": "PZ", "PRATO": "PO", "RAGUSA": "RG", "RAVENNA": "RA", "REGGIOCALABRIA": "RC", "REGGIODICALABRIA": "RC", "REGGIOEMILIA": "RE", "REGGIONELLEMILIA": "RE", "RIETI": "RI", "RIMINI": "RN", "ROMA": "RM", "ROVIGO": "RO", "SALERNO": "SA", "SASSARI": "SS", "SAVONA": "SV", "SIENA": "SI", "SIRACUSA": "SR", "SONDRIO": "SO", "SUDSARDEGNA": "SU", "TARANTO": "TA", "TERAMO": "TE", "TERNI": "TR", "TORINO": "TO", "TRAPANI": "TP", "TRENTO": "TN", "TREVISO": "TV", "TRIESTE": "TS", "UDINE": "UD", "VARESE": "VA", "VENEZIA": "VE", "VERBANOCUSIOOSSOLA": "VB", "VERBANIA": "VB", "VERCELLI": "VC", "VERONA": "VR", "VIBOVALENTIA": "VV", "VICENZA": "VI", "VITERBO": "VT", "OLBIATEMPIO": "OT", "OGLIASTRA": "OG", "MEDIOCAMPIDANO": "VS", "CARBONIAIGLESIAS": "CI"};
  var SIGLA_CITTA = {"AG": "AGRIGENTO", "AL": "ALESSANDRIA", "AN": "ANCONA", "AO": "AOSTA", "AP": "ASCOLI PICENO", "AQ": "L'AQUILA", "AR": "AREZZO", "AT": "ASTI", "AV": "AVELLINO", "BA": "BARI", "BG": "BERGAMO", "BI": "BIELLA", "BL": "BELLUNO", "BN": "BENEVENTO", "BO": "BOLOGNA", "BR": "BRINDISI", "BS": "BRESCIA", "BT": "BARLETTA", "BZ": "BOLZANO", "CA": "CAGLIARI", "CB": "CAMPOBASSO", "CE": "CASERTA", "CH": "CHIETI", "CI": "CARBONIA", "CL": "CALTANISSETTA", "CN": "CUNEO", "CO": "COMO", "CR": "CREMONA", "CS": "COSENZA", "CT": "CATANIA", "CZ": "CATANZARO", "EN": "ENNA", "FC": "FORLÌ", "FE": "FERRARA", "FG": "FOGGIA", "FI": "FIRENZE", "FM": "FERMO", "FR": "FROSINONE", "GE": "GENOVA", "GO": "GORIZIA", "GR": "GROSSETO", "IM": "IMPERIA", "IS": "ISERNIA", "KR": "CROTONE", "LC": "LECCO", "LE": "LECCE", "LI": "LIVORNO", "LO": "LODI", "LT": "LATINA", "LU": "LUCCA", "MB": "MONZA", "MC": "MACERATA", "ME": "MESSINA", "MI": "MILANO", "MN": "MANTOVA", "MO": "MODENA", "MS": "MASSA", "MT": "MATERA", "NA": "NAPOLI", "NO": "NOVARA", "NU": "NUORO", "OG": "LANUSEI", "OR": "ORISTANO", "OT": "OLBIA", "PA": "PALERMO", "PC": "PIACENZA", "PD": "PADOVA", "PE": "PESCARA", "PG": "PERUGIA", "PI": "PISA", "PN": "PORDENONE", "PO": "PRATO", "PR": "PARMA", "PT": "PISTOIA", "PU": "PESARO", "PV": "PAVIA", "PZ": "POTENZA", "RA": "RAVENNA", "RC": "REGGIO CALABRIA", "RE": "REGGIO EMILIA", "RG": "RAGUSA", "RI": "RIETI", "RM": "ROMA", "RN": "RIMINI", "RO": "ROVIGO", "SA": "SALERNO", "SI": "SIENA", "SO": "SONDRIO", "SP": "LA SPEZIA", "SR": "SIRACUSA", "SS": "SASSARI", "SU": "CARBONIA", "SV": "SAVONA", "TA": "TARANTO", "TE": "TERAMO", "TN": "TRENTO", "TO": "TORINO", "TP": "TRAPANI", "TR": "TERNI", "TS": "TRIESTE", "TV": "TREVISO", "UD": "UDINE", "VA": "VARESE", "VB": "VERBANIA", "VC": "VERCELLI", "VE": "VENEZIA", "VI": "VICENZA", "VR": "VERONA", "VS": "SANLURI", "VT": "VITERBO", "VV": "VIBO VALENTIA"};
  var SIGLE = {}; for (var k in PROVINCE) SIGLE[PROVINCE[k]] = 1;

  function trim(s) { return String(s == null ? '' : s).trim(); }
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function rx(s) { return new RegExp(s, 'i'); }          // PowerShell -match non distingue maiuscole
  function contieneI(lista, v) { v = String(v).toLowerCase(); for (var i = 0; i < lista.length; i++) if (String(lista[i]).toLowerCase() === v) return true; return false; }

  function provinciaSigla(nome) {
    if (!trim(nome)) return '';
    var n = nome.toUpperCase().replace(/[ÀÁ]/g, 'A').replace(/[ÈÉ]/g, 'E').replace(/[ÌÍ]/g, 'I').replace(/[ÒÓ]/g, 'O').replace(/[ÙÚ]/g, 'U');
    n = n.replace(/[^A-Z]/g, '');
    if (PROVINCE[n]) return PROVINCE[n];
    if (n.length === 2 && SIGLE[n]) return n;
    return '';
  }
  function patenteAutorita(numero) {
    var n = String(numero || '').replace(/\s/g, '').toUpperCase(), m;
    if (/^U\d/.test(n)) return { Autorita: 'MIT-UCO', Luogo: 'ROMA' };
    if ((m = /^([A-Z]{2})\d/.exec(n)) && SIGLA_CITTA[m[1]]) return { Autorita: 'MC-' + m[1], Luogo: SIGLA_CITTA[m[1]] };
    return null;
  }
  // 07/12 v17: revisione ogni ANNO (art. 80 c. 4) per autobus, mezzi oltre 3,5 t, taxi, noleggio con conducente, ambulanze; gli altri ogni 2 anni
  function revisioneAnnuale(tipo, dest, uso, massa) {
    var t = (tipo + ' ' + dest + ' ' + uso).toUpperCase(), kg = parseInt(String(massa || '').replace(/\D/g, ''), 10);
    if (/AUTOBUS|TAXI|PIAZZA|NOLEGGIO CON CONDUCENTE|AMBULANZ/.test(t)) return true;
    return kg > 3500 && !/MOTOCICL|CICLOMOT|QUADRICICL|TRICICL/.test(t);
  }
  function scadenzaRevisione(data, annuale) {
    var m = /(\d{1,2})[./-](\d{1,2})[./-](\d{4})/.exec(data || ''); if (!m) return '';
    var mese = parseInt(m[2], 10), anno = parseInt(m[3], 10) + (annuale ? 1 : 2);
    if (mese < 1 || mese > 12) return '';
    return ['GENNAIO','FEBBRAIO','MARZO','APRILE','MAGGIO','GIUGNO','LUGLIO','AGOSTO','SETTEMBRE','OTTOBRE','NOVEMBRE','DICEMBRE'][mese - 1] + ' ' + anno;
  }

  // ── lettura del PDF con pdf.js: un elemento per ogni scritta, con pagina, X, Y e se è un valore (carattere Unicode a 2 byte)
  function leggiPdf(buf) {
    return pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise.then(function (pdf) {
      var pagine = [];
      for (var i = 1; i <= pdf.numPages; i++) pagine.push(i);
      return Promise.all(pagine.map(function (n) {
        return pdf.getPage(n).then(function (pg) {
          return pg.getOperatorList().then(function () { return pg.getTextContent(); }).then(function (tc) {
            return tc.items.map(function (it) {
              var f = null; try { f = pg.commonObjs.get(it.fontName); } catch (e) {}
              return { Page: n, X: it.transform[4], Y: it.transform[5], Text: it.str, Uni: !!(f && f.composite), Font: it.fontName, EOL: it.hasEOL };
            });
          }).then(function (lista) {
            // pdf.js spezza in piu' pezzi una riga giustificata che va a capo (es. "VIA" ... "NATTA" / ",4-15"):
            // si riuniscono i pezzi della stessa riga, stesso carattere, quando la riga sotto riparte dallo
            // stesso punto (testo a capo nella stessa casella), come li legge il PC.
            var piene = lista.filter(function (r) { return trim(r.Text) !== ''; }), out = [], i = 0;
            while (i < piene.length) {
              var a = piene[i], j = i;
              while (j + 1 < piene.length && !piene[j].EOL && piene[j + 1].Font === a.Font && Math.abs(piene[j + 1].Y - a.Y) < 0.5 && piene[j + 1].X > piene[j].X) j++;
              var dopo = piene[j + 1];
              if (j > i && piene[j].EOL && dopo && dopo.Font === a.Font && Math.abs(dopo.X - a.X) <= 1.5 && (a.Y - dopo.Y) >= 6.5 && (a.Y - dopo.Y) <= 10.5) {
                var testo = [];
                for (var k = i; k <= j; k++) testo.push(trim(piene[k].Text));
                out.push({ Page: a.Page, X: a.X, Y: a.Y, Text: testo.join(' '), Uni: a.Uni });
                i = j + 1;
              } else { out.push(a); i++; }
            }
            return out;
          });
        });
      }));
    }).then(function (pp) { return documento([].concat.apply([], pp)); });
  }

  // = Get-MctcDocument
  function documento(raw) {
    var items = raw.filter(function (r) { return trim(r.Text) !== ''; }).map(function (r) {
      return { Page: r.Page, X: r.X, Y: r.Y, Text: trim(r.Text).replace(/\s+/g, ' '), Uni: r.Uni };
    });
    items.sort(function (a, b) { return a.Page - b.Page || b.Y - a.Y || a.X - b.X; });
    var labelItems = items.filter(function (r) { return !r.Uni; }), used = {}, labels = [];
    for (var i = 0; i < labelItems.length; i++) {
      if (used[i]) continue;
      var l = labelItems[i], text = l.Text, lastY = l.Y;
      for (var j = i + 1; j < labelItems.length; j++) {
        var m = labelItems[j];
        if (m.Page !== l.Page) break;
        if ((lastY - m.Y) > 11) break;
        if (!used[j] && Math.abs(m.X - l.X) <= 1.5 && (lastY - m.Y) >= 6.5) { text += ' ' + m.Text; lastY = m.Y; used[j] = true; }
      }
      labels.push({ Page: l.Page, X: l.X, Y: l.Y, Text: text.toUpperCase() });
    }
    return { Items: items, Values: items.filter(function (r) { return r.Uni; }), Labels: labels,
      AllText: items.map(function (r) { return r.Text; }).join('\n').toUpperCase() };
  }

  // = Get-MctcValue
  function valore(doc, labelRegex) {
    var re = rx('^(' + labelRegex + ')$'), lab = null, i;
    for (i = 0; i < doc.Labels.length; i++) if (re.test(doc.Labels[i].Text)) { lab = doc.Labels[i]; break; }
    if (!lab) return '';
    var limitX = 99999;
    doc.Labels.forEach(function (o) { if (o.Page === lab.Page && Math.abs(o.Y - lab.Y) <= 2.5 && o.X > lab.X + 1 && o.X < limitX) limitX = o.X; });
    var cand = doc.Values.filter(function (v) { return v.Page === lab.Page && Math.abs(v.Y - lab.Y) <= 2.5 && v.X > lab.X + 1 && v.X < limitX; });
    if (!cand.length) return '';
    var v = cand.slice().sort(function (a, b) { return a.X - b.X; })[0];
    var text = v.Text, lastY = v.Y;
    while (true) {
      var next = null;
      for (i = 0; i < doc.Values.length; i++) {
        var w = doc.Values[i];
        if (w.Page === v.Page && Math.abs(w.X - v.X) <= 1.5 && (lastY - w.Y) >= 6.5 && (lastY - w.Y) <= 10.5) { next = w; break; }
      }
      if (!next) break;
      text += ' ' + next.Text; lastY = next.Y;
    }
    return trim(text.replace(/\s+/g, ' '));
  }

  function patenteCategorie(doc) {
    var start = null, stop = null, i;
    for (i = 0; i < doc.Labels.length; i++) if (doc.Labels[i].Text.toUpperCase() === 'ABILITAZIONI') { start = doc.Labels[i]; break; }
    if (!start) return '';
    for (i = 0; i < doc.Labels.length; i++) {
      var l = doc.Labels[i];
      if (/^PRESCRIZIONI/i.test(l.Text) && (l.Page > start.Page || (l.Page === start.Page && l.Y < start.Y))) { stop = l; break; }
    }
    var cats = [];
    doc.Values.forEach(function (v) {
      var dopo = v.Page > start.Page || (v.Page === start.Page && v.Y < start.Y);
      var prima = !stop || v.Page < stop.Page || (v.Page === stop.Page && v.Y > stop.Y);
      if (dopo && prima && v.X < 100 && /^(AM|A1|A2|A3|A|B1|B|BE|C1|C1E|C|CE|D1|D1E|D|DE|KA|KB)$/i.test(v.Text) && !contieneI(cats, v.Text)) cats.push(v.Text);
    });
    return cats.join(' ');
  }

  function persona(doc) {
    var cognome = valore(doc, 'COGNOME'), nome = valore(doc, 'NOME');
    var denominazione = trim(valore(doc, "DENOMINAZIONE SOCIETA.*|RAGIONE SOCIALE.*") + ' ' + valore(doc, "TIPO SOCIETA.*"));
    var nominativo = trim(cognome + ' ' + nome);
    if (nominativo === '') nominativo = denominazione;
    var provNascita = valore(doc, 'PROVINCIA DI NASCITA');
    var provRes = valore(doc, 'PROVINCIA( ITALIANA)?( DI)? (RESIDENZA|SEDE)');
    var piva = valore(doc, 'PARTITA IVA.*');
    var natoA = valore(doc, 'COMUNE DI NASCITA');
    if (!natoA) {
      var ce = valore(doc, 'COMUNE ESTERO DI NASCITA'), se = valore(doc, 'STATO ESTERO DI NASCITA');
      natoA = (ce && se) ? ce + ' (' + se + ')' : (ce ? ce : se);
      if (natoA && !provNascita) provNascita = 'EE';
    }
    var indirizzo = valore(doc, 'INDIRIZZO.*').replace(/\s*,\s*/g, ', ');
    return {
      Nominativo: nominativo, Cognome: cognome ? cognome : denominazione, Nome: nome, NatoA: natoA,
      ProvNascita: provNascita.toUpperCase() === 'EE' ? 'EE' : provinciaSigla(provNascita), ProvNascitaTesto: provNascita,
      DataNascita: valore(doc, 'DATA DI NASCITA'),
      ResidenteA: valore(doc, 'COMUNE( ITALIANO)?( DI)? (RESIDENZA|SEDE)'),
      ProvRes: provinciaSigla(provRes), ProvResTesto: provRes,
      Indirizzo: indirizzo,
      CF: piva ? piva : valore(doc, 'CODICE FISCALE.*')
    };
  }

  var E_PERSONA = {
    Nominativo: ["Cognome e nome", "Cognome e nome (sottoscritto/a)", "Restituisce al/alla signor/a", "Intestata a", "Nome interessato", "Proprietario/conducente", "Di proprietà"],
    Cognome: ["Cognome"], Nome: ["Nome"], NatoA: ["Nato/a a", "Nato a", "A (luogo)", "A"], ProvNascita: ["Prov. nascita"],
    DataNascita: ["In data (nascita)", "Il (data di nascita)", "Nato/a il", "Data di nascita", "Nato/a in data"],
    ResidenteA: ["Residente a"], ProvRes: ["Prov. residenza"], Via: ["Indirizzo", "In (via/piazza)", "In via", "Via/piazza"], Civico: ["N. civico"]
  };
  var E_PATENTE = { Categorie: ["Pat. categ.", "Patente categoria", "Categoria"], Numero: ["N. patente", "Numero patente"],
    Rilascio: ["Rilasciata il", "In data", "Rilasciata in data"], Scadenza: ["Valida fino al"] };
  var E_DOCUMENTO = { Tipo: ["Identificato mediante", "Identificato/a mediante documento", "Identificato a mezzo"],
    Numero: ["N. documento", "N. (documento)"], Rilascio: ["Del (data documento)", "In data (rilascio)", "Rilasciata in data"] };
  var E_AUTORITA = ["Da (autorità)", "Rilasciata da", "Rilasciato/a da"];
  var E_LUOGO = ["Di (luogo)", "Luogo rilascio"];
  var E_VEICOLO = { Tipo: ["Tipo di veicolo", "Tipo veicolo"], Targa: ["Targa", "Veicolo targato", "Targa/Telaio"], Telaio: ["Telaio"],
    Marca: ["Marca"], Modello: ["Modello", "Denominazione commerciale"], Massa: ["Massa a p.c."], Uso: ["Adibito a"] };
  var SEZ_PAT_PERSONA = 'Trasgressore|Dati del conducente|· Interessato$|Intestatario patente|Persona presente|Dichiarante';
  var SEZ_PAT_DATI = 'Trasgressore$|Dichiarazione patente|Patente restituita|Patente ritirata';
  var SEZ_CARTA_PERSONA = 'Proprietario o solidale$|· Proprietario$|Dati del proprietario/conducente|Riferimento al verbale|Violazione e provvedimento';
  var SEZ_CARTA_SE_VUOTA = '· Interessato$|Dichiarante';
  var SEZ_RIMORCHIO = 'Proprietario del rimorchio';

  function marcaDaCostruttore(c, telaio) {
    if (!trim(c)) return '';
    var p = c.toUpperCase().split(/\s+/).filter(function (x) { return x; });
    if (p.length > 1 && telaio && telaio.toUpperCase().indexOf(p[p.length - 1]) >= 0) p = p.slice(0, p.length - 1);
    var q = p.filter(function (x) { return !/^(AUTOMOBILES|AUTOMOBILI|AUTOMOBILE|S\.?P\.?A\.?|S\.?R\.?L\.?|AG|GMBH|LIMITED|LTD\.?|S\.?A\.?|SAS|INC\.?|CO\.?|N\.?V\.?|B\.?V\.?)$/i.test(x); });
    if (!q.length) q = p;
    return q.join(' ');
  }

  // ── riempimento dei campi del modulo (= Set-PortaleField e seguenti) ──
  function Riempitore(campi, valori, traccia) {
    this.campi = campi; this.valori = valori; this.traccia = traccia;
  }
  Riempitore.prototype.campo = function (sezRegex, labels, value, soloVuoti) {
    if (value == null || trim(value) === '') return 0;
    var n = 0, re = rx(sezRegex);
    for (var i = 0; i < this.campi.length; i++) {
      var c = this.campi[i];
      if (c.Type === 'Checkbox') continue;
      if (re.test(c.Section) && contieneI(labels, c.Label)) {
        if (soloVuoti && trim(this.valori[c.Name]) !== '') continue;
        var v = trim(value).toUpperCase();
        if (c.Len > 0 && v.length > c.Len) v = v.substring(0, c.Len);
        this.valori[c.Name] = v;
        if (this.traccia.indexOf(c.Name) < 0) this.traccia.push(c.Name);
        n++;
      }
    }
    return n;
  };
  Riempitore.prototype.sezioneHa = function (sec, labels) {
    for (var i = 0; i < this.campi.length; i++) if (this.campi[i].Section.toLowerCase() === sec.toLowerCase() && contieneI(labels, this.campi[i].Label)) return true;
    return false;
  };
  Riempitore.prototype.sezioni = function (sezRegex) {
    var re = rx(sezRegex), out = [];
    this.campi.forEach(function (c) { if (re.test(c.Section) && out.indexOf(c.Section) < 0) out.push(c.Section); });
    return out;
  };
  Riempitore.prototype.persona = function (sezRegex, p, soloVuoti) {
    var n = 0, self = this, e = E_PERSONA;
    this.sezioni(sezRegex).forEach(function (sec) {
      var r = '^' + escRe(sec) + '$', m;
      n += self.campo(r, e.Nominativo, p.Nominativo, soloVuoti);
      n += self.campo(r, e.Cognome, p.Cognome, soloVuoti);
      n += self.campo(r, e.Nome, p.Nome, soloVuoti);
      n += self.campo(r, e.NatoA, p.NatoA, soloVuoti);
      n += self.campo(r, e.ProvNascita, p.ProvNascita, soloVuoti);
      n += self.campo(r, e.DataNascita, p.DataNascita, soloVuoti);
      n += self.campo(r, e.ResidenteA, p.ResidenteA, soloVuoti);
      n += self.campo(r, e.ProvRes, p.ProvRes, soloVuoti);
      if (self.sezioneHa(sec, e.Civico) && (m = /^(.*?)[\s,]+(\d+\S*)$/i.exec(p.Indirizzo))) {
        n += self.campo(r, e.Via, m[1].replace(/^[ ,]+|[ ,]+$/g, ''), soloVuoti);
        n += self.campo(r, e.Civico, m[2], soloVuoti);
      } else {
        n += self.campo(r, e.Via, p.Indirizzo, soloVuoti);
      }
    });
    return n;
  };

  function avvisiProvincia(p) {
    var a = [];
    if (p.ProvNascita === '' && p.ProvNascitaTesto !== '') a.push("prov. nascita '" + p.ProvNascitaTesto + "' da scrivere a mano");
    if (p.ProvRes === '' && p.ProvResTesto !== '') a.push("prov. residenza '" + p.ProvResTesto + "' da scrivere a mano");
    return a;
  }

  // tracce = { patente: [nomi campi], veicolo: [...], rimorchio: [...] } dell'ultimo PDF di ogni tipo
  function iniziaTraccia(tracce, tipo, valori) {
    var tolti = 0;
    (tracce[tipo] || []).forEach(function (nome) { if (valori[nome] != null && valori[nome] !== '') { valori[nome] = ''; tolti++; } });
    tracce[tipo] = [];
    return { tolti: tolti, lista: tracce[tipo] };
  }

  // = Import-PortalePdf
  function importa(doc, campi, valori, tracce) {
    var t, R, n, p, e;
    if (/DETTAGLIO PATENTE/i.test(doc.AllText)) {
      t = iniziaTraccia(tracce, 'patente', valori); R = new Riempitore(campi, valori, t.lista);
      p = persona(doc);
      var numero = valore(doc, 'PATENTE'), rilascio = valore(doc, 'DATA EMISSIONE');
      n = R.persona(SEZ_PAT_PERSONA, p);
      n += R.campo(SEZ_PAT_PERSONA, ["C.F."], p.CF);
      e = E_PATENTE;
      n += R.campo(SEZ_PAT_DATI, e.Categorie, patenteCategorie(doc));
      n += R.campo(SEZ_PAT_DATI, e.Numero, numero);
      n += R.campo(SEZ_PAT_DATI, e.Rilascio, rilascio);
      n += R.campo(SEZ_PAT_DATI, e.Scadenza, valore(doc, 'DATA SCADENZA'));
      var d = E_DOCUMENTO;
      n += R.campo(SEZ_PAT_PERSONA, d.Tipo, 'PATENTE DI GUIDA');
      n += R.campo(SEZ_PAT_PERSONA, d.Numero, numero);
      n += R.campo(SEZ_PAT_PERSONA, d.Rilascio, rilascio);
      var aut = patenteAutorita(numero);
      if (aut) {
        R.sezioni(SEZ_PAT_PERSONA + '|' + SEZ_PAT_DATI).forEach(function (sec) {
          var r = '^' + escRe(sec) + '$';
          if (R.sezioneHa(sec, E_LUOGO)) { n += R.campo(r, E_AUTORITA, aut.Autorita); n += R.campo(r, E_LUOGO, aut.Luogo); }
          else n += R.campo(r, E_AUTORITA, aut.Autorita + ' DI ' + aut.Luogo);
        });
      }
      return { Tipo: 'patente', Campi: n, Avvisi: avvisiProvincia(p), Tolti: t.tolti };
    }
    if (/CARTA DI CIRCOLAZIONE/i.test(doc.AllText)) {
      var targa = valore(doc, 'TARGA'), tipo = valore(doc, 'TIPO VEICOLO'), dest = valore(doc, 'DESTINAZIONE TECNICA');
      var uso = valore(doc, 'USO VEICOLO'), massa = valore(doc, 'MASSA COMPLESSIVA ?\\(KG\\)'), tara = valore(doc, 'TARA ?\\(KG\\)');
      var telaio = valore(doc, '((NUMERO|N\\.?|IDENTIFICATIVO|CODICE)( DI| DEL)? )?TELAIO( VEICOLO)?|VIN');
      var marca = valore(doc, 'MARCA');
      if (!marca) marca = marcaDaCostruttore(valore(doc, 'COSTRUTTORE'), telaio);
      var denom = valore(doc, 'DENOMINAZIONE COMMERCIALE VEICOLO'), m;
      var descr = (m = /^(.+?) PER /i.exec(dest)) ? m[1] : (dest ? dest : tipo);
      var haMarca = campi.some(function (c) { return contieneI(E_VEICOLO.Marca, c.Label); });
      var haModello = campi.some(function (c) { return contieneI(E_VEICOLO.Modello, c.Label); });
      var modelloVal = denom;
      if (marca && !haMarca) {
        if (haModello) { if (!rx('^' + escRe(marca.toUpperCase())).test(denom.toUpperCase())) modelloVal = [marca, denom].filter(function (x) { return x; }).join(' '); }
        else descr = descr + ' ' + marca;
      }
      var portata = '';
      if (/COSE/i.test(dest) && /^\d+$/.test(massa) && /^\d+$/.test(tara) && parseInt(massa, 10) > parseInt(tara, 10)) portata = (parseInt(massa, 10) - parseInt(tara, 10)) + ' KG';
      if (massa) massa = massa + ' KG';
      p = persona(doc);
      n = 0;
      var rimorchio = /RIMORCHIO/i.test(tipo + ' ' + dest);
      t = iniziaTraccia(tracce, rimorchio ? 'rimorchio' : 'veicolo', valori); R = new Riempitore(campi, valori, t.lista);
      if (rimorchio) {
        n += R.campo('Veicolo$', ["Tipo di rimorchio"], descr);
        n += R.campo('Veicolo$', ["Targa (rimorchio)"], targa);
        n += R.campo('Veicolo$', ["Massa a p.c. (rim.)"], massa);
        n += R.campo('Veicolo$', ["Portata (rimorchio)"], portata);
        var k = R.persona(SEZ_RIMORCHIO, p);
        if (k > 0) { k += R.campo(SEZ_RIMORCHIO, ["C.F."], p.CF); k += R.campo(SEZ_RIMORCHIO, ["Nella sua qualità di"], 'PROPRIETARIO'); }
        n += k;
        return { Tipo: 'rimorchio ' + targa, Campi: n, Avvisi: avvisiProvincia(p), Tolti: t.tolti };
      }
      var v = E_VEICOLO;
      n += R.campo('.', v.Tipo, descr);
      n += R.campo('.', v.Targa, targa);
      n += R.campo('.', v.Telaio, telaio);
      var revisione = valore(doc, "DATA (DELL'|DELL’)?ULTIMA REVISIONE.*");
      if (revisione) {
        n += R.campo('.', ["Termine di revisione scaduto in data"], scadenzaRevisione(revisione, revisioneAnnuale(tipo, dest, uso, massa)));
        n += R.campo('.', ["Ultima revisione favorevole in data"], revisione);
      }
      n += R.campo('.', v.Marca, marca);
      n += R.campo('.', v.Modello, modelloVal);
      n += R.campo('.', v.Massa, massa);
      n += R.campo('Veicolo$', ["Portata"], portata);
      if (uso) n += R.campo('.', v.Uso, /^USO/i.test(uso) ? uso : 'USO ' + uso);
      n += R.persona(SEZ_CARTA_PERSONA, p);
      n += R.persona(SEZ_CARTA_SE_VUOTA, p, true);
      n += R.campo(SEZ_CARTA_PERSONA, ["C.F."], p.CF);
      n += R.campo('Proprietario o solidale$', ["Nella sua qualità di"], 'PROPRIETARIO');
      return { Tipo: 'veicolo ' + targa, Campi: n, Avvisi: avvisiProvincia(p), Tolti: t.tolti };
    }
    return { Tipo: '', Campi: 0, Avvisi: ['non riconosciuto'] };
  }

  // ── 08/12 VISURA DAL TERMINALE MCTC (PuTTY "Copy All to Clipboard"), maschera INFV ──
  // Si legge solo l'ULTIMA schermata INFV del testo incollato (Copy All copia anche le precedenti).
  function ultimoBlocco(testo, marcatore) {
    var t = String(testo || '').replace(/\r/g, ''), i = t.toUpperCase().lastIndexOf(marcatore);
    return i < 0 ? '' : t.substring(i);
  }
  function dopo(blocco, re) { var m = re.exec(blocco); return m ? trim(m[1]) : ''; }
  function luogoProv(s) {      // "CASALMAGGIORE (CR)" / "PIADENA DRIZZONA (CREMONA)" -> [comune, sigla]
    var m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(trim(s));
    if (!m) return [trim(s), ''];
    var pr = trim(m[2]).toUpperCase();
    return [trim(m[1]), /^[A-Z]{2}$/.test(pr) ? pr : (provinciaSigla(pr) || pr)];
  }
  var CATEGORIE = /^(AM|A1|A2|A|B1|BE|B|C1E|C1|CE|C|D1E|D1|DE|D|KA|KB)$/;
  function leggiTerminalePatente(testo) {
    var b = ultimoBlocco(testo, 'DATI ARCHIVIO CONDUCENTI');
    if (!b) return null;
    var fine = b.toUpperCase().indexOf('PATENTE PRECEDENTE'), att = fine > 0 ? b.substring(0, fine) : b;
    var nome = dopo(b, /\bNOME:\s*([^\n]*)/i).replace(/\s{2,}.*$/, ''), cognome = nome, nn = '';
    if (nome.indexOf('*') >= 0) { cognome = trim(nome.split('*')[0]); nn = trim(nome.split('*').slice(1).join(' ')); }
    var nascita = luogoProv(dopo(b, /LUOGO DI NASCITA:\s*([^\n]*?)(\s{2,}|\n|$)/i));
    var righe = b.split('\n'), comRes = ['', ''];
    for (var i = 0; i < righe.length; i++) if (/^\s*INDIRIZZO:/i.test(righe[i])) { comRes = luogoProv(righe[i + 1] || ''); break; }
    // categorie: pagina F7 "abilitazioni" se e' stata incollata dopo la INFP
    var cats = [], abil = testo.toUpperCase().lastIndexOf('ABILITAZION');
    if (abil > testo.toUpperCase().lastIndexOf('DATI ARCHIVIO CONDUCENTI') + 20) {
      testo.substring(abil).split('\n').forEach(function (r) {
        var w = trim(r).toUpperCase().split(/\s+/)[0];
        if (CATEGORIE.test(w) && cats.indexOf(w) < 0) cats.push(w);
      });
    }
    return {
      numero: dopo(att, /DATI TECNICI DELLA PATENTE DI GUIDA:\s*NUMERO\s+([A-Z0-9]+)/i),
      rilascio: dopo(att, /DATA EMISSIONE:\s*(\d{2}\/\d{2}\/\d{4})/i),
      scadenza: dopo(att, /DATA SCADENZA:\s*(\d{2}\/\d{2}\/\d{4})/i),
      prescrizioni: dopo(att, /PRESCRIZIONI:\s*([^\n]*)/i),
      saldo: dopo(att, /SALDO P\.P\.\s*(-?\d+)/i),
      categorie: cats.join(' '),
      persona: {
        Nominativo: trim(cognome + ' ' + nn), Cognome: cognome, Nome: nn, NatoA: nascita[0],
        ProvNascita: nascita[1], ProvNascitaTesto: nascita[1],
        DataNascita: dopo(b, /DATA DI NASCITA:\s*(\d{2}\/\d{2}\/\d{4})/i),
        ResidenteA: comRes[0], ProvRes: comRes[1], ProvResTesto: comRes[1],
        Indirizzo: dopo(b, /INDIRIZZO:\s*([^\n]*?)(\s{2,}|\n|$)/i),
        CF: dopo(b, /CODICE FISCALE:?\s*([A-Z0-9]{16})/i)
      }
    };
  }
  function importaPatenteTerminale(d, campi, valori, tracce) {
    var t = iniziaTraccia(tracce, 'patente', valori), R = new Riempitore(campi, valori, t.lista), p = d.persona, e = E_PATENTE, n;
    n = R.persona(SEZ_PAT_PERSONA, p);
    n += R.campo(SEZ_PAT_PERSONA, ["C.F."], p.CF);
    n += R.campo(SEZ_PAT_DATI, e.Categorie, d.categorie);
    n += R.campo(SEZ_PAT_DATI, e.Numero, d.numero);
    n += R.campo(SEZ_PAT_DATI, e.Rilascio, d.rilascio);
    n += R.campo(SEZ_PAT_DATI, e.Scadenza, d.scadenza);
    var doc = E_DOCUMENTO;
    n += R.campo(SEZ_PAT_PERSONA, doc.Tipo, 'PATENTE DI GUIDA');
    n += R.campo(SEZ_PAT_PERSONA, doc.Numero, d.numero);
    n += R.campo(SEZ_PAT_PERSONA, doc.Rilascio, d.rilascio);
    var aut = patenteAutorita(d.numero);
    if (aut) {
      R.sezioni(SEZ_PAT_PERSONA + '|' + SEZ_PAT_DATI).forEach(function (sec) {
        var r = '^' + escRe(sec) + '$';
        if (R.sezioneHa(sec, E_LUOGO)) { n += R.campo(r, E_AUTORITA, aut.Autorita); n += R.campo(r, E_LUOGO, aut.Luogo); }
        else n += R.campo(r, E_AUTORITA, aut.Autorita + ' DI ' + aut.Luogo);
      });
    }
    var avvisi = [];
    if (!d.categorie) avvisi.push('categorie: premi F7 nel terminale e incolla anche quella pagina (o scrivile a mano)');
    if (d.prescrizioni && !/^N\b/i.test(d.prescrizioni)) avvisi.push('PRESCRIZIONI: ' + d.prescrizioni);
    var sc = /(\d{2})\/(\d{2})\/(\d{4})/.exec(d.scadenza);
    if (sc && new Date(+sc[3], +sc[2] - 1, +sc[1]) < new Date()) avvisi.push('PATENTE SCADUTA il ' + d.scadenza);
    return { Tipo: 'patente ' + d.numero, Campi: n, Avvisi: avvisi, Tolti: t.tolti, Saldo: d.saldo };
  }
  function leggiTerminaleVeicolo(testo) {
    var b = ultimoBlocco(testo, 'DATI ARCHIVIO VEICOLI');
    if (!b) return null;
    var righe = b.split('\n');
    var propr = dopo(b, /PROPR:\s*([^\n]*)/i).replace(/\s{2,}.*$/, '');
    var cognome = propr, nome = '';
    if (propr.indexOf('*') >= 0) { cognome = trim(propr.split('*')[0]); nome = trim(propr.split('*').slice(1).join(' ')); }
    var denSoc = dopo(b, /DEN\.SOC\.\s*([^\n]*?)(\s{2,}|\n|$)/i);
    var nascita = luogoProv(dopo(b, /LUOGO DI NASCITA:\s*([^\n]*?)(\s{2,}|\n|$)/i));
    var ind = dopo(b, /IND:\s*([^\n]*?)(\s{2,}|\n|$)/i), comRes = ['', ''];
    for (var i = 0; i < righe.length; i++) if (/^\s*IND:/i.test(righe[i])) { comRes = luogoProv(righe[i + 1] || ''); break; }
    var cf = dopo(b, /CODICE FISCALE\s+([A-Z0-9]{11,16})/i), cfSoc = dopo(b, /C\.F\.SOCIETA'\s*([A-Z0-9]{11,16})/i);
    var nominativo = trim(cognome + ' ' + nome);
    if (!nominativo && denSoc) { nominativo = denSoc; cognome = denSoc; }
    var p = {
      Nominativo: nominativo, Cognome: cognome, Nome: nome, NatoA: nascita[0],
      ProvNascita: nascita[1], ProvNascitaTesto: nascita[1],
      DataNascita: dopo(b, /DATA NASCITA:\s*(\d{2}\/\d{2}\/\d{4})/i),
      ResidenteA: comRes[0], ProvRes: comRes[1], ProvResTesto: comRes[1],
      Indirizzo: ind, CF: cfSoc ? cfSoc : cf
    };
    var tt = /TARGA\s+([A-Z])\s+([A-Z0-9]+)/i.exec(b);
    var telaio = dopo(b, /TELAIO:\s*([A-Z0-9]+)/i);
    var costr = dopo(b, /MODELLO:\s*([^\n]*)/i);
    var categoria = dopo(b, /CATEGORIA\s+([^\n]*)/i), uso = dopo(b, /\n\s*USO\s+([^\n]*)/i);
    var rev = /DATI REVISIONE\s+(\d{2}\/\d{2}\/\d{4})\s*([A-Z]*)/i.exec(b);
    return {
      tipoLettera: tt ? tt[1].toUpperCase() : '', targa: tt ? tt[2].toUpperCase() : '', telaio: telaio,
      marca: marcaDaCostruttore(costr, telaio), categoria: categoria, uso: uso,
      revisione: rev ? rev[1] : '', esitoRevisione: rev ? rev[2] : '',
      residenzaAggiornata: /ESISTONO AGGIORNAMENTI DI RESIDENZA/i.test(b), persona: p
    };
  }
  // mappa NFA "DATI ARCHIVIO ANAGRAFICO" (ricerca per codice fiscale): persona + n. patente + veicoli
  function leggiTerminaleAnagrafica(testo) {
    var b = ultimoBlocco(testo, 'DATI ARCHIVIO ANAGRAFICO');
    if (!b) return null;
    var nome = dopo(b, /\bNOME:\s*([^\n]*)/i).replace(/\s{2,}.*$/, ''), cognome = nome, nn = '';
    if (nome.indexOf('*') >= 0) { cognome = trim(nome.split('*')[0]); nn = trim(nome.split('*').slice(1).join(' ')); }
    var nascita = luogoProv(dopo(b, /LUOGO DI NASCITA:\s*([^\n]*?)(\s{2,}|\n|$)/i));
    var righe = b.split('\n'), comRes = ['', ''];
    for (var i = 0; i < righe.length; i++) if (/^\s*INDIRIZZO:/i.test(righe[i])) { comRes = luogoProv(righe[i + 1] || ''); break; }
    var veicoli = [], vi = b.toUpperCase().indexOf('VEICOLI (RELAZIONE'), m, re = /\b([A-Z])\s+([A-Z])\s+([A-Z0-9]{5,8})\b/g;
    if (vi >= 0) { var vt = b.substring(b.indexOf('\n', vi)); while ((m = re.exec(vt))) veicoli.push({ relazione: m[1], tipo: m[2], targa: m[3] }); }
    return {
      patente: dopo(b, /\bPATENTE:\s*([A-Z0-9]{6,})/i),
      saldo: dopo(b, /PUNTI PAT:\s*(-?\d+)/i),
      veicoli: veicoli,
      persona: {
        Nominativo: trim(cognome + ' ' + nn), Cognome: cognome, Nome: nn, NatoA: nascita[0],
        ProvNascita: nascita[1], ProvNascitaTesto: nascita[1],
        DataNascita: dopo(b, /DATA DI NASCITA:\s*(\d{2}\/\d{2}\/\d{4})/i),
        ResidenteA: comRes[0], ProvRes: comRes[1], ProvResTesto: comRes[1],
        Indirizzo: dopo(b, /INDIRIZZO:\s*([^\n]*?)(\s{2,}|\n|$)/i),
        CF: dopo(b, /COD\.?\s*FIS\.?:?\s*([A-Z0-9]{16})/i)
      }
    };
  }
  function importaAnagraficaTerminale(d, campi, valori, tracce) {
    var t = iniziaTraccia(tracce, 'patente', valori), R = new Riempitore(campi, valori, t.lista), p = d.persona, n;
    n = R.persona(SEZ_PAT_PERSONA, p);
    n += R.campo(SEZ_PAT_PERSONA, ["C.F."], p.CF);
    if (d.patente) {
      n += R.campo(SEZ_PAT_DATI, E_PATENTE.Numero, d.patente);
      n += R.campo(SEZ_PAT_PERSONA, E_DOCUMENTO.Tipo, 'PATENTE DI GUIDA');
      n += R.campo(SEZ_PAT_PERSONA, E_DOCUMENTO.Numero, d.patente);
      var aut = patenteAutorita(d.patente);
      if (aut) R.sezioni(SEZ_PAT_PERSONA + '|' + SEZ_PAT_DATI).forEach(function (sec) {
        var r = '^' + escRe(sec) + '$';
        if (R.sezioneHa(sec, E_LUOGO)) { n += R.campo(r, E_AUTORITA, aut.Autorita); n += R.campo(r, E_LUOGO, aut.Luogo); }
        else n += R.campo(r, E_AUTORITA, aut.Autorita + ' DI ' + aut.Luogo);
      });
    }
    var avvisi = [d.patente ? 'date e categorie patente: fai anche la visura INFP' : 'nessuna patente in archivio'];
    var att = d.veicoli.filter(function (v) { return v.relazione === 'P'; }).map(function (v) { return v.tipo + ' ' + v.targa; });
    if (att.length) avvisi.push('veicoli con relazione P: ' + att.join(', '));
    return { Tipo: 'persona ' + p.Nominativo, Campi: n, Avvisi: avvisi, Tolti: t.tolti, Saldo: d.saldo };
  }
  function importaTerminale(testo, campi, valori, tracce) {
    // si usa la schermata piu' recente: anagrafica (NFA), patente (INFP) o veicolo (INFV)
    var T = String(testo || '').toUpperCase();
    var pV = T.lastIndexOf('DATI ARCHIVIO VEICOLI'), pP = T.lastIndexOf('DATI ARCHIVIO CONDUCENTI'), pA = T.lastIndexOf('DATI ARCHIVIO ANAGRAFICO');
    if (pA > pV && pA > pP) {
      var da = leggiTerminaleAnagrafica(testo);
      if (da && da.persona.Cognome) return importaAnagraficaTerminale(da, campi, valori, tracce);
    }
    if (pP > pV) {
      var dp = leggiTerminalePatente(testo);
      if (dp && dp.numero) return importaPatenteTerminale(dp, campi, valori, tracce);
    }
    var d = leggiTerminaleVeicolo(testo);
    if (!d || !d.targa) return { Tipo: '', Campi: 0, Avvisi: ['testo non riconosciuto: copia la schermata INFV (veicolo), INFP (patente) o anagrafica (codice fiscale)'] };
    var avvisi = [], p = d.persona, n = 0, m;
    var rimorchio = d.tipoLettera === 'R' || /RIMORCHIO/i.test(d.categoria);
    var descr = (m = /^(.+?) PER /i.exec(d.categoria)) ? m[1] : d.categoria;
    var t = iniziaTraccia(tracce, rimorchio ? 'rimorchio' : 'veicolo', valori), R = new Riempitore(campi, valori, t.lista);
    if (rimorchio) {
      n += R.campo('Veicolo$', ["Tipo di rimorchio"], descr);
      n += R.campo('Veicolo$', ["Targa (rimorchio)"], d.targa);
      var k = R.persona(SEZ_RIMORCHIO, p);
      if (k > 0) { k += R.campo(SEZ_RIMORCHIO, ["C.F."], p.CF); k += R.campo(SEZ_RIMORCHIO, ["Nella sua qualità di"], 'PROPRIETARIO'); }
      n += k;
    } else {
      var v = E_VEICOLO;
      var haMarca = campi.some(function (c) { return contieneI(v.Marca, c.Label); });
      if (d.marca && !haMarca && !campi.some(function (c) { return contieneI(v.Modello, c.Label); })) descr = descr + ' ' + d.marca;
      n += R.campo('.', v.Tipo, descr);
      n += R.campo('.', v.Targa, d.targa);
      n += R.campo('.', v.Telaio, d.telaio);
      if (d.revisione) {
        n += R.campo('.', ["Termine di revisione scaduto in data"], scadenzaRevisione(d.revisione, revisioneAnnuale(d.categoria, d.categoria, d.uso, '')));
        n += R.campo('.', ["Ultima revisione favorevole in data"], d.revisione);
      }
      if (haMarca) n += R.campo('.', v.Marca, d.marca);
      else n += R.campo('.', v.Modello, d.marca);
      if (d.uso) n += R.campo('.', v.Uso, /^USO/i.test(d.uso) ? d.uso : 'USO ' + d.uso);
      n += R.persona(SEZ_CARTA_PERSONA, p);
      n += R.persona(SEZ_CARTA_SE_VUOTA, p, true);
      n += R.campo(SEZ_CARTA_PERSONA, ["C.F."], p.CF);
      n += R.campo('Proprietario o solidale$', ["Nella sua qualità di"], 'PROPRIETARIO');
      avvisi.push('modello commerciale e massa da scrivere a mano');
    }
    if (d.esitoRevisione && !/REGOLARE/i.test(d.esitoRevisione)) avvisi.push('revisione: ' + d.esitoRevisione);
    if (d.residenzaAggiornata) avvisi.push('RESIDENZA AGGIORNATA: nel terminale scrivi SI e controlla il nuovo indirizzo');
    return { Tipo: (rimorchio ? 'rimorchio ' : 'veicolo ') + d.targa, Campi: n, Avvisi: avvisi, Tolti: t.tolti };
  }

  global.Visure = { leggiPdf: leggiPdf, documento: documento, valore: valore, importa: importa,
    leggiTerminaleVeicolo: leggiTerminaleVeicolo, leggiTerminalePatente: leggiTerminalePatente, leggiTerminaleAnagrafica: leggiTerminaleAnagrafica, importaTerminale: importaTerminale };
})(window);
