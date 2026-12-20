// Anonymous aggregate counts. Once per page load, no identifiers or financial fields.
(() => {
  const site = 'https://coletocreeksoftwaresolutions.com'
  if (location.origin !== site || navigator.globalPrivacyControl || navigator.doNotTrack === '1') return
  const page = document.currentScript.dataset.page
  const testing = location.hash === '#ccss-test'
  const seen = new Set()
  function send(key) {
    if (seen.has(key)) return
    seen.add(key)
    try {
      fetch('https://ccss-demo-counts.coletinn.workers.dev/' + (testing ? 'qa' : key), {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer', keepalive:true
      }).catch(() => {})
    } catch {}
  }
  function start() {
    if (document.visibilityState !== 'visible') return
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
