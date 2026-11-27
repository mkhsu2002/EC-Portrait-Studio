import { Modality, type GoogleGenAI, type Part } from "@google/genai";
import type { GeminiImagePart } from '../types/api';

const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);

// Image generation returns inline bytes. Never follow or authenticate a response-provided URL.
export function extractInlineImage(parts: readonly GeminiImagePart[]): { base64: string; mimeType: string } | undefined {
  for (const part of parts) {
    const mimeType = part.inlineData?.mimeType ?? 'image/png';
    if (part.inlineData?.data && imageTypes.has(mimeType)) {
      return { base64: part.inlineData.data, mimeType };
    }
    for (const nested of part.parts ?? []) {
      const nestedMime = nested.inlineData?.mimeType ?? 'image/png';
      if (nested.inlineData?.data && imageTypes.has(nestedMime)) {
        return { base64: nested.inlineData.data, mimeType: nestedMime };
      }
    }
  }
}

export async function requestGeminiImage(
  client: { models: Pick<GoogleGenAI["models"], "generateContent"> },
  model: string,
  parts: Part[],
  aspectRatio: string,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const response = await client.models.generateContent({
    model,
    contents: [{ role: 'user', parts }],
    config: {
      abortSignal: signal,
      httpOptions: { retryOptions: { attempts: 1 } },
      responseModalities: [Modality.IMAGE],
      imageConfig: { aspectRatio },
    },
  });
  signal?.throwIfAborted();
  return response;
}
