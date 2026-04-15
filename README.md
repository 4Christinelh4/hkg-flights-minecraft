# ⛏ HKG Flight Finder — Minecraft Edition

A Minecraft-pixel-styled flight search page that fetches **live prices** from the [Kiwi.com Tequila API](https://tequila.kiwi.com/) on every page load.

## ✈ Features
- 🛫 **HKG → 7 Asian cities**: Tokyo, Seoul, Singapore, Bangkok, Kuala Lumpur, Taipei, Osaka
- 🔎 **Filters**: Arrival 13:00–20:00 local time · Major airlines only (CX, SQ, JL, NH, KE, TG, MH, CZ, CA, BR)
- 💎 Grouped by: Cheapest · Fastest · All results
- 🎮 **Minecraft aesthetic**: Press Start 2P font, pixel borders, earthy palette, 8-bit style
- ⚡ No cached data — fresh API call on every load

## 🚀 Live Demo
👉 **https://4christinelh4.github.io/hkg-flights-minecraft/**

## 🔑 Getting an API Key
1. Go to [tequila.kiwi.com](https://tequila.kiwi.com/) and register for free
2. Create an API key in your dashboard
3. Paste it into the setup screen — it's stored locally in your browser only

## 🏗 Tech Stack
- **TypeScript** (compiled to ES2020)
- Vanilla HTML + CSS (no framework)
- [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) pixel font
- [Kiwi.com Tequila API](https://tequila.kiwi.com/) for live flight data
- **GitHub Pages** for hosting

## 📁 Structure
```
├── index.html       # Main HTML entry point
├── styles.css       # Minecraft pixel CSS
├── dist/app.js      # Compiled TypeScript (auto-generated)
├── src/app.ts       # TypeScript source
└── tsconfig.json    # TypeScript config
```

## 🔨 Build
```bash
npm install
npx tsc
```
