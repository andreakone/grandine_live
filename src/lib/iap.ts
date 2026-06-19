/**
 * Play Billing bridge for "pro_unlock" (€2.99 one-time).
 * Delegates to a custom Capacitor plugin registered as "PlayBilling".
 * See ANDROID_BUILD.md for the native Kotlin implementation.
 */
import { Capacitor, registerPlugin } from "@capacitor/core";

interface PlayBillingPlugin {
  purchase(opts: { productId: string }): Promise<{
    purchaseToken: string;
    orderId: string;
    productId: string;
  }>;
  restore(): Promise<{
    purchases: Array<{ purchaseToken: string; productId: string; orderId: string }>;
  }>;
}

const PlayBilling = registerPlugin<PlayBillingPlugin>("PlayBilling");

export type PurchaseResult =
  | { status: "ok"; purchaseToken: string; orderId: string }
  | { status: "unsupported" }
  | { status: "error"; message: string };

export async function purchasePro(): Promise<PurchaseResult> {
  if (!Capacitor.isNativePlatform()) return { status: "unsupported" };
  try {
    const res = await PlayBilling.purchase({ productId: "pro_unlock" });
    return { status: "ok", purchaseToken: res.purchaseToken, orderId: res.orderId };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : String(err) };
  }
}

export async function restorePurchases(): Promise<
  Array<{ purchaseToken: string; productId: string; orderId: string }>
> {
  if (!Capacitor.isNativePlatform()) return [];
  try {
    const res = await PlayBilling.restore();
    return res.purchases ?? [];
  } catch {
    return [];
  }
}
