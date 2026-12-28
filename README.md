<div align="center">

<img src="assets/icon.svg" width="96" alt="">

# Bambu Lab printer pane for Claude Code

[![Release](https://img.shields.io/github/v/release/artemnovichkov/claude-code-bambu-lab)](https://github.com/artemnovichkov/claude-code-bambu-lab/releases)
[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-orange)](#install)
[![macOS](https://img.shields.io/badge/platform-macOS-lightgrey)](#requirements)
[![Python 3, standard library only](https://img.shields.io/badge/python-3_%C2%B7_stdlib_only-blue)](bridge/bridge.py)
[![License: MIT](https://img.shields.io/github/license/artemnovichkov/claude-code-bambu-lab)](LICENSE)

</div>

A [Claude Code](https://claude.com/claude-code) plugin that keeps your Bambu Lab printer in a pane beside the chat, in the desktop app and in the terminal, laid out like Bambu Handy: what it's printing and with which settings (layer height, walls, infill), the stage, progress and layer, time left and when it'll be done, nozzle, bed and chamber temperatures, the AMS spools with their colours, what's left on them and the AMS humidity, HMS errors and the printer's notices, and the plate thumbnail. When the printer is idle, it shows the last print and how it ended.

Buttons in the pane turn the chamber light on and off, pause, resume or stop a print, skip objects on the plate (picked on a drawing of the bed), and open Bambu Studio. Pausing, stopping and skipping each ask to confirm.

Status comes live from Bambu Lab's cloud, the same way Bambu Studio and Bambu Handy get it, so the printer can be anywhere with a connection.

Claude reads the printer too: ask "what's in the third AMS slot?" or "is the print done?" and it calls the plugin's read-only `status` tool instead of asking you. A finished, failed or stopped print raises a notification, and so does an error the printer reports. While a print runs, its percentage and time left sit beside the prompt.

<p align="center">
  <img src="assets/screenshots/printing-dark.png" width="476" alt="The pane during a print of a spoon rest: temperature chips, a printer notice, the print card with its settings, progress, time left and layer, Skip, Pause and Stop, and the AMS with four spools, the one in use feeding below it">
</p>

| Finished | Out of filament |
| --- | --- |
| <img src="assets/screenshots/idle-dark.png" alt="The idle pane showing the last print and how it ended, and the AMS spools"> | <img src="assets/screenshots/paused-dark.png" alt="A print paused because the filament ran out: the HMS error in red, a yellow progress bar, Resume, and the empty spool's bar at zero"> |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install bambu --marketplace artemnovichkov/claude-code-bambu-lab
```

Answer `y` to add the marketplace, then pick a scope (user scope shows the pane in every session). The pane opens in the next session you start.

### Requirements

- macOS: sign-in uses native dialogs and the Keychain, thumbnails use `sips`.
- `python3` (the one from the Xcode Command Line Tools is fine; no packages needed).
- A Bambu Lab account with the printer bound to it. LAN-only mode isn't supported.

## Sign in

Press **Sign in to Bambu Lab** in the pane, or type `/bambu sign-in`. macOS dialogs ask for your email, your password (in a hidden field) and, when Bambu asks for one, the code it emails you or the code from your authenticator app. Leave the password empty to sign in with an emailed code only.

The password goes to Bambu Lab only and is never stored. The tokens Bambu answers with are kept in your login Keychain under the service `claude-bambu`; `/bambu sign-out` deletes them.

## Settings

In `/plugin` → bambu → configure:

| Setting | What it does |
| --- | --- |
| `region` | `global`, or `china` for an account made on bambulab.cn. Sign in again after changing it. |
| `printer` | Which printer to show, by its name in Bambu Studio or the end of its serial number. Empty shows the first one. |
| `pane` | `auto` opens the pane when a session starts; `command` opens it only with `/bambu`. |
| `notify` | `on` raises a notification when a print finishes, fails or stops and when the printer reports an error; `off` shows a toast in the session instead. |
| `progress` | `on` shows the running print's percentage and time left beside the prompt; `off` leaves it to the pane. |

## Blueprint theme

`/bambu theme on` puts a blueprint of a 3DBenchy behind the chat in the desktop app, with dark blue panels and gold accents to match. While the printer prints, the boat stands as far as the print does: its height follows the print's percentage, the layer being laid takes the feeding spool's colour (gold where that colour wouldn't show on the blue), and a paused print stands still. With no print running, the boat prints itself in a six-minute loop.

The theme is off until you turn it on, dark only, and kept for later sessions. `/bambu theme off` turns it off.

## What Claude can read

The `status` tool (`mcp__bambu__status`) answers with the printer's state, the print (name, settings, percent, layer, time left), temperatures, the nozzle fitted, each AMS slot (filament, colour, percent and grams left) and the printer's errors and notices in words. It only reads: pausing, stopping and skipping stay with the pane's buttons. In the transcript, the call's row carries a short summary of what it answered (the print, each spool's colour, type and percent left, temperatures, the printer's notices and errors) in place of raw JSON: a snapshot of that moment, which later changes leave alone.

## Commands

- `/bambu`: open the pane
- `/bambu sign-in`, `/bambu sign-out`
- `/bambu refresh`: ask the printer for its full status and reload the printer list
- `/bambu theme on`, `/bambu theme off`: the [blueprint theme](#blueprint-theme)

## How it works

The plugin's hooks module draws the pane and starts `bridge/bridge.py`, a small Python program that signs in to Bambu Lab's cloud API, follows the printer's reports over MQTT (TLS, port 8883), and prints the printer's state as JSON lines for the pane. Buttons reach the bridge through its standard input. `~/Library/Application Support/claude-bambu` holds the bridge's state, cached thumbnails and `bridge.log`, which never contains tokens, passwords or serial numbers.

Each Claude Code session starts a bridge, but only one of them talks to Bambu Lab: the others show what it sees and pass their buttons to it, and one of them takes over when its session ends. So several open sessions are still one connection to Bambu's broker and one client of its API.

## Known limits

- Bambu Lab's cloud API isn't public. The bridge introduces itself as `claude-bambu`, as Bambu asks of third-party software, and Bambu may change, limit or close that access at any time. When the cloud refuses a request, the bridge waits an hour before asking again; `/bambu refresh` asks at once.
- Pause, resume, stop, skip and the light go through the cloud; how quickly the printer acts on them depends on Bambu's service.
- The print settings and the objects to skip come from the slicer's files Bambu keeps with the cloud task, so a print the cloud has no task for shows neither.

## Development

Run the tests and checks from the repository's folder:

```
claude plugin test .
claude plugin validate .
```

`BAMBU_FIXTURE=<file.jsonl> python3 bridge/bridge.py` plays recorded MQTT messages, one JSON object per line, instead of signing in. A line `{"device": name}` names the printer; `{"tasks": [...]}` stands in for its cloud tasks, with `ago` (seconds since the task ended), `cover` (a PNG beside the fixture), and what the slicer's files would give: `settings`, `bed` and `objects`.

`fixtures/` holds made-up prints for the screenshots: `printing.jsonl`, `paused.jsonl` and `idle.jsonl`. The bridge inherits the session's environment, so this shows one in the pane:

```
BAMBU_FIXTURE=$PWD/fixtures/printing.jsonl claude --plugin-dir .
```

### Releasing

1. Bump `version` in `.claude-plugin/plugin.json`: installed copies update only when it changes.
2. Add a `## <version> - <date>` section on top of [CHANGELOG.md](CHANGELOG.md).
3. Commit, then push the tag: `git tag v<version> && git push origin v<version>`.

The [Release workflow](.github/workflows/release.yml) checks the tag against `plugin.json` and publishes a GitHub release with that version's changelog section as its notes.

## More from me

- [3d-prints](https://github.com/artemnovichkov/3d-prints): models I design and print, with OpenSCAD and Fusion sources and ready-to-print 3MFs.
- [MakerWorld](https://makerworld.com/en/@artemnovichkov): the same models, published.

## Disclaimer

This is an independent project. It is not affiliated with, endorsed by or sponsored by Bambu Lab or Anthropic. Bambu Lab, Bambu Studio and Bambu Handy are trademarks of Bambu Lab; Claude and Claude Code are trademarks of Anthropic. They are named here only to say what the plugin works with.

## Author

Artem Novichkov, https://artemnovichkov.com/

## License

[MIT](LICENSE), except the blueprint theme's sheet (its wash, paper tooth and grid, in `hooks/blueprint.ts`), which is adapted from the Blueprint scene of Anthropic's `theme-examples` plugin under [Apache-2.0](licenses/Apache-2.0.txt). The boat is redrawn from the 3DBenchy model, which is in the public domain (CC0).
