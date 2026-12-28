# CLAUDE.md

A Claude Code plugin ("mod") named `bambu`: a pane beside the chat showing a Bambu Lab printer's live status from Bambu Lab's cloud. Published at https://github.com/artemnovichkov/claude-code-bambu-lab, MIT. The repository is its own marketplace (`.claude-plugin/marketplace.json`, source `./`).

## Layout

- `hooks/register.tsx`: the hooks module. Opens the `bambu` pane, registers `/bambu [sign-in | sign-out | refresh | theme on | theme off]` and the model's read-only tool `mcp__bambu__status` (served at `tool.run` from the view), holds the bridge open for the session's life (`$.process.open`; restarts it up to 20 times in a row), raises the bridge's notifications (`$.ui.notify`, a toast where none is sent), draws the running print in a `BesidePrompt` cell, draws under a `status` call's `ToolUse` row what that call answered (parsed from the row's `output`, so an old row never shows today's printer; the plain row stays while running, on an error and when expanded), and draws the pane on every surface: `Image` on the terminal, `Svg` with an embedded PNG elsewhere.
- `hooks/theme.ts`: `/bambu theme on|off`'s palette and `$.theme.set`. The choice is `theme` in `$.store`; off by default, so an update never changes anyone's look.
- `hooks/blueprint.ts`: the theme's SVG. `drawingOf(view)` takes a print down to `bambu.drawing` (`row` of 72, `paused`, `ink`), written only when it changes, since each write redraws the backdrop; `blueprintSvg(null)` is the idle loop. Its sheet is adapted from theme-examples (Apache-2.0): keep the header and `licenses/Apache-2.0.txt`.
- `hooks/make-colors.js`, `.d.ts`: copied as they are from the plugin-authoring skill; copy again after a Claude Code update, never edit.
- `bridge/bridge.py`: Python 3, standard library only (macOS's python3). Cloud API, sign-in, MQTT, the view model.
- `types/index.d.ts`: `PrinterView` (the bridge's JSON), the `$.state` contract (`bambu.view`, `bambu.confirm`, `bambu.skip`, `bambu.drawing`) and the tool's name under `McpToolInputs`, without which a hook on it fails validate's type check.
- `tests/pane.test.tsx`: `claude plugin test` tests; they stand in for `process.open/read/send`, `tool.register`, `clock.now`, `fs.*`, `ui.*`. The stand-in bridge never exits: one that does leaves the mod with no bridge to send to. `tests/theme.test.tsx` covers the theme.
- `.claude-plugin/plugin.json`: manifest, `userConfig` (`region`, `printer`, `pane`, `notify`, `progress`).

## How the two halves talk

- The mod holds `python3 -I bridge/bridge.py` open on both pipes, with env `BAMBU_REGION`, `BAMBU_PRINTER` from `userConfig`.
- Bridge → mod: stdout JSON lines: `{"view": PrinterView}` on every change (at most 1/s, at least every 30 s), `{"toast"}` / `{"error"}` after a command, `{"notify": {title, text, key}}` when a print ends (`key` `print`) or a new HMS error shows (`hms`). A blank line is a following bridge checking the pipe.
- Mod → bridge: stdin JSON lines `{"cmd": ...}`. Commands: `sign-in`, `sign-out`, `refresh`, `light`, `pause`, `resume`, `stop`, `skip`. Stdin at EOF means the mod is gone and the bridge exits; stdin that is no pipe (`</dev/null`, a terminal) is not watched.
- One leader per machine and per (`region`, `printer`) setting: the bridge that holds `flock` on `bridge.lock` talks to Bambu Lab and writes `view.json` (`{view, notice, pid}`). The others follow: they relay `view.json`, hand their commands to the leader as files in `inbox/` (not `commands/`: 0.4 bridges still poll that), read its answers from `replies/<pid>-*.json`, toast its notices, and try the lock every 0.5 s. Only the leader's session raises a notification, so N sessions give one.
- Keep the two in step: a field added to the view goes into `build_view()` and `PrinterView`.

## Bridge facts

- Sign-in runs macOS `osascript` dialogs from the bridge (password field hidden), so the password never crosses the mod and is never stored. Handles password, emailed code (`loginType: verifyCode`) and authenticator (`tfa`, tokens in cookies from `bambulab.com/api/sign-in/tfa`).
- Tokens: Keychain service `claude-bambu`, accounts `access` / `refresh`, written through `security -i` so they never appear in `ps`. A 401 first re-reads the Keychain (another session's bridge may have renewed), then trades the refresh token.
- MQTT 3.1.1, QoS 0, own client over TLS to `us.mqtt.bambulab.com:8883` (`cn.` for china), user `u_<uid>`, password the access token. Subscribes `device/<serial>/report`, publishes to `device/<serial>/request`, sends `pushall` on connect and after 5 quiet minutes. Partial reports merge into the full one (`merge()`: lists of `{"id"}` entries merge by id).
- Newer firmware (P2S) packs temperatures as `target << 16 | current` under `device.extruder/bed/ctc.info.temp`; older fields are the fallback.
- Requests say who they are: `User-Agent: claude-bambu/<version>`, no `X-BBL-Client-*`. Bambu blocks clients that pass for OrcaSlicer (November 2026) and asks third-party software to use its own identifier: never put a slicer's identity back. A 403 or 429 pauses API requests for an hour (`REFUSED_PAUSE`), kept in `state.json` so the next leader waits it out too; `refresh` and sign-in lift the pause.
- Data lives in `~/Library/Application Support/claude-bambu/` (`state.json`, `covers/`, `hms-tables.json` (HMS wording per printer type: the serial's first three characters as `d=`), `bridge.log`, `bridge.lock`, `view.json`, `inbox/`, `replies/`). The log never holds tokens, passwords or serials: keep it that way. Each line carries the bridge's pid, and `start` its version and role.
- Plate covers: downloaded, `sips -Z 320`, cropped to the opaque area by the bridge's own PNG decoder (`png_pixels`).

## Rules

- Never copy code from the visor `bambu` plugin (third-party, unlicensed). This bridge was written from scratch; keep it that way.
- Standard library only in the bridge; macOS only.
- Keep the README's "not affiliated with Bambu Lab or Anthropic" disclaimer, and use no logos.
- No personal data in tests or fixtures (printer names, serials, real print names).
- Commit messages: short.

## Develop and check

```sh
claude plugin validate .
claude plugin test .
BAMBU_FIXTURE=<file.jsonl> python3 -I bridge/bridge.py </dev/null   # recorded MQTT messages, one per line
```

A fixture bridge plays alone. With `BAMBU_ROOT=<empty folder>` beside `BAMBU_FIXTURE`, fixture bridges share that folder as the data folder and lead and follow each other, which is how to try the hand-over and forwarded commands without the cloud (start each with a pipe on stdin).

Release: bump `version` in `plugin.json`, add a `## <version> - <date>` section on top of `CHANGELOG.md`, commit, push tag `v<version>`. `.github/workflows/release.yml` fails if the tag and `plugin.json` disagree or the section is missing, else publishes the release with that section as notes.

Run the mod from this folder with `claude --plugin-dir ~/Developer/claude-code-bambu-lab` (desktop: `CLAUDE_CODE_PLUGIN_DIRS`). Don't also have the installed copy enabled, or the session gets two panes and two bridges. Hooks-module rules that bite: a function that takes `$` must be declared at the top of the file; the tool's `result` is the JSON as a string: an object passes `claude plugin test` but is refused when the model calls the tool. The engine writes the API types to `.claude-plugin/types/` (gitignored) on load; `tsconfig.json` extends them for `tsc -p .`.
