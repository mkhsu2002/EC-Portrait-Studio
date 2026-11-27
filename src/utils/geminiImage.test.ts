import { describe, expect, it } from 'vitest';
import { extractInlineImage } from './geminiImage';

describe('Gemini result boundary', () => {
  it('ignores supplied URLs and non-image types, keeping supported inline images', () => {
    expect(extractInlineImage([
      { fileData: { fileUri: 'https://example.invalid/media' } },
      { inlineData: { data: 'AQID', mimeType: 'text/html' } },
      { parts: [{ inlineData: { data: 'BAUG', mimeType: 'image/jpeg' } }] },
    ])).toEqual({ base64: 'BAUG', mimeType: 'image/jpeg' });
  });

  it('rejects URL-only output', () => {
    expect(extractInlineImage([{ fileData: { fileUri: 'https://example.invalid/media' } }])).toBeUndefined();
  });
});

import { requestGeminiImage } from './geminiImage';

describe('one request per shot', () => {
  it('passes cancellation and disables SDK retries', async () => {
    const { vi } = await import('vitest');
    const generateContent = vi.fn().mockRejectedValue(new Error('provider busy'));
    const client = { models: { generateContent } };
    const abort = new AbortController();
    await expect(requestGeminiImage(client, 'test-model', [{ text: 'sample' }], '9:16', abort.signal)).rejects.toThrow('provider busy');
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(generateContent.mock.calls[0][0].config).toMatchObject({
      abortSignal: abort.signal, httpOptions: { retryOptions: { attempts: 1 } },
      imageConfig: { aspectRatio: '9:16' },
    });
    abort.abort();
    await expect(requestGeminiImage(client, 'test-model', [], '9:16', abort.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });
});
