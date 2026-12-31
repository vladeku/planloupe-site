// The loupe on the first screen: it follows the pointer over the plan, snaps to corners as the app does
// and says how far the corner is from the last point. A click or a tap starts from there.
const board = document.querySelector('.board')
const loupe = board.querySelector('.loupe')
const lens = loupe.querySelector('svg')
const number = loupe.querySelector('output')
const lines = board.querySelectorAll('.span')
const dots = board.querySelectorAll('.from')
const mark = board.querySelector('.mark')
const [left, top, width] = board.querySelector(':scope > svg').getAttribute('viewBox').split(' ').map(Number)
const corners = JSON.parse(document.getElementById('corners').textContent)

const REACH = 520      // how near a corner has to be, in millimeters of the house
const SEEN = 2100      // how much of the house the loupe shows
const format = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
let from = [300, 10100]
let to = [6100, 10100]

function nearest(x, y) {
  let best = null, gap = REACH
  for (const [cx, cy] of corners) {
    const d = Math.hypot(cx - x, cy - y)
    if (d < gap) { gap = d; best = [cx, cy] }
  }
  return best
}

function set(element, values) {
  for (const name in values) element.setAttribute(name, values[name])
}

// `at` is the middle of the loupe, `point` the end of the measured line.
function show(at, point, snapped) {
  const scale = board.clientWidth / width
  loupe.style.setProperty('--x', `${(at[0] - left) * scale}px`)
  loupe.style.setProperty('--y', `${(at[1] - top) * scale}px`)
  lens.setAttribute('viewBox', `${at[0] - SEEN / 2} ${at[1] - SEEN / 2} ${SEEN} ${SEEN}`)
  for (const line of lines) set(line, { x1: from[0], y1: from[1], x2: point[0], y2: point[1] })
  for (const dot of dots) set(dot, { cx: from[0], cy: from[1] })
  set(mark, { x: point[0] - 85, y: point[1] - 85, visibility: snapped ? 'visible' : 'hidden' })
  number.textContent = `${format.format(Math.hypot(point[0] - from[0], point[1] - from[1]) / 1000)} m`
}

function place(event) {
  const box = board.getBoundingClientRect()
  return [left + (event.clientX - box.left) / box.width * width, top + (event.clientY - box.top) / box.width * width]
}

let intro = 0
function stopIntro() { cancelAnimationFrame(intro); intro = 0 }

board.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch') return
  stopIntro()
  const at = place(event), corner = nearest(...at)
  to = corner ?? at
  show(at, to, corner)
})

board.addEventListener('click', event => {
  stopIntro()
  const at = place(event), corner = nearest(...at), point = corner ?? at
  if (event.pointerType === 'touch') {
    // Without a pointer that moves, each tap is measured from the one before it.
    from = to
    to = point
    show(point, to, corner)
  } else {
    from = to = point
    show(at, to, corner)
  }
})

const end = to
show(end, end, true)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const began = performance.now() + 350
  const step = now => {
    const t = Math.min(Math.max((now - began) / 1700, 0), 1)
    const eased = t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    const at = [from[0] + (end[0] - from[0]) * eased, end[1]]
    show(at, at, t === 1)
    if (t < 1) intro = requestAnimationFrame(step)
  }
  intro = requestAnimationFrame(step)
}
addEventListener('resize', () => show(to, to, true))
