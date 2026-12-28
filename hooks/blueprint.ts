// The theme's sheet: a cyanotype with a side elevation of a 3DBenchy, lower right, that is being printed.
// While the printer prints, the boat stands as far as the print does; without one it prints itself, over and over.
//
// The sheet itself (wash, paper tooth, grid, column ramp: `paper`, `toothSpecks`, `columnRamp`, `hash` and their defs) is adapted from
// hooks/scenes/blueprint.ts of Anthropic's theme-examples plugin, Apache-2.0 (licenses/Apache-2.0.txt). Changed: its comet and
// orbit are gone, and the drawing in their place is this mod's own.
// Outline and layer extents were measured from the 3DBenchy model, which is in the public domain (CC0).

import type { Drawing, PrinterView } from '../types'

const SHEET = '#22508e'
const CHALK = '#cfe0f5'
const PALE = '#dce8f7'
const GOLD = '#f2c14e'

/** Sheet units per millimetre, and where the drawing's bow end and build plate stand. */
const SCALE = 6
const LEFT = 1130
const PLATE = 870
const HEIGHT = 288

const LAYERS = 72
const LAYER = HEIGHT / LAYERS
/** One whole loop: 72 layers of 5 s, then the finished boat stands a while and fades. */
const LOOP_SECONDS = 400
const PRINT_SHARE = 90
const LAYER_SHARE = PRINT_SHARE / LAYERS
/** One layer of a real print: the nozzle goes over it and back until the printer has moved on. */
const PASS_SECONDS = 12
/** Where the loop stands at the first frame, and where it rests with no animation. */
const FIRST_FRAME_SECONDS = 150
const REST_LAYER = 46
/** How far along its layer a nozzle that stands still has got. */
const REST_SHARE = 0.6

/** First and last millimetre of plastic in each layer, from the plate up. */
const EXTENTS: readonly (readonly [number, number])[] = [
  [16.6, 56], [15.8, 56.3], [15, 56.6], [14.1, 56.9], [13.3, 57.2], [12.5, 57.5], [11.8, 57.8], [11, 58.1], [10.3, 58.5],
  [9.5, 58.8], [8.8, 59], [8.2, 59.2], [7.5, 59.4], [6.9, 59.6], [6.3, 60], [5.8, 60], [5.3, 59.4], [4.8, 59.6],
  [4.4, 58.4], [3.9, 48.8], [3.5, 48.8], [3.2, 48.8], [2.9, 48.8], [2.6, 38], [2.3, 38], [2, 38.1], [1.8, 38.1],
  [1.6, 38.1], [1.4, 38.1], [1.2, 38.1], [1.1, 38.1], [0.9, 38.2], [0.8, 38.5], [0.7, 38.5], [0.6, 38.5], [0.5, 38.5],
  [0.5, 38.5], [0.4, 38.6], [0.3, 38.6], [0.1, 38.6], [0.3, 38.6], [18, 38.6], [18, 38.6], [17.9, 38.7], [17.9, 38.7],
  [17.8, 38.7], [17.8, 38.7], [17.7, 38.7], [17.7, 38.8], [17.6, 38.8], [17.5, 38.5], [17.5, 38.5], [17.4, 38.8], [17.7, 39.6],
  [17.6, 39.6], [17.5, 39.7], [16.7, 39.8], [16.7, 37.6], [16.8, 37.6], [16.9, 37.7], [32, 37.7], [31.9, 37.7], [31.9, 37.7],
  [31.9, 37.8], [31.9, 37.8], [31.8, 37.8], [31.8, 37.8], [31.6, 38.1], [31.3, 38.3], [31.3, 38.3], [31.3, 38.3], [31.3, 38.3],
]

const round = (value: number): number => Math.round(value * 10) / 10
const sheetX = (mm: number): number => round(LEFT + mm * SCALE)
const sheetY = (mm: number): number => round(PLATE - mm * SCALE)

/** An SVG path written in millimetres, height upwards: `M x z`, `L x z`, `C x z x z x z`, `Z`. */
function drawn(path: string): string {
  return path.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x: string, z: string) => `${sheetX(Number(x))} ${sheetY(Number(z))}`)
}

