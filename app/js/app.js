/* Immo Finanz Pilot – Oberfläche, Navigation und Bildschirme (Gerüst, Phase 2)
   Jede Seite ist eine Funktion, die HTML liefert. Aktionen laufen über data-aktion-Attribute. */
(function () {
  "use strict";
  var IFP = window.IFP, Z = IFP.zustand;

  /* ---------- Formatierung (App und später PDF nutzen dieselben Funktionen) ---------- */
  var nf = function (d) { return new Intl.NumberFormat("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }); };
  function minus(t) { return t.replace(/^-/, "−"); }
  function euro(x, d) { if (!IFP.istZahl(x)) return "–"; return minus(nf(d === undefined ? 2 : d).format(x)) + " €"; }
  function proz(x, d) { if (!IFP.istZahl(x)) return "–"; return minus(nf(d === undefined ? 2 : d).format(x * 100)) + " %"; }
  /* P5 (PDF-Prüfung 36): Wohnfläche so genau zeigen, wie gerechnet wird (61,15 statt 61,2) */
  function flaeche(x) { if (!IFP.istZahl(x)) return "–"; return zahl(x, Math.abs(x * 10 - Math.round(x * 10)) > 1e-9 ? 2 : 1); }
  function zahl(x, d) { if (!IFP.istZahl(x)) return "–"; return minus(nf(d === undefined ? 2 : d).format(x)); }
  function esc(s) { return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  IFP.format = { euro: euro, proz: proz, zahl: zahl };

  var AMPEL = {
    gruen: ["✓", "gut"], gelb: ["!", "prüfen"], rot: ["✕", "kritisch"],
    unvollstaendig: ["?", "unvollständig"], nichtbewertet: ["–", "nicht bewertet"]
  };
  function ampel(status, zusatz, vor) { var a = AMPEL[status] || AMPEL.unvollstaendig; return '<span class="ampel ' + status + '"><span class="sym" aria-hidden="true">' + a[0] + "</span>" + (vor ? esc(vor) + ": " : "") + a[1] + (zusatz ? " " + esc(zusatz) : "") + "</span>"; }
  function info(begriff) { return '<button class="icon-btn" style="min-width:44px;min-height:44px;font-size:1rem" data-aktion="glossar" data-begriff="' + esc(begriff) + '" aria-label="Erklärung: ' + esc(begriff) + '">ⓘ</button>'; }

  /* ---------- Routen ---------- */
  var FLOW = ["import", "pruefen", "luecken", "finanzierung", "auswertung", "praesentation"];
  var FLOW_NAMEN = ["Import", "Prüfen", "Lücken", "Finanzierung", "Auswertung", "Bank"];
  var SEITEN = {
    start: { titel: "Immo Finanz Pilot", nav: "pruefen" },
    onboarding: { titel: "Willkommen", nav: "pruefen" },
    einwilligung: { titel: "KI-Auslesen: deine Zustimmung", nav: "pruefen" },
    import: { titel: "Exposé erfassen", nav: "pruefen", zurueck: "start" },
    pruefen: { titel: "Werte prüfen", nav: "pruefen", zurueck: "import" },
    luecken: { titel: "Lücken und Klärungsbedarf", nav: "pruefen", zurueck: "pruefen" },
    finanzierung: { titel: "Finanzierung", nav: "pruefen", zurueck: "luecken" },
    auswertung: { titel: "Auswertung", nav: "pruefen", zurueck: "finanzierung" },
    bank: { titel: "So rechnen Banken", nav: "pruefen", zurueck: "auswertung" },
    entwicklung: { titel: "10-Jahres-Entwicklung", nav: "pruefen", zurueck: "auswertung" },
    praesentation: { titel: "Objekt-Präsentation für die Bank", nav: "pruefen", zurueck: "auswertung" },
    markt: { titel: "Marktvergleich", nav: "pruefen", zurueck: "auswertung" },
    unterlagen: { titel: "Unterlagen-Übersicht", nav: "unterlagen" },
    objekte: { titel: "Meine Objekte", nav: "objekte" },
    einstellungen: { titel: "Bank-Annahmen & Einstellungen", nav: "mehr" },
    haushalt: { titel: "Haushalt & Kurzprofil (nur lokal)", nav: "mehr" },
    transparenz: { titel: "Über diesen Prototyp & Transparenz", nav: "mehr" },
    daten: { titel: "Meine Daten", nav: "mehr" },
    mehr: { titel: "Mehr", nav: "mehr" },
    hilfe: { titel: "Hilfe & Begriffe", nav: "mehr" }
  };
  var aktiveKennzahl = "DSCR", gewaehltesFeld = null, onboardingSchritt = 0, importAnsicht = "pdf";
  var letzteRoute = null, sprungZiel = null, rueckZiel = null; // Nutzertest W9T4, Punkte 3 und 4

  function route() { var h = (location.hash || "").replace("#", ""); return SEITEN[h] ? h : (Z.einstellungen.onboardingGesehen ? "start" : "onboarding"); }
  function gehe(r) { if (location.hash === "#" + r) render(); else location.hash = r; }
  IFP.gehe = gehe;

  /* ---------- Rahmen ---------- */
  /* Navigations-Icons: eigene, schlichte Linien-Icons (24 × 24), Farbe über CSS (Gold) – ersetzt die Unicode-Zeichen (Rückmeldung Mike, 25.11.2026) */
  var NAV_ICONS = {
    pruefen: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h6"/><circle cx="16.5" cy="16.5" r="2.8"/><path d="m18.6 18.6 2.4 2.4"/>',
    objekte: '<rect x="4" y="4" width="16" height="5" rx="1.5"/><rect x="4" y="11" width="16" height="5" rx="1.5"/><path d="M4 19.5h16"/>',
    unterlagen: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 14 2 2 4-4"/>',
    regler: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.2"/>',
    schild: '<path d="M12 3 5 6v5.5c0 4.3 3 7.6 7 9.5 4-1.9 7-5.2 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
    mehr: '<path d="M5 7h14M5 12h14M5 17h14"/>'
  };
  function navIcon(k) { return '<svg class="nav-ico" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (NAV_ICONS[k] || "") + "</svg>"; }

  /* Am Ende jeder aufklappbaren Gruppe einen „Zuklappen“-Link ergänzen – praktisch bei langen Listen (Rückmeldung Mike, 26.11.2026) */
  function zuklappenErgaenzen(wurzel) {
    wurzel.querySelectorAll("details.gruppe > .posten").forEach(function (po) {
      if (po.querySelector(":scope > .zuklappen")) return;
      var z = document.createElement("div"); z.className = "zuklappen";
      z.innerHTML = '<button type="button" class="btn link"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 15 6-6 6 6"/></svg>Zuklappen</button>';
      z.firstChild.onclick = function () {
        var d = po.parentElement, su = d.querySelector("summary"); d.open = false;
        if (su) { su.focus({ preventScroll: true }); var r = su.getBoundingClientRect(); if (r.top < 0 || r.top > window.innerHeight) su.scrollIntoView({ behavior: "smooth", block: "center" }); }
      };
      po.appendChild(z);
    });
  }

  function rahmen(r, inhalt) {
    var s = SEITEN[r];
    document.title = s.titel + " · Immo Finanz Pilot";
    var navs = [["pruefen", "start", "pruefen", "Objekt prüfen"], ["objekte", "objekte", "objekte", "Meine Objekte"], ["unterlagen", "unterlagen", "unterlagen", "Unterlagen"], ["mehr", "mehr", "mehr", "Mehr"]];
    var seitenNav = [["start", "Objekt prüfen", "pruefen", "pruefen"], ["objekte", "Meine Objekte", "objekte", "objekte"], ["unterlagen", "Unterlagen", "unterlagen", "unterlagen"], ["einstellungen", "Bank-Annahmen", "x-einst", "regler"], ["haushalt", "Haushalt & Profil", "x-haus", "person"], ["transparenz", "Über die App", "x-tr", "info"], ["daten", "Meine Daten", "x-daten", "schild"]];
    document.getElementById("seitenleiste-nav").innerHTML = seitenNav.map(function (n) {
      var aktiv = (n[2] === s.nav && n[2] !== "mehr") || n[0] === r;
      return '<a href="#' + n[0] + '"' + (aktiv ? ' aria-current="page"' : "") + ">" + navIcon(n[3]) + "<span>" + esc(n[1]) + "</span></a>";
    }).join("");
    document.getElementById("tabbar").innerHTML = navs.map(function (n) {
      return '<a href="#' + n[1] + '"' + (s.nav === n[0] ? ' aria-current="page"' : "") + ">" + navIcon(n[2]) + esc(n[3]) + "</a>";
    }).join("");
    document.getElementById("kopf-titel").textContent = s.titel;
    var zb = document.getElementById("zurueck");
    zb.hidden = !s.zurueck; zb.onclick = function () { gehe(s.zurueck); };
    var idx = FLOW.indexOf(r === "bank" || r === "entwicklung" || r === "markt" ? "auswertung" : r);
    var st = document.getElementById("stepper");
    if (idx >= 0) {
      st.hidden = false;
      st.innerHTML = '<div class="zeile"><span>Schritt ' + (idx + 1) + " von 6 · <b>" + FLOW_NAMEN[idx] + "</b></span><span>" + esc(Z.objekt.adresse || Z.objekt.ort || "") + "</span></div>" +
        '<ol aria-label="Fortschritt">' + FLOW.map(function (f, i) { return '<li class="' + (i < idx ? "fertig" : i === idx ? "aktuell" : "") + '"' + (i === idx ? ' aria-current="step"' : "") + '><span class="sr-only">' + FLOW_NAMEN[i] + "</span></li>"; }).join("") + "</ol>" +
        '<div class="namen" aria-hidden="true">' + FLOW_NAMEN.map(function (n, i) { return '<span class="' + (i === idx ? "aktuell" : "") + '">' + (i + 1) + " " + n + "</span>"; }).join("") + "</div>";
    } else st.hidden = true;
    document.getElementById("demo-banner").hidden = !(Z.einstellungen.demoModus && !IFP.KONFIG.makeWebhook);
    var main = document.getElementById("inhalt");
    var offen = main.dataset.route === r ? Array.prototype.map.call(main.querySelectorAll("details"), function (d) { return d.open; }) : null;
    main.innerHTML = inhalt; main.dataset.route = r;
    if (offen) main.querySelectorAll("details").forEach(function (d, i) { if (i < offen.length) d.open = offen[i]; });
    zuklappenErgaenzen(main);
    main.focus({ preventScroll: true });
  }

  /* ---------- Seiten ---------- */
  var V = {};

  /* 0.9.3 (Deep-Research Could 1, NN/g): eine Einführungskarte statt drei Wischkarten; Details stehen im Kontext (Einwilligung, Transparenz) */
  V.onboarding = function () {
    return '<div class="karte onboarding-karte"><div class="gross" aria-hidden="true">🏠</div><h2>Exposé rein – Bank-Sicht raus</h2>' +
      '<ul class="onboarding-liste">' +
      '<li><b>Was die App macht:</b> Die KI liest dein Exposé aus, du prüfst jeden Wert. Die App rechnet mit offenen Formeln wie Banken und erstellt eine Präsentation für deine Bank.</li>' +
      '<li><b>Was sie nicht ist:</b> keine Finanzberatung, keine Darlehensvermittlung. Die KI rechnet nie.</li>' +
      '<li><b>Deine Daten:</b> Nur der Exposé-Text geht – nach deiner Zustimmung – an die KI. Einkommen und Haushalt bleiben auf deinem Gerät.</li></ul>' +
      '<div class="btn-reihe" style="justify-content:center"><button class="btn primaer" data-aktion="ob-fertig">Los geht\'s</button></div>' +
      '<p class="klein zweit" style="margin-top:1rem"><a href="#transparenz">Wie die App funktioniert</a> · später jederzeit unter „Hilfe“ wieder aufrufbar.</p></div>';
  };

  V.start = function () {
    var hatEntwurf = Z.objekt.quelle;
    return (hatEntwurf ? '<div class="karte flach entwurf-karte"><p style="margin:0"><b>Angefangenes Objekt:</b> ' + esc(Z.objekt.adresse || Z.objekt.ort || "ohne Namen") + '</p>' +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="weiter-entwurf">Weitermachen</button><button class="btn" data-aktion="neu">Neu beginnen</button></div></div>' : "") +
      "<h2>Objekt prüfen</h2><p>Lohnt sich das Objekt? Erst prüfen, dann bankfertig präsentieren. Wie möchtest du starten?</p>" +
      '<div class="start-optionen">' +
      '<button class="start-option" data-aktion="start-beispiel"><span class="kopfzeile"><b>Mit Beispiel-Exposé testen</b><span class="badge demo">Demo</span></span><span class="klein">Fiktive Wohnung in Leipzig – ohne eigenen Upload. Empfohlen zum Kennenlernen.</span></button>' +
      '<button class="start-option empfohlen" data-aktion="start-eigenes"><span class="kopfzeile"><b>Eigenes Exposé (PDF oder Text)</b><span class="badge ki">KI</span></span><span class="klein">Die KI liest die Angaben aus, du prüfst sie.</span></button>' +
      '<button class="start-option" data-aktion="start-manuell"><b>Ohne KI – Werte selbst eingeben</b><span class="klein">Alle Funktionen außer dem Auslesen.</span></button></div>' +
      '<div class="karte flach" style="margin-top:1.5rem"><h3>Unabhängig vom Exposé</h3><p class="klein">Die vollständige Liste aller Unterlagen für Kauf und Finanzierung findest du jederzeit unter <a href="#unterlagen">Unterlagen</a>.</p>' +
      '<p class="klein zweit">Vermittelt nichts · verkauft nichts · KI rechnet nie · keine Finanzberatung. <a href="#transparenz">Wie die App funktioniert</a></p></div>';
  };

  V.einwilligung = function () {
    return '<div class="karte"><h2>Bevor die KI dein Exposé liest</h2>' +
      '<ul class="klein" style="margin:.25rem 0 .75rem"><li><b>Was geht raus?</b> Der Exposé-Text – und nur wenn du „KI-Einordnung“ oder „Vorschlag erzeugen“ tippst: Objekt-, Finanzierungs- und Marktdaten.</li><li><b>Was nie?</b> Einkommen, Haushalt, Alter, Profil, Fotos.</li><li><b>Wofür?</b> Die KI liest Kaufpreis, Miete usw. aus – du prüfst jeden Wert.</li><li><b>Wohin?</b> An den Automatisierungsdienst <b>Make</b> (EU) und von dort an den KI-Dienst <b>Google Gemini</b> (bezahlter Tarif, kein Training mit deinen Daten).</li><li><b>Pflicht?</b> Nein. Ohne Zustimmung tippst du die Werte selbst ein.</li></ul>' +
      '<div class="hinweis warnung"><b>Bitte vorher schwärzen:</b> Namen von Mietern oder Verkäufern, Telefonnummern, E-Mail-Adressen und Vertragsdaten. Das Beispiel-Exposé enthält nur erfundene Angaben.</div>' +
      '<details class="gruppe"><summary>Details: Speicherdauer, Datenverarbeitung, Volljährigkeit</summary><div class="posten"><p class="klein" style="margin-top:0">Zum Auslesen schickt die App <b>nur den Text des Exposés</b> an Make und von dort an Google Gemini. Einkommen, Haushalt und Profil werden nie gesendet.</p><ul class="klein" style="margin:.25rem 0 0"><li><b>Make</b> (Automatisierungs-Dienst, Rechenzentrum in der EU) nimmt den Text an und gibt ihn an die KI weiter. Make speichert das Ausführungsprotokoll mit dem Text <b>7 Tage</b>, danach wird es gelöscht.</li><li><b>Google Gemini</b> im <b>bezahlten Tarif</b>: Google nutzt deine Eingaben <b>nicht zum Training</b> und verarbeitet sie als Auftragsverarbeiter. Google speichert Anfragen und Antworten für <b>begrenzte Zeit</b> zur Missbrauchserkennung; eine genaue Frist nennt Google nicht. Die Verarbeitung kann außerhalb der EU stattfinden; dafür gelten EU-Standardvertragsklauseln.</li><li>Die App selbst speichert den Exposé-Text nicht. Nur kurze Belegstellen (max. ca. 120 Zeichen) werden mit dem Objekt gespeichert, wenn du es unter „Meine Objekte“ ablegst.</li><li>Die KI-Funktion ist nur für <b>Volljährige</b> (ab 18 Jahren) gedacht.</li></ul></div></details>' +
      '<div class="btn-reihe" style="margin-top:1rem"><button class="btn primaer" data-aktion="ki-ja">Zustimmen und auslesen</button><button class="btn" data-aktion="ki-nein">Nein danke – Werte selbst eintippen</button></div>' +
      '<p class="klein zweit">„Nein danke“: Du tippst Kaufpreis, Miete usw. selbst ein – alle anderen Funktionen bleiben gleich. Die Zustimmung kannst du jederzeit unter „Meine Daten“ widerrufen.</p>' +
      '<p class="klein" style="margin:1.25rem 0 0"><a href="#transparenz">Datenfluss im Detail ansehen</a></p></div>';
  };

  var importZustand = { phase: "auswahl", fehler: null, fortschritt: 0, seitenAnzahl: 0 };
  V.import = function () {
    var sz = IFP.sitzung, iz = importZustand;
    var schwaerzen = '<div class="hinweis warnung klein"><b>Datenschutz:</b> Entferne vor dem Auslesen Namen von Mietern oder Verkäufern, Telefonnummern, E-Mail-Adressen und Vertragsdaten. Den Text, der gesendet würde, kannst du unten bearbeiten.</div>';
    if (iz.phase === "lesen") return '<div class="karte"><h2>PDF wird auf deinem Gerät gelesen …</h2><p aria-live="polite">Seite ' + iz.fortschritt + " von " + (iz.seitenAnzahl || "?") + '</p><div class="fortschritt"><div style="width:' + (iz.seitenAnzahl ? iz.fortschritt / iz.seitenAnzahl * 100 : 10) + '%"></div></div><p class="klein zweit">Dabei wird nichts gesendet.</p></div>';
    if (iz.phase === "bereit" && sz.exposeSeiten) {
      var beispiel = IFP.istBeispielExpose(sz.exposeSeiten);
      return '<div class="karte"><div class="objekt-zeile"><h2 style="flex:1;margin:0">Text auf Datenschutz prüfen</h2>' + (beispiel ? '<span class="badge demo">Beispiel-Exposé erkannt</span>' : "") + "</div>" +
        '<p class="klein">' + esc(sz.exposeName || "Eingefügter Text") + " · " + sz.exposeSeiten.length + " Seite(n) · " + zahl(sz.exposeSeiten.join("").length, 0) + " Zeichen. Der Text bleibt nur in dieser Sitzung und wird nicht gespeichert.</p>" + schwaerzen +
        '<div class="feld"><label for="exp-bearbeiten">Text aus deinem Exposé (du kannst ihn bearbeiten)</label><textarea id="exp-bearbeiten" data-bereich="exptext" style="min-height:220px">' + esc(sz.exposeSeiten.map(function (t, i) { return "[Seite " + (i + 1) + "]\n" + t.trim(); }).join("\n\n")) + "</textarea></div>" +
        '<div class="btn-reihe"><button class="btn primaer" data-aktion="auslesen">Geprüft – senden</button><button class="btn" data-aktion="import-neu">Anderes Exposé importieren</button></div>' +
        (beispiel ? '<p class="klein zweit">Für das Beispiel-Exposé nutzt die App eine vorbereitete Demo-Antwort – ohne Senden, ohne Kosten. Jede Fundstelle wird trotzdem auf deinem Gerät gegen diesen Text geprüft.</p>' : '<p class="klein zweit">Text wird zur Verarbeitung an die KI gesendet.</p>') + '<div id="import-status" aria-live="polite"></div></div>';
    }
    var fehler = iz.fehler ? '<div class="hinweis fehler" role="alert"><b>Das hat nicht geklappt:</b> ' + esc(iz.fehler) + '<div class="btn-reihe"><button class="btn" data-aktion="import-neu">Nochmal versuchen</button>' + (/eingescannt/.test(iz.fehler) ? '<button class="btn" data-aktion="import-ansicht" data-wert="text">Text stattdessen einfügen</button>' : "") + '<button class="btn link" data-aktion="start-manuell">Selbst eingeben</button></div></div>' : "";
    /* 30.11.2026 (Rückmeldung Mike): keine Reiter mehr, die wie Knöpfe aussehen – ein Hauptknopf „PDF auswählen“, Text einfügen als Link */
    var pdfWahl = '<h2 style="margin-top:0">Exposé hinzufügen</h2>' +
      '<div class="datei-wahl"><input id="pdf-datei" class="sr-only" type="file" accept="application/pdf,.pdf" data-aktion="pdf-gewaehlt"><label for="pdf-datei" class="btn primaer">PDF auswählen</label>' +
      (IFP.sitzung.exposeName ? '<span class="klein zweit">' + esc(IFP.sitzung.exposeName) + "</span>" : "") + "</div>" +
      '<p class="klein zweit" style="margin:.5rem 0 0">Bis 10 MB. Das PDF wird auf deinem Gerät in Text umgewandelt. Erst wenn du „Geprüft – senden“ tippst, wird der Text gesendet.</p>' +
      '<p style="margin:1rem 0 0"><button class="btn link" data-aktion="import-ansicht" data-wert="text">Oder Text einfügen (z. B. aus einer E-Mail)</button></p>';
    var textWahl = '<h2 style="margin-top:0">Exposé-Text einfügen</h2><div class="feld"><label for="exp-text">Exposé-Text</label><textarea id="exp-text" placeholder="Text aus dem Exposé hier einfügen …"></textarea></div>' +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="text-uebernehmen">Text übernehmen</button><button class="btn link" data-aktion="import-ansicht" data-wert="pdf">Doch lieber ein PDF auswählen</button></div>';
    return fehler + '<div class="karte">' + (importAnsicht === "text" ? textWahl : pdfWahl) + "</div>" +
      '<div class="karte flach"><h3>Kein eigenes Exposé zur Hand?</h3><div class="btn-reihe" style="margin-top:.5rem"><a class="btn link" href="daten/Beispiel-Expose_Leipzig_FIKTIV.pdf" download>Beispiel-PDF herunterladen</a><button class="btn link" data-aktion="start-manuell">Selbst eingeben</button></div></div>';
  };

  function feldWertText(d, f) {
    if (f.unsicher && !f.geklaert && f.kandidaten) {
      // 0.9.8: Kandidaten in der Einheit des Feldes (vorher immer €) und ohne doppelte Werte
      var gesehen = {}, liste = [];
      f.kandidaten.forEach(function (k) { var t = kandidatText(d, k.wert); if (!gesehen[t]) { gesehen[t] = 1; liste.push(t); } });
      return liste.join(" oder ") + "?";
    }
    if (d.id === "ORT") return esc((Z.objekt.ort || "–") + (Z.objekt.bundesland ? " · " + Z.objekt.bundesland : ""));
    if (f.zustand === "leer") return f.herkunft === "ki" ? "nicht im Exposé gefunden – kein Schätzwert" : "noch leer";
    if (f.zustand === "null") return "0 (bestätigt)";
    if (d.text) return esc(f.wert);
    if (d.prozent) return proz(f.wert);
    if (d.ganz) return String(f.wert) + (f.zusatz ? " · " + esc(f.zusatz) : "");
    if (d.einheit === "m²") return flaeche(f.wert) + " m²";
    if (d.id === "ZI") return zahl(f.wert, 1);
    return euro(f.wert, d.einheit.indexOf("€") === 0 ? 2 : 2) + (d.einheit.indexOf("Monat") > 0 ? " / Monat" : "");
  }
  function kandidatText(d, w) { return IFP.istZahl(w) || d.text ? feldWertText(d, { wert: w, zustand: "wert" }) : "–"; }
  function feldBadges(d, f) {
    var b = [];
    if (f.herkunft === "ki" && !(f.unsicher && !f.geklaert) && f.zustand !== "leer") b.push('<span class="badge ki">KI</span>');
    if (f.unsicher && !f.geklaert) b.push('<span class="badge unsicher">unsicher</span>');
    if (f.zustand === "leer") b.push(d.rechnet ? '<span class="badge fehlt-wichtig">fehlt · wichtig für Bank</span>' : '<span class="badge fehlt">fehlt</span>');
    if (f.zustand === "annahme") b.push('<span class="badge annahme">Annahme</span>');
    if (f.herkunft === "bestaetigt" && f.zustand !== "leer") b.push('<span class="badge ok">' + (f.geklaert ? "von dir gewählt" : "von dir bestätigt") + (f.fundstelle && f.fundstelle.seite ? " · Exposé S. " + f.fundstelle.seite : "") + "</span>");
    if (f.herkunft === "korrigiert") b.push('<span class="badge korrigiert">manuell korrigiert</span>');
    if (f.herkunft === "manuell" && f.zustand !== "leer") b.push('<span class="badge korrigiert">selbst eingegeben</span>');
    if (f.abgeleitet) b.push('<span class="badge unsicher">abgeleitet</span>');
    if (f.fundstelleGeprueft === false) b.push('<span class="badge unsicher">Fundstelle nicht nachweisbar</span>');
    if (f.fundstelleGeprueft && f.fundstelle && f.fundstelle.verteilt) b.push('<span class="badge" title="Die Wörter der Fundstelle stehen im Exposé in dieser Reihenfolge, aber durch Tabellenspalten getrennt.">Fundstelle über Tabelle verteilt</span>');
    return b.join(" ");
  }
  /* Nach dem Klären eines Werts direkt zum nächsten offenen Punkt springen (Rückmeldung Mike, 25.11.2026):
     zuerst unsichere bzw. zu bestätigende Werte, danach fehlende Kernfelder; Reihenfolge wie in der Liste, ab dem aktuellen Feld. */
  function offenerPunkt(f, d) { return (f.unsicher && !f.geklaert) || (d.id === "ORT" && Z.objekt.bundeslandAbgeleitet); }
  function naechstesOffenesFeld(abId) {
    var o = Z.objekt, alle = IFP.FELDER.filter(function (d) { return d.kern; }).concat(IFP.FELDER.filter(function (d) { return !d.kern; }));
    var start = Math.max(0, alle.map(function (d) { return d.id; }).indexOf(abId));
    var reihe = alle.slice(start + 1).concat(alle.slice(0, start + 1));
    var u = reihe.filter(function (d) { return offenerPunkt(o.felder[d.id], d); })[0];
    if (u) return u;
    return reihe.filter(function (d) { return d.kern && d.id !== "ORT" && o.felder[d.id].zustand === "leer"; })[0] || null;
  }
  function weiterZumNaechsten(abId, meldung) {
    var n = naechstesOffenesFeld(abId);
    gewaehltesFeld = n ? n.id : abId;
    render();
    var offen = offeneUnsichere();
    toast(meldung + (n ? (offen ? " Weiter mit „" + n.label + "“." : " Noch leer: „" + n.label + "“.") : " Alle Werte geklärt."));
    var m = document.getElementById("detail");
    if (m) { if (window.innerWidth < 1100) m.scrollIntoView({ behavior: "smooth", block: "start" }); var z = m.querySelector("h3"); if (z) { z.setAttribute("tabindex", "-1"); z.focus({ preventScroll: true }); } }
  }

  /* D1: Grunderwerbsteuer-Satz des gewählten Bundeslands */
  function grestText(bl) { var s = null; IFP.GREST.laender.forEach(function (l) { if (l[0] === bl) s = l[1]; }); return s === null ? "" : "Grunderwerbsteuer " + bl + " " + proz(s, 1); }
  /* D2: Erklärung, warum ein fehlender Rechenwert wichtig ist */
  function fehltWichtigText(id) {
    return id === "HG_nu" ? "Ohne diesen Wert bleiben Cashflow, DSCR und Gesamt-Ampel grau. Steht meist in der Hausgeldabrechnung oder im Wirtschaftsplan."
      : "Ohne diesen Wert bleiben abhängige Ampeln grau. Du kannst trotzdem weitermachen.";
  }

  function offeneUnsichere() {
    var o = Z.objekt, n = 0;
    IFP.FELDER.forEach(function (d) { var f = o.felder[d.id]; if (f.unsicher && !f.geklaert) n++; });
    if (o.bundeslandAbgeleitet) n++;
    return n;
  }

  function feldDetail(id) {
    var d = IFP.FELDER.filter(function (x) { return x.id === id; })[0], f = Z.objekt.felder[id];
    if (!d) return '<div class="karte flach"><p>Wähle links ein Feld, um Fundstelle und Korrektur zu sehen.</p></div>';
    var h = '<div class="karte"><div class="objekt-zeile"><h3 style="margin:0;flex:1">' + (f.kandidaten ? "Fundstelle: " : "") + esc(d.label) + "</h3>" + feldBadges(d, f) + "</div>";
    if (d.id === "ORT") {
      var op = Z.objekt.ortPruefung;
      if (op) h += '<div class="hinweis ' + (Z.objekt.bundeslandAbgeleitet ? "warnung" : "ok") + ' klein" style="margin-top:.75rem">' +
        (Z.objekt.bundeslandAbgeleitet ? "<b>Bitte prüfen:</b> " + esc(op.grund) : "<b>Regelbasiert geprüft:</b> " + esc(op.grund) + " " + esc(grestText(Z.objekt.bundesland)) + ".") + "</div>";
      h += '<div class="feld" style="margin-top:.75rem"><label for="f-ort">Ort</label><input id="f-ort" type="text" value="' + esc(Z.objekt.ort) + '"></div>' +
        '<div class="feld"><label for="f-plz">PLZ</label><input id="f-plz" type="text" inputmode="numeric" maxlength="5" autocomplete="off" value="' + esc(Z.objekt.plz || "") + '"><div class="hilfe">Aus der PLZ ermittelt die App das Bundesland (feste Liste, keine KI).</div></div>' +
        '<div class="feld"><label for="f-bl">Bundesland (bestimmt die Grunderwerbsteuer)</label><select id="f-bl"><option value="">– bitte wählen –</option>' +
        IFP.GREST.laender.map(function (l) { return "<option" + (Z.objekt.bundesland === l[0] ? " selected" : "") + ">" + l[0] + "</option>"; }).join("") + "</select>" +
        (Z.objekt.bundeslandAbgeleitet ? '<div class="hilfe">Nicht eindeutig – bitte Bundesland wählen bzw. bestätigen.</div>' : "") + "</div>" +
        '<button class="btn primaer" data-aktion="ort-uebernehmen">Übernehmen</button></div>';
      return h;
    }
    if (f.kandidaten && f.unsicher && !f.geklaert) {
      h += '<p class="klein">' + esc(f.grund || "Mehrere Werte gefunden.") + "</p>";
      f.kandidaten.forEach(function (k) { h += '<div class="zitat"><div class="klein zweit">Seite ' + k.seite + " · " + esc(k.ort) + (k.geprueft ? ' · <span style="color:var(--gruen)">✓ im Exposé-Text gefunden</span>' : k.geprueft === false ? " · <b>nicht im Text gefunden</b>" : "") + "</div>„" + esc(k.zitat).replace(esc(zahl(k.wert, 0)), "<mark>" + esc(zahl(k.wert, 0)) + "</mark>") + "“</div>"; });
      if (f.pruefung) h += '<div class="hinweis klein"><b>Prüfung der App:</b> ' + esc(f.pruefung) + ". Bitte im Exposé prüfen oder beim Makler nachfragen.</div>";
      h += '<fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">Wert wählen</legend>' + f.kandidaten.map(function (k, i) {
        return '<label class="option"><input type="radio" name="kand" value="' + i + '">' + kandidatText(d, k.wert) + " (Seite " + k.seite + ")</label>"; }).join("") +
        "</fieldset>" +
        '<div class="feld"><label for="f-eigen">Oder eigenen Wert eingeben</label><div class="eingabe-einheit"><input id="f-eigen" type="text" inputmode="decimal" autocomplete="off" placeholder="z. B. ' + ({ WFL: "73", BJ: "1964", ZI: "2" }[d.id] || "135.000") + '">' + (d.einheit ? "<span>" + esc(d.einheit.replace(/\s*\/.*$/, "")) + "</span>" : "") + "</div></div>" +
        '<button class="btn primaer" data-aktion="kandidat-uebernehmen" data-feld="' + id + '">Wert übernehmen</button></div>';
      return h;
    }
    if (f.fundstelle) h += '<div class="zitat"><div class="klein zweit">Seite ' + f.fundstelle.seite + " · " + esc(f.fundstelle.ort) + (f.fundstelleGeprueft ? ' · <span style="color:var(--gruen)">✓ im Exposé-Text gefunden</span>' : f.fundstelleGeprueft === false ? ' · <b>nicht im Text gefunden – bitte prüfen</b>' : "") + "</div>„" + esc(f.fundstelle.zitat) + "“</div>";

    if (f.herkunft === "ki" || f.fundstelle) h += '<p class="klein" style="margin:.25rem 0 .5rem">' + fehlerLink("Prüfmaske, Feld „" + d.label + "“") + "</p>";
    if (f.zustand === "leer" && d.rechnet) h += '<div class="hinweis warnung klein"><b>Wichtig für die Bank:</b> ' + esc(fehltWichtigText(id)) + "</div>";
    if (f.hinweis) h += '<div class="hinweis warnung klein">' + esc(f.hinweis) + "</div>";
    var vorschlag = annahmeVorschlag(id);
    if (vorschlag !== null) h += '<button class="btn" data-aktion="annahme-vorschlag" data-feld="' + id + '" data-wert="' + vorschlag + '">' + euro(vorschlag) + ' als Annahme übernehmen</button>';
    if (id === "HG_nu" && (f.zustand === "leer" || f.zustand === "annahme")) h += verwalterBox();
    var anzeige = f.wert === null ? "" : (d.prozent ? zahl(f.wert * 100, 2) : String(f.wert).replace(".", ","));
    h += '<div class="feld" style="margin-top:.75rem"><label for="f-wert">' + esc(d.label) + (d.einheit ? " (" + esc(d.einheit) + ")" : "") + "</label>" +
      '<input id="f-wert" type="' + (d.text ? "text" : "text") + '" inputmode="' + (d.text ? "text" : "decimal") + '" value="' + esc(anzeige) + '"></div>' +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="feld-speichern" data-feld="' + id + '">Übernehmen</button>' +
      (d.text ? "" : '<button class="btn" data-aktion="feld-annahme" data-feld="' + id + '">Als Annahme eintragen</button>') +
      "</div>" +
      '<details class="weitere"><summary>Weitere Optionen</summary><div class="btn-reihe">' +
      (d.nullErlaubt || id === "HG_nu" ? '<button class="btn" data-aktion="feld-null" data-feld="' + id + '">0 bestätigen</button>' : "") +
      '<button class="btn link" data-aktion="feld-leeren" data-feld="' + id + '">Feld leeren</button></div></details>' +
      '<p class="klein zweit">„Annahme“ = bewusst geschätzt. Abhängige Ampeln bleiben dann grau, das Gesamturteil gilt „unter Vorbehalt“, bis der Wert belegt ist.</p></div>';
    return h;
  }

  /* Rechnerischer Vorschlag für fehlendes nicht umlagefähiges Hausgeld – nur als Annahme, nie stillschweigend */
  function annahmeVorschlag(id) {
    var f = Z.objekt.felder;
    if (id !== "HG_nu" || f.HG_nu.zustand !== "leer") return null;
    if (f.HG.zustand === "wert" && f.HG_um.zustand === "wert" && IFP.istZahl(f.HG.wert) && IFP.istZahl(f.HG_um.wert)) return Math.round((f.HG.wert - f.HG_um.wert) * 100) / 100;
    return null;
  }
  function exposeTextBox() {
    var sz = IFP.sitzung; if (!sz.exposeSeiten) return "";
    return '<details class="gruppe" style="margin-top:1rem"><summary>Exposé-Text ansehen (nur in dieser Sitzung)</summary><div class="posten"><pre class="rechenweg" style="max-height:320px;overflow:auto">' + esc(sz.exposeSeiten.map(function (t, i) { return "[Seite " + (i + 1) + "]\n" + t.trim(); }).join("\n\n")) + "</pre></div></details>";
  }
  V.pruefen = function () {
    var o = Z.objekt, kern = IFP.FELDER.filter(function (d) { return d.kern; }), weitere = IFP.FELDER.filter(function (d) { return !d.kern; });
    var unsicher = offeneUnsichere(), fehltListe = kern.filter(function (d) { return d.id !== "ORT" && o.felder[d.id].zustand === "leer"; });
    var fehlt = fehltListe.length, fehltWichtig = fehltListe.filter(function (d) { return d.rechnet; }).length;
    if (!gewaehltesFeld) { var u = kern.filter(function (d) { return o.felder[d.id].unsicher && !o.felder[d.id].geklaert; })[0]; gewaehltesFeld = u ? u.id : "KP"; }
    var liste = function (arr) { return arr.map(function (d) {
      var f = o.felder[d.id];
      var cls = (f.unsicher && !f.geklaert) || (d.id === "ORT" && o.bundeslandAbgeleitet) ? " unsicher" : (f.zustand === "leer" && d.id !== "ORT" ? (d.rechnet ? " fehlt wichtig" : " fehlt") : "");
      var zusatz = d.id === "ORT" && o.bundesland && !o.bundeslandAbgeleitet ? '<span class="erkl">' + esc(grestText(o.bundesland)) + (o.ortPruefung && o.ortPruefung.status === "eindeutig" && o.plz ? " · aus PLZ " + esc(o.plz) : "") + "</span>" :
        (cls === " fehlt wichtig" ? '<span class="erkl">' + esc(fehltWichtigText(d.id)) + "</span>" : "");
      return '<button class="pfeld' + cls + '" data-aktion="feld-waehlen" data-feld="' + d.id + '" aria-pressed="' + (gewaehltesFeld === d.id) + '"><span><span class="k">' + esc(d.label) + " " + feldBadges(d, f) + (d.id === "ORT" && o.bundeslandAbgeleitet ? '<span class="badge unsicher">bitte bestätigen</span>' : "") + '</span><span class="v">' + feldWertText(d, f) + "</span>" + zusatz + '</span><span class="pfeil" aria-hidden="true">›</span></button>';
    }).join(""); };
    var kopf = '<div class="objekt-zeile"><h2 style="flex:1;margin:0">Werte prüfen</h2>' + (o.quelle === "demo" ? '<span class="badge demo">Demo-Antwort, keine echte KI</span>' : o.quelle === "ki" ? '<span class="badge ki">Aus deinem Exposé ausgelesen (KI: Google Gemini) – bitte jeden Wert prüfen</span>' : "") + "</div>" +
      '<p class="klein">' + kern.length + " Kernfelder · <b>" + unsicher + " unsicher</b> · <b>" + fehlt + (fehlt === 1 ? " fehlt" : " fehlen") + "</b>" +
      (fehltWichtig ? (fehltWichtig === fehlt ? " (wichtig für Bank)" : " (davon " + fehltWichtig + " wichtig für Bank)") : "") +
      ' · <span class="badge ki">KI</span> = von der KI aus deinem Exposé übernommen, bitte prüfen · <a href="#transparenz">Wie genau ist die KI?</a></p>';
    var links = kopf + liste(kern) + '<details class="gruppe"><summary>Weitere Angaben (' + weitere.length + "): Warmmiete, Zimmer, Energieausweis …</summary><div class=\"posten\">" + liste(weitere) + "</div></details>" +
      "";
    var gesperrt = unsicher > 0;
    var aktion = '<div class="btn-reihe"><button class="btn primaer breit" data-aktion="bestaetigen"' + (gesperrt ? ' aria-disabled="true"' : "") + ">" +
      (gesperrt ? "Werte bestätigen – " + unsicher + (unsicher === 1 ? " unsicherer Wert offen" : " unsichere Werte offen") : (o.bestaetigt ? "Bestätigt – weiter zum Lücken-Check" : "Werte bestätigen")) + "</button></div>" +
      (gesperrt ? '<p class="klein zweit">Tippe auf den gelb markierten Wert und kläre ihn. Erst dann kann gerechnet werden.</p>' : "");
    var rueckNamen = { finanzierung: "Finanzierung", auswertung: "Auswertung", luecken: "Lücken-Check", praesentation: "Präsentation", unterlagen: "Unterlagen" };
    var rueck = rueckZiel && o.bestaetigt ? '<div class="hinweis ok"><b>Deine Bestätigung bleibt bestehen.</b> Leere Felder ergänzen hebt sie nicht auf – nur wenn du einen bestätigten Wert änderst, musst du neu bestätigen. <button class="btn primaer" data-aktion="gehe" data-ziel="' + rueckZiel + '">Zurück zur ' + esc(rueckNamen[rueckZiel] || "vorherigen Seite") + "</button></div>" :
      (rueckZiel && !o.bestaetigt ? '<div class="hinweis warnung">Du hast einen bereits bestätigten Wert geändert. Bitte bestätige die Werte unten neu, dann geht es weiter.</div>' : "");
    if (rueckZiel && o.bestaetigt) aktion = '<div class="btn-reihe"><button class="btn primaer breit" data-aktion="gehe" data-ziel="' + rueckZiel + '">Zurück zur ' + esc(rueckNamen[rueckZiel] || "vorherigen Seite") + "</button></div>" + aktion.replace('class="btn primaer breit" data-aktion="bestaetigen"', 'class="btn breit" data-aktion="bestaetigen"');
    return rueck + '<div class="mit-panel drei"><section>' + links + '</section><aside class="panel immer" id="detail" aria-label="Fundstelle und Korrektur">' + feldDetail(gewaehltesFeld) + exposeTextBox() + '</aside><div class="aktionen">' + aktion + "</div></div>";
  };

  function offeneLuecken() {
    var o = Z.objekt, s = o.unterlagen;
    var angaben = IFP.FELDER.filter(function (d) { return d.kern && d.id !== "ORT" && (o.felder[d.id].zustand === "leer" || o.felder[d.id].zustand === "annahme"); });
    var fehlt = [], erwaehnt = [], optional = [];
    IFP.UNTERLAGEN.forEach(function (g) { if (!g.ki) return; g.posten.forEach(function (p) {
      var st = s[p.id] || "fehlt"; if (st === "fehlt") (p.optional ? optional : fehlt).push(p); else if (st === "erwaehnt") erwaehnt.push(p); }); });
    return { angaben: angaben, fehlt: fehlt, erwaehnt: erwaehnt, optional: optional };
  }
  /* Liste für Makler/Verwaltung: Anrede, nach Empfänger gruppiert, als Fragen (Nutzertest W9T4, Punkt 8b) */
  var FELD_FRAGEN = {
    KP: "Wie hoch ist der Kaufpreis genau?", WFL: "Wie groß ist die Wohnfläche laut Wohnflächenberechnung?", KM: "Wie hoch ist die aktuelle Kaltmiete pro Monat?",
    HG: "Wie hoch ist das Hausgeld pro Monat?", HG_nu: "Wie viel vom Hausgeld ist nicht auf den Mieter umlegbar (nicht umlagefähig)?", MAK: "Wie hoch ist die Maklerprovision für den Käufer?"
  };
  function empfaenger(p) {
    var w = p.wer.split(" / ")[0];
    if (/Verwaltung/.test(w)) return "verwaltung";
    if (/Grundbuchamt|Notar|amt/i.test(w)) return "amt";
    return "makler";
  }
  function lueckenText() {
    var o = Z.objekt, l = offeneLuecken(), obj = o.adresse || o.ort || "das Objekt";
    var frage = function (p, erwaehnt) { return p.frage || (p.name + (erwaehnt ? " (im Exposé erwähnt, aber nicht beigefügt)" : "") + " – könnten Sie mir das bitte zusenden?"); };
    var gruppen = { makler: [], verwaltung: [], amt: [] };
    l.angaben.forEach(function (d) { gruppen.makler.push(FELD_FRAGEN[d.id] || ("Können Sie mir die Angabe „" + d.label + "“ nennen?")); });
    l.erwaehnt.forEach(function (p) { gruppen[empfaenger(p)].push(frage(p, true)); });
    l.fehlt.forEach(function (p) { gruppen[empfaenger(p)].push(frage(p, false)); });
    var titel = { makler: "An den Makler bzw. Verkäufer", verwaltung: "Von der Hausverwaltung (gern auch über den Makler)", amt: "Vom Notar bzw. Grundbuchamt (oft über den Makler erhältlich)" };
    var t = "Guten Tag,\n\nich interessiere mich für die Wohnung " + obj + ". Für meine Prüfung und das Gespräch mit meiner Bank habe ich noch folgende Fragen und benötige diese Unterlagen:\n";
    ["makler", "verwaltung", "amt"].forEach(function (k) { if (gruppen[k].length) t += "\n" + titel[k] + ":\n" + gruppen[k].map(function (q, i) { return (i + 1) + ". " + q; }).join("\n") + "\n"; });
    if (l.optional.length) t += "\nFalls zutreffend:\n" + l.optional.map(function (p) { return "- " + (p.frage || p.name); }).join("\n") + "\n";
    return t + "\nVielen Dank im Voraus und freundliche Grüße\n";
  }

  V.luecken = function () {
    var o = Z.objekt, l = offeneLuecken(), n = { enthalten: 0, liegtvor: 0 };
    IFP.UNTERLAGEN.forEach(function (g) { if (!g.ki) return; g.posten.forEach(function (p) { var st = o.unterlagen[p.id] || "fehlt"; if (n[st] !== undefined) n[st]++; }); });
    var w = (o.warnungen || []).map(function (x) {
      var f = x.feld && o.felder[x.feld], d = x.feld && IFP.FELDER.filter(function (q) { return q.id === x.feld; })[0];
      var geklaert = f && f.zustand === "wert" && (!f.kandidaten || f.geklaert);
      return '<div class="hinweis warnung"><b>Achtung – ' + esc(x.titel) + '</b> ' + (o.quelle === "demo" ? '<span class="badge demo">Demo-Hinweis</span>' : '<span class="badge ki">KI-Hinweis</span>') + '<div class="zitat">„' + esc(x.zitat) + "“</div><span class=\"klein\">" + esc(x.erklaerung) + (o.quelle === "demo" ? "" : " <i>(Erklärung: KI-Textvorschlag, Google Gemini)</i>") + "</span>" +
        (geklaert ? '<p class="klein" style="margin:.5rem 0 0"><b>Von dir geklärt:</b> ' + esc(d.label) + " = " + (d.id === "KP" ? euro(f.wert, 0) : feldWertText(d, f)) + ". Lass dir den Wert vor dem Bankgespräch schriftlich bestätigen.</p>" : "") + "</div>";
    }).join("");
    var kopf = '<div class="karte"><h3>Kurz zusammengefasst</h3><p class="klein" style="margin:0">' +
      "<b>" + l.angaben.length + "</b> fehlende Angabe" + (l.angaben.length === 1 ? "" : "n") + " · <b>" + (o.warnungen || []).length + "</b> Hinweis" + ((o.warnungen || []).length === 1 ? "" : "e") + " zum Klären (siehe „Achtung“) · <b>" + (l.fehlt.length + l.erwaehnt.length) + "</b> Unterlagen anfordern (davon " + l.erwaehnt.length + " im Exposé erwähnt) · " +
      l.optional.length + " nur falls zutreffend · " + n.enthalten + " im Exposé gefunden (automatisch abgehakt, bitte prüfen) · " + n.liegtvor + " von dir abgehakt</p>" +
      '<details class="gruppe" style="margin-top:.75rem"><summary>Anfrage zum Kopieren (an Makler, Verwaltung, Notar)</summary><div class="posten">' +
      '<label for="luecken-text" class="klein zweit">Ohne KI erstellt, du kannst den Text vor dem Kopieren ändern.</label><textarea id="luecken-text" rows="10" style="width:100%;font:inherit">' + esc(lueckenText()) + "</textarea>" +
      '<div class="btn-reihe"><button class="btn" data-aktion="luecken-kopieren">Text kopieren</button></div></div></details></div>';
    var angabenHTML = l.angaben.length ? '<div class="karte"><h3>Fehlende oder nur angenommene Angaben</h3><ul>' + l.angaben.map(function (d) {
        var f = o.felder[d.id]; return "<li><b>" + esc(d.label) + "</b> – " + (f.zustand === "annahme" ? "als Annahme eingetragen (" + feldWertText(d, f) + ")" : "fehlt") +
          ' <button class="btn link" data-aktion="feld-oeffnen" data-feld="' + d.id + '">' + (f.zustand === "annahme" ? "ändern" : "eintragen") + "</button></li>"; }).join("") +
        '</ul><p class="klein">Die App setzt dafür keinen Standardwert ein. Betroffene Ampeln bleiben grau, bis die Angabe belegt ist.</p></div>' : "";
    return "<h2>Lücken und Klärungsbedarf</h2>" + '<p class="klein">Hier siehst du, was für Kauf und Bankgespräch noch fehlt. Diese Unterlagen verlangt die Bank – du musst jetzt nichts hochladen: Hak ab, was du schon hast. Für den Rest gibt es unten eine fertige Anfrage zum Kopieren.</p>' + w + kopf + angabenHTML + unterlagenListe(true) +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="gehe" data-ziel="finanzierung">Weiter zur Finanzierung</button></div>';
  };

  /* 0.9.5 (Fehler Nutzertest 01.12.): Was die KI im Exposé gefunden hat („enthalten“), ist automatisch abgehakt und zählt als vorhanden.
     Der Nutzer prüft und kann den Haken entfernen – dann gilt die Unterlage als „fehlt“ und landet in der Anfrage (human-in-the-loop). */
  var VORHANDEN = { enthalten: 1, liegtvor: 1 };
  function unterlagenListe(mitStatus) {
    var s = Z.objekt.unterlagen, fs = Z.objekt.fundstellenUnterlagen || {};
    var txt = { enthalten: "im Exposé gefunden – bitte prüfen", erwaehnt: "im Exposé erwähnt – Dokument selbst fehlt", fehlt: "fehlt", liegtvor: "liegt vor (von dir bestätigt)" };
    return IFP.UNTERLAGEN.map(function (g, gi) {
      var nG = g.posten.filter(function (p) { return !p.optional; }).length, dG = g.posten.filter(function (p) { return !p.optional && VORHANDEN[s[p.id]]; }).length;
      return '<details class="gruppe"' + (gi < 2 || !mitStatus ? " open" : "") + "><summary>" + g.gruppe + " · " + esc(g.titel) + ' <span class="klein zweit">(' + dG + "/" + nG + " liegen vor)</span>" + (g.ki ? "" : ' <span class="badge korrigiert">geht nicht an die KI</span>') + '</summary><div class="posten">' + (g.hinweis ? '<p class="hinweis klein" style="margin-top:0">' + esc(g.hinweis) + "</p>" : "") +
        g.posten.map(function (p) {
          var st = s[p.id] || "fehlt";
          return '<div class="posten-zeile"><label class="checkzeile"><input type="checkbox" data-aktion="unterlage" data-id="' + p.id + '"' + (VORHANDEN[st] ? " checked" : "") + '><span><b>' + esc(p.name) + "</b>" +
            (p.optional && st === "fehlt" ? ' <span class="status">falls zutreffend</span>' : "") + (mitStatus && g.ki && !(p.optional && st === "fehlt") ? ' <span class="status ' + st + '">' + txt[st] + "</span>" : (VORHANDEN[st] ? ' <span class="status ' + st + '">' + txt[st] + "</span>" : "")) +
            '<br><span class="klein zweit">Wofür: ' + esc(p.wofuer) + " · Wer liefert: " + esc(p.wer) + "</span>" + (p.konkret ? '<br><span class="klein">Konkret: ' + esc(p.konkret) + "</span>" : "") +
            (fs[p.id] && mitStatus ? '<span class="zitat klein" style="display:block">„' + esc(fs[p.id]) + "“</span>" : "") + "</span></label></div>";
        }).join("") + "</div></details>";
    }).join("");
  }
  V.unterlagen = function () {
    var st = Z.objekt.unterlagen || {}, ges = 0, da = 0;
    IFP.UNTERLAGEN.forEach(function (g) { g.posten.forEach(function (p) { if (p.optional) return; ges++; if (VORHANDEN[st[p.id]]) da++; }); });
    var pz = ges ? Math.round(da / ges * 100) : 0;
    return "<h2>Alle Unterlagen für Kauf und Finanzierung</h2><p>Diese Unterlagen verlangt die Bank für Kauf und Finanzierung. Du musst nichts hochladen – hak einfach ab, was du schon hast. Diese Übersicht gilt für jedes Objekt – auch ohne Exposé. Erhaltene Unterlagen kannst du abhaken; der Stand wird mit dem Objekt gespeichert.</p>" +
      '<div class="karte flach"><div class="objekt-zeile"><b style="flex:1">' + da + " von " + ges + ' Unterlagen liegen vor</b><span class="klein zweit">ohne „falls zutreffend“</span></div>' +
      '<div class="fortschritt" role="progressbar" aria-valuemin="0" aria-valuemax="' + ges + '" aria-valuenow="' + da + '" aria-label="Unterlagen vorhanden"><span style="width:' + pz + '%"></span></div>' +
      '<p class="klein zweit" style="margin:.5rem 0 0">Gruppe E (persönliche Unterlagen) brauchst du nur für die Bank – sie gehen nie an die KI.</p></div>' + unterlagenListe(false);
  };

  function eingabeFeld(id, label, wert, einheit, hilfe, fehler, bereich) {
    var anzeige = wert === null || wert === undefined ? "" : (einheit === "%" ? zahl(wert * 100, 2).replace(/\./g, "") : String(wert).replace(".", ","));
    return '<div class="feld"><label for="in-' + id + '">' + label + '</label><div class="eingabe-einheit"><input id="in-' + id + '" type="text" inputmode="decimal" data-bereich="' + (bereich || "fin") + '" data-feld="' + id + '" data-einheit="' + einheit + '" value="' + esc(anzeige) + '"' + (fehler ? ' aria-invalid="true" aria-describedby="err-' + id + '"' : "") + "><span>" + einheit + "</span></div>" +
      (fehler ? '<div class="fehler" id="err-' + id + '">' + esc(fehler) + "</div>" : "") + (hilfe ? '<div class="hilfe">' + hilfe + "</div>" : "") + "</div>";
  }

  function heroHTML(erg) {
    var w = erg.werte;
    if (!IFP.istZahl(w.R)) return '<div class="hero"><p class="satz">Noch kein Ergebnis: Es fehlen bestätigte Angaben zu Kaufpreis, Bundesland, Maklerprovision oder Finanzierung (Eigenkapital, Zins, Tilgung, Zinsbindung).</p></div>';
    var kmH = IFP.eingaben().e.KM, vorH = IFP.istZahl(kmH) ? "Bei <b>" + euro(kmH) + "</b> Kaltmiete" : "Nach Miete und Kosten"; // Nutzertest A2: Miete im Kopf sichtbar (N04)
    var satz = "Für <b>" + euro(w.D, 0) + "</b> Darlehen (Gesamtkosten inkl. Kaufnebenkosten minus Eigenkapital) zahlst du <b>" + euro(w.R) + "</b> im Monat. " +
      (IFP.istZahl(w.CF) ? (w.CF >= 0 ? vorH + " bleiben dir <b>" + euro(w.CF) + "</b> im Monat übrig (Cashflow)." : vorH + " legst du <b>" + euro(-w.CF) + "</b> im Monat drauf (Cashflow).") : "Für den Cashflow fehlen noch Angaben.");
    return '<div class="hero" aria-live="polite"><p class="satz">' + satz + '</p><div class="grosse-zahlen">' +
      "<div>Darlehen<b>" + euro(w.D, 0) + "</b></div><div>Monatsrate<b>" + euro(w.R) + "</b></div>" +
      "<div>Cashflow / Monat<b>" + euro(w.CF) + "</b></div><div>Zinsen in der Zinsbindung<b>" + euro(w.Z_ZB, 0) + "</b></div>" +
      "<div>Restschuld nach " + zahl(Z.objekt.finanzierung.ZB, 0) + " J. Zinsbindung<b>" + euro(w.RS_ZB, 0) + "</b></div><div>Laufzeit (gleicher Zins)<b>" + (w.volltilgung ? zahl(w.laufzeitJahre, 1) + " Jahre" : "keine Volltilgung") + "</b></div></div>" + '<p class="klein zweit" style="margin:.5rem 0 0">Cashflow = Kaltmiete − nicht umlagefähiges Hausgeld − Mietausfall − Kreditrate, vor Steuern.</p></div>';
  }

  /* Rechenweg als Tabelle: Zeilen [Zeichen, Text, Betrag, fett?] – Beträge rechtsbündig, auch auf dem Handy lesbar */
  /* Ohne KI weiter, Exposé-Text bleibt zum Nachschlagen (0.9.6: Link auf der Text-Seite entfernt, Weg bleibt im KI-Fehlerdialog) */
  function manuellMitText() { var seitenBehalten = IFP.sitzung.exposeSeiten; IFP.neuesObjekt(); var om = Z.objekt; om.quelle = "manuell"; IFP.FELDER.forEach(function (d) { om.felder[d.id].herkunft = "manuell"; }); IFP.sitzung.exposeSeiten = seitenBehalten; gewaehltesFeld = "KP"; speichern(); gehe("pruefen"); }
  function rechenTabelle(zeilen, titel) {
    return '<table class="rw-tab"><caption class="sr-only">' + esc(titel) + "</caption><tbody>" + zeilen.map(function (z) {
      if (z === "-") return '<tr class="trenn"><td colspan="3"></td></tr>';
      return "<tr" + (z[3] ? ' class="summe"' : "") + '><td class="op" aria-hidden="true">' + esc(z[0]) + "</td><th scope=\"row\">" + z[1] + "</th><td>" + esc(z[2]) + "</td></tr>";
    }).join("") + "</tbody></table>";
  }
  /* Fehlenden Wert direkt in der Finanzierung eintragen – ohne Umweg über die Prüfmaske (Nutzertest W9T4, Punkt 4) */
  function fehltEingabe(x, fehlt) {
    var fid = IFP.istZahl(x.e.KM) ? "HG_nu" : "KM", lbl = fid === "KM" ? "Kaltmiete pro Monat" : "Nicht umlagefähiges Hausgeld pro Monat";
    var tipp = fid === "HG_nu" ? "Steht oft in der Hausgeldabrechnung oder im Wirtschaftsplan. Fehlt der Beleg, kannst du einen Wert als Annahme übernehmen." : "Steht im Exposé oder im Mietvertrag.";
    return '<div class="hinweis warnung"><p style="margin:0 0 .5rem">Für den Cashflow fehlt noch: <b>' + esc(fehlt.join(", ")) + "</b>. Du kannst den Wert direkt hier eintragen.</p>" +
      '<div class="feld"><label for="fin-fehlt">' + lbl + '</label><div class="eingabe-einheit"><input id="fin-fehlt" type="text" inputmode="decimal" autocomplete="off"><span>€</span></div><div class="hilfe">' + tipp + "</div></div>" +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="fin-fehlt" data-feld="' + fid + '" data-art="wert">Übernehmen (belegt)</button><button class="btn" data-aktion="fin-fehlt" data-feld="' + fid + '" data-art="annahme">Als Annahme übernehmen</button>' +
      '<button class="btn link" data-aktion="feld-oeffnen" data-feld="' + fid + '">In der Prüfmaske ansehen</button></div></div>';
  }
  function fehltText(x) {
    var f = [];
    if (!IFP.istZahl(x.e.KM)) f.push("Kaltmiete");
    if (!IFP.istZahl(x.e.HG_nu)) f.push("nicht umlagefähiges Hausgeld");
    return f;
  }

  V.finanzierung = function () {
    var fin = Z.objekt.finanzierung, x = IFP.eingaben(), erg = IFP.ergebnis(), w = erg.werte, p = IFP.plausibel(x.e);
    var a = IFP.annahmenFlach(Z.einstellungen.annahmen);
    if (IFP.istZahl(fin.EK) && IFP.istZahl(w.GI) && fin.EK > w.GI) p.EK = "Eigenkapital ist höher als die Gesamtinvestition – bitte prüfen.";
    var hgAnnahme = Z.objekt.felder.HG_nu && Z.objekt.felder.HG_nu.zustand === "annahme";
    var ekHilfe = "Bankpraxis: mindestens die Nebenkosten aus Eigenkapital.";
    if (IFP.istZahl(w.KNK)) ekHilfe = "Nebenkosten bei diesem Objekt: <b>" + euro(w.KNK, 0) + "</b>. " + (IFP.istZahl(fin.EK) ? (fin.EK >= w.KNK ? "Dein Eigenkapital deckt sie, " + euro(fin.EK - w.KNK, 0) + " fließen zusätzlich in den Kaufpreis." : "Dein Eigenkapital deckt sie <b>nicht</b>, es fehlen " + euro(w.KNK - fin.EK, 0) + ". Viele Banken finanzieren Nebenkosten ungern mit.") : "Bankpraxis: mindestens diese Summe aus Eigenkapital.");
    var kap = IFP.istZahl(w.KNK) ? rechenTabelle([
      ["", "Grunderwerbsteuer " + proz(x.e.GrESt, 1), euro(w.KNK_teile.grest)], ["+", "Notar & Grundbuch " + proz(a.NOT, 1) + ' <span class="badge annahme">Annahme</span>', euro(w.KNK_teile.notar)],
      ["+", "Makler " + proz(x.e.MAK), euro(w.KNK_teile.makler)], ["=", "Kaufnebenkosten", euro(w.KNK), true], "-",
      ["", "Kaufpreis", euro(x.e.KP)], ["+", "Kaufnebenkosten", euro(w.KNK)],
      ["+", "Renovierung", IFP.istZahl(fin.REN) ? euro(w.REN) : "keine angegeben"], ["=", "Gesamtinvestition", euro(w.GI), true]].concat(
      IFP.istZahl(fin.EK) ? [["−", "Eigenkapital", euro(fin.EK)], ["=", "Darlehen", euro(w.D), true]] : []), "Rechenweg Kapitalbedarf")
      : '<p class="klein">Kaufpreis, Bundesland und Maklerprovision müssen bestätigt sein.</p>';
    var hgLabel = "nicht umlagef. Hausgeld" + (hgAnnahme ? ' <span class="badge annahme">Annahme</span>' : "");
    var mon = IFP.istZahl(w.R) ? rechenTabelle([
      ["", "Kreditrate (Zins + Tilgung)", euro(w.R)], ["+", hgLabel, euro(x.e.HG_nu)], ["=", "Deine Belastung pro Monat", euro(w.GB), true], "-",
      ["", "Kaltmiete", euro(x.e.KM)], ["−", hgLabel, euro(x.e.HG_nu)], ["−", "Mietausfall " + proz(a.MAW, 0) + ' <span class="badge annahme">Annahme</span>', euro(IFP.istZahl(x.e.KM) ? x.e.KM * a.MAW : null)],
      ["−", "Kreditrate", euro(w.R)], ["=", "Cashflow vor Steuern", euro(w.CF), true]], "Rechenweg Monatsbelastung") : "";
    var anschluss = IFP.istZahl(w.RS_ZB) && w.RS_ZB > 0 && IFP.istZahl(w.R_neu) ? '<h3 style="margin-top:1rem">Nach der Zinsbindung (' + zahl(fin.ZB, 0) + " Jahre)</h3>" + rechenTabelle([
      ["", "Restschuld", euro(w.RS_ZB, 0)], ["", "Anschlusszins" + ' <span class="badge annahme">Stresstest +' + zahl(a.ZUSCHLAG_ANSCHLUSS * 100, 1) + " %</span>", proz(w.i_neu, 2)],
      ["=", "Neue Rate (gleiche Tilgung)", euro(w.R_neu), true]], "Anschlussfinanzierung") +
      '<p class="klein zweit">Banken fragen oft, ob du auch einen höheren Zins nach der Zinsbindung tragen kannst. Den Aufschlag stellst du unter Bank-Annahmen ein.</p>' : "";
    var form = '<div class="karte"><h3>Deine Finanzierung</h3><p class="klein zweit" style="margin-top:0">Vorgefüllte Werte sind nur Startwerte zum Ausprobieren – trag deine eigenen ein. Alles rechnet sofort neu.</p><div class="raster-2">' +
      eingabeFeld("EK", "Eigenkapital", fin.EK, "€", ekHilfe, p.EK) +
      eingabeFeld("i", "Sollzins pro Jahr", fin.i, "%", "Aktuellen Zins bei deiner Bank oder einem Vergleichsportal erfragen.", p.i) +
      '<div class="feld" style="grid-column:1/-1"><span id="tm-label" class="feld-label">Was gibst du vor?</span><div class="tm-wahl" role="radiogroup" aria-labelledby="tm-label">' +
        [["tilgung", "Tilgung in %"], ["laufzeit", "Laufzeit in Jahren"]].map(function (m) { return '<label class="option"><input type="radio" name="tm" data-aktion="tilgmodus" value="' + m[0] + '"' + ((fin.TM || "tilgung") === m[0] ? " checked" : "") + ">" + m[1] + "</label>"; }).join("") + "</div></div>" +
      (fin.TM === "laufzeit" ?
      eingabeFeld("LZ", "Gewünschte Laufzeit", fin.LZ, "Jahre", w.LZ_ueberschrieben ? "Solange unten eine Monatsrate laut Bank steht, gilt diese statt der Laufzeit." : IFP.istZahl(w.t_ausLaufzeit) ? "Nötige Tilgung: <b>" + zahl(w.t_ausLaufzeit * 100, 2) + " %</b>" + (w.t_ausLaufzeit > 0.10 ? " (sehr hoch)" : "") + ". Gilt nur, wenn der Zins nach der Zinsbindung gleich bleibt. Für eine feste Rate über die ganze Laufzeit frag deine Bank nach einem Volltilgerdarlehen (Zinsbindung = Laufzeit)." : "Zum Beispiel 20 – die App rechnet die nötige Tilgung und die Rate aus.", p.LZ) :
      eingabeFeld("t", "Anfängliche Tilgung pro Jahr", fin.t, "%", IFP.istZahl(w.t_ausRate) ? "Wird gerade aus der Monatsrate laut Bank berechnet (siehe unten)." : "Üblich sind 2 bis 3 %. Höhere Tilgung = schneller schuldenfrei, aber höhere Rate.", p.t)) +
      eingabeFeld("RB", "Monatsrate laut Bank (optional)", fin.RB, "€", IFP.istZahl(w.t_ausRate) ? "Tilgung daraus genau berechnet: <b>" + zahl(w.t_ausRate * 100, 4) + " %</b>. Solange hier eine Rate steht, gilt sie statt " + (fin.TM === "laufzeit" ? "der Laufzeit oben." : "der Tilgung oben.") : "Nur Zins + Tilgung, ohne Gebühren. Banken runden die Tilgung im Angebot – mit der Rate rechnet die App genauer.", w.RB_zuNiedrig ? "Die Rate deckt nicht einmal die Zinsen – bitte prüfen." : (IFP.istZahl(fin.RB) && fin.RB < 0 ? "Darf nicht negativ sein." : null)) +
      eingabeFeld("ZB", "Zinsbindung", fin.ZB, "Jahre", "So lange bleibt der Zins fest.", p.ZB) +
      eingabeFeld("REN", "Renovierungskosten (optional)", fin.REN, "€", "Leer = keine Renovierung eingeplant.", p.REN) + "</div>" +
      '<details class="gruppe"><summary>Erweitert: Alter und Rente (freiwillig)</summary><div class="posten"><div class="raster-2">' +
      eingabeFeld("ALT", "Dein Alter heute", Z.lokal.alter.ALT, "Jahre", "Bleibt nur auf diesem Gerät.", null, "alter") +
      eingabeFeld("RENT", "Geplanter Rentenbeginn mit", Z.lokal.alter.RENT, "Jahren", "Für die Restschuld bei Rentenbeginn.", null, "alter") + "</div></div></details></div>";
    var fehlt = fehltText(x);
    var cfHinweis = IFP.istZahl(w.R) && !IFP.istZahl(w.CF) && fehlt.length ? fehltEingabe(x, fehlt) :
      (hgAnnahme && IFP.istZahl(w.CF) ? '<p class="klein zweit">Der Cashflow enthält eine Annahme (nicht umlagefähiges Hausgeld). Die Ampeln dazu bleiben grau, bis der Wert belegt ist.</p>' : "");
    var ergebnisKarte = heroHTML(erg) + cfHinweis + '<div class="karte flach"><h3>Rechenweg Kapitalbedarf</h3>' + kap +
      (mon ? '<h3 style="margin-top:1rem">Rechenweg Monatsbelastung</h3>' + mon : "") + anschluss + "</div>";
    return nichtBestaetigt() + eigeneHinweis() + '<div class="mit-panel drei"><section>' + form + '</section><aside class="panel immer">' + ergebnisKarte + '</aside><div class="aktionen">' +
      '<div class="btn-reihe"><button class="btn primaer" data-aktion="gehe" data-ziel="auswertung">Zur Auswertung</button><a class="btn" href="#haushalt">Haushalt ergänzen (freiwillig)</a></div>' + "</div></div>";
  };

  function nichtBestaetigt() {
    return Z.objekt.bestaetigt ? "" : '<div class="hinweis warnung"><b>Werte noch nicht bestätigt.</b> Gerechnet wird nur mit bestätigten Angaben – unsichere Werte bleiben außen vor. <a href="#pruefen">Zur Prüfmaske</a></div>';
  }

  /* Kennzahlen-Definitionen für Kacheln und "So rechnen Banken" */
  function kennzahlen(erg) {
    var w = erg.werte, x = IFP.eingaben().e, a = IFP.annahmenFlach(Z.einstellungen.annahmen), amp = {};
    erg.ampeln.forEach(function (q) { amp[q.id] = q; });
    return [
      { id: "CF", titel: "Cashflow vor Steuern", wert: euro(w.CF), unter: "pro Monat", begriff: "Cashflow",
        formel: "Cashflow = Kaltmiete − nicht umlagef. Hausgeld − Mietausfall − Rate", zahlen: "= " + euro(x.KM) + " − " + euro(x.HG_nu) + " − " + euro(IFP.istZahl(x.KM) ? x.KM * a.MAW : null) + " − " + euro(w.R) + "\n= " + euro(w.CF) },
      { id: "DSCR", titel: "DSCR", wert: zahl(w.DSCR), unter: "Schuldendienstdeckung", begriff: "DSCR",
        formel: "DSCR = (Jahreskaltmiete − nicht umlagef. Hausgeld × 12) ÷ (Rate × 12)", zahlen: "= (" + euro(w.JKM) + " − " + euro(IFP.istZahl(x.HG_nu) ? x.HG_nu * 12 : null) + ") ÷ " + euro(IFP.istZahl(w.R) ? w.R * 12 : null) + "\n= " + zahl(w.DSCR) },
      { id: "LTV_BANK", titel: "Beleihungsauslauf (Bank-LTV)", pruefName: "Beleihungsauslauf", wert: proz(w.LTV_Bank), unter: "Darlehen ÷ Beleihungswert", begriff: "Beleihungsauslauf",
        formel: "Beleihungswert = Kaufpreis × (1 − Sicherheitsabschlag)\nBeleihungsauslauf = Darlehen ÷ Beleihungswert", zahlen: "Beleihungswert = " + euro(x.KP) + " × (1 − " + proz(a.SA, 0) + ") = " + euro(w.BLW) + "\nBeleihungsauslauf = " + euro(w.D) + " ÷ " + euro(w.BLW) + " = " + proz(w.LTV_Bank) + "\nZum Vergleich – Markt-LTV (Darlehen ÷ Kaufpreis): " + proz(w.LTV_Markt) },
      { id: "MIETE_REF", titel: "Miete/m²", pruefName: "Nötige Miete/m²", ampelVor: "Nötige Miete", wert: euro(w.KM_m2), wertHtml: '<small>Ist</small> ' + euro(w.KM_m2),
        unter: "nötig " + euro(w.KM_noetig_m2) + " (Ziel " + proz(a.ZR, 0) + ")" + (IFP.istZahl(x.RM_m2) ? " · Mietspiegel " + euro(x.RM_m2) : ""), begriff: "Nötige Miete/m²",
        formel: "Nötige Miete/m² = Kaufpreis × Zielrendite ÷ 12 ÷ Wohnfläche", zahlen: "= " + euro(x.KP) + " × " + proz(a.ZR, 0) + " ÷ 12 ÷ " + flaeche(x.WFL) + " m²\n= " + euro(w.KM_noetig_m2) + "/m²" + (IFP.istZahl(x.RM_m2) && IFP.istZahl(w.KM_noetig_m2) ? "\nAbweichung zur ortsüblichen Miete = " + euro(w.KM_noetig_m2) + " ÷ " + euro(x.RM_m2) + " − 1 = " + (w.KM_noetig_m2 >= x.RM_m2 ? "+" : "") + proz(w.KM_noetig_m2 / x.RM_m2 - 1, 1) + " (Grundlage der Ampel)" + (IFP.istZahl(w.KM_m2) ? "\nIst-Miete " + euro(w.KM_m2) + "/m² liegt " + proz(Math.abs(w.KM_m2 / x.RM_m2 - 1), 1) + (w.KM_m2 >= x.RM_m2 ? " über" : " unter") + " der ortsüblichen Miete" + (w.KM_m2 > x.RM_m2 * 1.1 ? " – die Bank kann mit der niedrigeren ortsüblichen Miete rechnen" : "") : "") : "") + "\nMaximaler Kaufpreis bei Ist-Miete = Jahreskaltmiete ÷ Zielrendite = " + euro(w.KP_max) },
      { id: "KPF", titel: "Kaufpreisfaktor", wert: zahl(w.KPF), unter: w.JKM === 0 ? "kein Mietertrag (Leerstand)" : "Jahreskaltmieten", begriff: "Kaufpreisfaktor",
        formel: "Kaufpreisfaktor = Kaufpreis ÷ Jahreskaltmiete", zahlen: "= " + euro(x.KP) + " ÷ " + euro(w.JKM) + "\n= " + zahl(w.KPF) },
      IFP.istZahl(w.NMR)
        ? { id: "BMR", titel: "Mietrendite", pruefName: "Bruttomietrendite", ampelVor: "Brutto", wert: proz(w.NMR) + " netto", wertHtml: proz(w.NMR) + " <small>netto</small>", unter: "brutto " + proz(w.BMR), begriff: "Bruttomietrendite",
          formel: "Nettomietrendite = (Jahreskaltmiete − nicht umlagef. Hausgeld × 12) ÷ Gesamtinvestition\nBruttomietrendite = Jahreskaltmiete ÷ Kaufpreis (Grundlage der Ampel)",
          zahlen: "Netto = (" + euro(w.JKM) + " − " + euro(IFP.istZahl(x.HG_nu) ? x.HG_nu * 12 : null) + ") ÷ " + euro(w.GI) + " = " + proz(w.NMR) + "\nBrutto = " + euro(w.JKM) + " ÷ " + euro(x.KP) + " = " + proz(w.BMR) }
        : { id: "BMR", titel: "Mietrendite", pruefName: "Bruttomietrendite", ampelVor: "Brutto", wert: proz(w.BMR) + " brutto", wertHtml: proz(w.BMR) + " <small>brutto</small>", unter: "netto: nicht umlagef. Hausgeld fehlt", begriff: "Bruttomietrendite",
          formel: "Bruttomietrendite = Jahreskaltmiete ÷ Kaufpreis (Grundlage der Ampel)\nNettomietrendite = (Jahreskaltmiete − nicht umlagef. Hausgeld × 12) ÷ Gesamtinvestition", zahlen: "Brutto = " + euro(w.JKM) + " ÷ " + euro(x.KP) + " = " + proz(w.BMR) + "\nNetto: noch nicht berechenbar (nicht umlagefähiges Hausgeld fehlt)" },
      { id: "EK_KNK", titel: "Eigenkapital ≥ Nebenkosten", wert: euro(x.EK, 0), unter: "Nebenkosten " + euro(w.KNK, 0), begriff: "Kaufnebenkosten",
        formel: "Prüfung: Eigenkapital ≥ Kaufnebenkosten", zahlen: euro(x.EK) + " ≥ " + euro(w.KNK) + " → " + (amp.EK_KNK && amp.EK_KNK.status === "gruen" ? "ja" : "nein") },
      { id: "HUE", titel: "Haushaltsüberschuss", wert: euro(w.HUE), unter: "freiwillig, nur lokal", begriff: "Haushaltsüberschuss",
        formel: "Überschuss = Netto + (Miete neu + Mieten Bestand) × Anrechnung − Lebenshaltung − Kredite − Wohnkosten − nicht umlagef. Hausgeld − Rate", zahlen: IFP.istZahl(w.HUE) ? "= " + euro(x.NE) + " + (" + euro(x.KM) + " + " + euro(w.MB) + ") × " + proz(a.MA, 0) + " − " + euro(w.LHP) + " − " + euro(x.BR) + " − " + euro(x.WK) + " − " + euro(x.HG_nu) + " − " + euro(w.R) + "\n= " + euro(w.HUE) : hueGrund(x, w) },
      { id: "KP_REF", titel: "Kaufpreis/m² vs. Markt", wert: euro(w.KP_m2), unter: "Referenz " + euro(x.RP_m2), begriff: "Kaufpreis/m² vs. Markt",
        formel: "Abweichung = Kaufpreis/m² ÷ Referenz − 1", zahlen: IFP.istZahl(x.RP_m2) ? "= " + euro(w.KP_m2) + " ÷ " + euro(x.RP_m2) + " − 1 = " + proz(w.KP_m2 / x.RP_m2 - 1, 1) : "Kein Referenzwert hinterlegt." },
      { id: "LTV_MARKT", titel: "Markt-LTV", ohneAmpel: true, wert: proz(w.LTV_Markt), unter: "Darlehen ÷ Kaufpreis", begriff: "Markt-LTV",
        formel: "Markt-LTV = Darlehen ÷ Kaufpreis (ohne Sicherheitsabschlag, keine Ampel)", zahlen: "= " + euro(w.D) + " ÷ " + euro(x.KP) + "\n= " + proz(w.LTV_Markt) + "\nZum Vergleich Bank-LTV (Beleihungsauslauf) = " + proz(w.LTV_Bank) },
      { id: "RS_RENTE", titel: "Restschuld bei Rente", wert: euro(w.RS_Rente, 0), unter: "freiwillig, nur lokal", begriff: "Restschuld",
        formel: "Restschuld nach (Rentenalter − Alter) × 12 Monaten", zahlen: IFP.istZahl(w.RS_Rente) ? "= Restschuld nach (" + x.RENT + " − " + x.ALT + ") × 12 = " + ((x.RENT - x.ALT) * 12) + " Monaten\n= " + euro(w.RS_Rente) + (IFP.istZahl(x.ZB) && x.RENT - x.ALT > x.ZB ? "\nAnnahme: nach Ende der Zinsbindung (" + x.ZB + " Jahre) gleicher Zins und gleiche Rate" : "") : (w.RS_Rente_na ? "Rentenbeginn liegt nicht nach dem heutigen Alter." : "Alter und Rentenbeginn nicht angegeben (freiwillig).") }
    ].map(function (k) { k.ampel = amp[k.id]; return k; });
  }
  /* D3 (Selbsttest Mike, 28.11.2026): Gesamt-Übersicht – gemeinsam für Auswertung und PDF */
  function gesamtUebersicht(erg, ks) {
    var z = { rot: 0, gelb: 0, gruen: 0, unvollstaendig: 0 };
    erg.ampeln.forEach(function (q) { if (z[q.status] !== undefined) z[q.status]++; });
    var namen = { rot: "kritisch", gelb: "prüfen", gruen: "gut", unvollstaendig: "unvollständig" };
    var teile = ["rot", "gelb", "gruen", "unvollstaendig"].filter(function (k) { return z[k] > 0; }).map(function (k) { return { status: k, anzahl: z[k], text: z[k] + " " + namen[k] }; });
    var kritisch = ks.filter(function (k) { return k.ampel && k.ampel.status === "rot"; }).map(function (k) { return k.pruefName || k.titel; });
    var summe = teile.reduce(function (a, t) { return a + t.anzahl; }, 0);
    var bew = teile.filter(function (t) { return t.status !== "unvollstaendig"; }), unv = teile.filter(function (t) { return t.status === "unvollstaendig"; })[0] || null;
    return { teile: teile, bewertet: bew, unvollstaendig: unv, summe: summe, kritisch: kritisch,
      zaehlText: (bew.length ? bew.map(function (t) { return t.text; }).join(" · ") + " (von " + erg.gesamt.bewertet + " bewerteten Prüfungen)" : "") + (unv ? (bew.length ? " · " : "") + unv.text : ""),
      kritischText: kritisch.length ? "Kritisch vor allem: " + kritisch.slice(0, 3).join(", ") + (kritisch.length > 3 ? " …" : "") : "" };
  }
  function hueGrund(x, w) {
    var namen = { NE: "Nettoeinkommen", BR: "bestehende Kreditraten", WK: "eigene Wohnkosten", ERW: "Erwachsene im Haushalt" }, f = [];
    Object.keys(namen).forEach(function (k) { if (!IFP.istZahl(x[k])) f.push(namen[k]); });
    if (!IFP.istZahl(x.KM)) f.push("Kaltmiete");
    if (!IFP.istZahl(x.HG_nu)) f.push("nicht umlagefähiges Hausgeld");
    if (!IFP.istZahl(w.R)) f.push("Finanzierung (Eigenkapital, Zins, Tilgung, Zinsbindung)");
    return f.length ? "Noch nicht berechenbar. Es fehlt: " + f.join(", ") + ". Leeres Feld „Kinder“ zählt als 0." : "Noch nicht berechenbar.";
  }
  var FEHLT_NAMEN = { GrESt: "Bundesland", EK: "Eigenkapital", i: "Zins", t: "Tilgung bzw. Laufzeit", ZB: "Zinsbindung", NE: "Nettoeinkommen", BR: "bestehende Kreditraten", WK: "eigene Wohnkosten", ERW: "Erwachsene im Haushalt", ALT: "Alter", RENT: "Rentenbeginn" };
  function annahmeNamen(liste) {
    return liste.map(function (f) { var d = IFP.FELDER.filter(function (x) { return x.id === f; })[0]; return d ? (/^davon/.test(d.label) ? "Hausgeld – " : "") + d.label : (FEHLT_NAMEN[f] || f); }).join(", ");
  }
  /* 0.9.3 (Deep-Research Should 3 / Compliance M8, CR-015): „Passt nicht? Fehler melden“ – öffnet das Mailprogramm, sendet nichts automatisch */
  function fehlerLink(wo) {
    var betreff = "Immo Finanz Pilot " + IFP.VERSION.split(" ")[0] + " – Fehler melden";
    var text = "Wo: " + wo + "\nWas passt nicht:\n\nWas hätte ich erwartet:\n\n(Bitte keine Namen, Einkommensdaten oder Exposé-Inhalte mitschicken.)";
    return '<a class="btn link fehler-link" href="mailto:mike.reichenbach@tn.syntax-institut.de?subject=' + encodeURIComponent(betreff) + "&body=" + encodeURIComponent(text) + '">Passt nicht? Fehler melden</a>';
  }
  /* 0.9.3 (Deep-Research X1, Variante c): Weg zum belegten Wert „nicht umlagefähiges Hausgeld“ */
  function verwalterAnfrage() {
    var o = Z.objekt, obj = o.adresse || o.ort || "die Wohnung";
    return "Guten Tag,\n\nfür " + obj + " bitte ich um den aktuellen Wirtschaftsplan und die letzte Hausgeldabrechnung – insbesondere die Aufteilung des Hausgelds in umlagefähige und nicht umlagefähige Kosten (Verwaltung, Instandhaltungsrücklage, Reparaturen).\n\nVielen Dank und freundliche Grüße";
  }
  function verwalterBox() {
    return '<div class="hinweis klein" style="margin-top:.75rem"><b>So bekommst du den belegten Wert:</b> Der nicht umlagefähige Teil steht fast nie im Exposé. Er steht im <b>Wirtschaftsplan</b> bzw. in der <b>Hausgeldabrechnung</b> – frag beim Makler oder der Hausverwaltung danach. Bis dahin kannst du mit einer Annahme rechnen; das Urteil gilt dann „unter Vorbehalt“.' +
      '<textarea id="verwalter-text" class="sr-only" aria-hidden="true" tabindex="-1" readonly>' + esc(verwalterAnfrage()) + '</textarea>' +
      '<div class="btn-reihe" style="margin-top:.5rem"><button class="btn" data-aktion="text-kopieren" data-quelle="verwalter-text">Anfrage an Verwaltung kopieren</button></div></div>';
  }
  function ampelZusatz(q) {
    if (!q) return "";
    if (q.status === "unvollstaendig") {
      var namen = q.fehlt.concat(q.annahmen).map(function (f) { var d = IFP.FELDER.filter(function (x) { return x.id === f; })[0]; return d ? (/^davon/.test(d.label) ? "Hausgeld – " : "") + d.label : (FEHLT_NAMEN[f] || f); });
      return (q.wegenAnnahme ? "Annahme: " : "fehlt: ") + namen.join(", ") + (q.tendenz ? " · Tendenz: " + AMPEL[q.tendenz][1] : "");
    }
    if (q.status === "nichtbewertet") return q.text || "freiwillig – nicht ausgefüllt";
    return "";
  }
  function schwelleText(q) {
    var s = q.schwelle, std = IFP.SCHWELLEN_STANDARD[q.id];
    var f = function (v) { return s.einheit === "%" ? proz(v, 1) : s.einheit === "€" ? euro(v, 0) : zahl(v, 2); };
    if (s.richtung === "ja") return "gut, wenn das Eigenkapital mindestens die Nebenkosten deckt.";
    if (q.id === "HUE") return "gut ≥ 10 % vom Nettoeinkommen · prüfen 0–10 % · kritisch < 0 €";
    if (q.id === "RS_RENTE") return "gut = 0 € · prüfen ≤ 30 % des Darlehens · kritisch darüber";
    var vorS = q.id === "MIETE_REF" ? "Gemessen wird, um wie viel Prozent die nötige Miete/m² über der ortsüblichen Miete liegt: " : q.id === "KP_REF" ? "Gemessen wird, um wie viel Prozent der Kaufpreis/m² über dem Vergleichswert liegt: " : ""; // Nutzertest N11
    var t = s.richtung === "hoch" ? "gut ≥ " + f(s.gruen) + " · prüfen " + f(s.gelb) + "–" + f(s.gruen) + " · kritisch < " + f(s.gelb) : "gut ≤ " + f(s.gruen) + " · prüfen bis " + f(s.gelb) + " · kritisch > " + f(s.gelb);
    var eigen = std && (std.gruen !== s.gruen || std.gelb !== s.gelb);
    return vorS + t + (eigen ? ' <span class="badge annahme">eigene Einstellung</span><br><span class="zweit">Standard: ' + (s.richtung === "hoch" ? "gut ≥ " + f(std.gruen) + " · kritisch < " + f(std.gelb) : "gut ≤ " + f(std.gruen) + " · kritisch > " + f(std.gelb)) + "</span>" : "");
  }
  function sprungKnoepfe(q) {
    if (!q || q.status !== "unvollstaendig") return "";
    var alle = q.fehlt.concat(q.annahmen), h = "";
    var objF = alle.filter(function (f) { return IFP.FELDER.some(function (d) { return d.id === f; }); })[0];
    if (objF) h += '<button class="btn primaer" data-aktion="feld-oeffnen" data-feld="' + objF + '">' + (q.fehlt.indexOf(objF) >= 0 ? "Fehlenden Wert eintragen" : "Beleg eintragen") + "</button>";
    if (alle.some(function (f) { return ["EK", "i", "t", "ZB"].indexOf(f) >= 0; })) h += '<a class="btn" href="#finanzierung">Finanzierung ergänzen</a>';
    if (alle.some(function (f) { return ["NE", "BR", "WK", "ERW"].indexOf(f) >= 0; })) h += '<a class="btn" href="#haushalt">Haushalt ergänzen</a>';
    if (alle.some(function (f) { return ["ALT", "RENT"].indexOf(f) >= 0; })) h += '<a class="btn" href="#haushalt">Alter und Rente ergänzen</a>';
    return h;
  }
  function kennzahlPanel(k) {
    var q = k.ampel;
    return '<div class="karte"><div class="objekt-zeile"><h3 style="flex:1;margin:0">So rechnen Banken: ' + esc(k.titel) + "</h3>" + (q ? ampel(q.status, null, k.ampelVor) : "") + "</div>" +
      '<p class="klein"><b>' + esc(k.begriff) + ":</b> " + esc(IFP.GLOSSAR[k.begriff] || "") + "</p>" +
      '<pre class="rechenweg">' + esc(k.formel + "\n" + k.zahlen) + "</pre>" +
      (q && q.status === "unvollstaendig" ? '<p class="klein"><b>Warum grau?</b> ' + esc(ampelZusatz(q)) + "</p>" : "") +
      (q ? '<p class="klein"><b>Schwellen:</b> ' + schwelleText(q) + "</p>" : "") +
      '<div class="btn-reihe">' + sprungKnoepfe(q) + '<a class="btn link" href="#einstellungen">Schwellen ändern</a><button class="btn" data-aktion="erklaeren" data-id="' + k.id + '">Erklären <span class="badge ki">KI</span></button></div><div id="erkl-' + k.id + '" aria-live="polite"></div></div>';
  }

  /* Stellschrauben „Was müsste sich ändern?“ (03 v0.4, Formeln 36a–d) – gemeinsam für Auswertung und PDF */
  function stellschrauben(erg) {
    var w = erg.werte, ex = IFP.eingaben().e, hb = [], sw = IFP.schwellen();
    var auf = function (v, d) { var f = Math.pow(10, d); return Math.ceil(v * f - 1e-9) / f; }; // „mindestens“ → aufrunden
    if (IFP.istZahl(w.CF) && w.CF < 0) {
      if (IFP.istZahl(w.H_KM_CF0)) hb.push(["Kaltmiete für Cashflow 0 €", euro(auf(w.H_KM_CF0, 2)) + " statt " + euro(ex.KM), "Cashflow 0 €: Die Miete deckt Rate und laufende Kosten, du legst nichts mehr drauf."]);
      if (IFP.istZahl(w.H_EK_CF0)) hb.push(["oder mehr Eigenkapital für Cashflow 0 €", "+ " + euro(auf(w.H_EK_CF0, 0), 0), "Cashflow 0 €: Die Miete deckt Rate und laufende Kosten, du legst nichts mehr drauf."]);
    }
    if (IFP.istZahl(w.DSCR) && w.DSCR < sw.DSCR.gruen && IFP.istZahl(w.H_KM_DSCR)) hb.push(["Kaltmiete für DSCR " + zahl(sw.DSCR.gruen), euro(auf(w.H_KM_DSCR, 2)), "DSCR " + zahl(sw.DSCR.gruen) + ": Die Nettomiete deckt die Kreditrate mit Puffer – ab diesem Wert zeigt die Bank-Ampel Grün (übliche Bankschwelle, unter Bank-Annahmen einstellbar)."]);
    if (IFP.istZahl(w.H_EK_LTV) && w.H_EK_LTV > 0) hb.push(["Mehr Eigenkapital für Beleihungsauslauf ≤ " + proz(sw.LTV_BANK.gelb, 0), "+ " + euro(auf(w.H_EK_LTV, 0), 0), "Beleihungsauslauf: Darlehen im Verhältnis zum Beleihungswert. Über " + proz(sw.LTV_BANK.gelb, 0) + " zeigt die Bank-Ampel Rot."]);
    if (IFP.istZahl(w.KP_max) && IFP.istZahl(ex.KP) && w.KP_max < ex.KP) hb.push(["Kaufpreis für " + proz(IFP.annahmenFlach(Z.einstellungen.annahmen).ZR, 0) + " Zielrendite (Verhandlungsziel)", euro(w.KP_max, 0), "Zielrendite " + proz(IFP.annahmenFlach(Z.einstellungen.annahmen).ZR, 0) + ": deine eigene Vorgabe unter Bank-Annahmen. Zu diesem Preis brächte die heutige Miete diese Bruttomietrendite."]);
    return hb;
  }

  /* Nutzertest A2 (N03): Herkunft der Zielwerte erklären, je Erklärung nur einmal */
  function hebelErklaerung(hb) {
    var e = []; hb.forEach(function (h) { if (h[2] && e.indexOf(h[2]) < 0) e.push(h[2]); });
    return e.length ? '<ul class="klein zweit hebel-erkl">' + e.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + '</ul><p class="klein" style="margin:0 0 .5rem"><a href="#einstellungen">Zielwerte unter Bank-Annahmen ändern</a></p>' : "";
  }

  V.auswertung = function () {
    var erg = IFP.ergebnis(), ks = kennzahlen(erg), g = erg.gesamt, gu = gesamtUebersicht(erg, ks);
    var aktiv = ks.filter(function (k) { return k.id === aktiveKennzahl; })[0] || ks[1];
    var kachel = function (k) {
      var q = k.ampel, nb = q && q.status === "nichtbewertet";
      return '<button class="kachel' + (k.id === aktiv.id ? " aktiv" : "") + (nb ? " nb" : "") + '" data-aktion="kennzahl" data-id="' + k.id + '" aria-pressed="' + (k.id === aktiv.id) + '"><span class="t">' + esc(k.titel) + '<span aria-hidden="true">ⓘ</span></span><span class="z">' + (k.wertHtml || k.wert) + "</span>" + zielText(k) + (q ? ampel(q.status, null, k.ampelVor) : (k.ohneAmpel ? '<span class="info-pille">Info · keine Ampel</span>' : "")) + '<span class="u">' + esc(q && (q.status === "unvollstaendig" || nb) ? ampelZusatz(q) : k.unter) + "</span></button>";
    };
    var istPflicht = function (k) { var d = IFP.SCHWELLEN_STANDARD[k.id]; return d && d.art === "pflicht"; };
    /* Nutzertest N02: Zielwert direkt in der Bank-Kachel */
    var zielText = function (k) {
      var s = k.ampel && k.ampel.schwelle; if (!s || !istPflicht(k)) return "";
      var f = function (v) { return s.einheit === "%" ? proz(v, 1) : s.einheit === "€" ? euro(v, 0) : zahl(v, v % 1 ? 2 : 0); };
      if (s.richtung === "ja") return ""; // Titel sagt das Ziel schon
      var t = (k.id === "BMR" ? "brutto " : "") + (s.richtung === "hoch" ? "≥ " : "≤ ") + f(s.gruen);
      return '<span class="ziel">Ziel: ' + esc(t) + "</span>";
    };
    var kacheln = '<h3 class="gruppen-titel">Das prüft die Bank <span class="klein zweit">(fließt ins Gesamturteil ein)</span></h3><p class="klein zweit ampel-legende">✓ gut · ! prüfen (Grenzbereich) · ✕ kritisch · ? Angabe fehlt. Das Gesamturteil richtet sich nach der schwächsten Prüfung. Tippe eine Kachel für Formel und Schwellen.</p><div class="kacheln">' + ks.filter(istPflicht).map(kachel).join("") + "</div>" +
      '<h3 class="gruppen-titel">Zusätzlich für dich <span class="klein zweit">(Marktvergleich, freiwillige Angaben)</span></h3><div class="kacheln">' + ks.filter(function (k) { return !istPflicht(k); }).map(kachel).join("") + "</div>";
    var hb = stellschrauben(erg);
    var hebel = hb.length ? '<div class="karte hebel-karte"><h3>Was müsste sich ändern?</h3><p class="klein zweit">Jede Zeile für sich gerechnet, die anderen Werte bleiben gleich. Hilft beim Verhandeln und im Bankgespräch.</p>' +
      rechenTabelle(hb.map(function (h) { return ["", esc(h[0]), h[1]]; }), "Stellschrauben") + hebelErklaerung(hb) +
      (Z.objekt.felder.HG_nu && Z.objekt.felder.HG_nu.zustand === "annahme" ? '<p class="klein"><span class="badge annahme">Annahme</span> Gerechnet mit dem geschätzten nicht umlagefähigen Hausgeld.</p>' : "") + "</div>" : "";
    var kopf = '<div class="objekt-zeile"><h2 style="flex:1;margin:0">Auswertung</h2><span class="klein zweit">Stand ' + new Date().toLocaleDateString("de-DE") + "</span></div>" +
      '<div class="karte flach gesamt-box"><div class="objekt-zeile"><b>Gesamt:</b> <span class="ampel-gross">' + ampel(g.status, g.vorbehalt ? "– unter Vorbehalt" : null) + "</span></div>" +
      (gu.summe ? '<div class="balken" role="img" aria-label="' + esc(gu.zaehlText) + '">' + gu.teile.map(function (t) { return '<span class="seg ' + t.status + '" style="flex:' + t.anzahl + '"></span>'; }).join("") + "</div>" +
        '<p class="klein zaehl" aria-hidden="true">' + gu.bewertet.map(function (t) { return '<span class="punkt ' + t.status + '">●</span> ' + esc(t.text); }).join(" &nbsp;") +
        (gu.bewertet.length ? ' <span class="zweit">(von ' + g.bewertet + " bewerteten Prüfungen)</span>" : "") +
        (gu.unvollstaendig ? (gu.bewertet.length ? " &nbsp;· " : "") + '<span class="punkt unvollstaendig">●</span> ' + esc(gu.unvollstaendig.text) : "") + "</p>" : "") +
      (gu.kritischText ? '<p class="klein" style="margin:.25rem 0 0"><b>' + esc(gu.kritischText) + "</b></p>" : "") +
      (g.status === "unvollstaendig" ? '<p class="klein" style="margin-top:.5rem">Kein Gesamturteil, solange Pflichtprüfungen offen sind: ' + esc(g.offen.join(", ")) + "." +
        (g.tendenz ? " <b>Tendenz mit Annahme: " + AMPEL[g.tendenz][1] + "</b> – belege den angenommenen Wert, dann wird daraus ein echtes Urteil." : "") + "</p>" : "") +
      (g.vorbehalt ? '<div class="hinweis warnung klein" style="margin-top:.5rem"><b>Unter Vorbehalt:</b> Gerechnet mit ' + (g.annahmen.length === 1 ? "einer Annahme" : g.annahmen.length + " Annahmen") + ": " + esc(annahmeNamen(g.annahmen)) + ". Betroffen: " + esc(g.offen.join(", ")) + ". Belege den Wert, dann entfällt der Vorbehalt. " +
        g.annahmen.map(function (f) { return '<button class="btn link" data-aktion="feld-oeffnen" data-feld="' + f + '">Wert nachreichen</button>'; }).join(" ") + "</div>" : "") +
      "</div>";
    return nichtBestaetigt() + eigeneHinweis() + '<div class="mit-panel drei"><section>' + kopf + hebel + heroHTML(erg) + kacheln +
      kiEinordnungBox() + '</section><aside class="panel immer" id="detail">' + kennzahlPanel(aktiv) + '</aside><div class="aktionen"><div class="btn-reihe"><a class="btn link" href="#bank">Alle Formeln: So rechnen Banken</a><a class="btn link" href="#entwicklung">10-Jahres-Entwicklung</a><a class="btn link" href="#markt">Marktvergleich</a></div>' +
      '<div class="btn-reihe"><button class="btn" data-aktion="objekt-speichern">Objekt speichern</button><button class="btn primaer" data-aktion="gehe" data-ziel="praesentation">Präsentation für die Bank</button></div></div></div>';
  };

  V.bank = function () {
    var erg = IFP.ergebnis(), ks = kennzahlen(erg);
    var uebersicht = '<nav class="karte flach" aria-label="Kennzahlen im Überblick"><h3>Überblick</h3><ul class="chip-liste">' + ks.map(function (k) {
      return '<li><a href="#bank" data-aktion="springe" data-ziel="kz-' + k.id + '">' + esc(k.titel) + " " + (k.ampel ? ampel(k.ampel.status, null, k.ampelVor) : "") + "</a></li>"; }).join("") + "</ul></nav>";
    return "<h2>So rechnen Banken</h2><p>Alle Kennzahlen mit Formel, deinen eingesetzten Zahlen und Schwellen. Grundlage: Formel-Spezifikation " + IFP.SPEZ + ".</p>" + '<div class="hinweis klein"><b>Hinweis:</b> Vereinfachtes Modell: Den Beleihungswert setzt die App als Kaufpreis minus Sicherheitsabschlag an. Banken ermitteln ihn meist über den Ertragswert (Beleihungswertermittlungsverordnung § 4) – deine Bank kann zu anderen Werten kommen.</div>' + uebersicht +
      ks.map(function (k) { return '<div id="kz-' + k.id + '" tabindex="-1">' + kennzahlPanel(k) + "</div>"; }).join("") + '<p class="klein zweit">Banken rechnen unterschiedlich. Die Werte sind Orientierung, keine Finanzberatung und keine Zusage einer Bank.</p>';
  };

  function diagramm(verlauf) {
    if (!verlauf) return "";
    var haupt = document.getElementById("inhalt") || document.querySelector("main");
    var W = Math.round(Math.min(760, Math.max(300, ((haupt && haupt.clientWidth) || 640) - 48))), H = W < 500 ? 240 : 300;
    var maxV = Math.max.apply(null, verlauf.map(function (z) { return Math.max(z.wert, z.restschuld); }));
    var minV = Math.min.apply(null, verlauf.map(function (z) { return Math.min(z.wert, z.restschuld); }));
    var roh = (maxV - minV) * 1.1 / 4, p10 = Math.pow(10, Math.floor(Math.log10(Math.max(roh, 1))));
    var schritt = [1, 2, 2.5, 5, 10].map(function (f) { return f * p10; }).filter(function (v) { return v >= roh; })[0];
    var lo = Math.max(0, Math.floor(minV / schritt) * schritt), hi = lo + schritt * 4;
    while (hi < maxV) hi += schritt;
    var ticks = []; for (var tv = lo; tv <= hi + 1e-6; tv += schritt) ticks.push(tv);
    var L = W < 500 ? 52 : 64, B = 28, T = 12, R = 12;
    var x = function (j) { return L + (j - 1) * (W - L - R) / 9; }, y = function (v) { return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); };
    var pkt = function (key) { return verlauf.map(function (z) { return x(z.jahr).toFixed(1) + " " + y(z[key]).toFixed(1); }); };
    var linie = function (key) { return "M" + pkt(key).join(" L"); };
    var flaeche = "M" + pkt("wert").join(" L") + " L" + pkt("restschuld").reverse().join(" L") + " Z";
    var achse = ticks.map(function (v) { return '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="var(--linie)"/><text x="' + (L - 6) + '" y="' + (y(v) + 4).toFixed(1) + '" text-anchor="end" font-size="12" fill="var(--text-2)">' + zahl(v / 1000, 0) + " T€</text>"; }).join("");
    var jahre = verlauf.map(function (z) { return (W < 500 && [1, 3, 5, 7, 10].indexOf(z.jahr) < 0) ? "" : '<text x="' + x(z.jahr).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="12" fill="var(--text-2)">' + z.jahr + "</text>"; }).join("");
    var letzt = verlauf[verlauf.length - 1];
    return '<figure style="margin:0"><svg class="diagramm" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Diagramm: Prognosewert steigt von ' + euro(verlauf[0].wert, 0) + " auf " + euro(letzt.wert, 0) + ", Restschuld sinkt von " + euro(verlauf[0].restschuld, 0) + " auf " + euro(letzt.restschuld, 0) + '.">' + achse +
      '<path d="' + flaeche + '" fill="var(--gold)" fill-opacity=".12"/>' + jahre +
      '<path d="' + linie("wert") + '" fill="none" stroke="var(--gold)" stroke-width="3"/><path d="' + linie("restschuld") + '" fill="none" stroke="var(--text)" stroke-width="3" stroke-dasharray="6 4"/></svg>' +
      '<figcaption class="klein legende"><span><i class="leg-gold"></i>Prognosewert</span><span><i class="leg-strich"></i>Restschuld</span><span><i class="leg-flaeche"></i>Dir gehörender Teil (Wert − Restschuld)</span><span class="zweit">Jahre 1–10, Achse beginnt nicht bei 0</span></figcaption></figure>';
  }
  V.entwicklung = function () {
    var erg = IFP.ergebnis(), w = erg.werte, a = IFP.annahmenFlach(Z.einstellungen.annahmen);
    if (!w.verlauf) return '<div class="hinweis">Für die 10-Jahres-Entwicklung fehlen noch Angaben (Kaufpreis, Finanzierung). <a href="#finanzierung">Zur Finanzierung</a></div>';
    var b = w.bruecke, letzt = w.verlauf[w.verlauf.length - 1];
    var hgAnnahme = Z.objekt.felder.HG_nu && Z.objekt.felder.HG_nu.zustand === "annahme";
    var kopf = "<h2>10-Jahres-Entwicklung</h2>" + '<p class="klein"><span class="badge annahme">Prognose</span> Wertsteigerung ' + proz(a.WS, 1) + " und Mietsteigerung " + proz(a.MS, 1) + " pro Jahr, Hausgeld bleibt gleich" +
      (hgAnnahme ? ", nicht umlagefähiges Hausgeld ist geschätzt" : "") + '. Restschuld und Tilgung folgen aus dem Darlehen bei gleichem Zins. <a href="#einstellungen">Annahmen ändern</a></p>';
    var kpi = '<div class="hero"><div class="grosse-zahlen">' +
      "<div>Vermögenszuwachs nach 10 J.<b>" + euro(w.VZ_10, 0) + "</b></div><div>Restschuld nach 10 J.<b>" + euro(letzt.restschuld, 0) + "</b></div>" +
      "<div>Summe Cashflow 10 J.<b>" + euro(letzt.cfKum, 0) + "</b></div><div>Wert minus Restschuld nach 10 J.<b>" + euro(letzt.wert - letzt.restschuld, 0) + "</b></div></div></div>" +
      '<div class="hinweis klein"><b>Zwei Zahlen, zwei Fragen:</b><br><b>Vermögenszuwachs</b> = Was gewinnst du gegenüber heute dazu? Wertsteigerung plus Tilgung, abzüglich Zuzahlungen, Kaufnebenkosten und Renovierung.<br><b>Wert minus Restschuld</b> = Was gehört dir nach 10 Jahren an der Wohnung? Darin steckt auch dein eingesetztes Eigenkapital – deshalb ist die Zahl größer.</div>';
    var tabelle = '<div class="karte"><h3>Jahr für Jahr</h3><p class="klein zweit nur-mobil">Tabelle seitlich wischen für alle Spalten.</p><div class="tabelle-wrap" tabindex="0" role="region" aria-label="Jahresverlauf, seitlich scrollbar"><table class="verlauf"><caption class="sr-only">Jahresverlauf</caption><thead><tr><th scope="col">Jahr</th><th class="zahl" scope="col">Jahresmiete (Prognose)</th><th class="zahl" scope="col">Restschuld</th><th class="zahl" scope="col">getilgt</th><th class="zahl" scope="col">Wert (Prognose)</th><th class="zahl" scope="col">Cashflow</th><th class="zahl" scope="col">kumuliert</th></tr></thead><tbody>' +
      w.verlauf.map(function (z) { return '<tr><th scope="row">' + z.jahr + '</th><td class="zahl">' + euro(z.miete, 0) + '</td><td class="zahl">' + euro(z.restschuld, 0) + '</td><td class="zahl">' + euro(z.getilgt, 0) + '</td><td class="zahl">' + euro(z.wert, 0) + '</td><td class="zahl">' + euro(z.cf, 0) + '</td><td class="zahl">' + euro(z.cfKum, 0) + "</td></tr>"; }).join("") + "</tbody></table></div>" +
      '<p class="klein zweit">Auf volle Euro gerundet. Genaue Werte stehen in der Präsentation für die Bank.</p></div>';
    var bruecke = b ? '<div class="karte flach"><h3>Vermögensbrücke: Woraus setzt sich der Zuwachs zusammen?</h3>' + rechenTabelle([
      ["", "Wertsteigerung " + '<span class="badge annahme">Prognose</span>', euro(b.wert)], ["+", "Getilgter Kredit", euro(b.tilgung)], [b.cf < 0 ? "−" : "+", "Summe Cashflow 10 Jahre " + (b.cf < 0 ? "(Zuzahlung)" : ""), euro(Math.abs(b.cf))],
      ["−", "Kaufnebenkosten", euro(-b.nebenkosten)], ["−", "Renovierung", euro(-b.renovierung)], ["=", "Vermögenszuwachs", euro(w.VZ_10), true]], "Vermögensbrücke") +
      '<p class="klein zweit">Ohne Steuern. Steuerfreiheit des Verkaufsgewinns nach 10 Jahren (§ 23 EStG) nach heutigem Stand – keine Steuerberatung.</p></div>' : "";
    return kopf + kpi + '<div class="karte">' + diagramm(w.verlauf) + "</div>" + tabelle + bruecke;
  };

  V.markt = function () {
    var o = Z.objekt, ref = IFP.referenz(o), w = IFP.ergebnis().werte;
    if (!ref) return "<h2>Marktvergleich</h2><div class=\"hinweis warnung\">Für „" + esc(o.ort || "diesen Ort") + "“ sind <b>keine Referenzwerte hinterlegt</b>. Du kannst eigene Werte mit Quelle eintragen.</div>" +
      '<div class="karte">' + eingabeFeld("refkp", "Referenz-Kaufpreis", o.refEigen ? o.refEigen.kp : null, "€/m²", null, null, "ref") + eingabeFeld("refmiete", "Ortsübliche Miete", o.refEigen ? o.refEigen.miete : null, "€/m²", null, null, "ref") +
      '<div class="feld"><label for="refquelle">Quelle und Stand</label><input id="refquelle" type="text" data-bereich="refq" value="' + esc(o.refEigen ? o.refEigen.quelle : "") + '" placeholder="z. B. Mietspiegel Mannheim 2025"></div></div>';
    var zeile = function (titel, ist, r, istFmt) { return '<div class="karte"><h3>' + titel + "</h3><p>Dieses Objekt: <b>" + istFmt + "</b> · Referenz: <b>" + euro(r.wert) + "/m²</b></p><p class=\"klein\">" + esc(r.text) + '<br><span class="zweit">Quelle: ' + esc(r.quelle) + " · " + esc(r.stand) + (r.hinweis ? " · " + esc(r.hinweis) : "") + "</span></p></div>"; };
    var rk = IFP.referenzOrt(o.ort, o.plz);
    return "<h2>Marktvergleich " + esc(o.ort) + "</h2>" + (rk !== o.ort ? '<p class="klein zweit">Referenzwerte für die Stadt ' + esc(rk) + ".</p>" : "") +
      zeile("Kaufpreis pro m²", w.KP_m2, ref.kaufpreisM2, euro(w.KP_m2) + "/m²") +
      zeile("Miete pro m² (Ist / nötig)", w.KM_m2, ref.mieteM2, euro(w.KM_m2) + " / " + euro(w.KM_noetig_m2)) +
      (ref.angebotsmieteM2 ? zeile("Angebotsmiete (nur Information)", null, ref.angebotsmieteM2, "–") : "") + marktEinordnung(w, ref) +
      kiEinordnungBox();
  };

  /* Einordnung der Abweichungen (Nutzertest W9T4, Punkt 8b) – feste Regeln, keine KI, keine Rechtsberatung */
  function marktEinordnung(w, ref) {
    var t = [], pz = function (v) { return (v > 0 ? "+" : "") + zahl(v * 100, 0) + " %"; };
    if (IFP.istZahl(w.KP_m2) && ref.kaufpreisM2) {
      var dk = w.KP_m2 / ref.kaufpreisM2.wert - 1;
      t.push("<li><b>Kaufpreis " + pz(dk) + " zum Vergleich:</b> " + (dk <= -0.1 ? "deutlich günstiger. Prüfe, warum – oft stecken Zustand, Lage im Haus oder anstehende Sanierungen dahinter." : dk >= 0.1 ? "deutlich teurer. Die Bank setzt den Wert eher vorsichtiger an – gutes Argument für eine Preisverhandlung." : "im üblichen Rahmen.") + "</li>");
    }
    if (IFP.istZahl(w.KM_m2) && ref.mieteM2) {
      var dm = w.KM_m2 / ref.mieteM2.wert - 1;
      t.push("<li><b>Ist-Miete " + pz(dm) + " zur ortsüblichen Vergleichsmiete:</b> " + (dm >= 0.1 ? "Die Miete liegt schon deutlich über dem Mietspiegel. Weitere Mieterhöhungen sind dann kaum möglich, und bei einem Mieterwechsel kann eine niedrigere Miete drohen (je nach Ort z. B. Mietpreisbremse). Rechne lieber mit der Vergleichsmiete gegen." : dm <= -0.1 ? "Die Miete liegt unter dem Mietspiegel. Es gibt Luft nach oben, Erhöhungen sind aber nur schrittweise und in gesetzlichen Grenzen möglich." : "im üblichen Rahmen.") + "</li>");
    }
    return t.length ? '<div class="karte"><h3>Was bedeutet das?</h3><ul>' + t.join("") + '</ul><p class="klein zweit" style="margin:0">Feste Regeln der App (Abweichung ab 10 %), keine Rechtsberatung. Grenzen und Regeln zur Miethöhe hängen vom Ort ab.</p></div>' : "";
  }

  /* Offene Punkte für die Präsentation (US-06 AK 1, E5): jede Ursache nur einmal */
  function offenePunkte() {
    var o = Z.objekt, fin = o.finanzierung, l = [];
    if (!o.bestaetigt) l.push({ text: "Werte in der Prüfmaske noch nicht bestätigt", aktion: "gehe", ziel: "pruefen" });
    IFP.FELDER.forEach(function (d) {
      if (!d.kern) return;
      var f = o.felder[d.id], lab = (/^davon/.test(d.label) ? "Hausgeld – " : "") + d.label;
      if (d.id === "ORT") { if (!o.ort || !o.bundesland) l.push({ text: "Ort / Bundesland fehlt", aktion: "feld-oeffnen", feld: "ORT" }); return; }
      if (f.unsicher && !f.geklaert) l.push({ text: lab + ": unsicherer Wert", aktion: "feld-oeffnen", feld: d.id });
      else if (f.zustand === "leer") l.push({ text: lab + " fehlt", aktion: "feld-oeffnen", feld: d.id });
      else if (f.zustand === "annahme") l.push({ text: lab + " ist nur geschätzt (Annahme)", aktion: "feld-oeffnen", feld: d.id });
    });
    [["EK", "Eigenkapital"], ["i", "Sollzins"], [Z.objekt.finanzierung.TM === "laufzeit" ? "LZ" : "t", Z.objekt.finanzierung.TM === "laufzeit" ? "Laufzeit" : "Tilgung"], ["ZB", "Zinsbindung"]].forEach(function (q) { if (!IFP.istZahl(fin[q[0]])) l.push({ text: q[1] + " fehlt", aktion: "gehe", ziel: "finanzierung" }); });
    return l;
  }
  function vorschauSeite1(erg, entwurf) {
    var w = erg.werte, x = IFP.eingaben().e, o = Z.objekt, ks = kennzahlen(erg).filter(function (k) { var d = IFP.SCHWELLEN_STANDARD[k.id]; return d && d.art === "pflicht"; });
    return '<div class="seite-vorschau" aria-label="Vorschau Seite 1">' + (entwurf ? '<div class="entwurf-stempel" aria-hidden="true">Entwurf</div>' : "") +
      '<div class="sv-kopf"><img src="assets/logo-hell.svg" alt="Immo Finanz Pilot" onerror="this.style.display=\'none\'"><span>Objekt-Präsentation · Seite 1 von ca. 8</span></div>' +
      "<h3>" + esc(o.adresse || o.ort || "Objekt ohne Namen") + "</h3>" +
      '<p class="klein zweit">' + [x.WFL ? zahl(x.WFL, 1) + " m²" : "", o.felder.BJ && o.felder.BJ.wert ? "Baujahr " + o.felder.BJ.wert : "", o.bundesland || ""].filter(Boolean).join(" · ") + "</p>" +
      '<div class="sv-zahlen"><div>Kaufpreis<b>' + euro(x.KP, 0) + "</b></div><div>Darlehen<b>" + euro(w.D, 0) + "</b></div><div>Rate / Monat<b>" + euro(w.R) + "</b></div><div>Cashflow / Monat<b>" + euro(w.CF) + "</b></div></div>" +
      '<p style="margin:.5rem 0"><b>Gesamt:</b> ' + ampel(erg.gesamt.status, erg.gesamt.vorbehalt ? "– unter Vorbehalt" : null) + ' <span class="klein">' + erg.gesamt.gruen + " von " + erg.gesamt.bewertet + " Prüfungen grün" + (erg.gesamt.tendenz ? " · Tendenz mit Annahme: " + AMPEL[erg.gesamt.tendenz][1] : "") + "</span></p>" +
      '<ul class="sv-ampeln">' + ks.map(function (k) { return "<li><span>" + esc(k.titel) + "</span><span>" + k.wert + " " + (k.ampel ? ampel(k.ampel.status, null, k.ampelVor) : "") + "</span></li>"; }).join("") + "</ul>" +
      '<p class="klein zweit" style="margin-top:.5rem">Erstellt mit Immo Finanz Pilot am ' + new Date().toLocaleDateString("de-DE") + " · keine Finanzberatung · Grundlage: Formel-Spezifikation " + IFP.SPEZ + "</p></div>";
  }
  V.praesentation = function () {
    var erg = IFP.ergebnis(), o = Z.objekt, op = offenePunkte(), entwurf = op.length > 0 || erg.gesamt.status === "unvollstaendig";
    var profil = Z.lokal.profil.aktiv, hatAnnahme = IFP.FELDER.some(function (d) { return o.felder[d.id] && o.felder[d.id].zustand === "annahme"; });
    var st = function (ok, warn, txt) { return ok ? '<span class="badge ok">vollständig</span>' : '<span class="badge ' + (warn ? "annahme" : "fehlt") + '">' + esc(txt) + "</span>"; };
    var w = erg.werte, x = IFP.eingaben().e;
    var kap = [
      ["Kurzfassung auf einen Blick", st(!entwurf, true, "Entwurf")],
      ["Objekt-Steckbrief", st(IFP.istZahl(x.KP) && IFP.istZahl(x.WFL) && !!o.ort, false, "Angaben fehlen")],
      ["Kapitalbedarf und Finanzierung", st(IFP.istZahl(w.R), false, "Finanzierung fehlt")],
      ["Rentabilität", st(IFP.istZahl(w.CF) && !hatAnnahme, IFP.istZahl(w.CF), IFP.istZahl(w.CF) ? "mit Annahme" : "Angaben fehlen")],
      ["So rechnen Banken (inkl. „Was müsste sich ändern?“)", st(erg.gesamt.status !== "unvollstaendig", true, "Ampeln teils grau")],
      ["Zehn-Jahres-Entwicklung", st(!!w.verlauf, true, "Prognose fehlt")],
      ["Unterlagen-Checkliste und offene Punkte", '<span class="badge ok">immer dabei</span>'],
      ["Investor-Kurzprofil", profil ? '<span class="badge ok">dabei (nur lokal)</span>' : '<span class="badge fehlt">entfällt – kein Profil</span>'],
      ["Annahmen und Hinweise", '<span class="badge ok">immer dabei</span>']
    ];
    var ki = o.kiTexte.zusammenfassung || { text: "", an: false, geprueft: false };
    var offenHTML = op.length ? '<div class="hinweis warnung"><b>' + op.length + (op.length === 1 ? " offener Punkt" : " offene Punkte") + ':</b> Die Präsentation wird als <b>„Entwurf“</b> gekennzeichnet, bis alles geklärt ist.<ul>' +
      op.map(function (p) { return "<li>" + esc(p.text) + ' <button class="btn link" data-aktion="' + p.aktion + '"' + (p.feld ? ' data-feld="' + p.feld + '"' : "") + (p.ziel ? ' data-ziel="' + p.ziel + '"' : "") + ">klären</button></li>"; }).join("") + "</ul></div>" :
      '<div class="hinweis ok"><b>Alle Pflichtangaben belegt.</b> Die Präsentation wird ohne „Entwurf“-Vermerk erstellt.</div>';
    var links = "<h2>Objekt-Präsentation für die Bank</h2><p>Immer dasselbe Schema, damit deine Bank jedes Objekt schnell erfasst. Das PDF wird auf deinem Gerät erzeugt, es wird nichts verschickt.</p>" + offenHTML +
      '<div class="karte"><h3>Inhalt: 9 Kapitel, voraussichtlich 6–8 Seiten</h3><ol class="kapitel">' + kap.map(function (k) { return "<li><span>" + esc(k[0]) + "</span>" + k[1] + "</li>"; }).join("") + "</ol>" +
      (profil ? "" : '<p class="klein"><a href="#haushalt">Kurzprofil ausfüllen (freiwillig, bleibt auf diesem Gerät)</a></p>') + "</div>" +
      '<div class="karte"><h3>Zusammenfassung für die Bank <span class="badge ki">KI-Vorschlag</span></h3>' +
      '<label class="checkzeile"><input type="checkbox" data-aktion="ki-text-an"' + (ki.an ? " checked" : "") + "><span>KI-Text in die Präsentation aufnehmen</span></label>" +
      '<div class="feld"><label for="ki-text">Text (bearbeitbar)</label><textarea id="ki-text" data-bereich="kitext">' + esc(ki.text) + "</textarea>" +
      '<div class="hilfe">Erscheint im PDF nur, wenn du ihn geprüft hast – mit dem Vermerk „KI-Textvorschlag (Google Gemini), vom Nutzer geprüft und übernommen“. Die App gleicht die Zahlen im Text mit den berechneten Werten ab. ' + fehlerLink("Zusammenfassung für die Bank (KI-Text)") + '</div></div>' + (ki.ki ? fremdeZahlenHinweis(ki.fremdeZahlen) : "") +
      '<label class="checkzeile"><input type="checkbox" data-aktion="ki-text-geprueft"' + (ki.geprueft ? " checked" : "") + "><span>Ich habe den Text geprüft</span></label>" +
      '<button class="btn" data-aktion="ki-text-vorschlag"' + (kiTextLaeuft.zusammenfassung ? " disabled" : "") + ">" + (kiTextLaeuft.zusammenfassung ? "Gemini schreibt … (meist 5–15 s)" : IFP.KONFIG.makeWebhook ? (ki.text ? "Neuen Vorschlag erzeugen" : "Vorschlag erzeugen") + ' <span class="badge ki">Gemini</span>' : 'Vorschlag erzeugen <span class="badge demo">Demo</span>') + "</button>" + '<p class="klein zweit">Gesendet werden nur Objekt-, Finanzierungs- und Marktdaten – nie Eigenkapital, Einkommen, Haushalt oder Alter.</p></div>';
    var rechts = '<h3 class="gruppen-titel" style="margin-top:0">Vorschau Seite 1</h3>' + vorschauSeite1(erg, entwurf);
    return eigeneHinweis() + '<div class="mit-panel drei"><section>' + links + '</section><aside class="panel immer">' + rechts + '</aside><div class="aktionen"><div class="btn-reihe"><button class="btn primaer" data-aktion="pdf">' + (entwurf ? "Entwurf als PDF erstellen" : "PDF erstellen") + '</button><button class="btn" data-aktion="objekt-speichern">Objekt speichern</button></div></div></div>';
  };

  IFP.ui = { gesamtUebersicht: gesamtUebersicht, kennzahlen: kennzahlen, offenePunkte: offenePunkte, stellschrauben: stellschrauben, feldWertText: feldWertText, flaeche: flaeche, schwelleText: schwelleText, ampelZusatz: ampelZusatz, lueckenText: lueckenText, euro: euro, zahl: zahl, proz: proz };

  function speicherOrt() { return IFP.objekte.modus === "supabase" ? "Supabase (Region EU, Frankfurt) mit pseudonymer Kennung" : "nur auf diesem Gerät"; }
  V.objekte = function () {
    return '<div class="hinweis klein">Speicherort: <b>' + speicherOrt() + "</b>. Gespeichert werden nur Objekt- und Finanzierungsdaten – keine Einkommens-, Haushalts-, Profil- oder Altersdaten, keine Fotos, kein Exposé-Text.</div>" +
      '<div id="objekt-liste" aria-live="polite"><div class="karte flach"><p>Objekte werden geladen …</p></div></div>';
  };
  V.objekte.nach = function () {
    IFP.objekte.liste().then(function (l) {
      var c = document.getElementById("objekt-liste"); if (!c) return;
      if (!l.length) { c.innerHTML = '<div class="karte flach" style="text-align:center"><h2>Noch keine Objekte</h2><p>Prüfe ein Objekt und tippe in der Auswertung auf „Objekt speichern“.</p><a class="btn primaer" href="#start">Objekt prüfen</a></div>'; return; }
      c.innerHTML = l.map(function (o) {
        return '<div class="karte"><div class="objekt-zeile"><div style="flex:1"><h3 style="margin:0">' + esc(o.titel) + '</h3><span class="klein zweit">' + euro(o.kp, 0) + " · gespeichert " + new Date(o.datum).toLocaleDateString("de-DE") + "</span></div>" + ampel(o.gesamt || "unvollstaendig") +
          '</div><p class="klein">' + (o.gruen || 0) + " von " + (o.bewertet || 0) + ' Prüfungen grün</p><div class="btn-reihe"><button class="btn primaer" data-aktion="objekt-oeffnen" data-id="' + esc(o.id) + '">Öffnen</button><button class="btn gefahr" data-aktion="objekt-loeschen" data-id="' + esc(o.id) + '">Löschen</button></div></div>';
      }).join("");
    }).catch(function (e) {
      var c = document.getElementById("objekt-liste"); if (!c) return;
      c.innerHTML = '<div class="hinweis fehler" role="alert"><b>„Meine Objekte“ konnten nicht geladen werden.</b><br>' + esc(e.message) + '<div class="btn-reihe"><button class="btn" data-aktion="neu-laden">Nochmal versuchen</button><a class="btn" href="#daten">Verbindung prüfen</a></div></div>';
    });
  };

  V.einstellungen = function () {
    var a = Z.einstellungen.annahmen, s = Z.einstellungen.schwellen;
    var feld = function (k) {
      var d = IFP.ANNAHMEN_STANDARD[k], wert = IFP.istZahl(a[k]) ? a[k] : d.wert, eigen = IFP.istZahl(a[k]) && a[k] !== d.wert;
      var std = d.einheit === "%" ? proz(d.wert, 1) : d.einheit === "€" ? euro(d.wert, 0) : zahl(d.wert, 1);
      var sp = IFP.ANNAHMEN_SPANNE[k], fm = function (v) { return d.einheit === "%" ? proz(v, 1) : d.einheit === "€" ? euro(v, 0) : zahl(v, 1); };
      var aus = eigen && sp && (wert < sp[0] - 1e-9 || wert > sp[1] + 1e-9);
      return eingabeFeld(k, esc(d.label) + (eigen ? ' <span class="badge annahme">eigene Einstellung</span>' : ""), wert, d.einheit === "x" ? "Faktor" : d.einheit, esc(d.erklaerung) + " Standard: " + std + "." +
        (aus ? '<span class="warn-text" role="status">Außerhalb der üblichen Spanne (' + fm(sp[0]) + " bis " + fm(sp[1]) + "). Gespeichert – wird in Auswertung und PDF als eigene Annahme gekennzeichnet. Bitte mit deiner Bank abgleichen.</span>" : ""), null, "annahme");
    };
    var gruppen = [
      ["Kaufnebenkosten und Bank", "Notar, Beleihungswert, Mietausfall, Stresstest", ["NOT", "SA", "MAW", "ZUSCHLAG_ANSCHLUSS"]],
      ["Prognosen und Ziel", "Wert- und Mietsteigerung, Zielrendite", ["WS", "MS", "ZR"]],
      ["Haushaltsrechnung (freiwillig)", "Mietanrechnung und Lebenshaltung", ["MA", "LHP1", "LHP2", "LHPK"]],
      ["Beleihungswert – zweite Sicht", "Ausstattungsfaktoren", ["AF_EINFACH", "AF_MITTEL", "AF_GUT"]]
    ];
    var ann = gruppen.map(function (g, i) {
      var nEigen = g[2].filter(function (k) { return IFP.istZahl(a[k]) && a[k] !== IFP.ANNAHMEN_STANDARD[k].wert; }).length;
      return '<details class="gruppe"' + (i === 0 ? " open" : "") + "><summary>" + esc(g[0]) + ' <span class="klein zweit">· ' + esc(g[1]) + "</span>" + (nEigen ? ' <span class="badge annahme">' + nEigen + " geändert</span>" : "") + '</summary><div class="posten"><div class="raster-2">' + g[2].map(feld).join("") + "</div></div></details>";
    }).join("");
    var sch = ["LTV_BANK", "DSCR", "BMR", "CF", "KPF"].map(function (k) {
      var d = IFP.SCHWELLEN_STANDARD[k], e = s[k] || {}, ein = d.einheit === "%" ? "%" : d.einheit === "€" ? "€" : "Wert";
      var milder = ["gruen", "gelb"].some(function (g) { return IFP.istZahl(e[g]) && Math.abs(e[g] - d[g]) > 1e-9 && (d.richtung === "hoch" ? e[g] < d[g] : e[g] > d[g]); });
      return '<fieldset class="karte flach"><legend><b>' + esc(d.label) + "</b></legend>" + (milder ? '<p class="warn-text" role="status">Milder als der Standard – die Ampel wird dadurch eher grün. Wird in Auswertung und PDF als eigene Einstellung gekennzeichnet.</p>' : "") + "<div class=\"raster-2\">" +
        eingabeFeld("s-" + k + "-gruen", "Grenze gut", IFP.istZahl(e.gruen) ? e.gruen : d.gruen, ein, "Standard: " + (d.einheit === "%" ? proz(d.gruen, 1) : zahl(d.gruen, 2)), null, "schwelle") +
        eingabeFeld("s-" + k + "-gelb", "Grenze kritisch", IFP.istZahl(e.gelb) ? e.gelb : d.gelb, ein, "Standard: " + (d.einheit === "%" ? proz(d.gelb, 1) : zahl(d.gelb, 2)), null, "schwelle") + "</div></fieldset>";
    }).join("");
    return "<h2>Bank-Annahmen</h2><p>Alle Werte sind einstellbare Modellannahmen, keine verbindlichen Bankwerte. Frag deine Bank nach ihren Werten.</p>" + eigeneHinweis().replace(' <a href="#einstellungen">Ändern</a>', "") + ann +
      '<h2 style="margin-top:1.5rem">Ampel-Schwellen</h2><p class="klein">Geänderte Schwellen werden in der Auswertung als „eigene Einstellung“ neben dem Standard gezeigt.</p><details class="gruppe"><summary>Schwellen der 5 Pflichtprüfungen mit Zahlenwert</summary><div class="posten">' + sch + "</div></details>" +
      '<div class="btn-reihe"><button class="btn" data-aktion="annahmen-reset">Alles auf Standard zurücksetzen</button></div>' +
      '<h2 style="margin-top:2rem">Darstellung</h2><div class="karte"><fieldset style="border:0;padding:0"><legend class="sr-only">Darstellung</legend>' +
      [["hell", "Hell (Standard)"], ["dunkel", "Dunkel"], ["system", "Wie im System"]].map(function (t) { return '<label class="option"><input type="radio" name="theme" data-aktion="theme" value="' + t[0] + '"' + (Z.einstellungen.theme === t[0] ? " checked" : "") + ">" + t[1] + "</label>"; }).join("") +
      '</fieldset><p class="klein zweit">„Wie im System“ folgt der Einstellung deines Geräts. Die Bank-Präsentation (Vorschau und PDF) ist immer hell, damit sie gedruckt und von der Bank gut gelesen werden kann.</p></div>';
  };

  V.haushalt = function () {
    var h = Z.lokal.haushalt, p = Z.lokal.profil;
    return '<div class="hinweis"><b>Nur auf diesem Gerät.</b> Diese Angaben sind freiwillig, gehen nie an die KI und werden nicht in „Meine Objekte“ gespeichert. Ohne sie bleibt die Haushaltsprüfung „nicht bewertet“.</div>' +
      '<div class="karte"><h3>Haushaltsrechnung</h3><div class="raster-2">' +
      eingabeFeld("NE", "Haushaltsnettoeinkommen", h.NE, "€/Monat", "Alle Erwachsenen im Haushalt zusammen, netto pro Monat. Ohne Mieteinnahmen – die stehen im nächsten Feld.", null, "haus") + eingabeFeld("MB", "Mieteinnahmen aus bestehenden Objekten (kalt)", h.MB, "€/Monat", "Wird wie die neue Miete nur anteilig angerechnet (Annahme „Anrechnung der Miete“, Standard 70 %). Kreditraten dafür bei „Bestehende Kreditraten“. Leer oder 0, wenn keine.", null, "haus") + eingabeFeld("BR", "Bestehende Kreditraten", h.BR, "€/Monat", "0 eintragen, wenn keine.", null, "haus") +
      eingabeFeld("WK", "Eigene Wohnkosten (Miete/Rate)", h.WK, "€/Monat", "Kaltmiete bzw. Kreditrate deiner eigenen Wohnung, ohne Strom. Weitere Lebenshaltungskosten rechnet die App pauschal (Bank-Annahmen).", null, "haus") + eingabeFeld("ERW", "Erwachsene im Haushalt", h.ERW, "Personen", null, null, "haus") +
      eingabeFeld("KINDER", "Kinder", h.KINDER, "Kinder", "Leer lassen oder 0, wenn keine Kinder.", null, "haus") + "</div></div>" +
      '<div class="karte"><h3>Alter und Rente (freiwillig)</h3><p class="klein zweit">Für die Kennzahl „Restschuld bei Rente“. Dieselben Felder findest du auch im Schritt Finanzierung – die Werte sind dort und hier gleich.</p><div class="raster-2">' +
      eingabeFeld("ALT", "Dein Alter heute", Z.lokal.alter.ALT, "Jahre", "Bleibt nur auf diesem Gerät.", null, "alter") +
      eingabeFeld("RENT", "Geplanter Rentenbeginn mit", Z.lokal.alter.RENT, "Jahren", "Für die Restschuld bei Rentenbeginn.", null, "alter") + "</div></div>" +
      '<div class="karte"><h3>Investor-Kurzprofil für die Präsentation (optional)</h3><label class="checkzeile"><input type="checkbox" data-aktion="profil-an"' + (p.aktiv ? " checked" : "") + "><span>Kurzprofil in die Präsentation aufnehmen</span></label>" +
      ["name:Name", "objekte:Bestehende Objekte (Wohnungen, die dir schon gehören: Anzahl, Orte)", "bank:Hausbank", "notiz:Kurze Notiz"].map(function (x) { var k = x.split(":"); return '<div class="feld"><label for="pr-' + k[0] + '">' + k[1] + '</label><input id="pr-' + k[0] + '" type="text" data-bereich="profil" data-feld="' + k[0] + '" value="' + esc(p[k[0]]) + '"></div>'; }).join("") + "</div>" +
      haushaltWeiter();
  };

  function haushaltWeiter() {
    var o = Z.objekt, hatErgebnis = o && o.bestaetigt;
    return '<div class="btn-reihe">' + (hatErgebnis
      ? '<button class="btn primaer" data-aktion="gehe" data-ziel="auswertung">Weiter zur Auswertung</button><button class="btn" data-aktion="gehe" data-ziel="finanzierung">Zurück zur Finanzierung</button>'
      : '<button class="btn primaer" data-aktion="gehe" data-ziel="start">Weiter zu „Objekt prüfen“</button>') +
      '</div><p class="klein zweit">Deine Eingaben werden automatisch auf diesem Gerät gespeichert.</p>';
  }

  V.transparenz = function () {
    return '<div class="karte"><h2 style="margin-top:0">Kurz gesagt</h2><ul><li><b>Deine Zahlen zu Einkommen, Haushalt und Alter bleiben auf deinem Gerät.</b></li><li>Nur der Text des Exposés geht – wenn du zustimmst – an die KI. Die KI liest nur Angaben aus und rechnet nie.</li><li>Gespeicherte Objekte liegen auf einem Server in Frankfurt, ohne deinen Namen, und werden nach 6 Monaten automatisch gelöscht.</li><li>Du kannst jederzeit alles herunterladen oder löschen: <a href="#daten">Meine Daten</a>.</li></ul><p class="klein zweit" style="margin:0">Die Details stehen unten.</p></div>' +
      '<h2>Über diesen Prototyp</h2><div class="karte"><p><b>Immo Finanz Pilot</b> ist ein Prototyp aus einem Abschlussprojekt der Weiterbildung „KI-Anwendungsspezialist“ (Syntax Institut). Version ' + IFP.VERSION + ".</p>" +
      "<p><b>Anbieter / Impressum:</b><br>Mike Reichenbach<br>Werrabronner Straße 8<br>76229 Karlsruhe<br>E-Mail: <a href=\"mailto:mike.reichenbach@tn.syntax-institut.de\">mike.reichenbach@tn.syntax-institut.de</a></p><p><a href=\"../impressum.html\">Impressum</a> · <a href=\"../datenschutz.html\">Datenschutzerklärung</a></p>" +
      "<p><b>Was die App nicht ist:</b> keine Finanz-, Steuer- oder Rechtsberatung · keine Darlehensvermittlung · verkauft nichts · verdient nicht an Finanzierungen.</p></div>" +
      '<h2>Datenfluss</h2><div class="datenfluss"><div class="box"><b>1 · Dein Gerät</b><br><span class="klein">PDF wird hier in Text umgewandelt</span></div><div class="box"><b>2 · Make</b> <span class="klein">(Automatisierungs-Dienst)</span><br><span class="klein">leitet nur den Exposé-Text weiter</span></div><div class="box"><b>3 · KI-Dienst (Gemini)</b><br><span class="klein">liest Angaben aus, rechnet nie</span></div><div class="box lokal"><b>Bleibt auf dem Gerät</b><br><span class="klein">Einkommen, Haushalt, Alter, Profil, Fotos</span></div></div>' +
      '<div class="karte" style="margin-top:1rem"><h3>Speicherung</h3><ul><li>Entwurf und Einstellungen: im Browser dieses Geräts.</li><li>„Meine Objekte“: in <b>Supabase</b> (Datenbank-Dienst, Server in Frankfurt) unter einer <b>pseudonymen Kennung</b> (zufällige Nummer statt Name, ohne Login) – nur Objekt- und Finanzierungsdaten mit kurzen Belegstellen aus dem Exposé (max. ca. 120 Zeichen). Jede Kennung sieht nur ihre eigenen Objekte. <b>Automatische Löschung 6 Monate nach der letzten Änderung</b>; vorher jederzeit unter „Meine Daten“.</li><li>Exposé-Text: wird von der App nicht gespeichert, nur kurze Belegstellen (siehe oben). Nach Anbindung der KI kann er kurzzeitig im Make-Ausführungsprotokoll stehen; die Frist wird vor der Live-Anbindung festgelegt und hier genannt.</li><li>KI-Dienst: geplant ist Google Gemini über Make im <b>bezahlten Tarif mit Datenschutz-Zusatz – Eingaben werden nicht zum Training genutzt</b>. Trotzdem geht nur der Exposé-Text an die KI, den du vorher sehen und kürzen kannst – nie Einkommen, Haushalt, Alter, Profil oder Fotos. Seit Version 0.8.0 ist die Live-KI für eigene Exposés angeschlossen; das Beispiel-Exposé nutzt weiter eine vorbereitete Demo-Antwort ohne Senden.</li><li>Rechenregeln: in der Projektdokumentation offengelegt (Formel-Spezifikation, Stand ' + IFP.SPEZ.replace("03 ", "") + ') – alle Werte rechnet die App selbst.</li></ul><p><a href="#daten">Daten exportieren oder löschen</a> · <a href="../datenschutz.html">Datenschutzerklärung</a></p></div>' +
      '<div class="karte"><h3>Was die KI tut – und was nicht</h3><ul><li>Liest Angaben aus dem Exposé und zeigt die Fundstelle im Originalwortlaut.</li><li>Zeigt fehlende Unterlagen und Widersprüche.</li><li>Erklärt berechnete Kennzahlen und schlägt bearbeitbare Texte vor.</li><li><b>Rechnet nie</b>, erfindet keine fehlenden Werte, Vergleichspreise oder Fundstellen.</li></ul>' +
      '<h3 id="ki-genauigkeit">Wie genau liest die KI?</h3><p class="klein">Gemessen im Projekt (30.11.2026) mit <b>3 Exposés</b> (1 erfundenes, 2 echte): <b>39 von 39 Werten</b> richtig ausgelesen oder richtig als „fehlt“/Widerspruch erkannt, <b>36 von 39 Fundstellen</b> wörtlich im Exposé-Text gefunden (92 %). Das ist eine <b>kleine Stichprobe</b> – bei anderen Exposés (Tabellen, Scans) kann die KI sich irren. Darum prüfst du jeden Wert, und die App gleicht jede Fundstelle selbst mit dem Text ab.</p>' +
      '<p class="klein">' + fehlerLink("Transparenz-Seite") + '</p><p class="klein">KI-Inhalte sind gekennzeichnet. Diese Kennzeichnung ist eine Produktentscheidung und keine Bestätigung rechtlicher Konformität.</p></div>' +
      '<div class="karte flach"><h3>Haftung</h3><p class="klein">Alle Berechnungen beruhen auf deinen Eingaben und vereinfachten Modellannahmen. Keine Gewähr für Richtigkeit oder Bankzusagen.</p></div>' +
      '<div class="karte flach"><h3>Datenquellen</h3><p class="klein">Bundesland aus der PLZ: feste Liste auf deinem Gerät, erstellt aus dem Paket „german-metadata“ (MIT-Lizenz). Daten © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap-Mitwirkende</a> (ODbL) und <a href="https://www.govdata.de" target="_blank" rel="noopener">GovData</a> (Datenlizenz Deutschland – Namensnennung 2.0). Keine KI, keine Übertragung.</p></div>';
  };

  V.daten = function () {
    var ein = Z.einstellungen.kiEinwilligung;
    return '<div class="karte"><h3>Daten exportieren</h3><p>Lädt alle in dieser App gespeicherten Daten als JSON-Datei (maschinenlesbares Textformat) herunter – auch die lokalen.</p><button class="btn" data-aktion="export">„Meine Daten“ herunterladen</button></div>' +
      '<div class="karte"><h3>Speicherung prüfen</h3><p>Speicherort für „Meine Objekte“: <b>' + speicherOrt() + '</b></p><button class="btn" data-aktion="verbindung-pruefen">Verbindung prüfen</button><div id="pruef-ergebnis" aria-live="polite"></div></div>' +
      '<div class="karte"><h3>KI-Zustimmung</h3><p>Aktueller Stand: <b>' + (ein === true ? "erteilt" : ein === false ? "abgelehnt" : "noch nicht gefragt") + "</b></p>" + (ein !== null ? '<button class="btn" data-aktion="ki-widerruf">Zustimmung zurücksetzen</button>' : "") + "</div>" +
      '<div class="karte"><h3>Alles löschen</h3><p>Löscht Entwurf, Einstellungen und lokale Daten auf diesem Gerät sowie deine pseudonyme Kennung samt aller „Meine Objekte“ in Supabase.</p><button class="btn gefahr" data-aktion="alles-loeschen">Alle Daten löschen</button></div>';
  };

  V.mehr = function () {
    return '<div class="start-optionen">' + [["einstellungen", "Bank-Annahmen & Einstellungen", "Schwellen, Annahmen, Darstellung"], ["haushalt", "Haushalt & Kurzprofil", "freiwillig, nur lokal"], ["transparenz", "Über die App & Transparenz", "Betreiber, Datenfluss, KI"], ["daten", "Meine Daten", "Export und Löschen"], ["hilfe", "Hilfe & Begriffe", "Einführung, Glossar"]]
      .map(function (x) { return '<a class="start-option" href="#' + x[0] + '" style="text-decoration:none"><b>' + x[1] + '</b><span class="klein">' + x[2] + "</span></a>"; }).join("") + "</div>";
  };
  V.hilfe = function () {
    return '<div class="btn-reihe"><button class="btn" data-aktion="ob-neu">Einführung erneut ansehen</button><a class="btn" href="#transparenz">Transparenz</a></div><h2 style="margin-top:1.5rem">Begriffe</h2>' +
      Object.keys(IFP.GLOSSAR).map(function (k) { return '<div class="karte flach"><h3>' + esc(k) + '</h3><p class="klein" style="margin:0">' + esc(IFP.GLOSSAR[k]) + "</p></div>"; }).join("");
  };

  /* ---------- Rendern ---------- */
  function render() {
    var r = route();
    if (r === "einwilligung" && Z.einstellungen.kiEinwilligung !== null) r = "import";
    if (letzteRoute === "onboarding" && r !== "onboarding" && !Z.einstellungen.onboardingGesehen) { Z.einstellungen.onboardingGesehen = true; onboardingSchritt = 0; speichern(); } // Nutzertest W9T4, Punkt 8a
    var neueSeite = r !== letzteRoute; letzteRoute = r;
    if (r !== "pruefen") rueckZiel = null;
    rahmen(r, V[r]());
    if (V[r].nach) V[r].nach();
    if (neueSeite) seitenAnfang();
  }
  /* Seitenwechsel: nach oben und Fokus auf die Überschrift – außer bei gezielten Sprüngen (Nutzertest W9T4, Punkt 3) */
  function seitenAnfang() {
    var ziel = sprungZiel && document.getElementById(sprungZiel); sprungZiel = null;
    if (ziel) {
      if (window.innerWidth < 1100) ziel.scrollIntoView({ block: "start" }); else window.scrollTo(0, 0);
      var h = ziel.querySelector("h3"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      return;
    }
    window.scrollTo(0, 0);
    var kt = document.getElementById("kopf-titel"); if (kt) { kt.setAttribute("tabindex", "-1"); kt.focus({ preventScroll: true }); }
  }
  /* Hinweis „Gerechnet mit X eigenen Annahmen“ (Nutzertest W9T4, Punkt 1) */
  function eigeneHinweis() {
    var l = IFP.eigeneEinstellungen(); if (!l.length) return "";
    var warn = l.some(function (x) { return x.ausserhalb; });
    return '<div class="hinweis' + (warn ? " warnung" : "") + '"><b>Gerechnet mit ' + l.length + (l.length === 1 ? " eigenen Annahme" : " eigenen Annahmen") + ":</b> " + esc(l.map(function (x) { return x.text; }).join(" · ")) + "." +
      (warn ? " <b>Mindestens ein Wert liegt außerhalb der üblichen Spanne oder ist milder als der Standard.</b> Die Ampeln können dadurch zu gut aussehen." : "") + ' <a href="#einstellungen">Ändern</a></div>';
  }

  /* ---------- Dialoge & Meldungen ---------- */
  function toast(t) { document.querySelectorAll(".toast").forEach(function (x) { x.remove(); }); var d = document.createElement("div"); d.className = "toast"; d.setAttribute("role", "status"); d.textContent = t; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3500); }
  function dialog(titel, html, knoepfe) {
    var d = document.getElementById("dialog");
    d.innerHTML = '<div class="d-inhalt"><h2 id="d-titel">' + esc(titel) + "</h2>" + html + '</div><div class="d-fuss">' + knoepfe.map(function (k, i) { return '<button class="btn' + (k.gefahr ? " gefahr" : k.primaer ? " primaer" : "") + '" data-i="' + i + '">' + esc(k.text) + "</button>"; }).join("") + "</div>";
    d.setAttribute("aria-labelledby", "d-titel");
    d.querySelectorAll(".d-fuss button").forEach(function (b) { b.onclick = function () { d.close(); var k = knoepfe[+b.dataset.i]; if (k.aktion) k.aktion(); }; });
    if (d.showModal) d.showModal(); else d.setAttribute("open", "");
  }
  IFP.toast = toast;

  function speichern() { if (!IFP.sichern()) toast("Speichern im Browser nicht möglich – Eingaben gehen beim Schließen verloren."); }

  /* ---------- Werte einlesen ---------- */
  function zahlAus(s) { if (s === null || s === undefined) return null; s = String(s).trim().replace(/\s|€|%/g, ""); if (!s) return null; if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); /* „139.000“ = Tausenderpunkt (27.11.2026) */ var n = parseFloat(s); return isFinite(n) ? n : NaN; }

  /* Übernimmt eine Auslese-Antwort (Demo oder echte KI) in ein neues Objekt.
     Jede Fundstelle wird lokal gegen den Exposé-Text geprüft; nicht nachweisbare Werte werden „unsicher“. */
  var TEXTFELDER = { ORT: 1, ENERGIE: 1, VERMIETET: 1 }, UNTERLAGEN_STATUS = { enthalten: 1, erwaehnt: 1, fehlt: 1 };
  function kiZahl(v, id) { if (TEXTFELDER[id]) return v === null || v === undefined ? null : String(v); if (typeof v === "number") return isFinite(v) ? v : null; var n = zahlAus(v); return n === null || isNaN(n) ? null : n; }
  function kurz(z) { return z === null || z === undefined ? null : String(z).slice(0, 160); }
  function antwortUebernehmen(d, seiten, quelle) {
    IFP.neuesObjekt(); var o = Z.objekt;
    o.quelle = quelle; o.adresse = d.adresse ? String(d.adresse) : "";
    var qOrt = d.felder.ORT || {};
    o.ort = (qOrt.wert && String(qOrt.wert)) || "";
    o.plz = IFP.plzAusText(o.adresse) || IFP.plzAusText(qOrt.zitat || "");
    /* D1: Bundesland regelbasiert aus der PLZ – gelb nur, wenn PLZ fehlt, unbekannt ist, PLZ und Ort sich widersprechen oder der Ort mehrdeutig ist */
    o.ortPruefung = IFP.ortPruefen(o.plz, o.ort); o.bundesland = o.ortPruefung.bundesland || ""; o.bundeslandAbgeleitet = o.ortPruefung.status !== "eindeutig";
    IFP.FELDER.forEach(function (def) {
      var k = def.id, q = d.felder[k], f = o.felder[k]; if (!f || !q || typeof q !== "object") return;
      f.herkunft = "ki";
      if (Array.isArray(q.kandidaten) && q.kandidaten.length) {
        f.kandidaten = q.kandidaten.map(function (c) { var t = IFP.fundstelleSuchen(c.zitat || "", seiten); return { wert: kiZahl(c.wert, k), seite: t.seite || c.seite || null, ort: c.ort || "", zitat: kurz(c.zitat), geprueft: t.gefunden }; })
          .filter(function (c) { return c.wert !== null; });
        if (f.kandidaten.length > 1 || q.unsicher) { f.unsicher = true; f.grund = q.grund || "Im Exposé stehen verschiedene Angaben."; f.pruefung = q.pruefung || null; f.zustand = "wert"; f.wert = null; return; }
        if (f.kandidaten.length === 1) q = f.kandidaten[0]; f.kandidaten = null;
      }
      var w = kiZahl(q.wert, k);
      if (w === null || q.nichtGefunden) { f.zustand = "leer"; f.hinweis = q.hinweisRechnung || null; return; }
      f.wert = w; f.exposeWert = w; f.zustand = "wert"; f.zusatz = q.zusatz || null;
      if (q.zitat) {
        var tr = IFP.fundstelleSuchen(q.zitat, seiten);
        f.fundstelle = { seite: tr.seite || q.seite || null, ort: q.ort || "", zitat: kurz(q.zitat), verteilt: !!tr.verteilt }; f.fundstelleGeprueft = tr.gefunden;
        if (!tr.gefunden) { f.unsicher = true; f.grund = "Die angegebene Fundstelle steht nicht im Exposé-Text."; f.kandidaten = [{ wert: w, seite: q.seite || null, ort: q.ort || "", zitat: kurz(q.zitat) }]; }
      } else if (quelle === "ki") { f.unsicher = true; f.grund = "Die KI hat keine Fundstelle genannt – bitte im Exposé nachsehen."; f.kandidaten = [{ wert: w, seite: q.seite || null, ort: q.ort || "", zitat: "" }]; }
    });
    var unt = {}; IFP.UNTERLAGEN.forEach(function (g) { g.posten.forEach(function (u) { var s = d.unterlagen && d.unterlagen[u.id]; if (UNTERLAGEN_STATUS[s]) unt[u.id] = s; }); });
    o.unterlagen = Object.assign({}, unt); o.unterlagenKI = Object.assign({}, unt); o.fundstellenUnterlagen = {};
    Object.keys(d.fundstellenUnterlagen || {}).forEach(function (k) { var z = d.fundstellenUnterlagen[k]; if (typeof z === "string" && IFP.fundstelleSuchen(z, seiten).gefunden) o.fundstellenUnterlagen[k] = kurz(z); else { o.unterlagen[k] = "fehlt"; o.unterlagenKI[k] = "fehlt"; } });
    o.warnungen = (Array.isArray(d.warnungen) ? d.warnungen : []).slice(0, 5).filter(function (x) { return x && x.titel; })
      .map(function (x) { return { feld: x.feld || null, titel: String(x.titel), zitat: kurz(x.zitat) || "", erklaerung: String(x.erklaerung || "") }; });
    o.finanzierung = { EK: 30000, i: 0.038, t: 0.02, ZB: 10, REN: null, BEG: "" };
    gewaehltesFeld = "KP"; speichern();
  }
  function demoLaden(seiten) {
    seiten = seiten || IFP.DEMO_E3_SEITEN;
    IFP.sitzung.exposeSeiten = seiten; if (!IFP.sitzung.exposeName) IFP.sitzung.exposeName = "Beispiel-Exposé Leipzig (fiktiv)";
    antwortUebernehmen(IFP.DEMO_E3, seiten, "demo");
  }

  /* Echte KI: App → Make-Webhook → Gemini (Schnittstelle siehe Doku 32/34). Gesendet wird NUR der Exposé-Text. */
  var kiLaeuft = false;
  function kiFehler(code, text) { var e = new Error(text); e.code = code; return e; }
  /* Gemeinsamer Versand an den Make-Webhook (alle drei Wege). Liefert das geprüfte Antwortobjekt j. */
  function kiSenden(aufgabe, daten, maxZeichen) {
    var K = IFP.KONFIG;
    if (!K.makeWebhook) return Promise.reject(kiFehler("AUS", "Die Live-KI ist in dieser Version nicht eingerichtet."));
    var body = JSON.stringify({ v: "1", aufgabe: aufgabe, token: K.makeToken, appVersion: IFP.VERSION.split(" ")[0], daten: daten });
    if (maxZeichen && body.length > maxZeichen) return Promise.reject(kiFehler("ZU_GROSS", "Die Anfrage ist zu groß."));
    var ctrl = window.AbortController ? new AbortController() : null, timer = ctrl ? setTimeout(function () { ctrl.abort(); }, K.kiZeitlimitMs || 45000) : null;
    return fetch(K.makeWebhook, { method: "POST", headers: { "Content-Type": "text/plain" }, signal: ctrl ? ctrl.signal : undefined, body: body })
      .catch(function (e) { throw kiFehler(e && e.name === "AbortError" ? "ZEIT" : "NETZ", e && e.name === "AbortError" ? "Die KI hat nicht rechtzeitig geantwortet (über " + Math.round((K.kiZeitlimitMs || 45000) / 1000) + " Sekunden)." : "Keine Verbindung zum KI-Dienst. Bist du online?"); })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        return r.text().then(function (t) {
          var j = null; try { j = JSON.parse(t); } catch (e) { throw kiFehler("FORMAT", "Die Antwort der KI war nicht lesbar (HTTP " + r.status + ")."); }
          if (!r.ok || !j || j.ok !== true) throw kiFehler((j && j.fehler && j.fehler.code) || "HTTP" + r.status, (j && j.fehler && j.fehler.text) || "Der KI-Dienst hat die Anfrage abgelehnt (HTTP " + r.status + ").");
          if (!j.ergebnis || typeof j.ergebnis !== "object") throw kiFehler("FORMAT", "Die Antwort der KI enthält kein Ergebnis.");
          return j;
        });
      });
  }

  /* Daten für Einordnung und Bank-Text: NUR Objekt-, Finanzierungs- und Marktdaten als angezeigte Texte.
     Bewusst NICHT: Eigenkapital, Einkommen, Haushalt, Alter, Profil, Rente (Kennzahlen HUE, RS_RENTE, EK_KNK entfallen). */
  var KI_OHNE = { HUE: 1, RS_RENTE: 1, EK_KNK: 1 };
  var AMPELWORT = { gruen: "gut", gelb: "mittel", rot: "kritisch", unvollstaendig: "unvollstaendig", nichtbewertet: "nichtbewertet" };
  function ohneHtml(s) { return String(s === null || s === undefined ? "" : s).replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); }
  IFP.kiKontext = function () {
    var o = Z.objekt, erg = IFP.ergebnis(), w = erg.werte, x = IFP.eingaben().e, f = o.felder, ref = IFP.referenz(o);
    var fw = function (id) { var d = IFP.FELDER.filter(function (q) { return q.id === id; })[0]; return d && f[id] && f[id].zustand !== "leer" ? ohneHtml(feldWertText(d, f[id])) + (f[id].zustand === "annahme" ? " (Annahme)" : "") : "fehlt"; };
    var m = function (r) { return r ? { wert: euro(r.wert) + "/m²", beschreibung: r.text, quelle: r.quelle, stand: r.stand } : null; };
    return {
      objekt: { ort: (o.ort || "") + (o.bundesland ? ", " + o.bundesland : ""), kaufpreis: fw("KP"), wohnflaeche: fw("WFL"), zimmer: fw("ZI"), baujahr: fw("BJ"), kaltmiete: fw("KM"), hausgeld: fw("HG"), hausgeld_nicht_umlagefaehig: fw("HG_nu"), vermietung: fw("VERMIETET"), energie: fw("ENERGIE") },
      finanzierung: { darlehen: euro(w.D, 0), zins: proz(x.i, 2), tilgung: proz(IFP.istZahl(w.t_eff) ? w.t_eff : x.t, 2), zinsbindung: IFP.istZahl(x.ZB) ? x.ZB + " Jahre" : "fehlt", rate_monat: euro(w.R) },
      kennzahlen: IFP.ui.kennzahlen(erg).filter(function (k) { return !KI_OHNE[k.id]; }).map(function (k) { return { titel: k.titel, wert: ohneHtml(k.wert), zusatz: ohneHtml(k.unter), ampel: k.ampel ? (AMPELWORT[k.ampel.status] || k.ampel.status) : "ohne Ampel" }; }),
      gesamturteil: (AMPELWORT[erg.gesamt.status] || erg.gesamt.status) + (erg.gesamt.vorbehalt ? " (unter Vorbehalt, mit Annahme)" : ""),
      markt: ref ? { kaufpreis_m2_referenz: m(ref.kaufpreisM2), miete_m2_referenz: m(ref.mieteM2) } : "keine Referenzwerte hinterlegt",
      eigeneAnnahmen: IFP.eigeneEinstellungen().map(function (e) { return e.text; }),
      offenePunkte: offenePunkte().map(function (p) { return p.text; }),
      hinweiseAusExpose: (o.warnungen || []).map(function (h) { return h.titel; })
    };
  };
  /* M7: Zahlen im KI-Text mit den gesendeten Daten abgleichen (Zahlen, die nicht in den Daten stehen = Warnung) */
  function zahlenAus(s) { return (String(s).match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) || []).map(function (t) { return { roh: t, n: parseFloat(t.replace(/\./g, "").replace(",", ".")) }; }); }
  IFP.kiZahlenPruefen = function (text, daten) {
    var bekannt = {}; zahlenAus(JSON.stringify(daten)).forEach(function (z) { bekannt[z.n] = 1; });
    var fremd = []; zahlenAus(text).forEach(function (z) { if (!bekannt[z.n] && fremd.indexOf(z.roh) < 0) fremd.push(z.roh); });
    return fremd;
  };
  function kiTextHolen(aufgabe) {
    var daten = IFP.kiKontext(), json = JSON.stringify(daten);
    return kiSenden(aufgabe, { json: json }, 20000).then(function (j) {
      var t = j.ergebnis && typeof j.ergebnis.text === "string" ? j.ergebnis.text.trim() : "";
      if (!t) throw kiFehler("FORMAT", "Die Antwort der KI enthält keinen Text.");
      return { text: t, punkte: Array.isArray(j.ergebnis.punkte) ? j.ergebnis.punkte.slice(0, 4).map(String) : [], modell: j.modell || "", fremdeZahlen: IFP.kiZahlenPruefen(t + " " + (j.ergebnis.punkte || []).join(" "), daten), stand: json, zeit: new Date().toISOString() };
    });
  }
  function kiZustimmungDann(weiter) {
    if (Z.einstellungen.kiEinwilligung === true) { weiter(); return; }
    dialog("KI-Text erzeugen – deine Zustimmung", "<p>Dafür sendet die App <b>Objekt-, Finanzierungs- und Marktdaten</b> (z. B. Kaufpreis, Miete, Zins, Rate, Kennzahlen mit Ampel) an <b>Make</b> und <b>Google Gemini</b> (bezahlter Tarif, kein Training). <b>Nie</b> gesendet werden Eigenkapital, Einkommen, Haushalt, Alter, Profil oder Fotos.</p><p class=\"klein\">Speicherdauer: Make 7 Tage, Google begrenzte Zeit zur Missbrauchserkennung. Widerruf unter „Meine Daten“. Nur für Volljährige.</p>",
      [{ text: "Zustimmen und erzeugen", primaer: true, aktion: function () { Z.einstellungen.kiEinwilligung = true; speichern(); weiter(); } }, { text: "Abbrechen" }]);
  }
  var kiTextLaeuft = {};
  function kiTextStarten(aufgabe, fertig) {
    if (kiTextLaeuft[aufgabe]) return;
    if (!IFP.KONFIG.makeWebhook) { toast("Die Live-KI ist in dieser Version nicht eingerichtet."); return; }
    kiZustimmungDann(function () {
      kiTextLaeuft[aufgabe] = true; render();
      kiTextHolen(aufgabe).then(function (r) { kiTextLaeuft[aufgabe] = false; fertig(r); speichern(); render(); toast(r.fremdeZahlen.length ? "Fertig – bitte die markierten Zahlen prüfen." : "Fertig – bitte prüfen."); })
        .catch(function (e) { kiTextLaeuft[aufgabe] = false; render(); dialog("KI-Text nicht erzeugt", "<p>" + esc(e.message || "Unbekannter Fehler.") + "</p>" + (e.code ? '<p class="klein zweit">Fehlercode: ' + esc(e.code) + "</p>" : ""), [{ text: "OK", primaer: true }]); });
    });
  }
  function fremdeZahlenHinweis(l) { return l && l.length ? '<div class="hinweis warnung klein" role="alert"><b>Bitte prüfen:</b> Diese Zahlen stehen nicht in den berechneten Werten: ' + l.map(esc).join(", ") + ". Die KI könnte sie sich ausgedacht oder umgerechnet haben.</div>" : ""; }
  function kiEinordnungBox() {
    var o = Z.objekt, e = o.kiTexte && o.kiTexte.einordnung, laeuft = kiTextLaeuft.einordnung;
    var veraltet = e && e.stand && e.stand !== JSON.stringify(IFP.kiKontext());
    var knopf = '<button class="btn" data-aktion="ki-einordnung"' + (laeuft ? " disabled" : "") + ">" + (laeuft ? "Gemini schreibt … (meist 5–15 s)" : e ? "Neu erzeugen" : "KI-Einordnung erzeugen") + "</button>";
    if (!IFP.KONFIG.makeWebhook) return '<div class="hinweis ki"><b>KI-Einordnung</b> <span class="badge demo">nicht eingerichtet</span></div>';
    return '<div class="karte ki-box"><h3>KI-Einordnung <span class="badge ki">KI-generiert · Google Gemini</span></h3>' +
      (e ? (veraltet ? '<div class="hinweis klein"><b>Veraltet:</b> Seit dieser Einordnung haben sich Werte geändert. Bitte neu erzeugen.</div>' : "") +
        "<p>" + esc(e.text) + "</p>" + (e.punkte && e.punkte.length ? '<p class="klein"><b>Als Nächstes klären:</b></p><ul class="klein">' + e.punkte.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "") +
        fremdeZahlenHinweis(e.fremdeZahlen) + '<p class="klein zweit">Die KI erklärt nur die Werte, die die App berechnet hat. Keine Finanzberatung. Erzeugt ' + new Date(e.zeit).toLocaleString("de-DE") + ". " + fehlerLink("KI-Einordnung, Auswertung") + "</p>"
        : '<p class="klein">Lass dir die Kennzahlen, Ampeln und den Marktvergleich in Klartext erklären. Gesendet werden nur Objekt-, Finanzierungs- und Marktdaten – nie Eigenkapital, Einkommen, Haushalt oder Alter.</p>') +
      '<div class="btn-reihe">' + knopf + "</div></div>";
  }
  IFP.kiAuslesen = function (seiten) {
    var K = IFP.KONFIG;
    if (!K.makeWebhook) return Promise.reject(kiFehler("AUS", "Die Live-KI ist in dieser Version nicht eingerichtet."));
    var markiert = seiten.map(function (s, i) { return "=== Seite " + (i + 1) + " ===\n" + String(s).trim(); });
    if (markiert.join("\n").length > (K.kiMaxZeichen || 60000)) return Promise.reject(kiFehler("ZU_GROSS", "Der Text ist zu lang (mehr als " + zahl(K.kiMaxZeichen || 60000, 0) + " Zeichen). Bitte nur die wichtigen Seiten einfügen."));
    var ctrl = window.AbortController ? new AbortController() : null, timer = ctrl ? setTimeout(function () { ctrl.abort(); }, K.kiZeitlimitMs || 45000) : null;
    var t0 = Date.now();
    return fetch(K.makeWebhook, { method: "POST", headers: { "Content-Type": "text/plain" }, signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({ v: "1", aufgabe: "auslesen", token: K.makeToken, appVersion: IFP.VERSION.split(" ")[0], daten: { seiten: markiert } }) })
      .catch(function (e) { throw kiFehler(e && e.name === "AbortError" ? "ZEIT" : "NETZ", e && e.name === "AbortError" ? "Die KI hat nicht rechtzeitig geantwortet (über " + Math.round((K.kiZeitlimitMs || 45000) / 1000) + " Sekunden)." : "Keine Verbindung zum KI-Dienst. Bist du online?"); })
      .then(function (r) {
        if (timer) clearTimeout(timer);
        return r.text().then(function (t) {
          var j = null; try { j = JSON.parse(t); } catch (e) { throw kiFehler("FORMAT", "Die Antwort der KI war nicht lesbar (HTTP " + r.status + ")."); }
          if (!r.ok || !j || j.ok !== true) throw kiFehler((j && j.fehler && j.fehler.code) || "HTTP" + r.status, (j && j.fehler && j.fehler.text) || "Der KI-Dienst hat die Anfrage abgelehnt (HTTP " + r.status + ").");
          var erg = j.ergebnis;
          if (!erg || typeof erg !== "object" || !erg.felder || typeof erg.felder !== "object") throw kiFehler("FORMAT", "Die Antwort der KI enthält keine Felder.");
          var bekannt = IFP.FELDER.filter(function (d) { return erg.felder[d.id]; }).length;
          if (bekannt < 3) throw kiFehler("FORMAT", "Die Antwort der KI enthält zu wenige bekannte Felder (" + bekannt + ").");
          return { ergebnis: erg, modell: j.modell || "", tokens: j.tokens || 0, sekunden: Math.round((Date.now() - t0) / 100) / 10 };
        });
      });
  };
  function kiStatus(html) { var st = document.getElementById("import-status"); if (st) st.innerHTML = html; }
  function kiStarten(seiten) {
    if (kiLaeuft) return; kiLaeuft = true;
    var btn = document.querySelector('[data-aktion="auslesen"]'); if (btn) { btn.disabled = true; btn.textContent = "Wird ausgelesen …"; }
    var t0 = Date.now(), uhr = setInterval(function () { var s = document.getElementById("ki-sek"); if (s) s.textContent = Math.round((Date.now() - t0) / 1000); }, 1000);
    kiStatus('<div class="karte flach" style="margin-top:1rem"><p><b>Google Gemini liest das Exposé …</b> <span class="klein zweit">(<span id="ki-sek">0</span> s, meist 10–30 s)</span></p><div class="fortschritt"><div style="width:100%" class="laeuft"></div></div><p class="klein zweit">Gesendet wurde nur der Exposé-Text. Danach prüft die App jede Fundstelle auf deinem Gerät.</p></div>');
    IFP.kiAuslesen(seiten).then(function (res) {
      clearInterval(uhr); kiLaeuft = false;
      antwortUebernehmen(res.ergebnis, seiten, "ki");
      Z.objekt.kiInfo = { modell: res.modell, sekunden: res.sekunden, zeit: new Date().toISOString() }; speichern();
      toast("Ausgelesen in " + zahl(res.sekunden, 1) + " s – bitte jeden Wert prüfen.");
      gehe("pruefen");
    }).catch(function (e) {
      clearInterval(uhr); kiLaeuft = false;
      if (btn) { btn.disabled = false; btn.textContent = "Geprüft – senden"; }
      kiStatus("");
      dialog("Auslesen hat nicht geklappt", "<p>" + esc(e.message || "Unbekannter Fehler.") + "</p><p>Du kannst es nochmal versuchen oder die Werte selbst eingeben – der Exposé-Text bleibt zum Nachsehen geöffnet.</p>" + (e.code ? '<p class="klein zweit">Fehlercode: ' + esc(e.code) + "</p>" : ""),
        [{ text: "Nochmal versuchen", primaer: true, aktion: function () { kiStarten(seiten); } }, { text: "Selbst eingeben", aktion: manuellMitText }, { text: "Abbrechen" }]);
    });
  }

  function importAnimation(fertig) {
    var st = document.getElementById("import-status"); if (!st) { fertig(); return; }
    var schritte = ["Text wird gelesen …", "Angaben werden gesucht …", "Fundstellen werden geprüft …"], i = 0;
    st.innerHTML = '<div class="karte flach" style="margin-top:1rem"><p id="imp-txt"></p><div class="fortschritt"><div id="imp-bar" style="width:0%"></div></div><p class="klein zweit">Demo-Modus: vorbereitete Antwort für das Beispiel-Exposé.</p></div>';
    var tick = function () { if (i < schritte.length) { document.getElementById("imp-txt").textContent = schritte[i]; document.getElementById("imp-bar").style.width = ((i + 1) / schritte.length * 100) + "%"; i++; setTimeout(tick, 450); } else fertig(); };
    tick();
  }

  /* ---------- Ereignisse ---------- */
  document.addEventListener("click", function (ev) {
    var el = ev.target.closest("[data-aktion]"); if (!el) return;
    var a = el.dataset.aktion, o = Z.objekt;
    if (el.tagName === "INPUT" && (el.type === "checkbox" || el.type === "radio")) return; // über "change"
    switch (a) {
      case "ob-weiter": onboardingSchritt++; render(); break;
      case "ob-fertig": Z.einstellungen.onboardingGesehen = true; onboardingSchritt = 0; speichern(); gehe("start"); break;
      case "ob-neu": onboardingSchritt = 0; gehe("onboarding"); break;
      case "weiter-entwurf": gehe(o.bestaetigt ? "auswertung" : "pruefen"); break;
      case "neu": /* 0.9.11 (Paket H, Ü1): Sicherheitsabfrage – vorher wurde der Entwurf sofort verworfen */
        dialog("Neu beginnen?", "<p>Das angefangene Objekt <b>" + esc(Z.objekt.adresse || Z.objekt.ort || "ohne Namen") + "</b> wird verworfen – alle Eingaben und Prüfungen dazu gehen verloren. Bereits unter „Meine Objekte“ gespeicherte Objekte bleiben erhalten.</p>",
          [{ text: "Abbrechen", primaer: true }, { text: "Entwurf verwerfen", gefahr: true, aktion: function () { IFP.neuesObjekt(); gewaehltesFeld = null; render(); toast("Entwurf verworfen."); } }]); break;
      case "start-beispiel":
        IFP.sitzung.exposeSeiten = IFP.DEMO_E3_SEITEN; IFP.sitzung.exposeName = "Beispiel-Exposé Leipzig (fiktiv)"; importZustand = { phase: "bereit" };
        gehe("import"); break;
      case "import-neu": importZustand = { phase: "auswahl" }; IFP.sitzung.exposeSeiten = null; IFP.sitzung.exposeName = null; render(); break;
      case "text-uebernehmen": {
        var tx = (document.getElementById("exp-text") || {}).value || "";
        if (tx.replace(/\s/g, "").length < 100) { toast("Bitte mindestens ein paar Zeilen Exposé-Text einfügen."); break; }
        IFP.sitzung.exposeSeiten = [IFP.euroKorrigieren(tx)]; IFP.sitzung.exposeName = "Eingefügter Text"; importZustand = { phase: "bereit" }; render(); break; }
      case "start-manuell-text": manuellMitText(); break;
      case "start-eigenes": gehe(Z.einstellungen.kiEinwilligung === null ? "einwilligung" : "import"); break;
      case "start-manuell": IFP.neuesObjekt(); o = Z.objekt; o.quelle = "manuell"; IFP.FELDER.forEach(function (d) { o.felder[d.id].herkunft = "manuell"; }); gewaehltesFeld = "KP"; speichern(); gehe("pruefen"); break;
      case "ki-ja": Z.einstellungen.kiEinwilligung = true; speichern(); gehe("import"); break;
      case "ki-nein": Z.einstellungen.kiEinwilligung = false; speichern(); toast("Kein Problem – du gibst die Werte selbst ein."); el.dataset.aktion = ""; IFP.neuesObjekt(); Z.objekt.quelle = "manuell"; gehe("pruefen"); break;
      case "import-ansicht": importAnsicht = el.dataset.wert; render(); break;
      case "auslesen": {
        var seitenJetzt = IFP.sitzung.exposeSeiten;
        if (!seitenJetzt) { toast("Bitte zuerst ein PDF wählen oder Text einfügen."); break; }
        if (IFP.istBeispielExpose(seitenJetzt)) { importAnimation(function () { demoLaden(seitenJetzt); gehe("pruefen"); }); break; }
        if (Z.einstellungen.kiEinwilligung !== true) { gehe("einwilligung"); break; }
        kiStarten(seitenJetzt);
        break; }
      case "annahme-vorschlag": { var fa = o.felder[el.dataset.feld], wlA = fa.zustand === "leer"; fa.wert = parseFloat(el.dataset.wert); fa.zustand = "annahme"; fa.herkunft = "manuell"; if (!wlA) o.bestaetigt = false; speichern(); toast("Als Annahme eingetragen – Urteil gilt „unter Vorbehalt“, bis der Wert belegt ist."); render(); break; }
      case "feld-waehlen": gewaehltesFeld = el.dataset.feld; render(); var m = document.getElementById("detail"); if (m && window.innerWidth < 1100) m.scrollIntoView({ behavior: "smooth", block: "start" }); break;
      case "kandidat-uebernehmen": {
        // Eigener Wert hat Vorrang, sobald etwas im Feld steht (Rückmeldung Mike 27.11.2026: Radio „Anderen Wert eingeben“ entfällt)
        var f = o.felder[el.dataset.feld], wahl = document.querySelector('input[name="kand"]:checked'), eigenRoh = ((document.getElementById("f-eigen") || {}).value || "").trim();
        if (eigenRoh) { var v = zahlAus(eigenRoh); if (!IFP.istZahl(v) || v <= 0) { toast("Bitte einen gültigen Wert eingeben."); break; } f.wert = IFP.FELDER.filter(function (q) { return q.id === el.dataset.feld; })[0].prozent ? v / 100 : v; f.herkunft = "korrigiert"; }
        else if (wahl) { var k = f.kandidaten[+wahl.value]; f.wert = k.wert; f.fundstelle = { seite: k.seite, ort: k.ort, zitat: k.zitat }; f.herkunft = "bestaetigt"; }
        else { toast("Bitte einen der gefundenen Werte wählen oder einen eigenen Wert eingeben."); break; }
        f.geklaert = true; f.zustand = "wert"; o.bestaetigt = false; speichern(); weiterZumNaechsten(el.dataset.feld, "Übernommen."); break; }
      case "ort-uebernehmen": o.ort = document.getElementById("f-ort").value.trim(); o.plz = (document.getElementById("f-plz").value || "").trim() || null; o.bundesland = document.getElementById("f-bl").value;
        if (o.plz && !/^\d{5}$/.test(o.plz)) { toast("Bitte eine fünfstellige PLZ eingeben oder das Feld leeren."); break; }
        o.ortPruefung = IFP.ortPruefen(o.plz, o.ort);
        if (!o.bundesland && o.ortPruefung.bundesland) o.bundesland = o.ortPruefung.bundesland;
        if (o.plz && o.ortPruefung.bundesland && o.bundesland !== o.ortPruefung.bundesland) { /* PLZ ist maßgeblich: wählt die Nutzerin das Bundesland der PLZ, gilt das als bewusste Bestätigung */
          /* D1: Widerspruch bleibt gelb und offen, bis PLZ, Ort und Bundesland zusammenpassen */
          o.ortPruefung = { status: "widerspruch", bundesland: o.ortPruefung.bundesland, grund: "PLZ " + o.plz + " gehört zu " + o.ortPruefung.bundesland + ", gewählt ist " + (o.bundesland || "kein Bundesland") + "." };
          o.bundeslandAbgeleitet = true; o.felder.ORT.wert = o.ort; o.felder.ORT.zustand = o.ort ? "wert" : "leer"; o.bestaetigt = false; speichern(); render();
          toast("Passt nicht zusammen: " + o.ortPruefung.grund + " Bitte PLZ, Ort oder Bundesland korrigieren."); break;
        } o.bundeslandAbgeleitet = false; o.felder.ORT.zustand = o.ort ? "wert" : "leer"; o.felder.ORT.wert = o.ort; o.bestaetigt = false; speichern(); weiterZumNaechsten("ORT", "Ort übernommen."); break;
      case "feld-speichern": case "feld-annahme": {
        var id = el.dataset.feld, d = IFP.FELDER.filter(function (x) { return x.id === id; })[0], f2 = o.felder[id], roh = document.getElementById("f-wert").value, wl2 = f2.zustand === "leer";
        if (d.text) { f2.wert = roh.trim() || null; f2.zustand = f2.wert ? "wert" : "leer"; }
        else {
          var n = zahlAus(roh);
          if (n === null) { toast("Feld ist leer – nutze „Leeren“ oder trage einen Wert ein."); break; }
          if (!IFP.istZahl(n) || n < 0) { toast("Bitte eine gültige Zahl eingeben (z. B. 139.000 oder 3,57)."); break; }
          f2.wert = d.prozent ? n / 100 : n; f2.zustand = a === "feld-annahme" ? "annahme" : "wert";
        }
        if (f2.herkunft === "ki" || f2.herkunft === "bestaetigt") f2.herkunft = "korrigiert"; else if (!f2.herkunft) f2.herkunft = "manuell";
        f2.unsicher = false; if (!wl2) o.bestaetigt = false; speichern(); weiterZumNaechsten(id, a === "feld-annahme" ? "Als Annahme eingetragen." : "Übernommen."); break; }
      case "feld-null": { var f3 = o.felder[el.dataset.feld], wl3 = f3.zustand === "leer"; f3.wert = 0; f3.zustand = "null"; f3.herkunft = f3.herkunft === "ki" ? "korrigiert" : "manuell"; if (!wl3) o.bestaetigt = false; speichern(); weiterZumNaechsten(el.dataset.feld, "0 bestätigt."); break; }
      case "feld-leeren": { var f4 = o.felder[el.dataset.feld]; f4.wert = null; f4.zustand = "leer"; o.bestaetigt = false; speichern(); render(); break; }
      case "bestaetigen":
        if (offeneUnsichere() > 0) { toast("Bitte zuerst den gelb markierten Wert klären."); break; }
        o.bestaetigt = true; IFP.FELDER.forEach(function (d) { var f5 = o.felder[d.id]; if (f5.herkunft === "ki" && f5.zustand !== "leer") f5.herkunft = "bestaetigt"; });
        speichern(); gehe("luecken"); break;
      case "springe": { ev.preventDefault(); var zz = document.getElementById(el.dataset.ziel); if (zz) { zz.scrollIntoView({ behavior: "smooth", block: "start" }); zz.focus({ preventScroll: true }); } break; }
      case "feld-oeffnen": gewaehltesFeld = el.dataset.feld; rueckZiel = route() !== "pruefen" ? route() : rueckZiel; sprungZiel = "detail"; gehe("pruefen"); break;
      case "fin-fehlt": {
        var fid = el.dataset.feld, ff = o.felder[fid], nv = zahlAus((document.getElementById("fin-fehlt") || {}).value || "");
        if (!IFP.istZahl(nv) || nv < 0) { toast("Bitte einen gültigen Betrag eingeben (z. B. 73)."); break; }
        var wlF = ff.zustand === "leer";
        ff.wert = nv; ff.zustand = el.dataset.art === "annahme" ? "annahme" : (nv === 0 ? "null" : "wert");
        ff.herkunft = ff.herkunft === "ki" || ff.herkunft === "bestaetigt" ? "korrigiert" : (ff.herkunft || "manuell"); ff.unsicher = false;
        if (!wlF) o.bestaetigt = false;
        speichern(); render(); toast(el.dataset.art === "annahme" ? "Als Annahme eingetragen – die Ampeln dazu bleiben grau, bis der Wert belegt ist." : "Übernommen – der Cashflow ist jetzt berechnet."); break; }
      case "text-kopieren": {
        var tq = document.getElementById(el.dataset.quelle); if (!tq) break;
        var ok2 = function () { toast("Text kopiert."); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(tq.value).then(ok2, function () { toast("Kopieren nicht möglich – bitte Text markieren."); });
        else { tq.classList.remove("sr-only"); tq.removeAttribute("aria-hidden"); tq.select(); try { document.execCommand("copy") ? ok2() : toast("Bitte mit Strg/Cmd + C kopieren."); } catch (e2) { toast("Bitte mit Strg/Cmd + C kopieren."); } }
        break; }
      case "luecken-kopieren": {
        var ta = document.getElementById("luecken-text");
        var fertig = function () { toast("Text kopiert."); };
        if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(ta.value).then(fertig, function () { ta.select(); toast("Bitte mit Strg/Cmd + C kopieren."); });
        else { ta.select(); try { document.execCommand("copy") ? fertig() : toast("Bitte mit Strg/Cmd + C kopieren."); } catch (e) { toast("Bitte mit Strg/Cmd + C kopieren."); } }
        break; }
      case "gehe":
        if (["finanzierung", "auswertung", "praesentation"].indexOf(el.dataset.ziel) >= 0 && !o.bestaetigt) {
          dialog("Werte noch nicht bestätigt", "<p>Bevor gerechnet wird, bestätige bitte die Angaben in der Prüfmaske.</p>", [{ text: "Zur Prüfmaske", primaer: true, aktion: function () { gehe("pruefen"); } }, { text: "Abbrechen" }]); break; }
        gehe(el.dataset.ziel); break;
      case "kennzahl": aktiveKennzahl = el.dataset.id; render(); var dk = document.getElementById("detail"); if (dk && window.innerWidth < 1100) dk.scrollIntoView({ behavior: "smooth", block: "start" }); break;
      case "glossar": dialog(el.dataset.begriff, "<p>" + esc(IFP.GLOSSAR[el.dataset.begriff] || "") + "</p>", [{ text: "Schließen", primaer: true }]); break;
      case "erklaeren": {
        var box = document.getElementById("erkl-" + el.dataset.id);
        if (box) box.innerHTML = '<div class="hinweis ki"><b>Standarderklärung</b> <span class="badge demo">KI noch nicht angebunden</span><p class="klein" style="margin:.25rem 0 0">' + esc(IFP.GLOSSAR[{ CF: "Cashflow", DSCR: "DSCR", LTV_BANK: "Beleihungsauslauf", MIETE_REF: "Nötige Miete/m²", KPF: "Kaufpreisfaktor", BMR: "Bruttomietrendite", EK_KNK: "Kaufnebenkosten", HUE: "Haushaltsüberschuss", KP_REF: "Kaufpreis/m² vs. Markt", RS_RENTE: "Restschuld", LTV_MARKT: "Markt-LTV" }[el.dataset.id]] || "") + "</p></div>";
        break; }
      case "objekt-speichern":
        if (!o.bestaetigt) { toast("Bitte zuerst die Werte bestätigen."); break; }
        el.setAttribute("aria-disabled", "true");
        IFP.objekte.speichern().then(function () { toast("Objekt gespeichert (" + speicherOrt() + ")."); })
          .catch(function (e) { dialog("Speichern fehlgeschlagen", "<p>" + esc(e.message) + "</p><p>Deine Eingaben bleiben als Entwurf auf diesem Gerät erhalten.</p>", [{ text: "Verbindung prüfen", primaer: true, aktion: function () { gehe("daten"); } }, { text: "Schließen" }]); })
          .then(function () { el.removeAttribute("aria-disabled"); });
        break;
      case "neu-laden": render(); break;
      case "objekt-oeffnen": IFP.objekte.laden(el.dataset.id).then(function (d) { if (!d) { toast("Objekt nicht gefunden."); return; } Z.objekt = d; IFP.zustand.objekt = d; IFP.sitzung.exposeSeiten = null; speichern(); gewaehltesFeld = null; gehe("auswertung"); }).catch(function (e) { toast("Öffnen fehlgeschlagen: " + e.message); }); break;
      case "objekt-loeschen": { var oid = el.dataset.id;
        dialog("Objekt löschen?", "<p>Das Objekt wird aus „Meine Objekte“ entfernt" + (IFP.objekte.modus === "supabase" ? " – auch in Supabase" : "") + ". Das kann nicht rückgängig gemacht werden.</p>", [{ text: "Löschen", gefahr: true, aktion: function () { IFP.objekte.loeschen(oid).then(function () { toast("Gelöscht."); render(); }).catch(function (e) { toast("Löschen fehlgeschlagen: " + e.message); }); } }, { text: "Abbrechen" }]); break; }
      case "verbindung-pruefen": {
        var pe = document.getElementById("pruef-ergebnis"); if (pe) pe.innerHTML = '<p class="klein">Prüfe …</p>';
        IFP.objekte.pruefen().then(function (sch) { if (pe) pe.innerHTML = "<ul>" + sch.map(function (x) { return "<li>" + (x.ok ? '<span class="ampel gruen">✓</span> ' : '<span class="ampel rot">✕</span> ') + esc(x.text) + "</li>"; }).join("") + "</ul>"; });
        break; }
      case "ki-text-vorschlag": {
        if (!IFP.KONFIG.makeWebhook) {
          var w = IFP.ergebnis().werte, kt0 = o.kiTexte.zusammenfassung || {};
          kt0.text = "[Demo-Vorschlag – keine echte KI] Vermietete Wohnung in " + (o.ort || "–") + ", " + zahl(IFP.eingaben().e.WFL, 1) + " m². Kaufpreis " + euro(IFP.eingaben().e.KP, 0) + ", Darlehen " + euro(w.D, 0) + ", Rate " + euro(w.R) + " pro Monat. Offene Punkte siehe Unterlagen-Checkliste.";
          kt0.an = true; kt0.geprueft = false; kt0.ki = false; o.kiTexte.zusammenfassung = kt0; speichern(); render(); break; }
        kiTextStarten("zusammenfassung", function (r) { var kt = Z.objekt.kiTexte.zusammenfassung || {}; kt.text = r.text; kt.an = true; kt.geprueft = false; kt.ki = true; kt.modell = r.modell; kt.fremdeZahlen = r.fremdeZahlen; kt.zeit = r.zeit; Z.objekt.kiTexte.zusammenfassung = kt; });
        break; }
      case "ki-einordnung": kiTextStarten("einordnung", function (r) { Z.objekt.kiTexte.einordnung = r; }); break;
      case "pdf":
        el.setAttribute("aria-busy", "true"); var altText = el.textContent; el.textContent = "PDF wird erstellt …";
        IFP.pdf.erstellen().then(function (info) {
          toast("PDF gespeichert: " + info.datei + " (" + info.seiten + " Seiten)" + (info.entwurf ? " – als Entwurf" : ""));
        }).catch(function (e) { dialog("PDF konnte nicht erstellt werden", "<p>" + esc(e.message || String(e)) + "</p><p>Es wurde nichts verschickt. Bitte versuche es erneut oder nutze einen anderen Browser.</p>", [{ text: "Schließen", primaer: true }]); })
          .then(function () { el.removeAttribute("aria-busy"); el.textContent = altText; });
        break;
      case "annahmen-reset":
        dialog("Auf Standard zurücksetzen?", "<p>Alle eigenen Annahmen und Schwellen werden auf die Standardwerte aus der Formel-Spezifikation gesetzt.</p>", [{ text: "Zurücksetzen", primaer: true, aktion: function () { Z.einstellungen.annahmen = {}; Z.einstellungen.schwellen = {}; speichern(); toast("Standardwerte gelten wieder."); render(); } }, { text: "Abbrechen" }]); break;
      case "export": {
        IFP.objekte.liste().catch(function () { return []; }).then(function (liste) {
          var blob = new Blob([IFP.exportJSON(liste)], { type: "application/json" }), url = URL.createObjectURL(blob), l = document.createElement("a");
          l.href = url; l.download = "immo-finanz-pilot_meine-daten_" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        }); break; }
      case "ki-widerruf": Z.einstellungen.kiEinwilligung = null; speichern(); toast("Zustimmung zurückgesetzt."); render(); break;
      case "alles-loeschen":
        dialog("Wirklich alles löschen?", "<p>Entwurf, Einstellungen, lokale Daten und gespeicherte Objekte auf diesem Gerät werden gelöscht.</p>", [{ text: "Alles löschen", gefahr: true, aktion: function () { IFP.objekte.allesLoeschen().then(function () { return 0; }).catch(function (e) { toast("Supabase konnte nicht gelöscht werden (" + e.message + "). Lokale Daten werden gelöscht."); return 3500; }).then(function (warte) { IFP.allesLoeschen(); setTimeout(function () { location.hash = ""; location.reload(); }, warte); }); } }, { text: "Abbrechen" }]); break;
    }
  });

  /* Kandidatenwahl: eigener Wert und Auswahl schließen sich gegenseitig aus */
  document.addEventListener("input", function (ev) {
    if (ev.target.id === "f-eigen" && ev.target.value.trim()) document.querySelectorAll('input[name="kand"]').forEach(function (r) { r.checked = false; });
  });
  document.addEventListener("change", function (ev) {
    var el = ev.target, o = Z.objekt;
    if (el.name === "kand" && el.checked) { var fe = document.getElementById("f-eigen"); if (fe) fe.value = ""; return; }
    if (el.dataset.aktion === "unterlage") { var kiSt = (o.unterlagenKI && o.unterlagenKI[el.dataset.id]) || (o.quelle === "demo" && IFP.DEMO_E3.unterlagen[el.dataset.id]) || "fehlt"; o.unterlagen[el.dataset.id] = el.checked ? "liegtvor" : (kiSt === "enthalten" ? "fehlt" : kiSt); speichern(); render(); return; }
    if (el.dataset.aktion === "tilgmodus") { o.finanzierung.TM = el.value; speichern(); render(); return; }
    if (el.dataset.aktion === "theme") { Z.einstellungen.theme = el.value; speichern(); themeAnwenden(); return; }
    if (el.dataset.aktion === "profil-an") { Z.lokal.profil.aktiv = el.checked; speichern(); return; }
    if (el.dataset.aktion === "ki-text-an" || el.dataset.aktion === "ki-text-geprueft") { var kt = o.kiTexte.zusammenfassung || { text: "" }; kt[el.dataset.aktion === "ki-text-an" ? "an" : "geprueft"] = el.checked; o.kiTexte.zusammenfassung = kt; speichern(); return; }
    if (el.dataset.aktion === "pdf-gewaehlt" && el.files && el.files[0]) {
      var datei = el.files[0];
      importZustand = { phase: "lesen", fortschritt: 0, seitenAnzahl: 0 }; render();
      IFP.ladePdfJs().then(function () {
        return IFP.pdfZuText(datei, function (nr, n) { importZustand.fortschritt = nr; importZustand.seitenAnzahl = n; if (route() === "import") render(); });
      }).then(function (seiten) {
        IFP.sitzung.exposeSeiten = seiten; IFP.sitzung.exposeName = datei.name; importZustand = { phase: "bereit" }; render();
      }).catch(function (e) { importZustand = { phase: "auswahl", fehler: (e && e.message) || "Unbekannter Fehler beim Lesen." }; render(); });
      return;
    }
    var b = el.dataset.bereich; if (!b) return;
    if (b === "exptext") { IFP.sitzung.exposeSeiten = el.value.split(/\n?\[Seite \d+\]\n/).filter(function (x) { return x.trim(); }); return; }
    var n = zahlAus(el.value), id = el.dataset.feld, prozent = el.dataset.einheit === "%";
    if (b === "profil") { Z.lokal.profil[id] = el.value; speichern(); return; }
    if (b === "kitext") { var k2 = o.kiTexte.zusammenfassung || {}; k2.text = el.value; k2.geprueft = false; if (k2.ki) k2.fremdeZahlen = IFP.kiZahlenPruefen(el.value, IFP.kiKontext()); o.kiTexte.zusammenfassung = k2; speichern(); setTimeout(render, 0); /* nach dem Verlassen des Feldes neu zeichnen (verhindert Fehler beim Blur) */ return; }
    if (b === "refq") { o.refEigen = o.refEigen || {}; o.refEigen.quelle = el.value; speichern(); return; }
    if (IFP.istZahl(n) === false && n !== null) { toast("Bitte eine gültige Zahl eingeben."); return; }
    var wert = n === null ? null : (prozent ? n / 100 : n);
    if (b === "fin") o.finanzierung[id] = wert;
    else if (b === "alter") Z.lokal.alter[id] = wert;
    else if (b === "haus") Z.lokal.haushalt[id] = wert;
    else if (b === "ref") { o.refEigen = o.refEigen || {}; o.refEigen[id === "refkp" ? "kp" : "miete"] = wert; }
    else if (b === "annahme") { if (wert === null) delete Z.einstellungen.annahmen[id]; else Z.einstellungen.annahmen[id] = wert; }
    else if (b === "schwelle") { var t = id.split("-"); Z.einstellungen.schwellen[t[1]] = Z.einstellungen.schwellen[t[1]] || {}; Z.einstellungen.schwellen[t[1]][t[2]] = wert; }
    speichern();
    setTimeout(function () {
      var fokusbar = function () { return Array.prototype.slice.call(document.querySelectorAll("#inhalt a[href], #inhalt button, #inhalt input, #inhalt select, #inhalt textarea, #inhalt summary")); };
      var ae = document.activeElement, aeId = ae && ae !== document.body ? ae.id : "", idx = ae && ae !== document.body && !aeId ? fokusbar().indexOf(ae) : -1;
      var sx = window.scrollX, sy = window.scrollY;
      render();
      var ziel = aeId ? document.getElementById(aeId) : (idx >= 0 ? fokusbar()[idx] : null);
      if (ziel) { ziel.focus({ preventScroll: true }); if (ziel.tagName === "INPUT" && ziel.type === "text") { try { ziel.select(); } catch (e) { /* ignorieren */ } } }
      window.scrollTo(sx, sy);
    }, 0);
  });

  function themeAnwenden() {
    var t = Z.einstellungen.theme; if (t === "system") t = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dunkel" : "hell";
    document.documentElement.setAttribute("data-theme", t);
  }

  window.addEventListener("hashchange", render);
  document.addEventListener("DOMContentLoaded", function () { themeAnwenden(); render(); });
  if (window.matchMedia) { var mq = matchMedia("(prefers-color-scheme: dark)"); var mqf = function () { if (Z.einstellungen.theme === "system") themeAnwenden(); }; if (mq.addEventListener) mq.addEventListener("change", mqf); else if (mq.addListener) mq.addListener(mqf); }
})();
