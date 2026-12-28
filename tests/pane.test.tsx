import { expect, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

type On = Parameters<TestBody>[1]

/** Stands in for the held bridge: it prints `lines`, then stays quiet; what the mod writes lands in `sent`. */
function bridge(on: On, lines: unknown[], sent: string[] = [], opened: (env: Record<string, string> | undefined) => void = () => {}) {
  const pieces = lines.map(line => ({ stream: 'stdout' as const, text: JSON.stringify(line) + '\n' }))
  on('process.open', (_, e) => {
    opened(e.env)
    return { value: {} }
  })
  on('process.read', async () => ({ value: pieces.shift() ?? (await new Promise<never>(() => {})) }))
  on('process.send', (_, e) => {
    if ('text' in e) sent.push(e.text)
    return { value: undefined }
  })
  on('clock.now', () => ({ value: 1 }))
  on('tool.register', (_, e) => ({ value: { tool: `mcp__bambu__${e.name}` } }))
}

const PANE = {
  plugin: 'bambu',
  component: 'Pane',
  requestId: 'bambu',
  props: {
    title: 'Bambu',
    isFocused: false,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const PRINTING = {
  kind: 'active',
  device: 'Workshop P2S',
  connected: true,
  error: '',
  light: true,
  thumb: '/tmp/plate.png',
  stage: { label: 'Printing', tone: 'ok' },
  hms: [],
  notices: ['Recalibrate the motor noise cancellation.'],
  name: '3DBenchy',
  settings: '0.2mm layer, 2 walls, 15% infill',
  objects: [
    { id: 81, name: 'Hull', box: [40, 40, 100, 100], skipped: false },
    { id: 82, name: 'Hull', box: [140, 40, 200, 100], skipped: false },
    { id: 83, name: 'Hull', box: [90, 140, 150, 200], skipped: true },
  ],
  bed: [0, 0, 256, 256],
  percent: 19,
  layer: 223,
  layers: 386,
  speed: '',
  paused: false,
  left: '2h 37m left',
  done: 'done 17:23',
  temps: [{ label: 'Nozzle', current: 216, target: 220, heating: false }],
  ams: [{ label: 'AMS', slots: [{ type: 'PLA', color: '#FFFFFF', remain: 90, active: true, empty: false, name: 'A1' }] }],
}

const IDLE = {
  kind: 'idle',
  device: 'Workshop P2S',
  connected: true,
  light: true,
  thumb: '',
  stage: { label: 'Finished', tone: 'ok' },
  hms: [],
  last: { name: '0.2mm layer, 2 walls, 15% infill', verb: 'Finished', tone: 'ok', when: '3h ago' },
  temps: [],
  ams: [
    {
      label: 'AMS',
      humidity: 25,
      slots: [
        { type: 'PLA', color: '#161616', remain: 90, active: false, empty: false, name: 'A1' },
        { type: 'PETG', color: '#F5E6A8', remain: -1, active: false, empty: false, name: 'A2' },
        { type: 'PLA', color: '#F95D73', remain: 100, active: true, empty: false, name: 'A3' },
        { type: 'PLA', color: '#FFFFFF', remain: 52, active: false, empty: false, name: 'A4' },
      ],
    },
  ],
}

for (const [name, view] of [['printing', PRINTING], ['idle', IDLE]] as const) {
  test(`the pane draws a ${name} printer on every surface`, async ($, on) => {
    on('command.register', () => ({ value: { command: 'bambu' } }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('fs.read', () => ({ value: { base64: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' } }))
    on('ui.log', () => ({ value: undefined }))
    on('ui.toast', () => ({ value: undefined }))
    bridge(on, [{ view }])

    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

    for (const surface of ['terminal', 'desktop'] as const) {
      const ui = await $.ui.mount({ ...PANE, surface })
      if (name === 'printing') {
        expect(await ui.find({ type: 'Text', text: /3DBenchy/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /19%/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /0\.2mm layer, 2 walls, 15% infill/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /Layer 223\/386/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /2h 37m left/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /^! Recalibrate the motor noise/ })).toBeDefined()
        expect(await ui.find({ key: 'stop' })).toBeDefined()
        // Temperatures: icons where Svg draws, names on the terminal.
        expect((await ui.findAll({ type: 'Svg' })).some(svg => svg.props.alt === 'Nozzle')).toBe(surface === 'desktop')
        expect(Boolean(await ui.find({ type: 'Text', text: /^Nozzle 216\/220°C$/ }))).toBe(surface === 'terminal')
        expect(await ui.find({ type: surface === 'terminal' ? 'Image' : 'Svg' })).toBeDefined()
      } else {
        expect(await ui.find({ type: 'Text', text: /Last print/ })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /3h ago/ })).toBeDefined()
        expect(await ui.find({ key: 'light' })).toBeDefined()
        expect(await ui.find({ type: 'Text', text: /^AMS-A$/ })).toBeDefined()
        if (surface === 'terminal') {
          // Four slots fit 80 columns whole, less the card's frame: one row, with percentages.
          expect(await ui.find({ type: 'Text', text: /^■ PLA 90%.*PLA 52%$/ })).toBeDefined()
          expect(await ui.find({ type: 'Text', text: /^Humidity 25%$/ })).toBeDefined()
        } else {
          // Spools drawn, named for a reader that can't see them.
          const spools = (await ui.findAll({ type: 'Svg' })).map(svg => String(svg.props.alt)).filter(alt => /^A\d /.test(alt))
          expect(spools).toEqual(['A1 PLA 90%', 'A2 PETG', 'A3 PLA 100%', 'A4 PLA 52%'])
          expect(await ui.find({ type: 'Text', text: /^25%$/ })).toBeDefined()
        }
      }
      await ui.unmount()
    }
  })
}

test('a narrow terminal pane drops the AMS percentages, then the types', async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: IDLE }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const [columns, text] of [[36, /^■ PLA  ■ PETG  ■ PLA  ■ PLA$/], [20, /^■ ■ ■◂ ■$/]] as const) {
    const ui = await $.ui.mount({ ...PANE, surface: 'terminal', props: { ...PANE.props, bodyColumns: columns } })
    expect(await ui.find({ type: 'Text', text })).toBeDefined()
    await ui.unmount()
  }
})

test('signed out, the pane offers sign-in and hands it to the bridge', { options: { region: 'china', printer: 'Workshop P2S' } }, async ($, on) => {
  const sent: string[] = []
  let env: Record<string, string> | undefined
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: { kind: 'signed-out', message: 'Sign in to Bambu Lab' } }], sent, e => {
    env = e
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'sign-in' })
    await ui.unmount()
  }
  expect(env).toEqual({ BAMBU_REGION: 'china', BAMBU_PRINTER: 'Workshop P2S' })
  expect(sent).toEqual(['{"cmd":"sign-in"}\n', '{"cmd":"sign-in"}\n'])
})

