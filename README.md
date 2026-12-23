![Quick Bookmarks Menu](https://github.com/user-attachments/assets/ae5d5ecd-2d97-4c9b-a5ed-84c6b1727815)

# Quick Bookmarks Menu

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chromewebstore.google.com/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf?utm_source=github&utm_medium=readme)
[![Chrome Web Store Rating](https://img.shields.io/chrome-web-store/rating/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chromewebstore.google.com/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf?utm_source=github&utm_medium=readme)
[![Chrome Web Store Users](https://img.shields.io/chrome-web-store/users/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chromewebstore.google.com/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf?utm_source=github&utm_medium=readme)
[![CI](https://github.com/yuhaofe/Quick-Bookmarks-Menu/actions/workflows/ci.yml/badge.svg)](https://github.com/yuhaofe/Quick-Bookmarks-Menu/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/yuhaofe/Quick-Bookmarks-Menu)](https://github.com/yuhaofe/Quick-Bookmarks-Menu/blob/main/LICENSE)  
[![Edge Add-ons Version](https://img.shields.io/badge/dynamic/json?label=edge%20add-on&prefix=v&query=%24.version&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj?utm_source=github&utm_medium=readme)
[![Edge Add-ons Rating](https://img.shields.io/badge/dynamic/json?label=rating&suffix=/5&query=%24.averageRating&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj?utm_source=github&utm_medium=readme)
[![Edge Add-ons Users](https://img.shields.io/badge/dynamic/json?label=users&query=%24.activeInstallCount&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj?utm_source=github&utm_medium=readme)

A fast, minimalist browser extension for quick access to your bookmarks.

[<img src="https://yuhaofe.com/icons/chrome-web-store.svg" alt="Install from Chrome Web Store" height="60" />](https://chromewebstore.google.com/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf?utm_source=github&utm_medium=readme)
[<img src="https://yuhaofe.com/icons/microsoft-store.svg" alt="Install from Microsoft Edge Add-ons" height="60" />](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj?utm_source=github&utm_medium=readme)

## Features

- **Flexible Layouts** — Switch between Vertical lists and Horizontal multi-column layouts, with breadcrumb navigation and optional hover-to-open folders.
- **Keyboard-First** — Type anywhere in the popup to search immediately, navigate with arrow keys / `Enter` / `Backspace` / `Esc`, and set a browser shortcut to open the menu.
- **Custom Opening & Batch Actions** — Independently configure Left-click, Middle-click, and Keep-open behavior; open all bookmarks in a folder in tabs or a new window (with confirmation for 15+ items).
- **Quick Edit & Hiding** — Edit bookmark titles/URLs or rename folders inline with single-step Undo; hide items inside the menu without modifying your browser bookmarks.
- **Sorting & Custom Start** — Sort by Default, Recently added, Name, or Reverse, and choose any Root or Startup folder.
- **Tailored Appearance** — Light, Dark, and Auto themes with adaptive toolbar icons, customizable font family, and S / M / L / XL text sizes.
- **10 Languages & Privacy-First** — Localized in English, Simplified/Traditional Chinese, Japanese, Korean, Spanish, Brazilian Portuguese, German, French, and Russian. Zero tracking; all preferences stay local.

## Screenshots

<p>
  <img src="https://github.com/user-attachments/assets/be1d59af-96ea-4ef5-ac60-4ea079b0a4f1" alt="Clean Bookmarks Popup" width="49%" />
  <img src="https://github.com/user-attachments/assets/0f2f3b50-7985-4459-90e1-c54046933db0" alt="Horizontal Multi-Column Layout" width="49%" />
  <img src="https://github.com/user-attachments/assets/5ef8521b-cdc2-4ee7-89f4-a659a103a350" alt="Instant Search, Quick Edit and Keyboard Navigation" width="49%" />
  <img src="https://github.com/user-attachments/assets/eda1d8ae-fc83-4a8f-8da9-be007fbb62c8" alt="Dark Theme and Folder Batch Open" width="49%" />
  <img src="https://github.com/user-attachments/assets/1b270aa5-2595-4270-b803-ac82d3d20f7b" alt="Tailored Options and 10 Languages" width="49%" />
</p>

## Development

Built with [Preact](https://preactjs.com/), [Sass](https://sass-lang.com/), and [WXT](https://wxt.dev/). Requires Node.js `>=22` and `pnpm`.

```bash
pnpm install
pnpm dev        # Dev mode with HMR in Chrome (pnpm dev:edge for Edge)
pnpm build      # Production build (.output/chrome-mv3)
pnpm zip        # Package store-ready zip (.output/*.zip)
pnpm lint       # Biome lint & format check
pnpm typecheck  # TypeScript check
pnpm test       # Run Vitest unit tests
```

## Contributors

- [@pdone](https://github.com/pdone) — Diagnosed and fixed the blank popup caused by incomplete or failed configuration initialization ([pdone/Quick-Bookmarks-Menu@216cc49](https://github.com/pdone/Quick-Bookmarks-Menu/commit/216cc49710ae7dc9d9f9f18067473efa31f8013e), referenced in #62 / #63).

## License

Licensed under the [MIT License](LICENSE).