const SILHOUETTE = drawn(
  'M17 0C12.6 3.7 8.6 7 5.8 10.3C2.4 14.6 0.6 19.6 0.4 25.6L0 26.2L0.5 27.4L18.6 21.9L17.4 36.4L16.7 37L17 40.4L32 38.8L31.8 44.6L31.3 45.4L31.3 47.6L31.7 48L37.9 48L38.3 47.6L38.3 45.4L37.8 44.6L37.6 38.3L39.8 38.1L39.6 35.6L38.8 35L38.6 21.4L38.1 21.3L38 15.5L48.8 15.5L48.6 11.1C51 10.8 53.4 10.7 55.7 10.7L56.4 13L59.8 12.1L59.4 10.8L60 10.8L60 9.2L59.5 8.9L56.1 0Z',
)
/** What shows through the two cabin doors, above the gunwale. */
const DOORWAY = drawn('M25.3 15.3L24.3 27.7C24.3 30.4 26.1 32.1 28.7 32.1C31.3 32.1 33.1 30.4 33.1 27.7L32.8 12.8C30.2 13.3 27.9 13.9 26 14.6Z')

const DETAILS = drawn(
  'M0.4 25.6L20.4 19.8L25.2 13.4C34 10.2 46 8.9 60 9.2M18.6 21.9L20.9 21.2L26 14.6C32 12.4 40 11.2 48.6 11.1M4 19.6L20.4 14.8L25 8.5L59.3 8.5' +
    'M17.6 36.6L38.8 34.8M22.8 27.6C22.8 31.2 25.2 33.5 28.7 33.5C32.2 33.5 34.8 31.2 34.8 27.6L34.2 12.4M22.8 27.6L23.7 16.8M36.5 36.6L36 11.6M19.7 36.4L21 21M50.8 2.6L57 2.6M50.8 2.6L50.8 0.5',
)
const HAWSEPIPE = `<ellipse cx="${sheetX(5)}" cy="${sheetY(20.7)}" rx="11.5" ry="16"/><ellipse cx="${sheetX(5.2)}" cy="${sheetY(20.7)}" rx="8" ry="12"/>`
/** Bores and pockets out of sight from this side. */
const HIDDEN = drawn('M33.3 48L33.3 37L36.3 37L36.3 48M39.8 15.5L39.8 6.5L46.8 6.5L46.8 15.5')

/** Deterministic stand-in for a random number, so every build is the same. */
function hash(seed: number): number {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}

/** The tip of the nozzle at the start and at the end of a layer: one goes left to right, the next one back. */
function sweep(layer: number): { from: number; to: number; y: number } {
  const [first, last] = EXTENTS[layer] ?? [0, 0]
  const isForward = layer % 2 === 0
  return { from: sheetX(isForward ? first : last), to: sheetX(isForward ? last : first), y: round(PLATE - (layer + 1) * LAYER) }
}

/**
 * The print, written out in keyframes. `head` carries the toolhead along each layer; `bead` stretches a unit strip behind it;
 * `gantry` lifts the rail one layer at a time; `rise` lifts a window over the finished art while `sink` holds the art still under it.
 */
