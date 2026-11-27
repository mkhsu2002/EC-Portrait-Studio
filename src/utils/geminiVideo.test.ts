import { describe, expect, it, vi } from "vitest";
import { generatePortraitCinemagraph } from "./geminiVideo";

describe("portrait to video", () => {
  it("sends one Omni request using the selected aspect ratio", async () => {
    const create = vi.fn().mockResolvedValue({ output_video: { data: "AQID", mime_type: "video/mp4" } });
    await expect(generatePortraitCinemagraph({ interactions: { create } }, "AQID", "image/png", "9:16")).resolves.toEqual({ data: "AQID" });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      model: "gemini-omni-1.2-flash",
      api_version: "v1beta",
      response_format: expect.objectContaining({ aspect_ratio: "9:16" }),
    }), expect.objectContaining({ maxRetries: 0 }));
  });

  it("rejects unsupported ratios before calling Gemini", async () => {
    const create = vi.fn();
    await expect(generatePortraitCinemagraph({ interactions: { create } }, "AQID", "image/png", "4:3")).rejects.toThrow("aspect ratio");
    expect(create).not.toHaveBeenCalled();
  });
});
