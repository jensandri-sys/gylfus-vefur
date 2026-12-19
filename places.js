// Gylfus: tillögur að heimilisföngum úr Google Places (New). Á ábyrgð bakenda (Claude).
// Aðeins gögn: útlit tillagnalistans er hjá hönnuninni (Codex).
//
//   await gylfusPlaces.suggest("Laugav", lang)  -> [{ text, placeId }]   (hámark 5, aðeins Ísland)
//   await gylfusPlaces.details(placeId)         -> { address, postcode, area, lat, lng }
//        area: "cap" (höfuðborgarsvæðið), "kef" (flugvöllur), "bl" (Bláa lónið) eða "out"
//   gylfusPlaces.ready                          -> Promise<boolean>; false ef Google hleðst ekki
//
// Ef Google er ekki tiltækt skila föllin tómum lista / null, og formið virkar áfram með frjálsum texta.
(function(){
  const KEY = (window.GYLFUS_CONFIG || {}).googleMapsKey;
  let lib = null;
  const tokens = new Map();

  const ready = new Promise(resolve => {
    if (!KEY) return resolve(false);
    const lang = (document.documentElement.lang || "is").replace("nb", "no");
    window.__gylfusMapsReady = () => resolve(true);
    const s = document.createElement("script");
    s.src = "https://maps.googleapis.com/maps/api/js?key=" + encodeURIComponent(KEY) +
      "&v=weekly&loading=async&region=IS&language=" + encodeURIComponent(lang) + "&callback=__gylfusMapsReady";
    s.async = true;
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
    setTimeout(() => resolve(false), 10000);
  }).then(async ok => {
    if (!ok || !window.google || !google.maps || !google.maps.importLibrary) return false;
    try { lib = await google.maps.importLibrary("places"); return true; } catch (e) { return false; }
  });

  // Póstnúmer höfuðborgarsvæðisins: 101–116, 170–172 (Seltjarnarnes), 200–206 (Kópavogur),
  // 210–212 (Garðabær), 220–225 (Hafnarfjörður), 225 (Álftanes), 270–276 (Mosfellsbær).
  const capital = pc => { const n = +pc; return (n >= 101 && n <= 116) || (n >= 170 && n <= 172) || (n >= 200 && n <= 225) || (n >= 270 && n <= 276); };

  async function suggest(input, lang, field = "default"){
    const q = String(input || "").trim();
    if (q.length < 3 || !(await ready)) return [];
    try {
      if (!tokens.has(field)) tokens.set(field, new lib.AutocompleteSessionToken());
      const token = tokens.get(field);
      const { suggestions } = await lib.AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: q, sessionToken: token, includedRegionCodes: ["is"], language: lang === "no" ? "nb" : (lang || document.documentElement.lang || "is")
      });
      return (suggestions || []).filter(s => s.placePrediction).slice(0, 5)
        .map(s => ({ text: s.placePrediction.text.toString(), placeId: s.placePrediction.placeId, prediction: s.placePrediction }));
    } catch (e) { return []; }
  }

  async function details(placeId, prediction, field = "default"){
    if (!placeId || !(await ready)) return null;
    try {
      // toPlace carries the session token from this exact prediction.
      const place = prediction?.toPlace?.() || new lib.Place({ id: placeId });
      tokens.delete(field);
      await place.fetchFields({ fields: ["formattedAddress", "addressComponents", "location", "types", "displayName"] });
      const comp = place.addressComponents || [];
      const pc = (comp.find(c => (c.types || []).includes("postal_code")) || {}).longText || "";
      const types = place.types || [];
      const name = String(place.displayName || "").toLowerCase();
      let area = capital(pc) ? "cap" : "out";
      if (types.includes("airport") && /kefla|keflav|leifs/.test(name + " " + place.formattedAddress)) area = "kef";
      else if (/blue lagoon|bláa lón|blaa lon/.test(name)) area = "bl";
      const loc = place.location;
      return { address: place.formattedAddress || "", postcode: pc, area, lat: loc ? loc.lat() : null, lng: loc ? loc.lng() : null };
    } catch (e) { return null; }
  }

  window.gylfusPlaces = { ready, suggest, details };
})();
