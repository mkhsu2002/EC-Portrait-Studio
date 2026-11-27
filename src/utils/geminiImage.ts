import { Modality, type GoogleGenAI, type Part } from "@google/genai";
import type { GeminiImagePart } from '../types/api';
import { COMMERCE_IMAGE_MODEL } from './geminiModels';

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

export async function requestCommerceImage(
  client: { interactions: Pick<GoogleGenAI["interactions"], "create"> },
  parts: Part[],
  aspectRatio: string,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const input = parts.map(part => {
    if (part.text) return { type: 'text' as const, text: part.text };
    const image = part.inlineData;
    if (!image?.data || !image.mimeType || !imageTypes.has(image.mimeType)) {
      throw new Error('Nano Banana 2.1 requires inline PNG, JPEG, or WebP references.');
    }
    return { type: 'image' as const, mime_type: image.mimeType, data: image.data };
  });
  const result = await client.interactions.create({
    api_version: 'v1beta',
    model: COMMERCE_IMAGE_MODEL,
    input,
    response_format: { type: 'image', aspect_ratio: aspectRatio, image_size: '2K' },
    background: false,
    store: false,
  }, { signal, maxRetries: 0 });
  signal?.throwIfAborted();

  const image = result.output_image;
  if (!image?.data || !image.mime_type || !imageTypes.has(image.mime_type)) {
    throw new Error('Gemini did not return an embedded image.');
  }
  return { base64: image.data, mimeType: image.mime_type };
}
