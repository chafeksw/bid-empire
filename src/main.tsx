// Active runtime scripts live in /public/art.js and /public/game.js.
// Pure domain rules & unit tests live in /src/game/rules.ts and /src/game/rules.test.ts.
// Multi-platform AdManager bridge is compiled here so import.meta.env.VITE_AD_PROVIDER is bundled per target.
import { initAdPlatform, installAdBridge } from './utils/AdManager';

installAdBridge();
void initAdPlatform();
