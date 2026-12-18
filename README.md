# Quick Bookmarks Menu
[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chrome.google.com/webstore/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/rating/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chrome.google.com/webstore/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf)
[![Chrome Web Store](https://img.shields.io/chrome-web-store/users/fkemipdcgbeknabedhecepcebhlnlhbf)](https://chrome.google.com/webstore/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf)
[![CI](https://github.com/yuhaofe/Quick-Bookmarks-Menu/actions/workflows/ci.yml/badge.svg)](https://github.com/yuhaofe/Quick-Bookmarks-Menu/actions/workflows/ci.yml)
[![GitHub](https://img.shields.io/github/license/yuhaofe/Quick-Bookmarks-Menu)](https://github.com/yuhaofe/Quick-Bookmarks-Menu/blob/main/LICENSE)  
[![](https://img.shields.io/badge/dynamic/json?label=edge%20add-on&prefix=v&query=%24.version&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj)
[![](https://img.shields.io/badge/dynamic/json?label=rating&suffix=/5&query=%24.averageRating&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj)
[![](https://img.shields.io/badge/dynamic/json?label=users&query=%24.activeInstallCount&url=https%3A%2F%2Fmicrosoftedge.microsoft.com%2Faddons%2Fgetproductdetailsbycrxid%2Fnipmnpfdiiloiegpkodghkbgnhedgmhj)](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj)

A chrome extension gives you quick access to your bookmarks. 

[<img src="https://yuhaofe.com/icons/chrome-web-store.svg" alt="Install from Chrome Web Store" height="60" />](https://chrome.google.com/webstore/detail/quick-bookmarks-menu/fkemipdcgbeknabedhecepcebhlnlhbf)
[<img src="https://yuhaofe.com/icons/microsoft-store.svg" alt="Install from Microsoft Edge Add-ons" height="60" />](https://microsoftedge.microsoft.com/addons/detail/quick-bookmarks-menu/nipmnpfdiiloiegpkodghkbgnhedgmhj)

## Screenshots
![Light](https://lh3.googleusercontent.com/O-jZF-Bg6TkAfGoNPfIjABI4wdhc4CJ2JbCUC1dHAE60z0D5XMdmhlhWeQnHNlFSvJn9xw5cvJkPpW5W78YLUC3twf8=w640-h400-e365-rj-sc0x00ffffff)
![Dark](https://lh3.googleusercontent.com/RbMF6DQz3eLdXV-VVMuTI4H58CgF3tI2ozR5BV0sy63Sbew9I2er2SSPLbcGxDxgCQHiuqX2ig0m16GQdrWrx3SLMg=w640-h400-e365-rj-sc0x00ffffff)

## Built with
- [preact](https://github.com/preactjs/preact) - Fast 3kB React alternative with the same modern API.
- [sass](https://github.com/sass/sass) - Sass makes CSS fun!
- [wxt](https://wxt.dev) - Next-gen Vite-powered Web Extension framework.

## Development
```bash
pnpm install
pnpm dev       # Start dev mode with HMR in Chrome
pnpm build     # Production build (.output/chrome-mv3)
pnpm zip       # Package store-ready zip (.output/*.zip)
pnpm lint      # Biome lint & format check
pnpm typecheck # TypeScript check
pnpm test      # Run Vitest unit tests
```

## Contributors
- [@pdone](https://github.com/pdone) - Diagnosed and fixed the blank popup caused by incomplete or failed configuration initialization ([pdone/Quick-Bookmarks-Menu@216cc49](https://github.com/pdone/Quick-Bookmarks-Menu/commit/216cc49710ae7dc9d9f9f18067473efa31f8013e), referenced in #62 / #63).

## License
Codes in this repository are licensed under MIT license.

Icons under 'icons' folder are licensed under [CC BY-NC 4.0 License](http://creativecommons.org/licenses/by-nc/4.0/). ![Creative Commons License](https://i.creativecommons.org/l/by-nc/4.0/80x15.png)
