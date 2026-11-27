import type { FormDataState, HistoryFormData, ImageResult } from '../types';
import { normalizeImageModel } from './geminiModels';

export function historyFormData(data: Partial<FormDataState>): HistoryFormData {
  const metadata = (input: FormDataState['faceImage']) => input
    ? { name: '', mimeType: input.mimeType, hasData: Boolean(input.data) }
    : null;
  const text = (field: unknown) => typeof field === 'string' ? field : '';
  return {
    productName: text(data.productName), clothingStyle: text(data.clothingStyle),
    clothingSeason: text(data.clothingSeason), modelGender: text(data.modelGender),
    background: text(data.background), expression: text(data.expression),
    pose: text(data.pose), lighting: text(data.lighting),
    aspectRatio: text(data.aspectRatio), imageModel: normalizeImageModel(text(data.imageModel)),
    additionalDescription: text(data.additionalDescription),
    faceImage: metadata(data.faceImage ?? null), objectImage: metadata(data.objectImage ?? null),
    poseImage: metadata(data.poseImage ?? null), expressionImage: metadata(data.expressionImage ?? null),
    angleImage: metadata(data.angleImage ?? null),
  };
}

export function isOwnedHistoryThumbnail(uid: string, path: unknown): path is string {
  const prefix = `users/${uid}/history/`;
  return typeof path === 'string' && path.startsWith(prefix)
    && /^[a-f0-9-]{36}-[0-3]-thumb\.jpg$/.test(path.slice(prefix.length));
}

export function historyImages(images: ImageResult[], paths: (string | null)[]) {
  return images.map((img, index) => ({
    label: img.label,
    ...(img.labelKey ? { labelKey: img.labelKey } : {}),
    thumbnailPath: paths[index] ?? null,
  }));
}

export function restoreHistoryForm(data: HistoryFormData): FormDataState {
  return {
    ...data,
    imageModel: normalizeImageModel(data.imageModel),
    faceImage: null, objectImage: null, poseImage: null, expressionImage: null, angleImage: null,
  };
}
