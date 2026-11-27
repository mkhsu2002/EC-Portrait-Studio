import { describe, expect, it } from 'vitest';
import { historyFormData, historyImages, isOwnedHistoryThumbnail, restoreHistoryForm } from './historyPayload';

describe('history storage boundary', () => {
  it('omits generated original bytes, object URLs and uploaded source names', () => {
    const source = { data: 'raw-reference-bytes', mimeType: 'image/jpeg', name: 'customer-private.jpg' };
    const form = historyFormData({ faceImage: source, angleImage: source, imageModel: 'gemini-3-pro-image-preview' });
    const images = historyImages([
      { src: 'blob:preview', base64: 'full-generated-image', blobUrl: 'blob:preview', label: 'Full', labelKey: 'fullBody',
        videoSrc: 'blob:video', videoError: null, isGeneratingVideo: false },
    ], [null]);
    const payload = JSON.stringify({ form, images });
    expect(payload).not.toMatch(/raw-reference|customer-private|full-generated|blob:/);
    expect(form.imageModel).toBe('gemini-3-pro-image');
    expect(restoreHistoryForm(form).angleImage).toBeNull();
    expect(images).toEqual([{label: 'Full', labelKey: 'fullBody', thumbnailPath: null}]);
  });
  it('only accepts owned identifiers generated for history thumbnails', () => {
    const path = 'users/fake-a/history/00000000-0000-4000-8000-000000000000-0-thumb.jpg';
    expect(isOwnedHistoryThumbnail('fake-a', path)).toBe(true);
    expect(isOwnedHistoryThumbnail('fake-b', path)).toBe(false);
    expect(isOwnedHistoryThumbnail('fake-a', 'users/fake-a/history/../private.jpg')).toBe(false);
  });
});
