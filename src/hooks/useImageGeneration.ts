import { useState, useCallback, useEffect, useRef } from 'react';
import type { FormDataState, ImageResult, ShotLabelKey } from '../types';
import { useApi } from '../contexts/ApiContext';
import { useTranslation } from '../contexts/TranslationContext';
import { handleError } from '../utils/errorHandler';

function releaseImage(image: ImageResult) {
  if (image.blobUrl) URL.revokeObjectURL(image.blobUrl);
  if (image.videoSrc?.startsWith('blob:')) URL.revokeObjectURL(image.videoSrc);
}

export function useImageGeneration() {
  const { generateImage } = useApi();
  const { translateShotLabel, t } = useTranslation();
  const [activeShot, setActiveShot] = useState<ShotLabelKey | null>(null);
  const [failure, setFailure] = useState<{ shot: ShotLabelKey; message: string; form: FormDataState; newSeries: boolean } | null>(null);
  const [images, setImages] = useState<ImageResult[]>([]);
  const saved = useRef<ImageResult[]>([]);
  const inFlight = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    inFlight.current?.abort();
    inFlight.current = null;
    setActiveShot(null);
  }, []);

  const reset = useCallback(() => {
    cancel();
    saved.current.forEach(releaseImage);
    saved.current = [];
    setImages([]);
    setFailure(null);
  }, [cancel]);

  const generate = useCallback(async (form: FormDataState, shot: ShotLabelKey, newSeries: boolean) => {
    if (inFlight.current) return;
    const controller = new AbortController();
    inFlight.current = controller;
    setActiveShot(shot);
    setFailure(null);
    try {
      const image = await generateImage(form, shot, translateShotLabel(shot), controller.signal);
      if (controller.signal.aborted || inFlight.current !== controller) {
        releaseImage(image);
        return;
      }
      const toReplace = saved.current.filter(item => newSeries || item.labelKey === shot);
      toReplace.forEach(releaseImage);
      saved.current = [...saved.current.filter(item => !toReplace.includes(item)), image];
      setImages(saved.current);
      return image;
    } catch (error) {
      if (!controller.signal.aborted && inFlight.current === controller) {
        const mapped = handleError(error);
        setFailure({ shot, form, newSeries, message: mapped.userMessage || t.errors.general });
      }
    } finally {
      if (inFlight.current === controller) {
        inFlight.current = null;
        setActiveShot(null);
      }
    }
  }, [generateImage, t, translateShotLabel]);

  useEffect(() => () => {
    inFlight.current?.abort();
    inFlight.current = null;
    saved.current.forEach(releaseImage);
    saved.current = [];
  }, []);

  return { generate, cancel, reset, images, failure, activeShot, isLoading: activeShot !== null };
}
