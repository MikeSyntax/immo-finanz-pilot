/* Automatischer Rechentest (C2) – Sollwerte aus 03_Formel-Spezifikation (ab v0.3) Abschnitt 4 plus Grenzfälle aus Paket D–F.
   Toleranz laut US-03 AK 1: ±1 € bzw. ±0,01 Prozentpunkte. */
(function () {
  "use strict";
  var IFP = window.IFP;
  var faelle = [];

  function fall(name, e, annahmen, soll, pruefAmpeln) { faelle.push({ name: name, e: e, annahmen: annahmen || [], soll: soll, ampeln: pruefAmpeln || {} }); }

  var T1 = { KP: 250000, WFL: 65, KM: 850, HG_nu: 80, MAK: 0.0357, GrESt: 0.05, REN: 0, EK: 40000, i: 0.038, t: 0.02, ZB: 10 };
  fall("T1 (fiktiv, 03 Abschnitt 4)", T1, [], {
    KNK: [26425.00, "€"], GI: [276425.00, "€"], D: [236425.00, "€"], R: [1142.72, "€"], RS_10: [179010.20, "€"],
    laufzeitJahre: [28.06, "x"], BMR: [0.0408, "%"], NMR: [0.0334, "%"], KPF: [24.51, "x"], KP_m2: [3846.15, "€"],
    KM_m2: [13.08, "€"], CF: [-389.72, "€"], BLW: [212500.00, "€"], LTV_Bank: [1.1126, "%"], LTV_Markt: [0.9457, "%"],
    DSCR: [0.67, "x"], R_neu: [1163.57, "€"], EKQ: [0.1447, "%"], KM_noetig_m2: [16.03, "€"], KP_max: [204000.00, "€"],
    Z_ZB: [79711.70, "€"], Z_ges: [148394.02, "€"], GB: [1222.72, "€"], tilgJ1: [4811.73, "€"], EKR: [0.0034, "%"],
    W_10: [290135.21, "€"], CF_summe10: [-39742.09, "€"], VZ_10: [31382.92, "€"]
  }, { LTV_BANK: "rot", DSCR: "rot", CF: "rot", EK_KNK: "gruen", BMR: "gelb", KPF: "gelb", GESAMT: "rot" });

  var T3 = { KP: 139000, WFL: 58.4, KM: 465, HG_nu: 73, MAK: 0.0357, GrESt: 0.055, REN: 0, EK: 30000, i: 0.038, t: 0.02, ZB: 10, RP_m2: 2850, RM_m2: 6.56 };
  fall("T3 Leipzig E3 – Hausgeld-Split als Annahme", T3, ["HG_nu"], {
    KNK: [15387.30, "€"], GI: [154387.30, "€"], D: [124387.30, "€"], R: [601.21, "€"], RS_10: [94180.37, "€"],
    BMR: [0.0401, "%"], KPF: [24.91, "x"], KP_m2: [2380.14, "€"], KM_m2: [7.96, "€"], KM_noetig_m2: [9.92, "€"],
    KP_max: [111600.00, "€"], CF: [-218.51, "€"], GB: [674.21, "€"], BLW: [118150.00, "€"], LTV_Bank: [1.0528, "%"],
    LTV_Markt: [0.8949, "%"], DSCR: [0.65, "x"], Z_ZB: [41937.71, "€"], Z_ges: [78072.67, "€"], VZ_10: [14756.93, "€"],
    H_EK_CF0: [45207.99, "€"], H_KM_CF0: [687.97, "€"], H_KM_DSCR: [794.45, "€"], H_EK_LTV: [6237.30, "€"]
  }, { CF: "unvollstaendig", DSCR: "unvollstaendig", LTV_BANK: "rot", KP_REF: "gruen", MIETE_REF: "rot", GESAMT: "rot", VORBEHALT: "true" });

  fall("T3 Leipzig E3 – Hausgeld bestätigt", T3, [], {}, { CF: "rot", DSCR: "rot", GESAMT: "rot", VORBEHALT: "false" });

  fall("Sonderfall Nullzins", { KP: 100000, WFL: 50, KM: 400, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 7000, i: 0, t: 0.02, ZB: 10 }, [],
    { D: [100000, "€"], R: [166.67, "€"], RS_10: [80000, "€"], Z_ZB: [0, "€"], laufzeitJahre: [50, "x"] });

  // 0.9.7 (Paket G5, Formel 5b): Laufzeit vorgeben → nötige Tilgung; Sollwerte unabhängig nachgerechnet (Annuitätenformel, Python)
  fall("Laufzeit-Vorgabe 20 Jahre (Formel 5b, T1)", Object.assign({}, T1, { TM: "laufzeit", LZ: 20 }), [],
    { R: [1407.90, "€"], t_ausLaufzeit: [0.0335, "%"], RS_10: [140372.21, "€"], laufzeitJahre: [20.00, "x"], Z_ges: [101470.03, "€"] });
  fall("Laufzeit-Vorgabe 25 Jahre bei Nullzins (Formel 5b)", { KP: 100000, WFL: 50, KM: 400, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 7000, i: 0, t: 0.02, TM: "laufzeit", LZ: 25, ZB: 10 }, [],
    { D: [100000, "€"], R: [333.33, "€"], t_ausLaufzeit: [0.04, "%"], laufzeitJahre: [25, "x"] });

  fall("Sonderfall Eigenkapital deckt alles", { KP: 100000, WFL: 50, KM: 400, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 200000, i: 0.03, t: 0.02, ZB: 10 }, [],
    { R: [0, "€"] }, { DSCR: "nichtbewertet", EK_KNK: "gruen" });

  fall("Sonderfall Miete fehlt", { KP: 100000, WFL: 50, KM: null, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 10000, i: 0.03, t: 0.02, ZB: 10 }, [],
    {}, { BMR: "unvollstaendig", KPF: "unvollstaendig", CF: "unvollstaendig", GESAMT: "unvollstaendig", VORBEHALT: "false" });

  fall("Sonderfall Tilgung 0 %", { KP: 100000, WFL: 50, KM: 600, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 10000, i: 0.03, t: 0, ZB: 10 }, [],
    { D: [97000, "€"], R: [242.50, "€"], RS_10: [97000, "€"] });

  // 0.9.2 (PDF-Prüfung 36): Mieteinnahmen aus Bestand (MB) fließen mit der Anrechnung (70 %) in den Haushaltsüberschuss
  var T1H = Object.assign({}, T1, { NE: 4000, BR: 0, WK: 800, ERW: 1, KINDER: 0 });
  fall("Haushalt ohne Bestandsmieten (0.9.2)", T1H, [], { HUE: [1572.28, "€"] });
  fall("Haushalt mit Bestandsmieten 500 €/Monat (0.9.2)", Object.assign({}, T1H, { MB: 500 }), [], { HUE: [1922.28, "€"] });

  // Paket F (Deep-Research 38): Grenzfälle R2–R4
  fall("R2 Eigenkapital > Gesamtinvestition", Object.assign({}, T1, { EK: 500000 }), [], { VZ_10: [111094.61, "€"] });
  fall("R3 Leerstand (Kaltmiete 0 bestätigt)", Object.assign({}, T1, { KM: 0 }), [], { BMR: [0, "%"] }, { KPF: "rot", GESAMT: "rot", VORBEHALT: "false" });
  fall("R4 Zins und Tilgung 0 %", Object.assign({}, T1, { i: 0, t: 0 }), [], { R: [0, "€"] }, { DSCR: "nichtbewertet" });
  fall("Grenzwert Beleihungsauslauf 80,04 % (R1)", { KP: 100000, WFL: 50, KM: 500, HG_nu: 50, MAK: 0, GrESt: 0.05, REN: 0, EK: 38966, i: 0.035, t: 0.02, ZB: 10 }, [], { LTV_Bank: [0.8004, "%"] }, { LTV_BANK: "gelb" });

  // T2 (echter Bank-Tilgungsplan, Abgleich `40`, 01.12.2026): Darlehen 215.000 €, 3,49 %, Rate Zins + Tilgung 1.248,80 €.
  // Toleranz (Entscheidung Mike): Rate ±1 €, Restschuld/Zinsen ±0,1 % (max. 250 €) – Rest erklärt durch Bankkonventionen (29-Tage-Erstperiode, Stichtagszins).
  var T2 = { KP: 250000, WFL: 70, KM: 900, HG_nu: 80, MAK: 0, GrESt: 0.05, REN: 0, EK: 52500, i: 0.0349, t: 0.0348, ZB: 10 };
  var T2_BANK = { R: 1248.80, RS_ZB: 125598.20, Z_ZB: 60454.20, laufzeitJahre: 239 / 12 };
  function t2Pruefen(erg, name, e) {
    var w = IFP.rechne(e, []).werte;
    [["R", 1], ["RS_ZB", Math.min(250, T2_BANK.RS_ZB * 0.001)], ["Z_ZB", Math.min(250, T2_BANK.Z_ZB * 0.001)], ["laufzeitJahre", 0.1]].forEach(function (q) {
      var ist = w[q[0]], soll = T2_BANK[q[0]];
      erg.push({ fall: name, pruefung: q[0] + " (Toleranz ±" + (Math.round(q[1] * 100) / 100) + ")", soll: Math.round(soll * 100) / 100, ist: ist, ok: IFP.istZahl(ist) && Math.abs(ist - soll) <= q[1] + 1e-9 });
    });
    return w;
  }

  function ausfuehren() {
    var erg = [];
    faelle.forEach(function (f) {
      var r = IFP.rechne(f.e, f.annahmen);
      Object.keys(f.soll).forEach(function (k) {
        var soll = f.soll[k][0], art = f.soll[k][1], ist = r.werte[k];
        var tol = art === "%" ? 0.0001 : (art === "x" ? 0.01 : 1);
        var cmp = art === "%" ? Math.round(ist * 10000) / 10000 : Math.round(ist * 100) / 100;
        var ok = IFP.istZahl(ist) && Math.abs(cmp - soll) <= tol + 1e-9;
        erg.push({ fall: f.name, pruefung: k, soll: soll, ist: ist, ok: ok });
      });
      Object.keys(f.ampeln).forEach(function (k) {
        var ist = k === "GESAMT" ? r.gesamt.status : k === "VORBEHALT" ? String(!!r.gesamt.vorbehalt) : (r.ampeln.filter(function (a) { return a.id === k; })[0] || {}).status;
        erg.push({ fall: f.name, pruefung: "Ampel " + k, soll: f.ampeln[k], ist: ist, ok: ist === f.ampeln[k] });
      });
    });
    // Fundstellen-Abgleich (US-02 AK 6, US-11 AK 4): Demo-Zitate müssen im echten Text des Beispiel-Exposés stehen
    if (IFP.fundstelleSuchen && IFP.DEMO_E3 && IFP.DEMO_E3_SEITEN) {
      var zit = [];
      Object.keys(IFP.DEMO_E3.felder).forEach(function (k) { var q = IFP.DEMO_E3.felder[k]; if (q.zitat) zit.push([k, q.zitat]); (q.kandidaten || []).forEach(function (c) { zit.push([k, c.zitat]); }); });
      Object.keys(IFP.DEMO_E3.fundstellenUnterlagen).forEach(function (k) { zit.push([k, IFP.DEMO_E3.fundstellenUnterlagen[k]]); });
      zit.forEach(function (z) { var t = IFP.fundstelleSuchen(z[1], IFP.DEMO_E3_SEITEN); erg.push({ fall: "Fundstellen Beispiel-Exposé", pruefung: z[0] + ": „" + z[1] + "“", soll: "gefunden", ist: t.gefunden ? "gefunden (S. " + t.seite + ")" : "nicht gefunden", ok: t.gefunden }); });
      var neg = IFP.fundstelleSuchen("Kaufpreis 150.000 €", IFP.DEMO_E3_SEITEN);
      erg.push({ fall: "Fundstellen Beispiel-Exposé", pruefung: "erfundene Fundstelle wird erkannt", soll: "nicht gefunden", ist: neg.gefunden ? "gefunden" : "nicht gefunden", ok: !neg.gefunden });
      // 0.8.1: toleranter Abgleich bei Tabellen-PDFs (Spalten vermischt) – Zahlen müssen trotzdem exakt stimmen
      var tab = ["x", "Kaufpreis 261.900,00 e wesentlicher Gas\n Außen-Provision 3,57% inkl. der ges. Energieträger\n MwSt\n PLZ 76229 Endenergiebedarf 168,9 kWh/(m2 a)\n Ort Karlsruhe Energieausweis 10.06.2036\n / Grötzingen gültig bis"];
      [["Außen-Provision 3,57% inkl. der ges. MwSt", true], ["Ort Karlsruhe / Grötzingen", true], ["Außen-Provision 4,76% inkl. der ges. MwSt", false], ["Kaufpreis 216.900,00", false], ["Ort Karlsruhe / Durlach", false]]
        .forEach(function (c) { var t = IFP.fundstelleSuchen(c[0], tab); erg.push({ fall: "Fundstellen Tabellen-PDF (0.8.1)", pruefung: "„" + c[0] + "“", soll: c[1] ? "gefunden (verteilt)" : "nicht gefunden", ist: t.gefunden ? "gefunden" + (t.verteilt ? " (verteilt)" : "") : "nicht gefunden", ok: t.gefunden === c[1] }); });
    }
    // D1: Bundesland aus PLZ (regelbasiert, keine KI)
    if (IFP.ortPruefen && IFP.PLZ_DATEN) {
      [["04277", "Leipzig", "eindeutig", "Sachsen"], ["04600", "Altenburg", "eindeutig", "Thüringen"], ["60311", "Frankfurt am Main", "eindeutig", "Hessen"],
       ["15230", "Frankfurt (Oder)", "eindeutig", "Brandenburg"], ["76139", "Karlsruhe", "eindeutig", "Baden-Württemberg"], ["10115", "Berlin", "eindeutig", "Berlin"],
       ["04277", "München", "widerspruch", "Sachsen"], [null, "Frankfurt", "mehrdeutig", null], [null, "Leipzig", "plz-fehlt", "Sachsen"], ["00001", "Leipzig", "plz-unbekannt", "Sachsen"]
      ].forEach(function (c) { var r = IFP.ortPruefen(c[0], c[1]); var ok = r.status === c[2] && r.bundesland === c[3];
        erg.push({ fall: "Bundesland aus PLZ (D1)", pruefung: (c[0] || "ohne PLZ") + " " + c[1], soll: c[2] + " · " + (c[3] || "–"), ist: r.status + " · " + (r.bundesland || "–"), ok: ok }); });
      erg.push({ fall: "Bundesland aus PLZ (D1)", pruefung: "PLZ aus Adresse", soll: "04277", ist: IFP.plzAusText("Beispielweg 12, 04277 Leipzig"), ok: IFP.plzAusText("Beispielweg 12, 04277 Leipzig") === "04277" });
    }
    // 0.9.1: Referenz-Stadt aus Ort/PLZ (Stadtteile → Stadt)
    if (IFP.referenzOrt) {
      [["Karlsruhe", null, "Karlsruhe"], ["Karlsruhe / Grötzingen", "76229", "Karlsruhe"], ["Karlsruhe-Durlach", null, "Karlsruhe"], ["Grötzingen", "76229", "Karlsruhe"],
       ["Leipzig", "04277", "Leipzig"], ["Bruchsal", "76646", null], ["Ettlingen", "76275", null]
      ].forEach(function (c) { var r = IFP.referenzOrt(c[0], c[1]);
        erg.push({ fall: "Referenzwerte Ort (0.9.1)", pruefung: c[0] + (c[1] ? " (" + c[1] + ")" : ""), soll: c[2] || "keine", ist: r || "keine", ok: r === c[2] }); });
    }
    // T2: echter Bankplan – einmal mit Tilgung 3,48 %, einmal mit „Monatsrate laut Bank“ (Formel 5a)
    t2Pruefen(erg, "T2 echter Bankplan – Tilgung 3,48 %", T2);
    var w2 = t2Pruefen(erg, "T2 echter Bankplan – Monatsrate laut Bank 1.248,80 €", Object.assign({}, T2, { t: 0.02, RB: 1248.80 }));
    erg.push({ fall: "T2 echter Bankplan – Monatsrate laut Bank 1.248,80 €", pruefung: "Tilgung aus Rate = 3,4800 %", soll: 0.0348, ist: w2.t_ausRate, ok: IFP.istZahl(w2.t_ausRate) && Math.abs(w2.t_ausRate - 0.0348) < 0.000001 });
    var w3 = IFP.rechne(Object.assign({}, T2, { RB: 500 }), []).werte;
    erg.push({ fall: "T2 echter Bankplan – Rate unter den Zinsen", pruefung: "Rate 500 € → keine Tilgung daraus", soll: "Hinweis", ist: w3.RB_zuNiedrig ? "Hinweis" : "keiner", ok: !!w3.RB_zuNiedrig && Math.abs(w3.R - 1248.79) < 0.01 });
    // 0.9.7: Laufzeit-Vorgabe – Grenzfälle
    var wL1 = IFP.rechne(Object.assign({}, T1, { TM: "laufzeit", LZ: null }), []).werte;
    erg.push({ fall: "Laufzeit-Vorgabe (0.9.7)", pruefung: "Laufzeit leer → keine Rate", soll: "keine Rate", ist: IFP.istZahl(wL1.R) ? "Rate " + wL1.R : "keine Rate", ok: !IFP.istZahl(wL1.R) });
    var wL2 = IFP.rechne(Object.assign({}, T2, { TM: "laufzeit", LZ: 20, RB: 1248.80 }), []).werte;
    erg.push({ fall: "Laufzeit-Vorgabe (0.9.7)", pruefung: "Monatsrate laut Bank hat Vorrang", soll: "Tilgung 3,4800 % + Hinweis", ist: (IFP.istZahl(wL2.t_ausRate) ? (wL2.t_ausRate * 100).toFixed(4) + " %" : "–") + (wL2.LZ_ueberschrieben ? " + Hinweis" : ""), ok: Math.abs(wL2.t_ausRate - 0.0348) < 1e-6 && !!wL2.LZ_ueberschrieben && Math.abs(wL2.t_eff - 0.0348) < 1e-6 });
    var wL3 = IFP.rechne(Object.assign({}, T1, { TM: "tilgung", LZ: 20 }), []).werte;
    erg.push({ fall: "Laufzeit-Vorgabe (0.9.7)", pruefung: "Modus Tilgung ignoriert gespeicherte Laufzeit", soll: 1142.72, ist: wL3.R, ok: Math.abs(wL3.R - 1142.72) < 0.01 });
    var plL = IFP.plausibel({ TM: "laufzeit", LZ: 60 });
    erg.push({ fall: "Laufzeit-Vorgabe (0.9.7)", pruefung: "Laufzeit 60 Jahre → Hinweis", soll: "Hinweis", ist: plL.LZ ? "Hinweis" : "keiner", ok: !!plL.LZ });
    // 0.9.8: Euro-Zeichen, das im PDF-Text als „e“ steht (LaTeX/eurosym, Exposé Karlsruhe 76229)
    if (IFP.euroKorrigieren) {
      [["Kaufpreis 261.900,00 e", "Kaufpreis 261.900,00 €"], ["261.900,00   e \nAußen", "261.900,00 € \nAußen"], ["für 400e Kaltmiete", "für 400 € Kaltmiete"], ["100 e.", "100 €."], ["Haus 3 eingerichtet", "Haus 3 eingerichtet"], ["ca. 73m2 Wohnfläche", "ca. 73m2 Wohnfläche"], ["Baujahr 1964 erbaut", "Baujahr 1964 erbaut"]]
        .forEach(function (c) { var ist = IFP.euroKorrigieren(c[0]); erg.push({ fall: "Euro aus PDF-Text (0.9.8)", pruefung: "„" + c[0] + "“", soll: c[1], ist: ist, ok: ist === c[1] }); });
    }
    // R4/R5: Plausibilität
    var pl = IFP.plausibel({ i: 0, t: 0, REN: -5000, KM: -10 });
    erg.push({ fall: "Plausibilität (R4/R5)", pruefung: "Zins + Tilgung 0 % → Hinweis", soll: "Hinweis", ist: pl.t ? "Hinweis" : "keiner", ok: !!pl.t });
    erg.push({ fall: "Plausibilität (R4/R5)", pruefung: "Renovierung −5.000 € → Hinweis", soll: "Hinweis", ist: pl.REN ? "Hinweis" : "keiner", ok: !!pl.REN });
    erg.push({ fall: "Plausibilität (R4/R5)", pruefung: "Kaltmiete −10 € → Hinweis", soll: "Hinweis", ist: pl.KM ? "Hinweis" : "keiner", ok: !!pl.KM });
    return erg;
  }
  IFP.tests = { ausfuehren: ausfuehren, faelle: faelle };
})();