function loopKeyframes(): string {
  const parkX = LEFT - 6
  const parkY = PLATE - HEIGHT - 26
  const percent = (value: number): string => `${Math.round(value * 100) / 100}%`
  let head = ''
  let bead = ''
  let gantry = ''
  for (let layer = 0; layer < LAYERS; layer += 1) {
    const { from, to, y } = sweep(layer)
    const begins = percent(layer * LAYER_SHARE + (layer === 0 ? 0 : 0.12))
    const ends = percent((layer + 1) * LAYER_SHARE - 0.02)
    head += `${begins}{transform:translate(${from}px,${y}px)}${ends}{transform:translate(${to}px,${y}px)}`
    bead += `${percent(layer * LAYER_SHARE)},${begins}{transform:translate(${from}px,${y}px) scaleX(0)}${ends}{transform:translate(${from}px,${y}px) scaleX(${round(to - from)})}`
    gantry += `${begins},${ends}{transform:translateY(${y}px)}`
  }
  const { from, y } = sweep(0)
  head += `91%,97.5%{transform:translate(${parkX}px,${parkY}px)}100%{transform:translate(${from}px,${y}px)}`
  bead += `90%,100%{transform:translate(${from}px,${y}px) scaleX(0)}`
  gantry += `91%,97.5%{transform:translateY(${parkY}px)}100%{transform:translateY(${y}px)}`
  const steps = `animation-timing-function:steps(${LAYERS},end)`
  return (
    `@keyframes head{${head}}@keyframes bead{${bead}}@keyframes gantry{${gantry}}` +
    `@keyframes rise{0%{transform:translateY(${HEIGHT}px);${steps}}${PRINT_SHARE}%,100%{transform:translateY(0)}}` +
    `@keyframes sink{0%{transform:translateY(${-HEIGHT}px);${steps}}${PRINT_SHARE}%,100%{transform:translateY(0)}}` +
    `@keyframes fade{0%,97.5%{opacity:1}99.8%,100%{opacity:0}}`
  )
}

/** One layer of a real print, over and back: the bead follows the nozzle out, stays while it returns, and fades. */
function passKeyframes(layer: number): string {
  const { from, to, y } = sweep(layer)
  const near = `translate(${from}px,${y}px)`
  return (
    `@keyframes head{0%,100%{transform:${near}}48%,52%{transform:translate(${to}px,${y}px)}}` +
    `@keyframes bead{0%{transform:${near} scaleX(0);opacity:.95}48%,86%{transform:${near} scaleX(${round(to - from)});opacity:.95}99%,100%{transform:${near} scaleX(${round(to - from)});opacity:0}}`
  )
}

/** Specks of paper tooth for one 160-unit tile: they also keep the washes from banding under the app's blur. */
function toothSpecks(): string {
  let specks = ''
  for (let index = 0; index < 46; index += 1) {
    const light = hash(index + 131) > 0.45
    specks += `<rect x="${round(hash(index + 3) * 160)}" y="${round(hash(index + 71) * 160)}" width="${light ? 1.2 : 1.6}" height="1.2" fill="${light ? PALE : '#0b2347'}" opacity="${light ? 0.07 : 0.1}"/>`
  }
  return specks
}

/** The coating: one even Prussian blue where the text sits, deeper wash in the four corners, and the grid. */
function paper(): string {
  const wash = [[-40, -40, 720, 520], [1660, -60, 640, 460], [1700, 1080, 600, 480], [-80, 1080, 560, 420]]
    .map(([x, y, width, height]) => `<ellipse cx="${x}" cy="${y}" rx="${width}" ry="${height}" fill="url(#washDeep)"/>`)
    .join('')
  const sheet = (fill: string, mask = ''): string => `<rect width="1600" height="1000" fill="${fill}"${mask}/>`
  const outside = ' mask="url(#notInColumn)"'
  return `${sheet(SHEET)}${wash}${sheet('url(#tooth)')}${sheet('url(#minorGrid)', outside)}${sheet('url(#oddMajorGrid)', outside)}${sheet('url(#evenMajorGrid)', ' mask="url(#fainterInColumn)"')}`
}

/** A slim arrowhead whose tip is at a point, turned by whole quarter turns clockwise from pointing right. */
function arrow(x: number, y: number, quarterTurns: number): string {
  return `<path d="M0 0l-9 -2.4v4.8z" transform="translate(${x} ${y}) rotate(${quarterTurns * 90})" fill="${CHALK}"/>`
}

