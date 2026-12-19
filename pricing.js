// Gylfus: verðreglur (ein útgáfa fyrir vefinn). Á ábyrgð bakenda (Claude).
// Verðin eru GERVIGILDI til bráðabirgða. Rétt verð koma frá eiganda síðar.
// Gagnagrunnurinn (tafla `prices`) er réttur heimild: hann reiknar verðtilboðið sem er vistað með hverri bókun.
// Þessi skrá birtir sömu verð á vefnum og sækir nýjustu verðin úr Supabase þegar hægt er.
//
// Notkun:  gylfusPrice(leid, farþegar) -> tala í krónum, eða null ef verð er „eftir tilboði“.
//          Atburðurinn "gylfus:prices" kemur á window þegar ný verð hafa verið sótt.
(function(){
  const DEFAULTS = [
    // leid (sama gildi og í <select name="leid">), verð á bíl, lágm./hám. farþegar
    ["Frá Keflavíkurflugvelli", 22500, 1, 7],
    ["Til Keflavíkurflugvallar", 22500, 1, 7],
    ["Keflavíkurflugvöllur → Bláa lónið", 14000, 1, 7],
    ["Bláa lónið → Keflavíkurflugvöllur", 14000, 1, 7],
    ["Bláa lónið → Reykjavík", 22500, 1, 7],
    ["Reykjavík → Bláa lónið", 22500, 1, 7],
    ["Gullni hringurinn (frá og til Reykjavíkur)", 125000, 4, 6]
  ];
  let table = new Map(DEFAULTS.map(r => [r[0], { verd: r[1], min: r[2], max: r[3] }]));

  window.gylfusPrice = function(leid, pax){
    const p = table.get(leid), n = Number(pax) || 1;
    return p && n >= p.min && n <= p.max ? p.verd : null;
  };

  window.gylfusLoadPrices = async function(sb){
    if (!sb) return;
    try {
      const { data, error } = await sb.from("prices").select("leid,verd,min_pax,max_pax");
      if (error || !data || !data.length) return;
      table = new Map(data.map(r => [r.leid, { verd: r.verd, min: r.min_pax, max: r.max_pax }]));
      window.dispatchEvent(new Event("gylfus:prices"));
    } catch (e) { /* halda sjálfgefnum verðum */ }
  };
})();
