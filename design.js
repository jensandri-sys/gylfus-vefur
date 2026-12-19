(() => {
const $=s=>document.querySelector(s), all=s=>document.querySelectorAll(s)
const origin=$('#origin'),dest=$('#dest'),people=$('#f-fjoldi'),date=$('#f-timi'),form=$('#book'),details=$('#ride-details')
const labels={
en:['From airport','To airport','Continue','Per vehicle · One way','Round trip'],
is:['Frá flugvelli','Á flugvöll','Áfram','Á bíl · Aðra leið','Báðar leiðir'],
fr:['Depuis l’aéroport','Vers l’aéroport','Continuer','Par véhicule · Aller simple','Aller-retour'],
de:['Vom Flughafen','Zum Flughafen','Weiter','Pro Fahrzeug · Einfache Fahrt','Rundfahrt'],
da:['Fra lufthavnen','Til lufthavnen','Fortsæt','Pr. bil · En vej','Rundtur'],
no:['Fra flyplassen','Til flyplassen','Fortsett','Per bil · Én vei','Rundtur'],
es:['Desde el aeropuerto','Al aeropuerto','Continuar','Por vehículo · Solo ida','Ida y vuelta'],
ru:['Из аэропорта','В аэропорт','Далее','За машину · В одну сторону','Туда и обратно']}
let lang='en',t,l,places,from=0,to=1,mapTimer
const ask = {
 en:'Request a quote', is:'Óskaðu eftir tilboði', de:'Preis anfragen',
 fr:'Demander un devis', da:'Få et tilbud', no:'Be om et tilbud',
 es:'Solicita un presupuesto', ru:'Запросить цену'
}
function money(n, l = lang){
    const g = (sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    if (l === "is") return g(".") + " kr.";
    if (l === "en") return "ISK " + g(",");
    if (l === "fr" || l === "no" || l === "ru") return g("\u00a0") + " ISK";
    return g(".") + " ISK";
  }
for(let i=1;i<=20;i++)people.add(new Option(i,i))
function language(){
 lang=$('#lang').value;t=GT[lang];l=labels[lang]

 $('#intro').textContent=lang==='en'?'Private rides between Keflavík Airport and Reykjavík.':lang==='is'?'Einkaakstur milli Keflavíkurflugvallar og Reykjavíkur.':t[2].split('. ')[0]+'.'
 if(lang==='en')$('h1').innerHTML='Your driver is <br>waiting <em>when <br>you land.</em>'
 if(lang==='is')$('h1').innerHTML='Bílstjórinn bíður <em>þegar þú lendir.</em>'
 if(lang==='en'){$('nav a').textContent='Routes';$('.trust span').textContent='Licensed & insured';$('[data-i="55"]').textContent='Arrivals hall pickup'}
 places=[t[18],t[37],t[39],t[41],t[48]]
 $('#out').textContent=l[0];$('#back').textContent=l[1];$('#next').textContent=l[2]+'  →'
 origin.setAttribute('aria-label',GE[lang][2]);dest.setAttribute('aria-label',GE[lang][3])
 for(const [input,index] of [[origin,from],[dest,to]]){
   combos.get(input).close()
   if(index !== 4 && !selected.has(input)) input.value = places[index]
   $('#'+input.id+'-options').setAttribute('aria-label',input.getAttribute('aria-label'))
 }
 syncRoute()
 renderRateList()
}
// Share the original form's translated route presets and address handling.
const routeCodes = {'01':5,'10':6,'02':45,'20':50,'21':46,'12':51,'13':47}
function routeName(key){
 return form.elements.leid.querySelector('[data-i="'+routeCodes[key]+'"]').value
}

// Only pricing.js decides which passenger counts qualify for a fare.
function rate(leid, count){
 const price = window.gylfusPrice?.(leid, count)
 return Number.isFinite(price) && price > 0 ? price : null
}
function displayPrice(price){
 return price === null ? ask[lang] : money(price)
}
function renderPrices(){
 const price = pending.size ? null : rate(form.elements.leid.value, people.value)
 $('#fare').textContent = pending.size ? '…' : displayPrice(price)
 $('#unit').textContent = form.elements.leid.value === routeName('13') ? l[4] : l[3]
 $('#unit').hidden = price === null
 $('#fare').classList.toggle('ask', price === null)
 $('#card-count').textContent = people.value
 all('.amount[data-route]').forEach(card => {
   card.textContent = displayPrice(rate(routeName(card.dataset.route), people.value))
 })
}

// Group adjacent equal prices so a database update also refreshes the ranges.
function renderRateList(){
 const list = $('#rate-list')
 list.replaceChildren()
 for(const key of Object.keys(routeCodes)){
   const name = routeName(key)
   const bands = []
   for(const option of people.options){
     const price = rate(name, option.value)
     const last = bands[bands.length - 1]
     if(last && last.price === price) last.end = option.value
     else bands.push({start:option.value, end:option.value, price})
   }
   const row = document.createElement('p')
   const heading = document.createElement('strong')
   heading.textContent = key === '13' ? places[3] : places[key[0]]+' → '+places[key[1]]
   row.append(heading, document.createElement('br'), t[11]+' · ')
   row.append(bands.map(({start,end,price})=>{
     const range = start === end ? start : start+'–'+end
     return range+' · '+displayPrice(price)
   }).join('  /  '))
   list.append(row)
 }
}
const assumedNotes = {
 is:'Verð miðast við höfuðborgarsvæðið.', en:'Fare assumes a Reykjavík capital area address.',
 de:'Preis gilt für den Großraum Reykjavík.', fr:'Tarif pour la région de Reykjavík.',
 da:'Prisen gælder for hovedstadsområdet.', no:'Prisen gjelder hovedstadsområdet.',
 es:'Precio para el área metropolitana de Reikiavik.', ru:'Цена для столичного региона Рейкьявика.'
}
const mapNotes = {
 is:'Google Maps fær staðina og sýnir áætlaðan aksturstíma án stoppa.',
 en:'Google Maps receives both locations and estimates driving time without stops.',
 da:'Google Maps modtager begge steder og viser køretiden uden stop.',
 no:'Google Maps mottar begge stedene og viser kjøretid uten stopp.',
 de:'Google Maps erhält beide Orte und schätzt die Fahrzeit ohne Pausen.',
 fr:'Google Maps reçoit les deux lieux et estime le temps de trajet hors arrêts.',
 es:'Google Maps recibe ambos lugares y estima el tiempo de viaje sin paradas.',
 ru:'Google Карты получают обе точки и рассчитывают время в пути без остановок.'
}
const prompts = {
 is:'Sláðu inn tvo ólíka staði til að sjá akstursleiðina.',
 en:'Enter two different locations to see your route.',
 fr:'Indiquez deux lieux différents pour voir le trajet.',
 de:'Geben Sie zwei verschiedene Orte ein, um die Route zu sehen.',
 es:'Introduce dos lugares distintos para ver la ruta.',
 da:'Indtast to forskellige steder for at se ruten.',
 no:'Skriv inn to forskjellige steder for å se ruten.',
 ru:'Укажите два разных места, чтобы увидеть маршрут.'
}
const normalize = value => value.trim().normalize('NFC').toLowerCase().replace(/\s+/g,' ')
function identify(value, limit){
 const key = normalize(value)
 const codes = [18,37,39,41].slice(0,limit)
 const index = codes.findIndex(code => Object.values(GT).some(words => normalize(words[code]) === key))
 return index < 0 ? 4 : index
}
const combos = new Map()
const selected = new Map()
const pending = new Set()
function selection(field){
 const item = selected.get(field)
 return item?.address === field.value ? item : null
}
function setPending(field, busy){
 if(busy) pending.add(field)
 else pending.delete(field)
 field.setAttribute('aria-busy', String(busy))
 $('#next').disabled = pending.size > 0
}
function attachSuggestions(field){
 const list = $('#'+field.id+'-options')
 const panel = list.parentElement
 let timer, revision = 0, request = 0, active = -1, rows = []
 function close(){
   clearTimeout(timer)
   request++
   panel.hidden = true
   field.setAttribute('aria-expanded','false')
   field.removeAttribute('aria-activedescendant')
   list.replaceChildren()
   active = -1
   rows = []
 }
 function reset(){
   close()
   revision++
   selected.delete(field)
   setPending(field,false)
 }
 function highlight(index){
   active = index
   for(const [i,row] of Array.from(list.children).entries()){
     row.setAttribute('aria-selected', String(i === active))
   }
   const row = list.children[active]
   field.setAttribute('aria-activedescendant',row.id)
   row.scrollIntoView({block:'nearest'})
 }
 async function choose(item){
   reset()
   field.value = item.text
   if(!item.placeId){ syncRoute(); return }
   const version = revision
   setPending(field,true)
   syncRoute()
   let info, timeout
   try {
     info = await Promise.race([
       window.gylfusPlaces.details(item.placeId,item.prediction,field.id),
       new Promise(resolve=>{ timeout = setTimeout(()=>resolve(null),8000) })
     ])
   } catch { /* Free text remains usable if Google is unreachable. */ }
   finally { clearTimeout(timeout) }
   if(version !== revision) return
   setPending(field,false)
   if(info && field.value === item.text){
     // Google may return only “235 Keflavík” for KEF. Use the same airport
     // preset as the direction buttons so Maps routes to the terminal.
     if(info.area === 'kef'){
       field.value = places[0]
     } else {
       field.value = info.address || item.text
       selected.set(field,{address:field.value,area:info.area})
     }
   }
   syncRoute()
 }
 function show(items, google){
   if(!items.length) return
   rows = items
   list.replaceChildren(...items.map((item,i)=>{
     const row = document.createElement('li')
     row.id = list.id+'-'+i
     row.setAttribute('role','option')
     row.setAttribute('aria-selected','false')
     row.textContent = item.text
     row.addEventListener('mousedown',event=>event.preventDefault())
     row.addEventListener('click',()=>choose(item))
     return row
   }))
   panel.querySelector('.attribution').hidden = !google
   panel.hidden = false
   field.setAttribute('aria-expanded','true')
 }
 function local(text){
   return places.slice(0,field===origin?3:4)
     .filter(name=>normalize(name).includes(normalize(text))).map(text=>({text}))
 }
 function input(event){
   reset()
   syncRoute(750)
   if(event.isComposing) return
   const text = field.value.trim()
   if(text.length < 3){ show(local(text),false); return }
   const ticket = request
   timer = setTimeout(async()=>{
     let items
     try { items = await window.gylfusPlaces?.suggest(text,lang,field.id) }
     catch { /* Keep the local destinations available. */ }
     if(ticket !== request || document.activeElement !== field || field.value.trim() !== text) return
     if(items?.length) show(items.slice(0,5),true)
     else show(local(text),false)
   },300)
 }
 field.addEventListener('input',input)
 field.addEventListener('blur',close)
 field.addEventListener('keydown',event=>{
   if(event.isComposing) return
   if(event.key === 'Escape'){
     if(!panel.hidden) event.preventDefault()
     close()
   } else if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
     event.preventDefault()
     if(panel.hidden){ close(); show(local(''),false) }
     const step = event.key === 'ArrowDown' ? 1 : -1
     highlight(active < 0 ? (step===1 ? 0 : rows.length-1) : (active+step+rows.length)%rows.length)
   } else if(event.key === 'Enter'){
     if(active >= 0){ event.preventDefault(); choose(rows[active]) }
     else close()
   }
 })
 return {close,reset}
}

function syncRoute(delay=0){
 from = identify(origin.value,3)
 to = identify(dest.value,4)
 const fields = [origin,dest]
 const addresses = fields.map((field,i) => {
   const place = selection(field) ? 4 : [from,to][i]
   return place === 4 ? field.value.trim() : places[place]
 })
 const valid = addresses.every(Boolean) && normalize(addresses[0]) !== normalize(addresses[1])
 const hints = {fraArea:selection(origin)?.area, tilArea:selection(dest)?.area}
 const code = valid && routeCodes[String(from)+to]
 const match = valid && (!code || hints.fraArea || hints.tilArea) &&
   window.gylfusMatchRoute?.(...addresses,hints)
 const fallback = form.elements.leid.querySelector('[data-i="'+(code || 48)+'"]').value
 form.elements.leid.value = match?.leid || fallback
 $('#assumed').textContent = match?.assumed ? assumedNotes[lang] : ''
 $('#assumed').hidden = !match?.assumed
 origin.setCustomValidity(origin.value.trim() ? '' : prompts[lang])
 dest.setCustomValidity(valid ? '' : prompts[lang])
 for(const [id,active] of [['#out',from===0],['#back',to===0]]){
   $(id).classList.toggle('active',active)
   $(id).setAttribute('aria-pressed',String(active))
 }
 renderPrices()
 clearTimeout(mapTimer)
 $('#map-note').textContent = mapNotes[lang]
 const frame = $('#mapframe'), link = $('#maplink'), hint = $('#map-hint')
 const route = window.gylfusRouteMap(...addresses)
 link.hidden = !valid || pending.size > 0
 if(valid) link.href = route.dir
 else link.removeAttribute('href')
 if(valid && frame.getAttribute('src') === route.embed){
   frame.hidden = false
   hint.hidden = true
   return
 }
 frame.hidden = true
 hint.hidden = false
 hint.textContent = valid ? 'Google Maps …' : prompts[lang]
 if(!valid || pending.size) return
 mapTimer = setTimeout(()=>{
   frame.src = route.embed
   frame.hidden = false
   hint.hidden = true
 },delay)
}
function route(a,b){
 for(const combo of combos.values()) combo.reset()
 origin.value = places[a]
 dest.value = places[b]
 syncRoute()
}
for(const field of [origin,dest]){
 combos.set(field, attachSuggestions(field))
 field.addEventListener('change',()=>{
   const index = identify(field.value,field===origin ? 3 : 4)
   if(index !== 4 && !selection(field)) field.value = places[index]
   syncRoute()
 })
 field.addEventListener('keydown',event=>{
   if(!event.defaultPrevented && event.key === 'Enter' && !event.isComposing){
     event.preventDefault()
     syncRoute()
     if(field === origin) dest.focus()
   }
 })
}
function airport(atStart){
 const other = (atStart ? [dest,origin] : [origin,dest]).find(field=>
   field.value.trim() && selection(field)?.area !== 'kef' && [1,2,4].includes(identify(field.value,4)))
 const chosen = other && selection(other)
 for(const combo of combos.values()) combo.reset()
 if(chosen) selected.set(atStart ? dest : origin,chosen)
 const address = other ? other.value : places[1]
 origin.value = atStart ? places[0] : address
 dest.value = atStart ? address : places[0]
 syncRoute()
}
$('#out').onclick=()=>airport(true)
$('#back').onclick=()=>airport(false)
window.addEventListener('gylfus:prices', () => {
 renderPrices()
 renderRateList()
})
people.onchange=renderPrices;$('#lang').addEventListener('change',language)
all('.card').forEach(el=>el.onclick=()=>{const [a,b]=el.querySelector('[data-route]').dataset.route;route(+a,+b);$('#book').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})

function showDetails(){
 if(pending.size) return
 date.min=new Date().toISOString().slice(0,16)
 syncRoute()
 if(!origin.reportValidity() || !dest.reportValidity() || !date.reportValidity())return
 details.hidden=false

 $('#next').setAttribute('aria-expanded','true')
 $('#f-nafn').focus({preventScroll:true})
 details.scrollIntoView({block:'start'})
}
$('#next').onclick=showDetails
form.addEventListener('submit',event=>{
 syncRoute()
 date.min=new Date().toISOString().slice(0,16)
 if(details.hidden || pending.size){
   event.preventDefault()
   event.stopImmediatePropagation()
   showDetails()
 }
},true)
form.addEventListener('reset',()=>queueMicrotask(()=>route(0,1)))
language()
})()