/** The build plate, the height scale, and the dimensions a Benchy is measured by: 60.00 long, 48.00 high, a 40 degree bow, a 7.00 chimney. */
function dimensions(): string {
  const right = sheetX(60)
  const top = sheetY(48)
  const scaleX = 1524
  let ticks = `M${scaleX} ${top}V${PLATE}`
  let numbers = ''
  for (let mm = 0; mm <= 48; mm += 1) {
    ticks += `M${scaleX} ${sheetY(mm)}h${mm % 10 === 0 ? 11 : mm % 5 === 0 ? 8 : 4}`
    if (mm % 10 === 0) numbers += `<text x="${scaleX + 14}" y="${sheetY(mm) + 3.5}">${mm}</text>`
  }
  let hatch = ''
  for (let x = 1106; x < 1512; x += 9) hatch += `M${x} 880l6 -8`
  const lengthY = PLATE + 34
  const chimneyY = top - 15
  const chimneyLeft = sheetX(31.3)
  const chimneyRight = sheetX(38.3)
  const cornerX = sheetX(17)
  const angle = (140 * Math.PI) / 180
  const reach = 10 * SCALE
  const arc = `M${cornerX - reach} ${PLATE}A${reach} ${reach} 0 0 1 ${round(cornerX + reach * Math.cos(angle))} ${round(PLATE - reach * Math.sin(-angle + Math.PI))}`
  const extensions =
    `M${LEFT} ${sheetY(25)}V${lengthY + 6}M${right} ${sheetY(8.5)}V${lengthY + 6}M${chimneyRight + 4} ${top}H${scaleX - 4}` +
    `M${chimneyLeft} ${top - 3}V${chimneyY - 5}M${chimneyRight} ${top - 3}V${chimneyY - 5}M${cornerX} ${PLATE}L${round(cornerX + 104 * Math.cos(angle))} ${round(PLATE - 104 * Math.sin(angle))}`
  const measures = `M${LEFT} ${lengthY}H${right}M${chimneyLeft - 20} ${chimneyY}H${chimneyRight + 14}${arc}`
  return (
    `<path class="line" opacity=".6" stroke-width="1.6" d="M1104 ${PLATE + 1}H1512"/><path class="line" opacity=".28" d="${hatch}"/>` +
    `<path class="line" opacity=".2" stroke-width=".8" d="${extensions}"/><path class="line" opacity=".38" d="${measures}${ticks}"/>` +
    `<g opacity=".6">${arrow(LEFT, lengthY, 2)}${arrow(right, lengthY, 0)}${arrow(chimneyLeft, chimneyY, 0)}${arrow(chimneyRight, chimneyY, 2)}</g>` +
    `<g font-size="12" fill="${CHALK}" opacity=".62"><text x="${(LEFT + right) / 2}" y="${lengthY - 5}" text-anchor="middle">60.00</text>` +
    `<text x="${chimneyRight + 18}" y="${chimneyY + 4}">⌀7.00</text><text x="${sheetX(2)}" y="${PLATE - 10}">40°</text>` +
    `<text x="${scaleX + 10}" y="${top - 8}" text-anchor="end">48.00</text></g><g font-size="9" fill="${CHALK}" opacity=".45">${numbers}</g>`
  )
}

/** The boat still to come: a dashed ghost of the whole outline. */
function ghost(): string {
  return `<path class="line" opacity=".34" stroke-dasharray="5 4" d="${SILHOUETTE}${DOORWAY}"/><path class="line" opacity=".13" d="${DETAILS}"/>`
}

/** The boat so far: the full drawing with its layer lines, seen through a window that rises a layer at a time. */
function printed(layer: number): string {
  const rest = HEIGHT - layer * LAYER
  const art =
    `<path d="${SILHOUETTE}${DOORWAY}" fill="${PALE}" fill-opacity=".17" fill-rule="evenodd"/><path d="${SILHOUETTE}${DOORWAY}" fill="url(#layerLines)" fill-rule="evenodd"/>` +
    `<path class="line" opacity=".3" stroke-dasharray="3 3" d="${HIDDEN}"/><g class="line" opacity=".62">${HAWSEPIPE}<path d="${DETAILS}"/></g>` +
    `<path class="line" stroke-width="1.7" opacity=".92" d="${SILHOUETTE}${DOORWAY}"/>`
  return `<g class="fade"><g class="rise" style="transform:translateY(${rest}px)" clip-path="url(#window)"><g class="sink" style="transform:translateY(${-rest}px)">${art}</g></g></g>`
}

