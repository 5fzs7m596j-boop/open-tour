// Use the approximate distances printed in the guide. Allow a separate five-minute rounding margin for the walk back.
export function estimate(meters, stops, speed) {
  return 5 * Math.ceil((stops + meters * 60 / (speed * 1000)) / 5)
}

export function roundTrip(outward, total, stops, speed) {
  return estimate(outward,stops,speed) + estimate(total-outward,0,speed)
}

export function duration(minutes) {
  if (minutes < 60) return minutes + ' min'
  const rest = minutes % 60
  return Math.floor(minutes / 60) + ' h' + (rest ? ' ' + String(rest).padStart(2, '0') + ' min' : '')
}

function setup() {
  const panel = document.getElementById('pace')
  const rows = document.querySelectorAll('#elegir [data-stops]')
  function setTime(node, minutes) {
    node.dateTime = 'PT' + minutes + 'M'
    node.textContent = duration(minutes)
  }
  function refresh() {
    const speed = Number(panel.querySelector('input:checked').value)
    document.getElementById('rate').textContent = speed + ' km/h'
    for (const row of rows) {
      const [one,both] = row.querySelectorAll('time')
      const meters = Number(one.dataset.meters)
      const stops = Number(row.dataset.stops)
      const outward = estimate(meters,stops,speed)
      const total = roundTrip(meters,Number(both.dataset.meters),stops,speed)
      setTime(one,outward)
      setTime(both,total)
      if (row.hash === '#paseo-alcazar') {
        setTime(document.getElementById('walking'), estimate(meters,0,speed))
        setTime(document.getElementById('total'), outward)
        setTime(document.getElementById('castle-back'), total)
        setTime(document.getElementById('return-time'), total-outward)
      } else if (row.hash === '#agua') {
        setTime(document.getElementById('water-back'), total)
        setTime(document.getElementById('square-time'), total-outward)
      }
    }
  }
  panel.addEventListener('change', refresh)
  window.addEventListener('pageshow', refresh)
  refresh()
  panel.hidden = false
}

if (typeof document !== 'undefined') setup()
