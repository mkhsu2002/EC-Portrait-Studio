export const DEFAULT_IMAGE_MODEL = "gemini-3.1-flash-lite-image";
export const COMMERCE_IMAGE_MODEL = "gemini-nano-banana-2.1";
export const PRO_IMAGE_MODEL = "gemini-3-pro-image";
export const DESCRIPTION_MODEL = "gemini-3.5-flash-lite";

export function normalizeImageModel(model?: string): string {
  if (model === COMMERCE_IMAGE_MODEL) return COMMERCE_IMAGE_MODEL;
  if (model === PRO_IMAGE_MODEL || model === "gemini-3-pro-image-preview") {
    return PRO_IMAGE_MODEL;
  }

  // Old fast-model selections and missing history values use the current default.
  return DEFAULT_IMAGE_MODEL;
}