/** The layer being laid, in the filament's colour, and only where the boat has plastic. A real print's whole layer shows faintly under it. */
function bead(layer: number, ink: string, isLive: boolean): string {
  const { from, to, y } = sweep(layer)
  const under = isLive ? `<rect x="${Math.min(from, to)}" y="${y}" width="${round(Math.abs(to - from))}" height="${LAYER}" fill="${ink}" opacity=".4"/>` : ''
  return `<g clip-path="url(#hull)">${under}<rect class="bead" style="transform:translate(${from}px,${y}px) scaleX(${round((to - from) * REST_SHARE)})" width="1" height="${LAYER}" fill="${ink}" opacity=".95"/></g>`
}

/** The rail with its gold index on the height scale, and the toolhead whose nozzle tip is the origin. */
function machine(layer: number, ink: string): string {
  const { from, to, y } = sweep(layer)
  const rail =
    `<path class="line" opacity=".42" d="M1100 -39H1514M1100 -31H1514M1100 -43v16M1514 -43v16"/>` +
    `<path d="M1522 0l-9 -4v8z" fill="${GOLD}" opacity=".9"/>`
  const head =
    `<path d="M0 0l-3 -4h-5v-5h-9v-46q0 -4 4 -4h26q4 0 4 4v46h-9v5h-5z" fill="#1a4279" fill-opacity=".93" stroke="${CHALK}" stroke-opacity=".85" stroke-width="1.3" stroke-linejoin="round"/>` +
    `<g class="line" opacity=".55"><path d="M-8 -9h16M-17 -17h34"/><circle cy="-36" r="12"/><circle cy="-36" r="3.5"/><path d="M0 -39.5q7 -2 7 -7M3 -34.3q5 5 9 1.5M-3 -34.3q-1 7 -7 7.3M-3.3 -37q-6 -3 -8 1"/></g>` +
    `<path d="M0 -59C0 -84 -10 -100 -34 -108" fill="none" stroke="url(#tubeFade)" stroke-width="2"/><circle cy="-1" r="2.6" fill="${ink}"/>`
  return `<g class="gantry" style="transform:translateY(${y}px)">${rail}</g><g class="head" style="transform:translate(${round(from + (to - from) * REST_SHARE)}px,${y}px)">${head}</g>`
}

/** Stops of a left-to-right ramp that is full at the sheet's margins and `inside` strong behind the reading column. */
function columnRamp(inside: number): string {
  return `<stop offset="0" stop-color="#fff"/><stop offset=".1" stop-color="#fff"/><stop offset=".32" stop-color="#fff" stop-opacity="${inside}"/><stop offset=".7" stop-color="#fff" stop-opacity="${inside}"/><stop offset=".92" stop-color="#fff"/><stop offset="1" stop-color="#fff"/>`
}

/** The rules that move the parts: the whole print in a loop, one layer of a real one, or none while it is paused. */
function motion(drawing: Drawing | null): string {
  if (drawing?.paused) return ''
  if (drawing) return `.head,.bead{animation:${PASS_SECONDS}s linear infinite}.head{animation-name:head}.bead{animation-name:bead}${passKeyframes(drawing.row)}`
  const names = ['head', 'bead', 'gantry', 'rise', 'sink', 'fade']
  return `${names.map(name => `.${name}`).join()}{animation:${LOOP_SECONDS}s linear -${FIRST_FRAME_SECONDS}s infinite}${names.map(name => `.${name}{animation-name:${name}}`).join('')}${loopKeyframes()}`
}

