# Cerium — copy any component as React

Click any element on any website and get clean, ready-to-paste **React (JSX)** code — plus HTML + CSS and Tailwind.

## Install
1. Unzip this folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the unzipped `Cerium` folder.
4. Pin Cerium from the puzzle-piece menu.

## Use
1. Click the Cerium icon → **Pick an element** (or press **Alt+Shift+C** on the page).
2. Hover to highlight. **↑ / ↓** moves to the parent / child. **Click** to choose. **Esc** cancels.
3. The code is copied to your clipboard right away (turn that off in the popup). Change the format, name or style mode in the panel and press **Copy code**.

## Formats
- **React** — Single file (CSS inside a `<style>` tag), CSS file (`Name.jsx` + `Name.css`), or Inline styles.
- **HTML + CSS** — full page, markup only, and stylesheet tabs.
- **Tailwind** — arbitrary-value classes (needs Tailwind v3.1+).

## Good to know
- Cerium copies what the browser *rendered* (computed styles → clean classes). It is not the site's original source code.
- Hover styles, `::before` / `::after`, gradients, inline SVG, `@keyframes` and images are kept. Media queries and JavaScript behaviour are not.
- Images keep their original absolute URLs, so they load from the source site.
- Respect each site's copyright and licence when reusing what you copy.
