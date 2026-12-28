# Changelog

Each version's section becomes its GitHub release's notes when its `v<version>` tag is pushed.

## 0.6.0 - 2026-12-29

### Added

- A blueprint theme for the desktop app, off until `/bambu theme on`: a 3DBenchy on a cyanotype sheet behind the chat, printed as far as the running print, its current layer in the feeding spool's colour. A paused print stands still; with none running, the boat prints itself in a loop.

## 0.5.1 - 2026-12-28

### Added

- A `status` call's row in the transcript carries a short summary of what it answered in place of raw JSON: the print and its percent, each AMS spool in its colour with type and percent left, temperatures, and the printer's notices and errors. It is a snapshot of that moment, so an old call never shows today's printer. The model still reads the full answer.

## 0.5.0 - 2026-12-28

### Added

- Claude can read the printer: the read-only `status` tool answers with the print, temperatures, the nozzle fitted, each AMS slot (filament, colour, percent and grams left) and the printer's errors in words. Ask "what's in slot 3?" or "is it done?".
- A notification when a print finishes, fails or is stopped, and when the printer reports an error. The `notify` setting turns it into a toast.
- The running print's percentage and time left beside the prompt, in the terminal and the desktop app. The `progress` setting turns it off.

### Changed

- Several open sessions are one client of Bambu Lab: one bridge follows the printer, the others show what it sees and pass their buttons to it. One of them takes over when its session ends.
- Buttons reach the bridge through its input instead of command files, and a bridge exits when its session does.
- A pause after the cloud refuses a request outlasts a restart.
- `bridge.log` lines carry the bridge's process id, and its version when it starts.

## 0.4.3 - 2026-12-25

### Fixed

- The thumbnail, the print's settings and Skip are back. Bambu Lab's cloud blocks clients that pass for OrcaSlicer, so the bridge now introduces itself as `claude-bambu`.
- When the cloud refuses a request (403 or 429), the bridge waits an hour before asking again instead of repeating it. `/bambu refresh` asks at once.

## 0.4.2 - 2026-12-24

### Fixed

- When Bambu Lab's cloud refuses the printer list (it has been answering 403), the pane follows the printer it saw last instead of stopping at an error. Without a printer seen before, it still shows the error.
- Signing in again to the same account keeps the known printer.
- Cancelling a sign-in no longer changes the saved email.
- `bridge.log` records the cloud's HTTP errors, without serial numbers.

## 0.4.1 - 2026-10-22

### Fixed

- An empty AMS slot shows only its name instead of a spool with no filament on it.
- In a narrow pane, the print's settings and progress bar stay inside the print card.

## 0.4.0 - 2026-10-22

The pane is laid out like Bambu Handy.

### Added

- The print's settings under its name, such as "0.2mm layer, 2 walls, 15% infill", from the slicer's files Bambu keeps with the cloud task.
- Skip objects: pick objects on a drawing of the bed (a list in the terminal), then confirm. Objects already skipped are greyed out.
- The printer's notices, such as a calibration it asks for, in a green banner. HMS wording now comes from Bambu's table for the printer's model, which knows newer printers' codes.
- AMS humidity.

### Changed

- The print sits in a card with the thumbnail on a plate, a large percentage, a thick progress bar and its Skip, Pause and Stop buttons.
- Temperatures are chips, with icons in the desktop app.
- The AMS is a card: spools in their filament's colour in the desktop app, with what's left on each and the one in use feeding below it; a row of slots in the terminal.
- Hotkey badges are left to the terminal; the desktop app's buttons carry icons instead.
- The README shows a real print instead of the time-lapse, and new screenshots.

## 0.3.1 - 2026-10-22

### Fixed

- Prints from MakerWorld show the model's name instead of the print profile's, such as "0.2mm layer, 2 walls, 15% infill".
- The progress bar keeps its width as it fills in the desktop app.

### Changed

- The README shows a time-lapse of the pane through a print.

## 0.3.0 - 2026-10-22

### Added

- Plugin icon.
- Screenshots in the README.
- Made-up prints in `fixtures/` for screenshots and checks. A fixture can now name the printer and give the plate thumbnail.

### Fixed

- Text beside the plate thumbnail, such as a long HMS error, no longer runs past the edge of a narrow pane.

## 0.2.0 - 2026-10-22

First release: a Bambu Lab printer in a pane beside the chat, with print status, temperatures, AMS filaments, HMS errors and the plate thumbnail, live from Bambu Lab's cloud.
