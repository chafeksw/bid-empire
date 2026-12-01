# 🔨 BID EMPIRE: Underage Hustle

Tactical 2D storage auction & flipping simulator built with **React**, **TypeScript**, and **HTML5 Canvas**.

🌐 **Live Demo:** [bidempire.es](https://bidempire.es)

## ✨ Features
- **10-Chapter Story Campaign:** Progress from local neighborhood garages to high-end Geneva vaults and defeat 10 unique bosses.
- **16 Smart AI Rivals:** Dynamic bot budgets scaled per location, aggressive bluffers, and high-roller whales.
- **Flashlight & UV Inspection:** Light up dark units before bidding, spot hidden safes, and detect counterfeit replicas.
- **Interactive Skill Tree & 75 Missions:** Zoomable progression tree with equipment upgrades and prestige perks.
- **Adaptive Audio & Themes:** Dynamic 15-track multi-phase soundtrack with clean SFX feedback.
- **Desktop & Mobile Ready:** Responsive 16:9 landscape layout with touch-offset flashlight controls.

## 🛠️ Tech Stack & Multi-Platform Build
- **Frontend:** React, TypeScript, Vite, HTML5 Canvas
- **Monetization Abstraction:** Unified `AdManager` supporting Google AdSense (H5 Games Ads), Poki SDK, and CrazyGames SDK via `VITE_AD_PROVIDER`.

```bash
# Install dependencies
npm install --legacy-peer-deps

# Run locally
npm run dev

# Platform-specific production builds
npm run build:nominalia
npm run build:poki
npm run build:crazygames
