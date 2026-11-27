import { describe, expect, it } from "vitest";
import { IMAGE_MODELS } from "../constants";
import { handleError, ErrorType } from "./errorHandler";
import { DESCRIPTION_MODEL, normalizeImageModel } from "./geminiModels";
import { isRetryableError } from "./retry";

describe("Gemini migration", () => {
  it("offers current image models and migrates old history", () => {
    expect(IMAGE_MODELS).toEqual(["gemini-3.1-flash-lite-image", "gemini-nano-banana-2.1", "gemini-3-pro-image"]);
    expect(normalizeImageModel("gemini-2.5-flash-image")).toBe(IMAGE_MODELS[0]);
    expect(normalizeImageModel()).toBe(IMAGE_MODELS[0]);
    expect(normalizeImageModel("gemini-3-pro-image-preview")).toBe(IMAGE_MODELS[2]);
    expect(normalizeImageModel(IMAGE_MODELS[1])).toBe(IMAGE_MODELS[1]);
    expect(normalizeImageModel(IMAGE_MODELS[2])).toBe(IMAGE_MODELS[2]);
    expect(DESCRIPTION_MODEL).toBe("gemini-3.5-flash-lite");
  });

  it.each([[429, ErrorType.QUOTA], [403, ErrorType.AUTH], [404, ErrorType.API]])(
    "classifies Gemini HTTP %s without retrying or exposing provider details",
    (status, expectedType) => {
      const error = Object.assign(new Error("rate limit; private upstream details"), { name: "ApiError", status });
      const result = handleError(error);
      expect(result.type).toBe(expectedType);
      expect(result.retryable).toBe(false);
      expect(result.message).not.toContain("private upstream details");
      expect(result.originalError).toBeUndefined();
      expect(isRetryableError(error)).toBe(false);
    }
  );
});
