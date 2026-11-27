import { useState, useEffect, useCallback } from 'react';
import type { HistoryItem, FormDataState, ImageResult } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { fetchUserHistory, addHistoryRecord, deleteHistoryRecord as deleteRecord } from '../services/historyService';
import { restoreHistoryForm } from '../utils/historyPayload';
import { useTranslation } from '../contexts/TranslationContext';

export const useHistory = () => {
  const { user } = useAuth();
  const { language } = useTranslation();
  const uid = user?.uid;
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (!uid) {
      setHistory([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    fetchUserHistory(uid)
      .then(records => {
        if (!cancelled) setHistory(current => [...current, ...records.filter(record => !current.some(item => item.id === record.id))].slice(0, 5));
      })
      .catch(() => {
        if (!cancelled) setError(language === 'zh' ? '無法載入歷史紀錄。' : 'History could not be loaded.');
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => { cancelled = true; };
  }, [uid, language]);

  const saveHistoryRecord = useCallback(async (form: FormDataState, images: ImageResult[]) => {
    if (!uid) return;
    setError(null);
    try {
      const item = await addHistoryRecord(uid, form, images);
      setHistory(current => [item, ...current].slice(0, 5));
    } catch {
      setError(language === 'zh' ? '圖片已產生，但歷史紀錄未儲存。請先下載圖片。' : 'Images are ready, but history was not saved. Download them now.');
    }
  }, [uid, language]);

  const deleteHistoryRecord = useCallback(async (id: string) => {
    if (!uid) return;
    setError(null);
    try {
      await deleteRecord(uid, id);
      setHistory(current => current.filter(item => item.id !== id));
    } catch {
      setError(language === 'zh' ? '無法完全刪除紀錄，請稍後重試。' : 'History could not be fully deleted. Please try again.');
    }
  }, [uid, language]);

  return { history, isLoading, error, saveHistoryRecord, deleteHistoryRecord, restoreFormDataFromHistory: restoreHistoryForm };
};
