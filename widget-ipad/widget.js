// Le 10 aste migliori di Radar Aste Italia. I dati sono quelli pubblicati ogni giorno dal sito (data/riepilogo.js).
// Contorno dell'Italia semplificato dai confini ISTAT (CC BY 4.0, tramite openpolis/geojson-italy).
const SITO = "https://mazzucchellipietro6-spec.github.io/radaraste/";
const ITALIA = "465 0 465 19 485 38 594 55 572 69 572 83 592 88 586 124 611 138 603 145 594 131 546 133 479 164 479 193 499 202 487 219 473 219 485 276 589 338 623 426 682 479 710 493 803 495 780 536 952 612 997 662 980 695 955 681 941 648 910 648 868 629 839 664 831 710 882 733 885 776 837 788 837 824 806 845 792 874 758 871 755 845 780 824 772 805 803 795 803 776 766 681 758 671 732 676 696 655 687 614 648 621 654 602 623 602 597 557 538 560 527 543 501 538 465 493 437 483 423 457 375 448 380 433 349 412 349 398 324 398 330 367 296 295 211 260 172 257 127 305 79 317 90 281 54 281 25 262 34 214 20 214 3 188 42 179 42 155 17 131 20 119 107 112 144 62 158 64 166 93 203 110 225 57 239 57 245 76 262 76 287 69 293 48 318 45 324 24 372 31 383 12|214 557 242 560 270 626 254 650 254 743 245 762 206 752 189 783 169 774 149 774 135 757 149 755 155 645 144 621 130 621 132 583 138 576 141 595 169 595|746 838 752 850 710 917 730 957 713 974 715 993 659 983 639 955 608 952 555 919 493 898 493 864 513 850 538 862 544 848 563 845 583 864 611 867 718 852 721 840";
const PROVINCE = "TO0919VC1517NO1716CN0826AT1321AL1721BI1214VB1611AO0613VA1812CO2112SO2709MI2115BG2513BS3015PV2118CR2819MN3518LC2312LO2417MB2214BZ3906TN3710VR3616VI4115BL4709TV4713VE4716PD4416RO4319UD5510GO5811TS5914PN5011IM1230SV1626GE1925SP2728PC2619PR3122RE3323MO3623BO3925FE4221RA4625FC4527RN4929MS2929LU3231PT3630FI3931LI3133PI3132AR4434SI3936GR3741PO3730PG4838TR5043PU5230AN5733MC5736AP5840FM5937VT4644RI5244RM4949LT5253FR5651AQ5645TE5942PE6344CH6345CB6752IS6352CE6457BN6856NA6459AV6858SA6861FG7453BA8556TA8863BR9461LE9664BT8054PZ7661MT8361CS8074CZ8377RC7585KR8776VV7979TP4986PA5685ME7484AG5892CL6291EN6490CT7091RG6796SR7294SS1660NU2364CA2174OR1668SU1675";   // sigla, x e y da 00 a 99: capoluogo, per le aste senza coordinate
const LARGO = 0.845;   // larghezza / altezza della sagoma
const SAGOMA = ITALIA.split("|").flatMap(r => { const n = r.split(" ").map(Number), d = []; for (let i = 0; i < n.length; i += 2) d.push([i ? "L" : "M", n[i] / 1000, n[i + 1] / 1000]); return [...d, ["Z"]]; });

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysUntil = (when, now, zone) => dayOf(when, zone) - dayOf(now, zone);
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const ground = { light: "#045A7E", dark: "#003A54" }, ink = "#FFFFFF", gray = { light: "#FFFFFFC7", dark: "#FFFFFFB8" }, accent = "#FED48C", terra = { light: "#2E7A9B", dark: "#1F5B78" };
const root = { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL };
const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
const second = (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o });
const LEFT = { textAlign: "leading", maxWidth: "infinity", frameAlign: "leading" };
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// ---- testi ----
const MESI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const numero = v => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ".");
const euro = v => !(v > 0) ? "Prezzo n.d." : v >= 1e6 ? (Math.round(v / 1e4) / 100).toFixed(2).replace(".", ",") + " mln €" : numero(v) + " €";
const data = (d, ctx) => { const g = dayOf(d, ctx.timeZone); if (isNaN(g)) return "data n.d."; const p = partsOf(g); return p.n + " " + MESI[p.month - 1] + (p.year !== partsOf(dayOf(ctx.now, ctx.timeZone)).year ? " " + p.year : ""); };
const meno = a => a.quota ? "quota" : a.sconto == null ? "n.d." : (a.sconto < 0 ? "+" : "−") + Math.abs(Math.round(a.sconto * 100)) + "%";
// primo pezzo del titolo vero, chiuso a fine parola: mai tagliato a metà, mai riscritto
const CODA = /[\s,.;:(–-]+$|\s+(?:di|del|dello|della|dei|degli|delle|dell|d|a|al|ad|alla|in|nel|nella|con|e|ed|da|dal|su|sul|sulla|per|tra|un|uno|una|il|lo|la|i|gli|le|l|sito|sita|siti|posto|posta|ubicato|ubicata|composto|composta|destinato|destinata|avente|n|mq|circa|superficie|interno|piano|corpo|cat|categoria)$/i;
const taglia = (s, n) => { let x = s; if (s.length > n) { x = s.slice(0, n + 1); x = x.includes(" ") ? x.slice(0, x.lastIndexOf(" ")) : s.slice(0, n); } for (let p = ""; p !== x && x;) { p = x; x = x.replace(CODA, ""); } return x || s.slice(0, n); };
const pulito = s => { const x = s.replace(/…$/, "").replace(/^(?:(?:trattasi|si tratta) di\s+|(?:intera\s+(?:e\s+)?)?piena propriet[àa]\s+(?:di|del|della|dell['’])\s*|(?:un|uno|una)\s+)+/i, "").trim() || s; return x.charAt(0).toUpperCase() + x.slice(1); };
const luogo = (a, n) => a.comune ? taglia(a.comune, n) + (a.provincia ? " (" + a.provincia + ")" : "") : a.provincia ? "Provincia " + a.provincia : "Luogo n.d.";

const ORDINI = {
  "Punteggio": ["Punteggio più alto", (x, y) => 0],
  "Sconto": ["Sconto più alto", (x, y) => (y.quota ? -9 : y.sconto ?? -9) - (x.quota ? -9 : x.sconto ?? -9)],
  "Data": ["Asta più vicina", (x, y) => String(x.data).localeCompare(String(y.data))],
  "Prezzo": ["Prezzo più basso", (x, y) => (x.prezzo || 1e12) - (y.prezzo || 1e12)],
};
// termine per le offerte, in ora italiana. Se non può essere giusto (prima della pubblicazione, o più di 120 giorni prima dell'asta) non conta
const roma = now => { const p = {}; for (const { type, value } of formatOf("en-GB", { timeZone: "Europe/Rome", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(now))) p[type] = value; return p.year + "-" + p.month + "-" + p.day + "T" + p.hour + ":" + p.minute; };
const termine = a => { const x = String(a.termineOfferte || ""), g = x.slice(0, 10), d = a.dataAsta ? dayOf(a.dataAsta) - dayOf(g) : 0; return !/^\d{4}-\d{2}-\d{2}/.test(x) || (a.pubblicata && g <= String(a.pubblicata).slice(0, 10)) || d > 120 ? null : x.length > 10 ? x.slice(0, 16) : g + "T24:00"; };
const chiusa = (a, now) => !!a.termine && a.termine <= roma(now);
// le aste non ancora passate e con le offerte aperte, nell'ordine scelto
const scelte = ctx => { const s = settingsOf(ctx), n = Math.min(10, Math.max(3, Math.round(s.itemsShown) || 10)); return (ctx.state.aste || []).filter(a => !(daysUntil(a.data, ctx.now, ctx.timeZone) < 0) && !chiusa(a, ctx.now)).slice(0, n).sort((ORDINI[s.sortBy] || ORDINI.Punteggio)[1]); };

// ---- mappa: un punto per asta, quello acceso è l'asta di cui si parla ----
const punto = a => { if (a.lat && a.lng) return [(a.lng - 6.6) / 11.95, (47.1 - a.lat) / 10.5]; for (let i = 0; i < PROVINCE.length; i += 6) if (PROVINCE.slice(i, i + 2) === a.provincia) return [+PROVINCE.slice(i + 2, i + 4) / 99, +PROVINCE.slice(i + 4, i + 6) / 99]; return null; };
const mappa = (h, lista, accesa, o = {}) => {
  const w = Math.round(h * LARGO), r = Math.max(5, Math.round(h / 22)), grande = Math.round(r * 2);
  const cerchio = (a, d, fill, acc) => { const p = punto(a); return p && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1 ? Circle({ width: d, height: d, fill, accentable: acc, offset: { x: Math.min(w - d, Math.max(0, p[0] * w - d / 2)), y: Math.min(h - d, Math.max(0, p[1] * h - d / 2)) } }) : null; };
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", label: accesa ? "Mappa d'Italia: " + luogo(accesa, 40) : "Mappa d'Italia", ...o },
    Path({ d: SAGOMA, width: w, height: h, fill: terra }), lista.filter(a => a !== accesa).map(a => cerchio(a, r, ink, false)), accesa ? cerchio(accesa, grande, accent, true) : null);
};
const pagina = a => SITO + "scheda.html?id=" + encodeURIComponent(a.id);
// riga: cosa e sconto sopra, dove, quando e prezzo sotto
const riga = (a, ctx, c, h, n) => Link(pagina(a), VStack({ align: "leading", spacing: c > 13 ? 6 : 4, height: h, maxWidth: "infinity", frameAlign: "leading" },
  HStack({ spacing: 8 }, t(taglia(a.titolo, n), c, "semibold", LEFT), t(meno(a), c, "bold", { color: accent, fixedSize: true })),
  HStack({ spacing: 8 }, second((c > 13 ? luogo(a, 13) : taglia(a.comune || luogo(a), 12)) + " · " + data(a.data, ctx), c, LEFT), t(euro(a.prezzo), c, "semibold", { fixedSize: true }))));
const ricarica = Button({ action: "aggiorna" }, Icon("arrow-clockwise", { label: "Aggiorna", font: 17, color: gray, width: 32, height: 32, frameAlign: "trailing" }));
// prima asta: il prezzo in grande, lo sconto, che cos'è, dove e quando
const prima = (a, ctx, nome, largo) => Link(pagina(a), VStack({ align: "leading", spacing: largo ? 8 : 6, maxWidth: "infinity", frameAlign: "leading" },
  largo ? second(ORDINI[settingsOf(ctx).sortBy]?.[0] || ORDINI.Punteggio[0], 15) : null,
  HStack({ spacing: 12, align: "baseline" }, t(euro(a.prezzo), 28, "bold", { accentable: true, minScale: 0.7 }), t(meno(a), 20, "bold", { color: accent, fixedSize: true })),
  t(taglia(a.titolo, nome), 15, "semibold", LEFT), second(luogo(a, 13) + " · " + data(a.data, ctx), 15, LEFT)));
const dato = (nome, valore) => VStack({ align: "leading", spacing: 2 }, second(nome, 13), t(valore, 15, "semibold"));
const dati = (a, tutti) => VStack({ align: "leading", spacing: 12, maxWidth: "infinity", frameAlign: "leading" },
  dato("Punteggio", a.punti + " su 100"), dato(a.fonte === "perizia" ? "Stima del perito" : "Valore stimato", a.valore ? euro(a.valore) : "n.d."), tutti ? dato("Offerta minima", euro(a.minima || a.prezzo)) : null, tutti ? dato("Affidabilità", a.affidabilita || "n.d.") : null);

widget = {
  layout: 2,
  settings: {
    itemsShown: { title: "Elementi mostrati", type: "number", min: 3, max: 10, step: 1, default: 10 },
    sortBy: { title: "Ordina per", type: "list", choices: ["Punteggio", "Sconto", "Data", "Prezzo"], default: "Punteggio" },
  },
  initialState: { aste: [], raccolta: null },
  refreshMinutes: 120,
  async load(ctx) {
    const r = await fetch(SITO + "data/riepilogo.js");
    if (!r.ok) throw new Error("HTTP " + r.status + " for riepilogo: " + (await r.text()).slice(0, 200));
    const testo = await r.text(), R = JSON.parse(testo.slice(testo.indexOf("{"), testo.lastIndexOf("}") + 1));
    if (!R.migliori || !Array.isArray(R.migliori.lista)) throw new Error("riepilogo: manca la classifica");
    ctx.state.raccolta = R.aggiornato || null;
    ctx.state.aste = R.migliori.lista.filter(a => a && a.id && a.titolo && Number.isFinite(a.punteggio)).slice(0, 20).map(a => ({
      id: String(a.id), titolo: pulito(String(a.titolo)), comune: a.comune || "", provincia: a.provincia || "", lat: a.lat, lng: a.lng,
      prezzo: a.prezzoBase, minima: a.offertaMinima, valore: a.valore, fonte: a.fonteValore, affidabilita: a.affidabilita, punti: Math.round(a.punteggio),
      // lo sconto vale solo con un valore affidabile; su una quota sarebbe calcolato sul bene intero
      sconto: /^(media|alta)$/.test(a.affidabilita) && Number.isFinite(a.sconto) ? a.sconto : null,
      quota: (a.rischi || []).includes("quota") || /[½⅓¼⅔¾]|quota (?:indivisa|(?:pari )?(?:a|di|ad)\s*(?!1\/1|1000\/1000|100)\d)/i.test(a.titolo),
      data: a.dataAsta || String(a.termineOfferte || "").slice(0, 10), termine: termine(a),
    }));
  },
  timeline(ctx) { return midnights(ctx.now); },
  leftOut: { small: ["aggiorna"] },
  actions: { async aggiorna(ctx) { await widget.load(ctx); } },
  render(ctx) {
    const f = ctx.family, W = ctx.width, H = ctx.height, lista = scelte(ctx), top = lista[0];
    const base = { ...root, spacing: 0, align: "leading" }, headed = { ...base, padding: { horizontal: 4, bottom: 4 } };
    const vecchia = ctx.state.raccolta && -daysUntil(ctx.state.raccolta, ctx.now, ctx.timeZone) > 2;   // il sito non si aggiorna da più di 2 giorni: lo dice
    if (!top) { const h = Math.min(H - 84, W - 40); return VStack(base, mappa(Math.min(h, 260), [], null), Spacer(), t(ctx.state.raccolta ? "Nessuna asta ora" : "Aste migliori", f === "small" ? 15 : 20, "semibold")); }
    const titolo = vecchia ? "Dati del " + data(dayOf(ctx.state.raccolta, ctx.timeZone), ctx) : "Le " + lista.length + " aste migliori";
    if (f === "small") return VStack(headed, List({ id: "aste", spacing: 0 }, Header({ height: 32 }, t("Aste top", 15, "semibold", LEFT)), lista.map(a => VStack({ align: "leading", spacing: 4, height: H - 68, maxWidth: "infinity", frameAlign: "leading" },
      Link(pagina(a), HStack({ spacing: 8, height: 48 }, mappa(48, [], a), VStack({ align: "leading", spacing: 4 }, t(meno(a), 20, "bold", { color: accent, accentable: true }), t(euro(a.prezzo), 15, "semibold", { minScale: 0.87 })))), t(taglia(a.titolo, 15), 13, "semibold", LEFT), second(luogo(a, 10), 13, LEFT)))));
    if (f === "medium") return HStack({ ...headed, spacing: 12 }, mappa(84, lista, top), ZStack({ align: "topTrailing", ...FULL }, List({ id: "aste", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(vecchia ? titolo.replace("Dati del", "Dati") : "Top " + lista.length, 15, "semibold", LEFT)), lista.map(a => riga(a, ctx, 13, (H - 68) / 2, 22))), ricarica));
    const altre = (c, h, n) => ZStack({ align: "topTrailing", ...FULL }, List({ id: "aste", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t(vecchia ? titolo : "Altre " + (lista.length - 1) + " aste", 17, "semibold", LEFT)), lista.slice(1).map(a => riga(a, ctx, c, h, n))), ricarica);
    if (f === "large") return VStack({ ...base, spacing: 8, padding: { horizontal: 4, top: 4 } }, HStack({ spacing: 16, height: 86 }, mappa(86, lista, top), prima(top, ctx, 21)), altre(13, 48, 30));
    const blocco = (h, tutti) => HStack({ spacing: 20, height: h, maxWidth: "infinity", frameAlign: "leading" }, mappa(h, lista, top), dati(top, tutti));
    if (f === "extraLarge") return VStack({ ...base, spacing: 12, padding: { horizontal: 4, top: 4 } }, prima(top, ctx, 33, true), blocco(104), altre(13, 48, 30));
    return HStack({ ...base, spacing: 32, align: "top", padding: { horizontal: 4, top: 4 } }, VStack({ align: "leading", spacing: 0, ...FULL }, prima(top, ctx, 33, true), Spacer(), blocco(180, true)), altre(15, (H - 72) / 5, 30));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const a = scelte(ctx)[0]; return a ? VStack({ spacing: 0 }, Icon("house", { font: 15, style: "fill", label: "Asta migliore" }), Text(meno(a), { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })) : Icon("house", { font: 28, style: "fill", label: "Aste migliori" }); },
    rectangular: ctx => { const a = scelte(ctx)[0]; return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" }, Text(a ? taglia(a.titolo, 17) : "Aste migliori", { font: 15, weight: "semibold", lineLimit: 1 }), a ? Text(luogo(a, 10), { font: 15, lineLimit: 1, color: "secondary" }) : null, a ? Text(euro(a.prezzo) + " " + meno(a), { font: 15, lineLimit: 1 }) : Text("In arrivo", { font: 15, color: "secondary" })); },
    inline: ctx => { const a = scelte(ctx)[0]; return Text(a ? "Asta " + euro(a.prezzo) + " " + meno(a) : "Aste migliori"); },
  },
};
