// Gylfus: verðreglur (ein útgáfa fyrir vefinn). Á ábyrgð bakenda (Claude).
// Verð Gullna hringsins eru samþykkt af eiganda. Önnur verð eru GERVIGILDI til bráðabirgða.
// Gagnagrunnurinn (tafla `prices`) er réttur heimild: hann reiknar verðtilboðið sem er vistað með hverri bókun.
// Þessi skrá birtir sömu verð á vefnum og sækir nýjustu verðin úr Supabase þegar hægt er.
//
// Notkun:  gylfusPrice(leid, farþegar) -> tala í krónum, eða null ef verð er „eftir tilboði“.
//          Atburðurinn "gylfus:prices" kemur á window þegar ný verð hafa verið sótt.
(function(){
  const DEFAULTS = [
    // leid (sama gildi og í <select name="leid">), verð á bíl, lágm./hám. farþegar.
    // Sama leið getur haft fleiri en eitt verðbil; bilin mega ekki skarast. Utan allra bila = verð eftir tilboði (null).
    ["Frá Keflavíkurflugvelli", 22500, 1, 7],
    ["Til Keflavíkurflugvallar", 22500, 1, 7],
    ["Keflavíkurflugvöllur → Bláa lónið", 14000, 1, 7],
    ["Bláa lónið → Keflavíkurflugvöllur", 14000, 1, 7],
    ["Bláa lónið → Reykjavík", 22500, 1, 7],
    ["Reykjavík → Bláa lónið", 22500, 1, 7],
    ["Gullni hringurinn (frá og til Reykjavíkur)", 95000, 1, 3],   // samþykkt af eiganda 19.12.2026
    ["Gullni hringurinn (frá og til Reykjavíkur)", 125000, 4, 6]   // samþykkt af eiganda 19.12.2026
  ];
  const build = rows => {
    const m = new Map();
    rows.forEach(([leid, verd, min, max]) => { if (!m.has(leid)) m.set(leid, []); m.get(leid).push({ verd, min, max }); });
    return m;
  };
  let table = build(DEFAULTS);

  window.gylfusPrice = function(leid, pax){
    const n = Math.floor(Number(pax));
    if (!(n >= 1)) return null;
    const band = (table.get(leid) || []).find(b => n >= b.min && n <= b.max);
    return band ? band.verd : null;   // null = „Óskaðu eftir tilboði“, aldrei 0
  };

  window.gylfusLoadPrices = async function(sb){
    if (!sb) return;
    try {
      const { data, error } = await sb.from("prices").select("leid,verd,min_pax,max_pax");
      if (error || !data || !data.length) return;
      table = build(data.map(r => [r.leid, r.verd, r.min_pax, r.max_pax]));
      window.dispatchEvent(new Event("gylfus:prices"));
    } catch (e) { /* halda sjálfgefnum verðum */ }
  };
})();

// gylfusMatchRoute(fra, til, hints?) -> { leid, from, to, assumed }
// Varpar frjálsum texta (upphafsstaður/áfangastaður, á hvaða tungumáli sem er) á þekkta leið,
// svo gylfusPrice(leid, farþegar) gefi rétt verð. Óþekkt pörun -> leid "Annað" (verð eftir tilboði).
// from/to: "kef" | "bl" | "gc" | "cap" (höfuðborgarsvæðið, staðfest) | "out" (utan höfuðborgarsvæðis) | "addr" (óþekkt heimilisfang) | "" (tómt).
// assumed = true þegar óþekkt heimilisfang er talið vera á höfuðborgarsvæðinu (starfsmaður staðfestir verð).
(function(){
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ð/g, "d").replace(/þ/g, "th").replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "a");
  const KEF = /(\b(kef|keflavik\w*|leifsstod\w*|flugv\w*|airport|aeroport|flughafen|aeropuerto|lufthavn\w*|flyplass\w*)|аэропорт|кефлавик)/;
  const BL = /(blaa lon\w*|blue lagoon|lagon bleu|blaue lagune|laguna azul|bla lagune|голуб\S* лагун)/;
  const GC = /(gullni hring\w*|gullna hring\w*|golden circle|cercle d.or|circulo dorado|gyldne cirkel|gylne sirkel|золото\S* кольц)/;
  const CAP = /(reykjav\w*|reikiavik|рейкьявик|реикьявик|kopavog\w*|hafnarfj\w*|hafnarfir\w*|gardab\w*|mosfellsb\w*|seltjarnarnes\w*|alftanes\w*|\b1\d\d\b|\b2[01]\d\b|\b22[0-5]\b|\b27[0-6]\b)/;
  // Algengir staðir utan höfuðborgarsvæðisins: aldrei verð á höfuðborgarverði.
  const OUT = /(akureyr\w*|selfoss\w*|\bvik\b|hella\b|hvolsvoll\w*|husavik\w*|egilsstad\w*|isafjord\w*|borgarnes\w*|akranes\w*|\bhofn\b|grindavik\w*|reykjanesbae\w*|njardvik\w*|sandgerd\w*|hveragerd\w*|thorlakshofn\w*|stykkisholm\w*|siglufjord\w*)/;
  const kind = s => { const t = norm(s).trim(); if (!t) return ""; if (GC.test(t)) return "gc"; if (BL.test(t)) return "bl"; if (KEF.test(t)) return "kef"; if (OUT.test(t)) return "out"; if (CAP.test(t)) return "cap"; return "addr"; };
  const city = k => k === "cap" || k === "addr";
  // hints (valfrjálst): { fraArea, tilArea } úr gylfusPlaces.details(...).area. Það er nákvæmara en textinn.
  window.gylfusMatchRoute = function(fra, til, hints){
    const h = hints || {}, ok = v => ["cap", "out", "kef", "bl"].includes(v);
    const a = ok(h.fraArea) ? h.fraArea : kind(fra), b = ok(h.tilArea) ? h.tilArea : kind(til);
    let leid = "Annað";
    if (b === "gc" || (a === "gc" && city(b))) leid = "Gullni hringurinn (frá og til Reykjavíkur)";
    else if (a === "kef" && city(b)) leid = "Frá Keflavíkurflugvelli";
    else if (city(a) && b === "kef") leid = "Til Keflavíkurflugvallar";
    else if (a === "kef" && b === "bl") leid = "Keflavíkurflugvöllur → Bláa lónið";
    else if (a === "bl" && b === "kef") leid = "Bláa lónið → Keflavíkurflugvöllur";
    else if (a === "bl" && city(b)) leid = "Bláa lónið → Reykjavík";
    else if (city(a) && b === "bl") leid = "Reykjavík → Bláa lónið";
    const assumed = leid !== "Annað" && (a === "addr" || b === "addr");
    return { leid, from: a, to: b, assumed };
  };
})();