test('skipping objects takes a pick and a second press, then hands the ids to the bridge', async ($, on) => {
  const sent: string[] = []
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  on('ui.toast', () => ({ value: undefined }))
  on('fs.read', () => ({ value: { base64: '' } }))
  bridge(on, [{ view: PRINTING }], sent)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })
    await ui.press({ key: 'skip' })
    // The plate drawing where a surface draws Svg; the terminal has the list alone.
    const plate = (await ui.findAll({ type: 'Svg' })).filter(svg => /plate/.test(String(svg.props.alt)))
    expect(plate).toHaveLength(surface === 'desktop' ? 1 : 0)
    // The skipped object is listed, not offered.
    expect(await ui.find({ key: 'object-83' })).toBeUndefined()
    await ui.press({ key: 'object-81' })
    await ui.press({ key: 'skip-picked' })
    expect(await ui.find({ key: 'skip-confirm' })).toBeDefined()
    await ui.press({ key: 'skip-confirm' })
    expect(await ui.find({ key: 'skip-confirm' })).toBeUndefined()
    await ui.unmount()
  }
  expect(sent).toEqual(['{"objects":[81],"cmd":"skip"}\n', '{"objects":[81],"cmd":"skip"}\n'])
})

test('picking every object left offers no skip', async ($, on) => {
  const sent: string[] = []
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  on('fs.read', () => ({ value: { base64: '' } }))
  bridge(on, [{ view: PRINTING }], sent)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'skip' })
  await ui.press({ key: 'object-81' })
  await ui.press({ key: 'object-82' })
  expect(await ui.find({ type: 'Text', text: /every object left/ })).toBeDefined()
  await ui.press({ key: 'skip-picked' })
  expect(await ui.find({ key: 'skip-confirm' })).toBeUndefined()
  await ui.unmount()
  expect(sent).toEqual([])
})

