import {
  addDoc, collection, limit, orderBy, query, serverTimestamp,
  getDocs, getDoc, deleteDoc, doc, type DocumentData,
} from 'firebase/firestore';
import { deleteObject, getBlob, ref, uploadString } from 'firebase/storage';
import { db, storage } from '../firebase';
import type { FormDataState, HistoryItem, ImageResult, ShotLabelKey } from '../types';
import { historyFormData, historyImages, isOwnedHistoryThumbnail } from '../utils/historyPayload';
import { createThumbnail } from '../utils/imageUtils';

const historyCollection = (uid: string) => collection(db, 'users', uid, 'history');
const shotKeys = new Set<string>(['fullBody', 'medium', 'closeUp', 'specialAngle']);

function legacyImageSrc(value: unknown) {
  try {
    const url = new URL(typeof value === 'string' ? value : '');
    return url.protocol === 'https:' && url.hostname === 'firebasestorage.googleapis.com' ? url.href : '';
  } catch {
    return '';
  }
}

function normalizeImages(raw: DocumentData, uid: string): ImageResult[] {
  if (!Array.isArray(raw.images)) return [];
  return raw.images.slice(0, 4).map((image, index) => ({
    label: typeof image?.label === 'string' ? image.label : '',
    ...(shotKeys.has(image?.labelKey) ? { labelKey: image.labelKey as ShotLabelKey } : {}),
    thumbnailPath: isOwnedHistoryThumbnail(uid, image?.thumbnailPath) ? image.thumbnailPath : undefined,
    src: legacyImageSrc(raw.thumbnailUrls?.[index]) || legacyImageSrc(image?.src),
    videoSrc: null, isGeneratingVideo: false, videoError: null,
  }));
}

export const fetchUserHistory = async (uid: string): Promise<HistoryItem[]> => {
  const snapshot = await getDocs(query(historyCollection(uid), orderBy('createdAt', 'desc'), limit(5)));
  return snapshot.docs.map((record) => {
    const data = record.data();
    return {
      id: record.id,
      // Store/restore only parameters, never reference-image bytes or filenames.
      formData: historyFormData(data.formData ?? {}),
      images: normalizeImages(data, uid),
      createdAt: data.createdAt?.toMillis?.(),
    };
  });
};

export async function readHistoryThumbnail(uid: string, path: string): Promise<Blob> {
  if (!storage || !isOwnedHistoryThumbnail(uid, path)) throw new Error('Invalid history thumbnail');
  return getBlob(ref(storage, path), 512 * 1024);
}

async function deleteThumbnail(uid: string, path: string): Promise<void> {
  if (!storage || !isOwnedHistoryThumbnail(uid, path)) throw new Error('Invalid history thumbnail');
  try {
    await deleteObject(ref(storage, path));
  } catch (error) {
    if ((error as {code?: string})?.code !== 'storage/object-not-found') throw error;
  }
}

export async function addHistoryRecord(uid: string, form: FormDataState, images: ImageResult[]): Promise<HistoryItem> {
  const paths: (string | null)[] = [];
  const batch = crypto.randomUUID();
  try {
    for (const image of images.slice(0, 4)) {
      if (!storage || !image.src.startsWith('blob:')) {
        paths.push(null);
        continue;
      }
      const path = `users/${uid}/history/${batch}-${paths.length}-thumb.jpg`;
      const thumbnail = await createThumbnail(image.src, 200);
      paths.push(path);
      await uploadString(ref(storage, path), thumbnail, 'data_url');
    }
    const formData = historyFormData(form);
    const metadata = historyImages(images.slice(0, 4), paths);
    const record = await addDoc(historyCollection(uid), { formData, images: metadata, createdAt: serverTimestamp() });
    return { id: record.id, formData, images: normalizeImages({ images: metadata }, uid), createdAt: Date.now() };
  } catch (error) {
    // A failing write must not leave newly created media. Existing media is never touched.
    await Promise.allSettled(paths.filter((path): path is string => path !== null).map(path => deleteThumbnail(uid, path)));
    throw error;
  }
}

export async function deleteHistoryRecord(uid: string, recordId: string): Promise<void> {
  const recordRef = doc(historyCollection(uid), recordId);
  const snapshot = await getDoc(recordRef);
  const data = snapshot.data();
  if (data) {
    // Legacy URL-only items can be removed from the list; do not infer a deletion path from a URL.
    const paths = normalizeImages(data, uid).map(item => item.thumbnailPath).filter((p): p is string => Boolean(p));
    await Promise.all(paths.map(path => deleteThumbnail(uid, path)));
    await deleteDoc(recordRef);
  }
}
