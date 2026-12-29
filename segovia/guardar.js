// A local, all-day iCalendar file. No calendar access or invitation is required.
const encoder = new TextEncoder()
const escape = text => text.replace(/\\/g, '\\\\').replace(/\r\n?|\n/g, '\\n').replace(/[,;]/g, '\\$&')

// RFC 5545 counts bytes, including the space at the start of a continuation.
function fold(line) {
  let text = '', size = 0
  for (const char of line) {
    const n = encoder.encode(char).length
    if (size + n > 75) {
      text += '\r\n '
      size = 1
    }
    text += char
    size += n
  }
  return text
}

const iso = date => date.toISOString().slice(0,10)
const digits = s => s.replace(/-/g, '')

export function calendar({lang, day, id, title, stops}, now = new Date()) {
  const end = new Date(day + 'T00:00:00Z')
  if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(day) || day === '9999-12-31' || iso(end) !== day ||
      !['agua','huellas','paseo-alcazar'].includes(id) || !['es','en'].includes(lang)) throw new RangeError()
  end.setUTCDate(end.getUTCDate() + 1)
  const es = lang === 'es'
  const prefix = es ? '' : 'en/'
  const url = 'https://freeselftour.webs-en-revision.workers.dev/' + prefix + '?via=agenda#/segovia/' + id + '/azoguejo'
  const travel = 'https://5fzs7m596j-boop.github.io/open-tour/' + prefix + 'segovia/#llegar'
  const notes = [
    es ? 'Abrir la primera parada' : 'Open the first stop', url, '',
    stops.join(' → '),
    es ? 'Hay escaleras tras la primera parada.' : 'There are steps after the first stop.',
    ...(id === 'paseo-alcazar' ? [es ? 'Consulta el horario de los jardines del Alcázar.' : 'Check the opening hours of the Alcázar gardens.'] : []),
    '', es ? 'Cómo llegar y volver' : 'Getting there and back', travel
  ]
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Freeselftour//Segovia//'+lang.toUpperCase(),
    'BEGIN:VEVENT',
    'UID:segovia-'+id+'-'+lang+'-'+digits(day)+'@5fzs7m596j-boop.github.io',
    'DTSTAMP:'+now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'),
    'DTSTART;VALUE=DATE:'+digits(day),'DTEND;VALUE=DATE:'+digits(iso(end)),
    'TRANSP:TRANSPARENT',
    'SUMMARY:'+escape('Segovia · '+title),
    'LOCATION:'+escape(stops[0]+', Segovia'),
    'DESCRIPTION:'+escape(notes.join('\n')),
    'URL:'+url,
    'END:VEVENT','END:VCALENDAR',''
  ].map(fold).join('\r\n')
}

function today() {
  const date = new Date()
  return iso(new Date(date.getTime() - date.getTimezoneOffset() * 60000))
}

function setup() {
  const template = document.getElementById('agenda')
  const lang = document.documentElement.lang
  const boxes = document.querySelectorAll('details.save')
  for (const box of boxes) {
    const card = box.closest('article')
    const id = card.id
    const title = document.querySelector('.choices a[href="#'+id+'"] strong').textContent
    const stops = Array.from(card.querySelectorAll('.itinerary li'), node => node.textContent)
    const fragment = template.content.cloneNode(true)
    const input = fragment.querySelector('input')
    const button = fragment.querySelector('button')
    const help = fragment.querySelector('[role=status]')
    if (input.type !== 'date' || !URL.createObjectURL) continue
    input.min = today()
    input.max = '9999-12-30'
    input.addEventListener('input', () => { help.textContent = '' })
    button.addEventListener('click', () => {
      input.min = today()
      if (!input.reportValidity()) return
      const data = calendar({lang, id, title, stops, day:input.value})
      const link = document.createElement('a')
      link.download = 'segovia-'+id+'.ics'
      link.href = URL.createObjectURL(new Blob([data], {type:'text/calendar;charset=utf-8'}))
      box.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(link.href), 60000)
      help.textContent = lang === 'es'
        ? 'Abre el archivo .ics y confirma que quieres añadirlo a tu calendario. En Google Calendar, impórtalo desde un ordenador.'
        : 'Open the .ics file and confirm the event in your calendar. For Google Calendar, import the file on a computer.'
    })
    box.append(fragment)
  }
  function showSelected() {
    for (const box of boxes) {
      if ('#' + box.id === location.hash) {
        box.open = true
        box.scrollIntoView({block:'start'})
      }
    }
  }
  window.addEventListener('hashchange', showSelected)
  showSelected()
}

if (typeof document !== 'undefined') setup()
