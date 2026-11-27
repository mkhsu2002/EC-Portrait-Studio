import React, { useEffect, useState } from "react";
import type { HistoryItem, ImageResult } from "../types";
import HistoryIcon from "./icons/HistoryIcon";
import { useTranslation } from "../contexts/TranslationContext";

import { readHistoryThumbnail } from "../services/historyService";

function HistoryThumbnail({ uid, image, name }: { uid: string; image?: ImageResult; name: string }) {
  const [signedImage, setSignedImage] = useState<{ path: string; url: string }>();
  const path = image?.thumbnailPath;
  useEffect(() => {
    if (!path) return;
    let active = true;
    let url: string | undefined;
    readHistoryThumbnail(uid, path).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setSignedImage({ path, url });
    }).catch(() => { /* Keep the placeholder if the thumbnail is unavailable. */ });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [uid, path]);

  const source = path && signedImage?.path === path ? signedImage.url : image?.src;
  return source
    ? <img src={source} alt={name} className="w-16 h-16 rounded-md object-cover flex-shrink-0 border border-slate-600" loading="lazy" decoding="async" />
    : <div aria-hidden="true" className="w-16 h-16 rounded-md bg-slate-600 flex-shrink-0" />;
}

interface HistoryPanelProps {
  uid: string;
  error?: string | null;
  onDelete?: (id: string) => void;
  history: HistoryItem[];
  onRestore: (item: HistoryItem) => void;
  isLoading?: boolean;
}

const HistoryPanel: React.FC<HistoryPanelProps> = React.memo(({ history, uid, error, onRestore, onDelete, isLoading = false }) => {
  const { t, translateOption, language } = useTranslation();

  return (
    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
      <h2 className="text-2xl font-semibold mb-4 text-slate-200">{t.history.title}</h2>
      {error && <p role="status" className="py-2 text-amber-200 text-sm">{error}</p>}
      {isLoading ? (
        <p className="text-slate-500 text-center py-4">{t.history.loading}</p>
      ) : history.length === 0 ? (
        <p className="text-slate-500 text-center py-4">{t.history.empty}</p>
      ) : (
        <ul className="space-y-3 max-h-96 overflow-y-auto pr-2">
          {history.map((item, index) => {
            const styleLabel = translateOption("clothingStyle", item.formData.clothingStyle);
            const backgroundLabel = translateOption("background", item.formData.background);
            return (
              <li key={item.id || index}>
                <div className="flex items-center gap-2 group">
                  <button
                    onClick={() => onRestore(item)}
                    className="flex-1 flex items-center gap-4 p-3 rounded-lg bg-slate-700/50 hover:bg-slate-700 transition-colors text-left"
                    aria-label={t.history.restoreLabel(item.formData.productName)}
                  >
                    <HistoryThumbnail uid={uid} image={item.images[0]} name={item.formData.productName} />
                    <div className="flex-grow overflow-hidden">
                      <p className="font-semibold text-slate-200 truncate">{item.formData.productName}</p>
                      <p className="text-sm text-slate-400 truncate">{`${styleLabel}, ${backgroundLabel}`}</p>
                    </div>
                    <div className="flex-shrink-0 text-slate-500 group-hover:text-blue-400 transition-colors">
                      <HistoryIcon className="w-6 h-6" />
                    </div>
                  </button>
                  {onDelete && item.id && (
                    <button
                      onClick={() => {
                        if (item.id && window.confirm(language === 'zh' ? '要刪除此筆歷史紀錄嗎？' : 'Delete this history entry?')) onDelete(item.id);
                      }}
                      className="p-2 rounded-lg bg-slate-700/50 hover:bg-red-600/20 text-slate-400 hover:text-red-400 transition-colors flex-shrink-0"
                      aria-label="刪除紀錄"
                      title="刪除紀錄"
                    >
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                        />
                      </svg>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
});

HistoryPanel.displayName = 'HistoryPanel';

export default HistoryPanel;