test('the model reads the printer through the status tool', async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  const view = {
    ...PRINTING,
    model: 'P2S',
    nozzle: '0.4 mm hardened steel',
    ams: [{ label: 'AMS', slots: [{ ...PRINTING.ams[0]?.slots[0], brand: 'PLA Basic', grams: 900 }, { type: '', color: '', remain: -1, active: false, empty: true, name: 'A2' }] }],
  }
  bridge(on, [{ view }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  // The pane drawn means the bridge's view has arrived.
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: /3DBenchy/ })).toBeDefined()
  await ui.unmount()
  const answer = await $.tool.call({ tool: 'mcp__bambu__status' })
  expect(typeof answer.result).toBe('string')
  expect(JSON.parse(String(answer.result))).toEqual({
    state: 'active',
    printer: 'Workshop P2S',
    model: 'P2S',
    nozzle: '0.4 mm hardened steel',
    connected: true,
    stage: 'Printing',
    print: {
      name: '3DBenchy',
      settings: '0.2mm layer, 2 walls, 15% infill',
      percent: 19,
      layer: 223,
      layers: 386,
      paused: false,
      left: '2h 37m left',
      done: 'done 17:23',
      objects: [
        { name: 'Hull', skipped: false },
        { name: 'Hull', skipped: false },
        { name: 'Hull', skipped: true },
      ],
    },
    temperatures: [{ part: 'Nozzle', celsius: 216, target: 220 }],
    ams: [
      {
        unit: 'AMS',
        slots: [
          { slot: 'A1', filament: 'PLA Basic', type: 'PLA', color: '#FFFFFF', remainPercent: 90, remainGrams: 900, feeding: true },
          { slot: 'A2', empty: true },
        ],
      },
    ],
    errors: [],
    notices: ['Recalibrate the motor noise cancellation.'],
    light: 'on',
  })
  // Nothing the pane alone draws, and no path on the person's disk.
  expect(String(answer.result)).not.toMatch(/plate\.png|box/)
})

for (const setting of ['on', 'off'] as const) {
  test(`a finished print is told by ${setting === 'on' ? 'a notification' : 'a toast alone'}`, { options: { notify: setting } }, async ($, on) => {
    const told: string[] = []
    on('command.register', () => ({ value: { command: 'bambu' } }))
    on('ui.open', () => ({ value: { isPlaced: true } }))
    on('session.start', (_, e) => ({ cwd: e.cwd }))
    on('ui.log', () => ({ value: undefined }))
    on('ui.notify', (_, e) => {
      told.push(`notify ${e.title} | ${e.text} | ${e.key}`)
      return { value: { isSent: true as const, channel: 'client' as const } }
    })
    on('ui.toast', (_, e) => {
      told.push(`toast ${e.text}`)
      return { value: undefined }
    })
    bridge(on, [{ notify: { title: 'Print finished', text: '3DBenchy finished on Workshop', key: 'print' } }, { view: IDLE }])
    await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
    const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
    await ui.unmount()

    expect(told).toEqual([
      setting === 'on' ? 'notify Print finished | 3DBenchy finished on Workshop | bambu-print' : 'toast Print finished: 3DBenchy finished on Workshop',
    ])
  })
}

const BESIDE = {
  plugin: 'bambu',
  component: 'BesidePrompt',
  props: { maxColumns: 30, floatRows: 0, floatColumns: 0, isWorking: false, view: {} },
} as const

