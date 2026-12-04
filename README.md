# Grok Bot Terminal

A simulated overnight trading desk. Six agents share one dark screen: scanner, rug check, sizer, executor, logger, and equity. Prices, tickers, and the balance are generated in the browser. Nothing here is a wallet, an exchange, or a live order.

The balance starts at **$44.82** and runs a scripted night from 23:00 to 07:00. The round mascot pauses and resumes. Speed buttons compress that night: `1×` is real time, `night` finishes it in about twenty seconds.

## Run locally

```bash
npm install
npm run dev
```

Open http://127.0.0.1:41773.

## Static site

```bash
npm run build
npm run preview
```

`npm run build` writes a static export to `out/` and a service worker that precaches it. Publish the `out/` directory to any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages, or an S3 bucket). The site is served from `/`, so a project site that is not at the domain root needs a `basePath` change in `next.config.ts` before building.

Point the host at `out` as the publish directory. No server, database, or API key is required.

## Install on a phone

The built site is a PWA: standalone display, dark theme color, and a service worker for a second visit offline.

1. Deploy `out/` over HTTPS, or open the preview on your machine. iOS and Android only install from a secure origin. `localhost` counts while you are on that computer.
2. **Android Chrome:** open the site, menu, **Add to Home screen** or **Install app**.
3. **iPhone Safari:** Share, **Add to Home Screen**. The icon and the name “Grok Bot” come from the web manifest and the Apple touch icon.

The first online load fills the cache. After that the shell opens without a network.

## Desktop app

Electron loads the static `out/` build. Install the desktop tooling once, then:

```bash
npm install
npm run build
npm run desktop
```

To produce installers (AppImage, dmg, or NSIS), on a machine with the matching OS:

```bash
npm run desktop:build
```

Installers land in `dist-desktop/`. Building the binaries is optional and was not required to run the site.
