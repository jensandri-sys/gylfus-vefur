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
