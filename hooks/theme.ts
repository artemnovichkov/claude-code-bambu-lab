import type { EngineInterface, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

/** In the mod's store: `on` once the person turned the theme on, `off` once they turned it off again. */
export const THEME_KEY = 'theme'

const BACKDROP: ThemeSetArgs['backdrop'] = { scene: 'blueprint', glass: { blur: 14, tint: '#0c2444', opacity: 0.42 } }

/** Prussian-blue panels, chalk words and gold accents. Dark alone: the sheet has no light twin. */
export function palette() {
  return makeColors({
    label: 'Bambu blueprint',
    only: 'dark',
    roles: { accent: '#f2c14e', danger: '#e5695e', success: '#6fbf8b', warning: '#e8a04a', pro: '#9db8f2' },
    dark: {
      gray: {
        anchors: {
          'surface-0': '#0c2444',
          'surface-1': '#102a4e',
          'surface-2': '#143058',
          'surface-3': '#173560',
          'text-primary': '#eaf2fc',
          'text-secondary': '#c6d7ec',
          'text-muted': '#a3b9d4',
        },
      },
    },
  })
}

export async function applyTheme($: EngineInterface) {
  try {
    return await $.theme.set({ colors: palette().theme, backdrop: BACKDROP })
  } catch (error) {
    // The sheet matters more than the palette: a build that refuses the colors still gets the scene.
    $.ui.log(`bambu: theme colors refused: ${String(error)}`, { to: 'debug' })

    return await $.theme.set({ backdrop: BACKDROP, overrideColorScheme: 'dark' })
  }
}
