<div align="center">

<img src="icons/icon128.png" alt="Cerium logo" width="96" height="96" />

# Cerium

**Point at any element on any website and copy it as code.**

[![Version](https://img.shields.io/badge/version-1.0.0-blue)](../../releases)
[![License](https://img.shields.io/badge/license-Apache%202.0-green)](LICENSE)
[![Manifest](https://img.shields.io/badge/manifest-v3-orange)](manifest.json)
[![Chrome](https://img.shields.io/badge/Chrome-extension-4285F4?logo=googlechrome&logoColor=white)](#installation)

[Install](#installation) · [Features](#features) · [Usage](#usage) · [Permissions](#permissions) · [Contributing](#contributing)

</div>

---

## Overview

Cerium lets you click any element on a web page and copy it as a React component, HTML + CSS, or Tailwind. It copies what the browser rendered (computed styles turned into clean classes), so it is a quick starting point rather than the site's original source.

<div align="center">
  <img src="assets/cerium-demo.gif" alt="Cerium demo" width="720" />
</div>

## Features

- **Point and click**: hover to highlight, use the arrow keys to move to the parent or child, click to choose.
- **Three formats**: React (JSX), HTML + CSS, or Tailwind (arbitrary-value classes, needs Tailwind v3.1+).
- **React style modes**: single file (CSS in a `<style>` tag), separate CSS file, or inline styles.
- **Rich styling kept**: hover styles, `::before` / `::after`, gradients, inline SVG, `@keyframes` and images.
- **Copy instantly**: code goes to your clipboard as soon as you pick. This can be turned off.
- **Recent history**: re-copy components you picked earlier from the popup.
- **Keyboard shortcut**: `Alt+Shift+C` starts picking on any page.
- **Lightweight**: no build step and no external dependencies.

## Installation

Cerium is not on the Chrome Web Store yet, so install it manually. It works in Chrome, Edge, Brave and other Chromium browsers.

1. Clone the repository
   ```bash
   git clone https://github.com/umrjjj/Cerium.git
   cd Cerium
   ```
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and select the project folder.
5. Pin **Cerium** from the puzzle-piece menu.

## Usage

1. Click the **Cerium** icon and press **Pick an element**, or press `Alt+Shift+C` on the page.
2. Hover to highlight. Use `↑` / `↓` to move to the parent or child. Click to choose. `Esc` cancels.
3. The code is copied right away. Change the format, name or style mode in the panel and press **Copy code**.

**Keyboard shortcuts**

| Action | Shortcut |
| --- | --- |
| Start picking an element | `Alt+Shift+C` |
| Parent / child element | `↑` / `↓` |
| Cancel | `Esc` |

**Good to know**
- Media queries and JavaScript behaviour are not copied.
- Images keep their original absolute URLs, so they load from the source site.
- Respect each site's copyright and licence when reusing what you copy.

## Permissions

| Permission | Why it's needed |
| --- | --- |
| `activeTab` | Work on the tab you are using when you start picking. |
| `scripting` | Inject the element picker into the page. |
| `storage` | Remember your settings and recent components. |
| `<all_urls>` | Read a page's stylesheets, including cross-origin CSS, through the background worker. |

## Tech Stack

- JavaScript, HTML and CSS (no framework, no build step)
- Chrome Extensions API (Manifest V3)

## Project Structure

```
Cerium/
├── manifest.json
├── background.js        # service worker (shortcut, stylesheet fetching)
├── content/
│   └── cerium.js        # element picker and code generator
├── popup.html / popup.css / popup.js
├── icons/
├── assets/              # demo.gif
├── LICENSE
└── README.md
```

## Development

There is nothing to build. Edit the files, then press the reload button for Cerium on `chrome://extensions`.

## Contributing

Contributions are welcome.

1. Fork the repo
2. Create a branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push and open a Pull Request

## Privacy

Cerium runs in your browser. Picked components are generated on your device, and your settings and recent history are stored locally. The only network requests are to fetch a page's own stylesheets. Nothing is sent to any other server.

## License

Distributed under the Apache License 2.0. See [`LICENSE`](LICENSE) for details.

## Author

**Umar Mujtaba**
GitHub: [@umrjjj](https://github.com/umrjjj) · LinkedIn: [Umar Mujtaba](https://www.linkedin.com/in/umar-mujtaba-saeed)

---

<div align="center">
  <sub>If Cerium is useful to you, consider giving it a ⭐</sub>
</div>