function build(drawing: Drawing | null): string {
  const layer = drawing?.row ?? REST_LAYER
  const ink = drawing?.ink ?? GOLD
  const style = `.line{fill:none;stroke:${CHALK}}${motion(drawing)}@media (prefers-reduced-motion: reduce){*{animation:none!important}}`
  const defs = `
<radialGradient id="washDeep"><stop offset="0" stop-color="#0e2c58" stop-opacity=".78"/><stop offset=".4" stop-color="#0e2c58" stop-opacity=".46"/><stop offset=".72" stop-color="#0e2c58" stop-opacity=".15"/><stop offset="1" stop-color="#0e2c58" stop-opacity="0"/></radialGradient>
<linearGradient id="tubeFade" gradientUnits="userSpaceOnUse" x1="0" y1="-59" x2="-34" y2="-108"><stop offset="0" stop-color="${ink}" stop-opacity=".8"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient>
<pattern id="tooth" width="160" height="160" patternUnits="userSpaceOnUse">${toothSpecks()}</pattern>
<pattern id="layerLines" y="${PLATE}" width="40" height="${LAYER}" patternUnits="userSpaceOnUse"><path d="M0 .5h40" stroke="${CHALK}" stroke-opacity=".34"/></pattern>
<pattern id="minorGrid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M20.5 0v100M40.5 0v100M60.5 0v100M80.5 0v100M0 20.5h100M0 40.5h100M0 60.5h100M0 80.5h100" stroke="${CHALK}" stroke-opacity=".07" fill="none"/></pattern>
<pattern id="oddMajorGrid" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M100.5 0v200M0 100.5h200" stroke="${CHALK}" stroke-opacity=".14" fill="none"/></pattern>
<pattern id="evenMajorGrid" width="200" height="200" patternUnits="userSpaceOnUse"><path d="M.5 0v200M0 .5h200" stroke="${CHALK}" stroke-opacity=".14" fill="none"/></pattern>
<linearGradient id="notInColumnRamp">${columnRamp(0)}</linearGradient>
<linearGradient id="fainterInColumnRamp">${columnRamp(0.35)}</linearGradient>
<mask id="notInColumn" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><rect width="1600" height="1000" fill="url(#notInColumnRamp)"/></mask>
<mask id="fainterInColumn" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000"><rect width="1600" height="1000" fill="url(#fainterInColumnRamp)"/></mask>
<clipPath id="window"><rect x="${LEFT - 4}" y="${PLATE - HEIGHT}" width="${60 * SCALE + 8}" height="${HEIGHT + 1}"/></clipPath>
<clipPath id="hull"><path d="${SILHOUETTE}${DOORWAY}" clip-rule="evenodd"/></clipPath>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" font-family="monospace"><style>${style}</style><defs>${defs}</defs>${paper()}${dimensions()}${ghost()}${printed(layer)}${bead(layer, ink, drawing !== null)}${machine(layer, ink)}</svg>`
}

/** WCAG's relative luminance of `#RRGGBB`; undefined for anything else. */
function relativeLuminance(hex: string): number | undefined {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return undefined
  const [r, g, b] = [1, 3, 5].map(at => {
    const c = parseInt(hex.slice(at, at + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** The feeding spool's colour where it is enough lighter than the sheet to be seen on it, else null: the bead stays gold. */
function inkOf(view: PrinterView): string | null {
  const color = (view.ams ?? []).flatMap(unit => unit.slots).find(slot => slot.active && !slot.empty)?.color ?? ''
  const own = relativeLuminance(color)
  const sheet = relativeLuminance(SHEET) ?? 0
  return own !== undefined && (own + 0.05) / (sheet + 0.05) >= 2 ? color : null
}

/** What the drawing takes from the printer, and no more, so it is redrawn when a layer of it is done and not at every report. */
export function drawingOf(view: PrinterView | null): Drawing | null {
  if (view?.kind !== 'active') return null
  const share = Math.max(0, Math.min(100, view.percent ?? 0)) / 100
  return { row: Math.min(LAYERS - 1, Math.floor(share * LAYERS)), paused: view.paused ?? false, ink: inkOf(view) }
}

let last: { key: string; svg: string } | undefined

/** The sheet for a print, or the looping one for none. The last one built is kept. */
export function blueprintSvg(drawing: Drawing | null): string {
  const key = JSON.stringify(drawing)
  if (last?.key !== key) last = { key, svg: build(drawing) }
  return last.svg
}
