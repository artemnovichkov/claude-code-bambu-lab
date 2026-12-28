export type Tone = 'ok' | 'info' | 'warn' | 'bad' | 'dim'

export type Temperature = { label: string; current: number; target: number; heating: boolean }

/** `name` is the slot's as the printer labels it: A1…A4, HT, Ext. */
export type Slot = {
  type: string
  color: string
  remain: number
  active: boolean
  empty: boolean
  name: string
  /** The filament as its maker names it, such as "PLA Matte", where the spool's tag says. */
  brand?: string
  /** What `remain` comes to in grams, where the spool's tag gives its weight. */
  grams?: number
}

/** `humidity` in percent, where the AMS reports it. */
export type AmsUnit = { label: string; slots: Slot[]; humidity?: number }

/** An object on the plate: `id` is what `skip_objects` takes, `box` its corners on the bed in mm. */
export type PlateObject = { id: number; name: string; box: number[]; skipped: boolean }

/** What bridge/bridge.py prints as `{"view": ...}`. */
export type PrinterView = {
  kind: 'signed-out' | 'looking' | 'offline' | 'waiting' | 'active' | 'idle'
  message?: string
  device?: string
  /** The printer's model, as Bambu's cloud names it. */
  model?: string
  /** The nozzle fitted, such as "0.4 mm hardened steel". */
  nozzle?: string
  connected?: boolean
  error?: string
  light?: boolean | null
  thumb?: string
  stage?: { label: string; tone: Tone }
  hms?: string[]
  notices?: string[]
  name?: string
  settings?: string
  objects?: PlateObject[]
  bed?: number[]
  percent?: number
  layer?: number
  layers?: number
  speed?: string
  paused?: boolean
  left?: string
  done?: string
  temps?: Temperature[]
  ams?: AmsUnit[]
  last?: { name: string; verb: string; tone: Tone; when: string }
}

/** What the theme's drawing takes from the running print: how many of its 72 layers stand, and the filament's colour where it shows on the sheet. */
export type Drawing = { row: number; paused: boolean; ink: string | null }

declare module 'claude-code' {
  /** The mod's own tool, so a hook on it type-checks whatever MCP servers are connected. */
  interface McpToolInputs {
    mcp__bambu__status: {}
  }
  interface PluginState {
    bambu: {
      view: PrinterView | null
      confirm: string
      /** The object ids picked to skip while the picker is open; null when it's closed. */
      skip: number[] | null
      /** The running print as the theme draws it; null without one. */
      drawing: Drawing | null
    }
  }
}
