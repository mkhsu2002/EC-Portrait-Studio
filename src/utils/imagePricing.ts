import { COMMERCE_IMAGE_MODEL, DEFAULT_IMAGE_MODEL, PRO_IMAGE_MODEL } from './geminiModels';

// Google Gemini API, standard-tier image output only. No live exchange-rate fetch.
const USD_OUTPUT_PRICE: Readonly<Record<string, number>> = {
  [DEFAULT_IMAGE_MODEL]: 0.0336, // 1K
  [COMMERCE_IMAGE_MODEL]: 0.0504, // 2K
  [PRO_IMAGE_MODEL]: 0.134, // 1K/2K
};

// Rounded from Taiwan CBC 2026-11-27 interbank close (32.935).
export const ESTIMATED_TWD_PER_USD = 33;

export function imageOutputEstimateTwd(model: string): string | undefined {
  if (!Object.hasOwn(USD_OUTPUT_PRICE, model)) return undefined;
  return (USD_OUTPUT_PRICE[model] * ESTIMATED_TWD_PER_USD).toFixed(1);
}
