# Toasty

**Turn your laptop into a personal heater.** Perfect for cold offices and freezing meeting rooms.

Toasty is a Chrome extension that generates controlled CPU load to warm up your laptop. Slide from 0 (idle) to 10 (all cores at 100%) and let your machine double as a hand warmer.

## Features

- **Adjustable heat** — slider from 0 to 10 controls how many CPU cores are working
- **Real-time display** — see active cores, load percentage, and heat level
- **Persistent** — keeps running when the popup is closed; state restores on reopen
- **Instant off** — slide to 0 and all workers stop immediately
- **Lightweight** — no dependencies, no build tools, pure browser APIs

## Installation

### From source (Developer mode)

1. Clone this repository
2. Open `chrome://extensions` in Chrome
3. Enable **Developer mode** (toggle in top-right)
4. Click **Load unpacked** and select the project root directory

### From zip

1. Run `./scripts/build.sh` to produce `dist/toasty-<version>.zip`
2. Open `chrome://extensions`
3. Drag and drop the zip file into the page

## Usage

1. Click the Toasty icon in the Chrome toolbar
2. Drag the slider to your desired heat level
3. Close the popup — heating continues in the background
4. Reopen and slide to 0 when you're warm enough

## How it works

Toasty uses **Web Workers** hosted in a Manifest V3 offscreen document to generate CPU load across multiple cores:

```
popup.js  →  background.js (service worker)
                    ↓
              offscreen.js (worker pool manager)
                    ↓
              worker.js × N (one per CPU core)
```

Each worker runs a tight arithmetic loop that pins one CPU core at 100%. The number of active workers scales linearly with the heat level:

| Level | Active cores (10-core machine) |
|-------|-------------------------------|
| 0     | 0 (idle)                      |
| 5     | 5                             |
| 10    | 10 (all cores)                |

The offscreen document persists independently of the service worker, so heat generation continues even when the popup is closed or the service worker is suspended.

## Agent Support

This project supports Claude Code, GitHub Copilot, and Codex with minimal instruction duplication:

- **Claude Code** — `CLAUDE.md`
- **GitHub Copilot** — `.instructions.md`
- **Codex** — `.instructions.md`

See [AGENTS.md](AGENTS.md) for details on using each agent with this project.

## Project structure

```
toasty/
├── manifest.json       Chrome extension manifest (Manifest V3)
├── background.js       Service worker — routes messages, manages offscreen doc
├── offscreen.html      Minimal page that hosts Web Workers
├── offscreen.js        Worker pool manager — spawns/terminates workers
├── worker.js           CPU burn loop (one instance per core)
├── popup.html          Extension popup UI
├── popup.css           Popup styles
├── popup.js            Popup controller — slider, state, UI updates
├── icons/              Extension icons (16, 48, 128px + source SVG)
├── scripts/
│   └── build.sh        Build script — validates and packs distributable zip
├── .instructions.md    GitHub Copilot and standard agent instructions
├── CLAUDE.md           Claude Code agent instructions
├── AGENTS.md           Agent support guide
├── LICENSE             MIT License
└── README.md           This file
```

## Building

```bash
./scripts/build.sh            # produces dist/toasty-<version>.zip
./scripts/build.sh --clean    # cleans dist/ first, then builds
```

The build script validates all required files are present, then creates a zip suitable for Chrome Web Store submission or sideloading.

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes
4. Run `./scripts/build.sh` to verify the extension packs correctly
5. Test by loading the unpacked extension in Chrome
6. Submit a pull request

## License

MIT
