import { GoogleGenAI } from '@google/genai';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestCommerceImage } from './geminiImage';
import { COMMERCE_IMAGE_MODEL, normalizeImageModel } from './geminiModels';
import { historyFormData, restoreHistoryForm } from './historyPayload';

afterEach(() => vi.unstubAllGlobals());

describe('Nano Banana 2.1', () => {
  it('keeps the same model ID when a 2.1 history record is restored', () => {
    const form = restoreHistoryForm(historyFormData({ imageModel: COMMERCE_IMAGE_MODEL }));
    expect(normalizeImageModel(form.imageModel)).toBe('gemini-nano-banana-2.1');
  });

  it('serializes the exact model, ordered references, 2K and retention opt-out with the pinned SDK', async () => {
    const fetch = vi.fn(async (_resource: Request) => new Response(JSON.stringify({
      id: 'mock-result', status: 'completed', steps: [
        { type: 'model_output', content: [{ type: 'image', data: 'AQID', mime_type: 'image/png' }] },
      ],
    }), { headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    const client = new GoogleGenAI({ apiKey: 'local-test-only' });
    expect(await requestCommerceImage(client, [
      { inlineData: { mimeType: 'image/jpeg', data: 'RkFDRQ==' } },
      { inlineData: { mimeType: 'image/png', data: 'UFJPRFVDVA==' } },
      { text: 'Use the supplied references.' },
    ], '9:16')).toEqual({ base64: 'AQID', mimeType: 'image/png' });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [request] = fetch.mock.calls[0];
    expect(request.url).toMatch(/\/v1beta\/interactions$/);
    expect(await request.json()).toMatchObject({
      model: 'gemini-nano-banana-2.1',
      input: [
        { type: 'image', mime_type: 'image/jpeg', data: 'RkFDRQ==' },
        { type: 'image', mime_type: 'image/png', data: 'UFJPRFVDVA==' },
        { type: 'text', text: 'Use the supplied references.' },
      ],
      response_format: { type: 'image', aspect_ratio: '9:16', image_size: '2K' },
      background: false, store: false,
    });
  });

  it('rejects a URL-only output and does not retry', async () => {
    const create = vi.fn().mockResolvedValue({ output_image: { uri: 'https://example.invalid', mime_type: 'image/png' } });
    await expect(requestCommerceImage({ interactions: { create } }, [{ text: 'Example' }], '1:1')).rejects.toThrow('embedded image');
    expect(create).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ model: COMMERCE_IMAGE_MODEL }), expect.objectContaining({ maxRetries: 0 }));
  });
});
