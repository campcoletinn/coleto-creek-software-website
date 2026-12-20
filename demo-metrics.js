// Anonymous aggregate counts. Once per page load, no identifiers or financial fields.
(() => {
  const site = 'https://coletocreeksoftwaresolutions.com'
  const testing = location.hash === '#ccss-test'
  function status(text) {
    if (!testing) return
    let el = document.getElementById('ccss-status')
    if (!el) {
      el = document.createElement('output')
      el.id = 'ccss-status'
      document.body.prepend(el)
      el.style.cssText = 'display:block;padding:12px;background:#fff5ce;color:#243850;font:16px system-ui'
      el.textContent = 'Test mode · excluded from demo metrics. '
    }
    el.textContent += text + ' '
  }
  if (location.origin !== site) return
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1') { status('Tracking off because of browser privacy settings.'); return }
  status('Ready.')
  const page = document.currentScript.dataset.page
  const seen = new Set()
  function send(key) {
    if (seen.has(key)) return
    seen.add(key)
    try {
      fetch('https://ccss-demo-counts.coletinn.workers.dev/' + (testing ? 'qa' : key), {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true
      }).then(r => status(key + (r.ok ? " received." : " HTTP " + r.status))).catch(() => status(key + " unavailable."))
    } catch {}
  }
  function start() {
    if (document.visibilityState !== 'visible') { status('Waiting for the page to become visible.'); return }
    document.removeEventListener('visibilitychange', start)
    if (!document.referrer.startsWith(site + '/') && performance.getEntriesByType('navigation')[0]?.type === 'navigate') send('entry')
    send(page)
  }
  document.addEventListener('visibilitychange', start)
  start()
  if (page === 'farm_open' || page === 'debt_open') {
    const prefix = page.split('_')[0] + '_'
    window.countDemoAction = action => {
      send(prefix + 'try')
      send(prefix + action)
    }
    if (page === 'debt_open') {
      const schedule = document.getElementById('schedule')
      schedule.addEventListener('toggle', () => { if (schedule.open) window.countDemoAction('schedule') })
    }
  }
})()
