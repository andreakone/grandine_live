/**
 * AdMob integration — native only.
 * On web (browser) all calls are no-ops.
 */
import { Capacitor } from "@capacitor/core";

// Replace with your real AdMob IDs from admob.google.com
const PROD_BANNER_ID = import.meta.env.VITE_ADMOB_BANNER_ID ?? "ca-app-pub-3940256099942544/6300978111";
const PROD_INTERSTITIAL_ID = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID ?? "ca-app-pub-3940256099942544/1033173712";

// Google's official test IDs (safe — no ban risk)
const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
const TEST_INTERSTITIAL_ID = "ca-app-pub-3940256099942544/1033173712";

const USE_TEST = import.meta.env.DEV || !import.meta.env.VITE_ADMOB_BANNER_ID;

function bannerId() { return USE_TEST ? TEST_BANNER_ID : PROD_BANNER_ID; }
function interstitialId() { return USE_TEST ? TEST_INTERSTITIAL_ID : PROD_INTERSTITIAL_ID; }

function isNative(): boolean {
  try { return Capacitor.isNativePlatform(); } catch { return false; }
}

let initialized = false;
let bannerVisible = false;
let lastInterstitialAt = 0;
const MIN_GAP_MS = 60_000;

export async function initAds(): Promise<void> {
  if (!isNative() || initialized) return;
  try {
    const { AdMob } = await import("@capacitor-community/admob");
    await AdMob.initialize({ initializeForTesting: USE_TEST });
    initialized = true;
  } catch (err) {
    console.warn("[ads] init failed", err);
  }
}

export async function showBanner(): Promise<void> {
  if (!isNative()) return;
  if (!initialized) await initAds();
  if (bannerVisible) return;
  try {
    const { AdMob, BannerAdPosition, BannerAdSize } = await import("@capacitor-community/admob");
    await AdMob.showBanner({
      adId: bannerId(),
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: USE_TEST,
    });
    bannerVisible = true;
  } catch (err) {
    console.warn("[ads] showBanner failed", err);
  }
}

export async function hideBanner(): Promise<void> {
  if (!isNative() || !bannerVisible) return;
  try {
    const { AdMob } = await import("@capacitor-community/admob");
    await AdMob.removeBanner();
    bannerVisible = false;
  } catch (err) {
    console.warn("[ads] hideBanner failed", err);
  }
}

export async function showInterstitialNow(): Promise<void> {
  if (!isNative()) return;
  const now = Date.now();
  if (now - lastInterstitialAt < MIN_GAP_MS) return;
  try {
    if (!initialized) await initAds();
    const { AdMob } = await import("@capacitor-community/admob");
    await AdMob.prepareInterstitial({ adId: interstitialId(), isTesting: USE_TEST });
    await AdMob.showInterstitial();
    lastInterstitialAt = Date.now();
  } catch (err) {
    console.warn("[ads] interstitial failed", err);
  }
}
