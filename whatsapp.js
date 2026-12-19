// WhatsApp drafts use the public form's route and displayed quote. Opening a
// draft, editing it, or copying it never submits the form or creates a booking.
(() => {
  const $ = id => document.getElementById(id)
  const form = $('book'), quote = $('quote'), map = $('wa-map'), panel = $('wa-panel')
  const time = $('f-timi'), people = $('f-fjoldi'), bags = $('f-toskur')
  const note = $('wa-extra'), jump = $('wa-open'), copy = $('wa-copy')
  const openers = [...document.querySelectorAll('[data-wa-open]')]
  const mobile = matchMedia('(max-width:760px)')
  const lang = () => $('lang').value
  const words = () => window.gylfusWhatsAppLabels[lang()]
  if (!words() || !panel.showModal) return

  for (let n = 1; n <= 30; n++) bags.add(new Option(n,n))
  const contact = $('wa').href
  let returnTo, savedRef = '', followingUp = false, modal = false
  let currentText = '', copyTimer
  const months = {
    is:'janúar febrúar mars apríl maí júní júlí ágúst september október nóvember desember',
    en:'January February March April May June July August September October November December',
    fr:'janvier février mars avril mai juin juillet août septembre octobre novembre décembre',
    de:'Januar Februar März April Mai Juni Juli August September Oktober November Dezember',
    es:'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre',
    da:'januar februar marts april maj juni juli august september oktober november december',
    no:'januar februar mars april mai juni juli august september oktober november desember',
    ru:'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'
  }

  // Keep the Icelandic pickup time entered by the customer in every time zone.
  function formatTime(short) {
    if (!time.value) return words().when
    const [year,month,date] = time.value.slice(0,10).split('-')
    const l = lang(), name = months[l].split(' ')[Number(month)-1]
    const hm = time.value.slice(11,16)
    if (short && l !== 'is' && l !== 'en') return [date,month,year].join('.')+' · '+hm
    const m = short && name.length > 3 ? name.slice(0,3)+(l === 'is' ? '.' : '') : name
    const sep = l === 'es' ? ' de ' : ' '
    const dot = ['is','de','da','no'].includes(l) ? '.' : ''
    return [Number(date)+dot,m,year].join(sep)+' · '+hm
  }

  function draft() {
    const w = words()
    if (followingUp && savedRef) return {body:w.hello+'\n\n'+w.followUp+' '+savedRef+'.'}
    const from = $('origin').value.trim(), to = $('dest').value.trim()
    if (!from || !to || $('dest').validity.customError) return {error:w.invalid}
    if ($('next').disabled || $('fare').textContent === '…') return {error:'…'}
    if (time.validity.badInput || (time.value && Date.parse(time.value+'Z') < Date.now()-60000)) {
      return {error:w.badDate}
    }
    const tour = $('f-leid').value === $('f-leid').querySelector('[data-i="47"]').value
    const rows = tour
      ? ['🗺️ '+w.trip+' · '+to, '📍 '+from+' · '+$('unit').textContent]
      : ['📍 '+w.from+' · '+from, '🏁 '+w.to+' · '+to]
    if (time.value) rows.push('📅 '+formatTime(false))
    rows.push('👥 '+w.pax+' · '+people.value+'    🧳 '+w.bags+' · '+bags.value)
    if (!$('ride-details').hidden) {
      const flight = $('f-flug').value.trim()
      if (flight) rows.push('✈️ '+w.flight+' · '+Array.from(flight.toUpperCase()).slice(0,30).join(''))
      if ($('f-stoll').checked) rows.push(w.seat)
    }
    if (!$('fare').classList.contains('ask')) {
      rows.push('💰 '+w.price+' · '+$('fare').textContent.trim())
      if (!$('assumed').hidden) rows.push($('assumed').textContent)
    }
    const end = $('fare').classList.contains('ask') ? w.estimate : time.value ? w.available : w.dateMissing
    return {body:[w.hello+'\n'+w.intro,rows.join('\n'),end].join('\n\n')}
  }

  function resetCopy() {
    clearTimeout(copyTimer)
    copy.querySelector('use').setAttribute('href','#wi-copy')
    copy.classList.remove('copied')
    $('wa-info').textContent = words().note
  }

  function refresh() {
    const w = words()
    $('wa-when').textContent = formatTime(true)
    const priced = !$('fare').classList.contains('ask') && !$('next').disabled
    for (const button of openers) {
      const switchMap = button.id === 'wa-quote' && panel.open && !mobile.matches
      let label = (button.id === 'wa-quote' || button.id === 'wa') ? (priced ? w.ask : w.quote) : w.follow
      if (button.id === 'wa-after') label = w.follow+' · WhatsApp'
      if (button.id === 'wa-foot') label = 'WhatsApp'
      if (switchMap) label = w.map
      button.querySelector('use').setAttribute('href',switchMap ? '#wi-map' : '#wi-wa')
      button.querySelector('[data-wa-label]').textContent = label
      button.setAttribute('aria-label',button.classList.contains('wa-round') ? 'WhatsApp · '+w.follow : label)
      button.setAttribute('aria-expanded',String(panel.open))
      button.classList.toggle('wa-switch',switchMap)
    }
    if (!panel.open) return
    const {body,error} = draft()
    const suffix = error ? '' : note.value.trim()
    const message = error ? '' : body+(suffix ? '\n\n'+suffix : '')
    if (message !== currentText) resetCopy()
    currentText = message
    $('wa-text').textContent = error || body
    $('wa-suffix').hidden = !suffix
    $('wa-suffix').textContent = suffix
    // Only the exact text visible in the preview goes in the handoff. Keep
    // name, telephone number, age and the private booking notes out of it.
    if (error) jump.removeAttribute('href')
    else jump.href = contact+'?text='+encodeURIComponent(message)
    jump.setAttribute('aria-disabled',String(!!error))
    copy.disabled = !!error
    panel.classList.toggle('incomplete',!!error)
  }

  function translate() {
    const w = words()
    document.querySelectorAll('[data-wa]').forEach(el => { el.textContent = w[el.dataset.wa] })
    for (const [el,label] of [[$('wa-close'),w.close],[copy,w.copy],[note,w.extra]]) {
      el.setAttribute('aria-label',label)
      el.title = label
    }
    note.placeholder = w.extra
    refresh()
  }

  copy.addEventListener('click',async () => {
    refresh()
    if (!currentText) return
    const text = currentText
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // The browser may not grant clipboard access. Select the draft instead.
      const range = document.createRange()
      range.selectNodeContents(panel.querySelector('.wa-bubble'))
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      return
    }
    if (text !== currentText) return
    resetCopy()
    $('wa-info').textContent = words().copied
    copy.querySelector('use').setAttribute('href','#wi-check')
    copy.classList.add('copied')
    copyTimer = setTimeout(resetCopy,2400)
  })

  function updateFloat() {
    const visible = el => {
      const r = el.getBoundingClientRect()
      return r.height > 0 && r.bottom > 0 && r.top < innerHeight
    }
    $('wa-float').hidden = panel.open || ['wa-quote','wa-foot','wa','wa-after'].some(id => visible($(id)))
  }
  const align = () => quote.scrollIntoView({block:'start',behavior:'instant'})
  function openPanel(source, resizing = false) {
    returnTo = source
    const follow = source === $('wa-after')
    if (follow !== followingUp) note.value = ''
    followingUp = follow
    if (!panel.open) {
      modal = mobile.matches
      if (modal) {
        document.documentElement.classList.add('wa-lock')
        panel.showModal()
      } else {
        map.hidden = true
        panel.setAttribute('open','')
      }
    }
    refresh()
    updateFloat()
    if (!modal) {
      const r = quote.getBoundingClientRect()
      if (r.top < 0 || r.bottom > innerHeight || source !== $('wa-quote')) align()
      if (!resizing) $('wa-close').focus({preventScroll:true})
    }
  }
  function closePanel(focus = true) {
    if (!panel.open) return
    if (modal) panel.close()
    else panel.removeAttribute('open')
    document.documentElement.classList.remove('wa-lock')
    map.hidden = false
    jump.removeAttribute('href')
    currentText = ''
    $('wa-text').textContent = ''
    $('wa-suffix').textContent = ''
    resetCopy()
    refresh()
    updateFloat()
    if (focus) {
      const target = returnTo?.getClientRects().length ? returnTo : $('wa-quote')
      target.focus({preventScroll:true})
    }
  }
  for (const button of openers) button.addEventListener('click',event => {
    event.preventDefault()
    if (button === $('wa-quote') && panel.open && !modal) closePanel()
    else openPanel(button)
  })
  $('wa-close').addEventListener('click',() => closePanel())
  panel.addEventListener('cancel',e => {e.preventDefault();closePanel()})
  panel.addEventListener('click',e => {
    if (e.target !== panel || !modal) return
    const r = panel.getBoundingClientRect()
    if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) closePanel()
  })
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && panel.open && !modal && !e.defaultPrevented) closePanel()
  })
  mobile.addEventListener('change',() => {
    if (panel.open) {closePanel(false);openPanel(returnTo,true)}
  })
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(updateFloat)
    for (const id of ['wa-quote','wa','wa-foot','wa-after']) io.observe($(id))
  }
  // Reuse the fare rendered by design.js, including route presets, Places
  // details and any asynchronous price updates from the shared price list.
  const update = () => queueMicrotask(refresh)
  new MutationObserver(refresh).observe($('fare'),{childList:true,characterData:true,subtree:true})
  form.addEventListener('input',event => {
    if (event.target !== note) $('wa').hidden = false
    update()
  })
  form.addEventListener('change',update)
  form.addEventListener('reset',() => {
    closePanel(false)
    savedRef = ''
    followingUp = false
    $('wa-after').hidden = true
    $('wa').hidden = false
    update()
  })
  form.addEventListener('gylfus:booking-result',event => {
    if (followingUp) closePanel(false)
    savedRef = event.detail || ''
    followingUp = false
    $('wa-after').hidden = !savedRef
    $('wa').hidden = !!savedRef
  })
  note.addEventListener('keydown',e => { if (e.key === 'Enter') e.preventDefault() })
  $('lang').addEventListener('change',translate)
  $('next').addEventListener('click',update)
  time.addEventListener('click',() => {try {time.showPicker()} catch { /* native picker */ }})
  jump.addEventListener('click',e => {refresh();if (!currentText) e.preventDefault()})
  window.addEventListener('hashchange',() => {
    closePanel(false)
    $('wa-foot').hidden = location.hash === '#admin'
    if (location.hash === '#whatsapp') openPanel($('wa-quote'))
  })
  $('wa-foot').hidden = location.hash === '#admin'
  $('top').classList.add('wa-ready')
  translate()
  updateFloat()
  if (location.hash === '#whatsapp') openPanel($('wa-quote'))
})()
