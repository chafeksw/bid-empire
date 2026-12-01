export type AdProvider = 'adsense' | 'poki' | 'crazygames' | 'mock';

export type AdPlacement =
  | 'fever'
  | 'cash'
  | 'bonus_20'
  | 'hq_cash_ad'
  | 'rescue_ad'
  | 'auction_loot_20'
  | 'xray_scan'
  | 'expert_opinion'
  | 'safe_retry'
  | 'vip_client';

export type CanonicalRewardType = 'fever' | 'cash' | 'bonus_20' | 'utility';

export interface AdRequestResult {
  rewarded: boolean;
  provider: AdProvider;
  usedFallback?: boolean;
}

export interface AdBridgeHooks {
  pauseAudio?: () => void;
  resumeAudio?: () => void;
  runMockWait?: (placement: string, durationMs: number) => Promise<boolean>;
}

interface AdBreakPlacementInfo {
  breakType?: string;
  breakName?: string;
  breakFormat?: string;
  breakStatus?:
    | 'notReady'
    | 'timeout'
    | 'error'
    | 'noAdPreloaded'
    | 'frequencyCapped'
    | 'ignored'
    | 'other'
    | 'dismissed'
    | 'viewed';
}

interface AdBreakOptions {
  type: 'start' | 'pause' | 'next' | 'browse' | 'reward';
  name?: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: AdBreakPlacementInfo) => void;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    adBreak?: (options: AdBreakOptions) => void;
    adConfig?: (options: { preloadAdBreaks?: 'on' | 'auto'; sound?: 'on' | 'off'; onReady?: () => void }) => void;
    PokiSDK?: {
      init: () => Promise<void>;
      gameplayStart: () => void;
      gameplayStop: () => void;
      rewardedBreak: (options?: { size?: string; onStart?: () => void }) => Promise<boolean>;
      commercialBreak: (onStart?: () => void) => Promise<void>;
    };
    CrazyGames?: {
      SDK?: {
        init?: () => Promise<void>;
        game?: {
          gameplayStart?: () => void;
          gameplayStop?: () => void;
        };
        ad?: {
          requestAd: (
            type: 'midgame' | 'rewarded',
            callbacks: {
              adStarted?: () => void;
              adFinished?: () => void;
              adError?: (error: unknown) => void;
            }
          ) => void;
        };
      };
    };
    BidEmpireAdBridge?: {
      provider: AdProvider;
      init: () => Promise<void>;
      gameplayStart: () => void;
      gameplayStop: () => void;
      requestRewarded: (
        placement: AdPlacement | string,
        hooks?: AdBridgeHooks
      ) => Promise<AdRequestResult>;
      normalizeRewardType: (placement: string) => CanonicalRewardType;
    };
  }
}

const VALID_PROVIDERS: ReadonlySet<AdProvider> = new Set([
  'adsense',
  'poki',
  'crazygames',
  'mock',
]);

export function getAdProvider(): AdProvider {
  const raw = String(import.meta.env.VITE_AD_PROVIDER || 'mock')
    .trim()
    .toLowerCase() as AdProvider;
  return VALID_PROVIDERS.has(raw) ? raw : 'mock';
}

export function normalizeRewardType(placement: string): CanonicalRewardType {
  const key = String(placement || '').trim().toLowerCase();
  if (key === 'fever') return 'fever';
  if (key === 'cash' || key === 'hq_cash_ad' || key === 'rescue_ad') return 'cash';
  if (key === 'bonus_20' || key === 'auction_loot_20') return 'bonus_20';
  return 'utility';
}

const MOCK_DURATION_MS = 1500;

class MultiPlatformAdManager {
  private initialized = false;
  private initPromise: Promise<void> | null = null;
  private gameplayActive = false;

