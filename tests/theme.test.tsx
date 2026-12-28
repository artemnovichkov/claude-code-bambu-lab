import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import { blueprintSvg, drawingOf } from '../hooks/blueprint'
import { palette } from '../hooks/theme'
import type { PrinterView } from '../types'

const slot = (color: string, active = true) => ({ type: 'PLA', color, remain: 90, active, empty: false, name: 'A1' })
const printing = (percent: number, color = '#F95D73', paused = false): PrinterView => ({
  kind: 'active',
  percent,
  paused,
  ams: [{ label: 'AMS', slots: [slot('#FFFFFF', false), slot(color)] }],
})
const SKY = { plugin: 'bambu', component: 'Backdrop', requestId: 'sky', props: { plugin: 'bambu', scene: 'blueprint', glass: false } } as const
const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

/** Stands in for the engine and a bridge that prints `views`, then stays quiet. */
function engine(on: Parameters<TestBody>[1], store: Record<string, unknown>, views: PrinterView[] = []) {
  const seen = { sets: 0, clears: 0, drawings: 0 }
  const lines = views.map(view => ({ stream: 'stdout' as const, text: JSON.stringify({ view }) + '\n' }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__bambu__${e.name}` } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.log', () => ({ value: undefined }))
  on('clock.now', () => ({ value: 1 }))
  on('process.open', () => ({ value: {} }))
  on('process.read', async () => ({ value: lines.shift() ?? (await new Promise<never>(() => {})) }))
  on('state.set', (_, e, next) => {
    if ((e as { key?: unknown }).key === 'drawing') seen.drawings++
    return next(e)
  })
  on('store.get', (_, e) => ({ value: store[e.key] }))
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined }
  })
  on('theme.set', () => {
    seen.sets++
    return { value: { isDrawn: true, requestId: 'sky' } } as never
  })
  on('theme.clear', () => {
    seen.clears++
    return { value: { isDrawn: false, reason: 'cleared' } }
  })
  return seen
}

test('the drawing follows the print', () => {
  expect(drawingOf(null)).toBe(null)
  expect(drawingOf({ kind: 'idle' })).toBe(null)
  expect(drawingOf(printing(0))?.row).toBe(0)
  expect(drawingOf(printing(50))?.row).toBe(36)
  expect(drawingOf(printing(100))?.row).toBe(71)
  expect(drawingOf(printing(50, '#FFFFFF', true))?.paused).toBe(true)
})

test('a filament that would vanish on the sheet leaves the bead gold', () => {
  expect(drawingOf(printing(50, '#F95D73'))?.ink).toBe('#F95D73')
  for (const color of ['#161616', '#2F6FDB', '', 'red"/><script>']) expect(drawingOf(printing(50, color))?.ink).toBe(null)
})

test('every sheet is whole and well under the length the app draws', () => {
  const sheets = [null, ...Array.from({ length: 72 }, (_, row) => ({ row, paused: row % 2 === 0, ink: null }))].map(blueprintSvg)
  for (const sheet of sheets) {
    expect(sheet.length < 55_000).toBe(true)
    expect(/NaN|undefined|null/.test(sheet)).toBe(false)
  }
})

test('a paused print stands still', () => {
  expect(blueprintSvg({ row: 30, paused: true, ink: null }).includes('@keyframes')).toBe(false)
  expect(blueprintSvg({ row: 30, paused: false, ink: null }).includes('@keyframes')).toBe(true)
})

test('desktop paints the palette', () => {
  expect(palette().problems.filter(line => line.startsWith("Desktop won't paint"))).toEqual([])
})

test('the theme is off until asked for, then kept', async ($, on) => {
  const store: Record<string, unknown> = {}
  const seen = engine(on, store)
  await $.session.start(START)
  expect(seen.sets).toBe(0)
  await $.command.run({ command: 'bambu', args: 'theme off' } as never)
  expect(seen.clears).toBe(0)
  await $.command.run({ command: 'bambu', args: 'theme on' } as never)
  expect(seen.sets).toBe(1)
  expect(store.theme).toBe('on')
  await $.session.start(START)
  expect(seen.sets).toBe(2)
  await $.command.run({ command: 'bambu', args: 'theme off' } as never)
  expect(seen.clears).toBe(1)
  await $.session.start(START)
  expect(seen.sets).toBe(2)
})

test('the backdrop shows the running print, redrawn only when a layer of it is done', async ($, on) => {
  const seen = engine(on, { theme: 'on' }, [printing(50), printing(50), printing(51), printing(52)])
  await $.session.start(START)
  const ui = await $.ui.mount({ ...SKY, surface: 'desktop' })
  const svg = await ui.find({ type: 'Svg' })
  expect(svg?.props.source).toBe(blueprintSvg({ row: 37, paused: false, ink: '#F95D73' }))
  expect(seen.drawings).toBe(2)
  await ui.unmount()
})
