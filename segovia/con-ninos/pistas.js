// Las respuestas viven en la página. No se envían ni guardan en el dispositivo.
const stops = [...document.querySelectorAll('article')]
const slots = document.querySelectorAll('.code a')
const progress = document.querySelector('#progress')
const restart = document.querySelector('#reset')
const printSheet = document.querySelector('#print')

function score() {
  let total = 0
  for (const [i,stop] of stops.entries()) {
    const letter = stop.querySelector('details strong').textContent[0]
    const choice = stop.querySelector('input:checked')?.value
    const ok = letter === choice
    const result = stop.querySelector('[role=status]')
    result.textContent = !choice ? '' : ok ? '¡Acertaste! Letra ' + letter + '.' : 'Prueba otra vez o abre la solución.'
    result.classList.toggle('solved', ok)
    const slot = slots[i]
    slot.classList.toggle('solved', ok)
    slot.textContent = ok ? letter : i + 1
    slot.setAttribute('aria-label', stop.querySelector('h2').textContent + (ok ? ', letra ' + letter : ''))
    if (ok) total++
  }
  progress.textContent = total === stops.length ? '¡Habéis reunido las ocho letras! Abrid el final.' : total + ' de ' + stops.length + ' letras. Podéis volver a una pista pulsando su número.'
  progress.classList.toggle('solved', total === stops.length)
}

document.querySelector('.trail').addEventListener('change', score)
window.addEventListener('pageshow', score)
restart.hidden = printSheet.hidden = false
printSheet.addEventListener('click', () => window.print())
restart.addEventListener('click', () => {
  for (const radio of document.querySelectorAll('input:checked')) radio.checked = false
  for (const detail of document.querySelectorAll('details')) detail.open = false
  score()
  slots[0].focus()
  stops[0].scrollIntoView()
})