  get provider(): AdProvider {
    return getAdProvider();
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const provider = this.provider;
      try {
        if (provider === 'poki' && typeof window !== 'undefined' && window.PokiSDK) {
          await window.PokiSDK.init();
        } else if (
          provider === 'crazygames' &&
          typeof window !== 'undefined' &&
          window.CrazyGames?.SDK?.init
        ) {
          await window.CrazyGames.SDK.init();
        } else if (provider === 'adsense' && typeof window !== 'undefined') {
          window.adsbygoogle = window.adsbygoogle || [];
          if (typeof window.adConfig === 'function') {
            window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
          }
        }
      } catch {
        // Safe no-op if external SDK is blocked by adblocker or missing locally
      } finally {
        this.initialized = true;
      }
    })();

    return this.initPromise;
  }

  gameplayStart(): void {
    if (this.gameplayActive) return;
    this.gameplayActive = true;
    const provider = this.provider;
    try {
      if (provider === 'poki' && window.PokiSDK?.gameplayStart) {
        window.PokiSDK.gameplayStart();
      } else if (provider === 'crazygames' && window.CrazyGames?.SDK?.game?.gameplayStart) {
        window.CrazyGames.SDK.game.gameplayStart();
      }
    } catch {
      // Ignore portal SDK errors
    }
  }

  gameplayStop(): void {
    if (!this.gameplayActive) return;
    this.gameplayActive = false;
    const provider = this.provider;
    try {
      if (provider === 'poki' && window.PokiSDK?.gameplayStop) {
        window.PokiSDK.gameplayStop();
      } else if (provider === 'crazygames' && window.CrazyGames?.SDK?.game?.gameplayStop) {
        window.CrazyGames.SDK.game.gameplayStop();
      }
    } catch {
      // Ignore portal SDK errors
    }
  }

  private async runMockFallback(
    placement: string,
    hooks?: AdBridgeHooks,
    usedFallback = false
  ): Promise<AdRequestResult> {
    const provider = this.provider;
    if (hooks?.runMockWait) {
      const ok = await hooks.runMockWait(placement, MOCK_DURATION_MS);
      return { rewarded: Boolean(ok), provider, usedFallback };
    }
    await new Promise<void>(resolve => setTimeout(resolve, MOCK_DURATION_MS));
    return { rewarded: true, provider, usedFallback };
  }

  private requestAdSenseRewarded(
    placement: string,
    hooks?: AdBridgeHooks
  ): Promise<AdRequestResult> {
    if (typeof window === 'undefined' || typeof window.adBreak !== 'function') {
      return this.runMockFallback(placement, hooks, true);
    }

    return new Promise<AdRequestResult>(resolve => {
      let settled = false;
      let rewardShown = false;

      const finish = (rewarded: boolean, usedFallback = false) => {
        if (settled) return;
        settled = true;
        resolve({ rewarded, provider: 'adsense', usedFallback });
      };

      const safetyTimer = setTimeout(() => {
        if (!settled) {
          hooks?.resumeAudio?.();
          finish(false, true);
        }
      }, 45000);

      try {
        window.adBreak!({
          type: 'reward',
          name: `${normalizeRewardType(placement)}_${placement}`,
          beforeAd: () => {
            hooks?.pauseAudio?.();
          },
          afterAd: () => {
            hooks?.resumeAudio?.();
          },
          beforeReward: showAdFn => {
            rewardShown = true;
            try {
              showAdFn();
            } catch {
              clearTimeout(safetyTimer);
              hooks?.resumeAudio?.();
              finish(false, true);
            }
          },
          adDismissed: () => {
            clearTimeout(safetyTimer);
            hooks?.resumeAudio?.();
            finish(false);
          },
          adViewed: () => {
            clearTimeout(safetyTimer);
            hooks?.resumeAudio?.();
            finish(true);
          },
          adBreakDone: placementInfo => {
            clearTimeout(safetyTimer);
            hooks?.resumeAudio?.();
            if (settled) return;
            const status = placementInfo?.breakStatus;
            if (status === 'viewed') {
              finish(true);
            } else if (status === 'dismissed') {
              finish(false);
            } else if (!rewardShown) {
              // Safe fallback when AdSense H5 ad inventory is not yet loaded/ready
              this.runMockFallback(placement, hooks, true).then(res => finish(res.rewarded, true));
            } else {
              finish(false);
            }
          },
        });
      } catch {
        clearTimeout(safetyTimer);
        hooks?.resumeAudio?.();
        this.runMockFallback(placement, hooks, true).then(res => finish(res.rewarded, true));
      }
    });
  }

  private async requestPokiRewarded(
    placement: string,
    hooks?: AdBridgeHooks
  ): Promise<AdRequestResult> {
    await this.init();
    if (typeof window === 'undefined' || !window.PokiSDK?.rewardedBreak) {
      return this.runMockFallback(placement, hooks, true);
    }

    const wasGameplay = this.gameplayActive;
    if (wasGameplay) this.gameplayStop();
    hooks?.pauseAudio?.();

    try {
      const success = await window.PokiSDK.rewardedBreak({ size: 'small' });
      return { rewarded: Boolean(success), provider: 'poki' };
    } catch {
      return { rewarded: false, provider: 'poki', usedFallback: true };
    } finally {
      hooks?.resumeAudio?.();
      if (wasGameplay) this.gameplayStart();
    }
  }

  private async requestCrazyGamesRewarded(
    placement: string,
    hooks?: AdBridgeHooks
  ): Promise<AdRequestResult> {
    await this.init();
    if (typeof window === 'undefined' || !window.CrazyGames?.SDK?.ad?.requestAd) {
      return this.runMockFallback(placement, hooks, true);
    }

    const wasGameplay = this.gameplayActive;
    if (wasGameplay) this.gameplayStop();

    return new Promise<AdRequestResult>(resolve => {
      let settled = false;
      const done = (rewarded: boolean, usedFallback = false) => {
        if (settled) return;
        settled = true;
        hooks?.resumeAudio?.();
        if (wasGameplay) this.gameplayStart();
        resolve({ rewarded, provider: 'crazygames', usedFallback });
      };

      try {
        window.CrazyGames!.SDK!.ad!.requestAd('rewarded', {
          adStarted: () => {
            hooks?.pauseAudio?.();
          },
          adFinished: () => {
            done(true);
          },
          adError: () => {
            done(false, true);
          },
        });
      } catch {
        done(false, true);
      }
    });
  }

  async requestRewarded(
    placement: AdPlacement | string,
    hooks?: AdBridgeHooks
  ): Promise<AdRequestResult> {
    const provider = this.provider;
    await this.init();

    if (provider === 'adsense') {
      return this.requestAdSenseRewarded(String(placement), hooks);
    }
    if (provider === 'poki') {
      return this.requestPokiRewarded(String(placement), hooks);
    }
    if (provider === 'crazygames') {
      return this.requestCrazyGamesRewarded(String(placement), hooks);
    }
    return this.runMockFallback(String(placement), hooks, false);
  }
}

export const AdManager = new MultiPlatformAdManager();

export function initAdPlatform(): Promise<void> {
  return AdManager.init();
}

export function notifyGameplayStart(): void {
  AdManager.gameplayStart();
}

export function notifyGameplayStop(): void {
  AdManager.gameplayStop();
}

export function installAdBridge(): void {
  if (typeof window === 'undefined') return;
  window.BidEmpireAdBridge = {
    provider: AdManager.provider,
    init: () => AdManager.init(),
    gameplayStart: () => AdManager.gameplayStart(),
    gameplayStop: () => AdManager.gameplayStop(),
    requestRewarded: (placement, hooks) => AdManager.requestRewarded(placement, hooks),
    normalizeRewardType,
  };
}