test('a running print shows beside the prompt, shorter where there is less room', async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: PRINTING }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  for (const surface of ['terminal', 'desktop'] as const) {
    for (const [maxColumns, text] of [[30, /^Print 19% · 2h 37m$/], [12, /^Print 19%$/], [3, /^19%$/]] as const) {
      const ui = await $.ui.mount({ ...BESIDE, surface, props: { ...BESIDE.props, maxColumns } })
      expect(await ui.find({ type: 'Text', text })).toBeDefined()
      await ui.unmount()
    }
    const none = await $.ui.mount({ ...BESIDE, surface, props: { ...BESIDE.props, maxColumns: 2 } })
    expect(await none.find({ type: 'Text' })).toBeUndefined()
    await none.unmount()
  }
})

test('an idle printer, or the setting off, leaves the prompt alone', { options: { progress: 'off' } }, async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: PRINTING }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...BESIDE, surface: 'terminal' })
  expect(await ui.find({ type: 'Text' })).toBeUndefined()
  await ui.unmount()
})

const STATUS = {
  state: 'active',
  printer: 'Workshop P2S',
  nozzle: '0.4 mm hardened steel',
  stage: 'Printing',
  print: { name: '3DBenchy', percent: 19, paused: false, left: '2h 37m left' },
  temperatures: [{ part: 'Nozzle', celsius: 216, target: 220 }],
  ams: [
    {
      unit: 'AMS',
      slots: [
        { slot: 'A1', filament: 'PLA Basic', type: 'PLA', color: '#FFFFFF', remainPercent: 90, remainGrams: 900, feeding: true },
        { slot: 'A2', empty: true },
      ],
    },
  ],
  errors: ['AMS A Slot 2 filament has run out.'],
  notices: ['Threaded rods need lubrication now.'],
}

const CALL = {
  plugin: 'bambu',
  component: 'ToolUse',
  requestId: 'call-1',
  props: { tool_use_id: 'call-1', tool: 'mcp__bambu__status', input: {}, isRunning: false, isErrored: false, isInterrupted: false },
} as const

test("a status call's row carries what it answered, however the engine keeps the text", async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: IDLE }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const text = JSON.stringify(STATUS)
  for (const surface of ['terminal', 'desktop', 'mobile'] as const) {
    for (const output of [text, [{ type: 'text', text }], { content: [{ type: 'text', text }] }]) {
      const ui = await $.ui.mount({ ...CALL, surface, props: { ...CALL.props, output } })
      // The printer then, not now: the bridge says idle, the call said printing.
      expect(await ui.find({ type: 'Text', text: /^Printing$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^3DBenchy · 19% · 2h 37m left$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^A1 PLA 90%$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^A2 empty$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^Nozzle 216°$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^! AMS A Slot 2 filament has run out\.$/ })).toBeDefined()
      expect(await ui.find({ type: 'Text', text: /^Threaded rods need lubrication now\.$/ })).toBeDefined()
      await ui.unmount()
    }
  }
})

test('a running, failed or unfolded status call keeps the plain row', async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: IDLE }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const output = JSON.stringify(STATUS)
  for (const props of [{ isRunning: true }, { isErrored: true, output: 'No such tool' }, { isExpanded: true, output }, { output: 'not JSON' }]) {
    const ui = await $.ui.mount({ ...CALL, surface: 'desktop', props: { ...CALL.props, ...props } })
    expect(await ui.find({ type: 'Text', text: /3DBenchy|^Printing$/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('an idle printer names its last print once, without repeating how it ended', async ($, on) => {
  on('command.register', () => ({ value: { command: 'bambu' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('ui.log', () => ({ value: undefined }))
  bridge(on, [{ view: IDLE }])
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const last = { name: '3DBenchy', result: 'Finished', when: '8h ago' }
  for (const [stage, text] of [['Finished', /^3DBenchy · 8h ago$/], ['Idle', /^3DBenchy · finished 8h ago$/]] as const) {
    const output = JSON.stringify({ state: 'idle', stage, lastPrint: last })
    const ui = await $.ui.mount({ ...CALL, surface: 'desktop', props: { ...CALL.props, output } })
    expect(await ui.find({ type: 'Text', text })).toBeDefined()
    await ui.unmount()
  }
})
