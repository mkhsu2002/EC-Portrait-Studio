import type { GoogleGenAI } from "@google/genai";

export async function generatePortraitCinemagraph(
  client: { interactions: Pick<GoogleGenAI["interactions"], "create"> },
  imageBytes: string,
  mimeType: string,
  aspectRatio: string,
  signal?: AbortSignal
): Promise<{ data: string }> {
  if (aspectRatio !== "16:9" && aspectRatio !== "9:16") {
    throw new Error("Video aspect ratio must be 16:9 or 9:16.");
  }
  if (mimeType !== "image/png" && mimeType !== "image/jpeg" && mimeType !== "image/webp") {
    throw new Error("Gemini video requires a PNG, JPEG, or WebP image.");
  }
  signal?.throwIfAborted();
  const interaction = await client.interactions.create({
    api_version: "v1beta",
    model: "gemini-omni-1.2-flash",
    input: [
      { type: "image", data: imageBytes, mime_type: mimeType },
      { type: "text", text: "Use the supplied portrait as the opening frame. Keep the subject, framing and camera fixed. Make a subtle cinemagraph with slight movement in the hair and clothing from a gentle breeze." },
    ],
    response_format: { type: "video", aspect_ratio: aspectRatio, resolution: "720p", duration: "6s" },
    background: false,
    store: false,
  }, { signal, maxRetries: 0 });
  signal?.throwIfAborted();
  const video = interaction.output_video;
  if (!video?.data || (video.mime_type && video.mime_type !== "video/mp4")) {
    throw new Error("Gemini did not return an MP4 video.");
  }
  return { data: video.data };
}
