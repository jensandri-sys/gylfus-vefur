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
let lang='en',t,l,places,from=0,to=1,zoom=1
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
 syncRoute()
 render()
 renderRateList()
}
function render(){
 for(const [el,value] of [[origin,from],[dest,to]]){
 el.replaceChildren()
 places.forEach((p,i)=>{if(el===origin?i!==3:(i!==from||i===4))el.add(new Option(p,i))})
 el.value=value
 }
 $('#out').classList.toggle('active',from===0);$('#back').classList.toggle('active',to===0)
 const tour=to===3,custom=from===4||to===4
 renderPrices()
 $('#out').setAttribute('aria-pressed',String(from===0))
 $('#back').setAttribute('aria-pressed',String(to===0))
 const nodes=[[21,47],[80,19],[39,55],[73,53],[50,38]]
 const [x,y]=nodes[from],[u,v]=nodes[to]
 $('#line').setAttribute('d',tour?'M80 19 Q95 28 86 43 T73 53 Q49 41 80 19':custom?'':from+to===1?'M21 47 C34 47 34 39 43 39 S54 30 62 31 S68 23 80 19':'M'+x+' '+y+' C'+x+' '+(y+10)+' '+u+' '+(v+10)+' '+u+' '+v)
 $('#goldline').setAttribute('d',$('#line').getAttribute('d'))
 for(const [key,tag,index] of [['start','a',from],['end','b',to]]){
 const [cx,cy]=nodes[index],point=$('#'+key),label=$('#'+tag)
 point.setAttribute('cx',cx);point.setAttribute('cy',cy);point.style.display=custom?'none':''
 label.hidden=custom;label.textContent=places[index];label.style.left=cx+'%';label.style.top=cy/75*100+'%'
 }
 zoom=1;$('#art').style.transform='none'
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
 const price = rate(form.elements.leid.value, people.value)
 $('#fare').textContent = displayPrice(price)
 $('#unit').textContent = to === 3 ? l[4] : l[3]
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
function syncRoute(){
 const saved = [form.elements.fra,form.elements.til].map(field => field.value.trim())
 const code=routeCodes[String(from)+to] || 48
 const preset=form.elements.leid
 preset.value=preset.querySelector('[data-i="'+code+'"]').value
 preset.dispatchEvent(new Event('change'))
 // The generic preset has no fixed endpoints. Keep the chosen side populated.
 for (const [index,key] of ['fra','til'].entries()) {
   const place = [from,to][index]
   const field = form.elements[key]
   if(code===48) {
     const typed = !Object.values(GT).some(words => [18,37,39,41].some(i => words[i]===saved[index]))
     field.value = place===4 ? (typed ? saved[index] : '') : places[place]
   } else if(!field.value && place===1) {
     field.value=places[1]
   }
 }
 if(!details.hidden)form.elements.fra.dispatchEvent(new Event('input'))
}
function route(a,b){
 from=a;to=b
 syncRoute()
 render()
}
origin.onchange=()=>{let n=+origin.value;route(n,to===n||to===3?(n===0?1:0):to)}
dest.onchange=()=>route(+dest.value===3?1:from,+dest.value)
$('#out').onclick=()=>route(0,from===2||to===2?2:1)
$('#back').onclick=()=>route(from===2||to===2?2:1,0)
window.addEventListener('gylfus:prices', () => {
 renderPrices()
 renderRateList()
})
people.onchange=renderPrices;$('#lang').addEventListener('change',language)
all('.card').forEach(el=>el.onclick=()=>{const [a,b]=el.querySelector('[data-route]').dataset.route;route(+a,+b);$('#book').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})})
all('.zoom button').forEach((el,i)=>el.onclick=()=>{zoom=Math.min(1.6,Math.max(1,zoom+(i?-.2:.2)));$('#art').style.transform='scale('+zoom+')'})

function showDetails(){
 date.min=new Date().toISOString().slice(0,16)
 if(!date.reportValidity())return
 details.hidden=false
 form.elements.fra.dispatchEvent(new Event("input"))
 $('#next').setAttribute('aria-expanded','true')
 $('#f-nafn').focus({preventScroll:true})
 details.scrollIntoView({block:'start'})
}
$('#next').onclick=showDetails
form.addEventListener('submit',event=>{
 date.min=new Date().toISOString().slice(0,16)
 if(details.hidden){
   event.preventDefault()
   event.stopImmediatePropagation()
   showDetails()
 }
},true)
form.addEventListener('reset',()=>queueMicrotask(()=>route(0,1)))
language()
})()
