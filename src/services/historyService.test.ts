import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addHistoryRecord, deleteHistoryRecord, fetchUserHistory } from './historyService';

const fake = vi.hoisted(() => ({
  addDoc: vi.fn(), deleteDoc: vi.fn(), getDoc: vi.fn(), getDocs: vi.fn(),
  deleteObject: vi.fn(), uploadString: vi.fn(), createThumbnail: vi.fn(),
}));
vi.mock('../firebase', () => ({ db: {}, storage: {} }));
vi.mock('firebase/firestore', () => ({
  ...fake, collection: () => 'history', doc: (_: unknown, id: string) => id,
  limit: vi.fn(), orderBy: vi.fn(), query: vi.fn(), serverTimestamp: () => 'server-time',
}));
vi.mock('firebase/storage', () => ({ ...fake, ref: (_: unknown, path: string) => path, getBlob: vi.fn() }));
vi.mock('../utils/imageUtils', () => ({ createThumbnail: fake.createThumbnail }));

const uid = 'test-owner';
const image = { src: 'blob:image', base64: 'synthetic-original', label: 'Full', videoSrc: null, videoError: null, isGeneratingVideo: false };
const form = { productName: 'sample' } as Parameters<typeof addHistoryRecord>[1];
const path = 'users/test-owner/history/00000000-0000-4000-8000-000000000000-0-thumb.jpg';
beforeEach(() => {
  vi.resetAllMocks();
  fake.createThumbnail.mockResolvedValue('data:image/jpeg;base64,c3ludGhldGlj');
  fake.addDoc.mockResolvedValue({ id: 'new-id' });
});

describe('history lifecycle with mocked Firebase', () => {
  it('returns a real record ID with no original image data in stored payload', async () => {
    const result = await addHistoryRecord(uid, form, [image]);
    expect(result.id).toBe('new-id');
    expect(fake.uploadString).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(fake.addDoc.mock.calls)).not.toContain('synthetic-original');
    expect(result.images[0].thumbnailPath).toMatch(/^users\/test-owner\/history\//);
  });
  it('attempts rollback of newly uploaded thumbnail if saving history fails', async () => {
    fake.addDoc.mockRejectedValueOnce(new Error('offline'));
    await expect(addHistoryRecord(uid, form, [image])).rejects.toThrow('offline');
    expect(fake.deleteObject).toHaveBeenCalledWith(fake.uploadString.mock.calls[0][0]);
  });
  it('deletes only owned thumbnail paths and keeps the record on a storage error', async () => {
    fake.getDoc.mockResolvedValue({ data: () => ({ images: [
      { thumbnailPath: path }, { thumbnailPath: path.replace(uid, 'someone-else') },
    ] }) });
    fake.deleteObject.mockRejectedValueOnce(new Error('offline'));
    await expect(deleteHistoryRecord(uid, 'id')).rejects.toThrow('offline');
    expect(fake.deleteDoc).not.toHaveBeenCalled();
    fake.deleteObject.mockRejectedValueOnce({code: 'storage/object-not-found'});
    await deleteHistoryRecord(uid, 'id');
    expect(fake.deleteObject.mock.calls).toEqual([[path], [path]]);
    expect(fake.deleteDoc).toHaveBeenCalledWith('id');
  });
  it('reads legacy records without copying stored base64 into the app state', async () => {
    fake.getDocs.mockResolvedValue({ docs: [{ id: 'legacy', data: () => ({
      formData: { imageModel: 'gemini-3-pro-image-preview' },
      images: [{ label: 'Full', base64: 'synthetic-original', src: 'https://firebasestorage.googleapis.com/legacy' }],
    }) }] });
    const [record] = await fetchUserHistory(uid);
    expect(record.formData.imageModel).toBe('gemini-3-pro-image');
    expect(record.images[0].src).toContain('firebasestorage.googleapis.com');
    expect(record.images[0]).not.toHaveProperty('base64');
  });
});
