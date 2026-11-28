import React, { useState, useCallback, useEffect } from 'react';
import { useTranslation } from '../contexts/TranslationContext';
import { useApiKey } from '../contexts/ApiKeyContext';

interface ApiKeyInputProps {
  onClose?: () => void;
  showOnMount?: boolean; // 是否在掛載時自動顯示
}

const ApiKeyInput: React.FC<ApiKeyInputProps> = ({ onClose, showOnMount = false }) => {
  const { language } = useTranslation();
  const zh = language === 'zh';
  const { setManualApiKey, clearManualApiKey, getApiKeySource, isApiKeyAvailable, rememberedInTab, stopRemembering } = useApiKey();
  const [remember, setRemember] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [isVisible, setIsVisible] = useState(showOnMount);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const currentSource = getApiKeySource();

  // 如果沒有 API Key 且 showOnMount 為 true，自動顯示對話框
  useEffect(() => {
    if (showOnMount && !isApiKeyAvailable()) {
      setIsVisible(true);
    }
  }, [showOnMount]); // 移除 isApiKeyAvailable，因為它是函數

  const handleClose = useCallback(() => {
    setIsVisible(false);
    setError(null);
    setSuccess(false);
    setApiKey('');
    setShowPassword(false);
    setRemember(false);
    setStorageUnavailable(false);
    onClose?.();
  }, [onClose]);

  const handleSave = () => {
    setError(null);
    setSuccess(false);
    setStorageUnavailable(false);
    const trimmedKey = apiKey.replace(/\s+/g, '');
    if (!trimmedKey) {
      setError(zh ? '請輸入 API Key' : 'Enter your API key.');
      return;
    }
    if (trimmedKey.length < 20) {
      setError(zh ? 'API Key 看起來不完整，請確認已複製完整金鑰' : 'This key looks incomplete. Check that you copied the full value.');
      return;
    }
    const savedInTab = setManualApiKey(trimmedKey, remember);
    setApiKey('');
    setShowPassword(false);
    setRemember(false);
    if (remember && !savedInTab) {
      setStorageUnavailable(true);
      return;
    }
    setSuccess(true);
  };

  const handleClear = () => {
    clearManualApiKey();
    setSuccess(false);
    setStorageUnavailable(false);
    setApiKey('');
    setShowPassword(false);
    setRemember(false);
    setError(null);
  };

  // 如果不需要顯示模態對話框，顯示小按鈕
  if (!isVisible) {
    return (
      <div className="relative">
        <button
          onClick={() => setIsVisible(true)}
          className="bg-slate-800/50 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-slate-700 transition-colors flex items-center gap-2"
          title={currentSource === 'manual' ? (zh ? '金鑰已設定，尚未驗證' : 'Key set, not verified') : (zh ? '設定 API Key' : 'Set API key')}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
            />
          </svg>
          {currentSource === 'manual' ? (
            <span className="text-green-400">{rememberedInTab ? (zh ? 'API Key 已暫存' : 'API key saved in tab') : (zh ? 'API Key 已設定' : 'API key set')}</span>
          ) : (
            <span>{zh ? '設定 API Key' : 'Set API key'}</span>
          )}
        </button>
      </div>
    );
  }

  // 全螢幕模態對話框
  return (
    <>
      {/* 背景遮罩 */}
      <div 
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={handleClose}
      >
        {/* 對話框內容 */}
        <div 
          className="bg-gradient-to-br from-purple-900/95 via-purple-800/95 to-indigo-900/95 rounded-2xl shadow-2xl max-w-md w-full p-8 relative border border-purple-700/50"
          onClick={(e) => e.stopPropagation()}
        >
          {/* 關閉按鈕 */}
          <button
            onClick={handleClose}
            className="absolute top-4 right-4 text-purple-200 hover:text-white transition-colors"
            aria-label={zh ? '關閉' : 'Close'}
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* 鑰匙圖標 */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-400 to-indigo-500 rounded-2xl flex items-center justify-center shadow-lg">
              <svg
                className="w-12 h-12 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z"
                />
              </svg>
            </div>
          </div>

          {/* 標題 */}
          <h2 className="text-2xl font-bold text-white text-center mb-4">
            {zh ? '設定 Gemini API Key' : 'Set up Gemini API'}
          </h2>

          {/* 說明文字 */}
          <div className="space-y-2 mb-6 text-center">
            <p className="text-purple-100 text-sm">
              {zh ? '請使用自己的 Gemini API Key，文字和影像共用同一把。' : 'Use your own Gemini API key for both text and images.'}
            </p>
            <p className="text-purple-100 text-sm">
              {zh ? '預設只在本頁使用，重新整理就要重輸。只有呼叫 Gemini 時才會傳給 Google。' : 'By default, refreshing clears your key. It is sent to Google only when calling Gemini.'}
            </p>
          </div>

          {/* API Key 輸入框 */}
          <div className="mb-6">
            <label className="block text-purple-200 text-sm font-medium mb-2">
              GEMINI API KEY
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="off"
                aria-label="Gemini API Key"
                spellCheck={false}
                value={apiKey}
                onChange={(e) => {
                  setApiKey(e.target.value);
                  setError(null);
                  setSuccess(false);
                  setStorageUnavailable(false);
                }}
                placeholder={zh ? '輸入您的 Gemini API Key' : 'Enter your Gemini API key'}
                className="w-full bg-purple-900/50 border border-purple-600/50 rounded-lg px-4 py-3 text-white placeholder-purple-300/50 focus:ring-2 focus:ring-purple-400 focus:border-purple-400 focus:outline-none transition-all"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSave();
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300 hover:text-white transition-colors"
                aria-label={showPassword ? "隱藏" : "顯示"}
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.906 5.06l-3.59-3.59" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <label className="mb-2 flex gap-2 text-sm font-medium text-purple-100">
            <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
            {zh ? '在此分頁暫存金鑰' : 'Remember this key in this tab'}
          </label>
          <p className="mb-4 text-xs text-purple-200">
            {zh
              ? '勾選並儲存後，同一分頁重整可沿用，最長 8 小時。不跨裝置同步。瀏覽器可能還原分頁，請勿在共用裝置啟用。'
              : 'After saving, this tab can restore your key for up to 8 hours. It does not sync across devices. Browsers may restore tabs; do not enable on shared devices.'}
          </p>

          {currentSource === 'manual' && (
            <p className="mb-4 text-sm text-purple-100">
              {rememberedInTab
                ? (zh ? '目前已在此分頁暫存，尚未驗證。' : 'Saved in this tab, not verified.')
                : (zh ? '目前已設定，尚未驗證。' : 'Key set, not verified.')}
            </p>
          )}

          {storageUnavailable && (
            <p role="status" className="mb-4 text-sm text-amber-200">
              {zh ? '瀏覽器無法暫存。金鑰僅在目前頁面有效。' : 'Tab storage is unavailable. Your key works on this page only until refresh.'}
            </p>
          )}

          {/* 錯誤訊息 */}
          {error && (
            <div className="mb-4 bg-red-500/20 border border-red-500/50 text-red-200 text-sm px-4 py-2 rounded-lg">
              {error}
            </div>
          )}

          {/* 成功訊息 */}
          {success && (
            <div className="mb-4 bg-green-500/20 border border-green-500/50 text-green-200 text-sm px-4 py-2 rounded-lg">
              {zh ? '金鑰已設定。' : 'Key set.'}{' '}
              <button type="button" className="underline" onClick={handleClose}>{zh ? '完成' : 'Done'}</button>
            </div>
          )}

          {/* 開始使用按鈕 */}
          <button
            onClick={handleSave}
            className="w-full bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-600 hover:to-indigo-600 text-white font-semibold py-3 px-6 rounded-lg transition-all shadow-lg hover:shadow-xl transform hover:scale-[1.02] active:scale-[0.98] mb-4"
          >
            {zh ? '儲存金鑰' : 'Save key'}
          </button>

          {rememberedInTab && (
            <button type="button" onClick={stopRemembering} className="mb-4 w-full text-purple-100 underline">
              {zh ? '停止暫存（本頁仍可用）' : 'Stop remembering (keep on this page)'}
            </button>
          )}
          {currentSource === 'manual' && (
            <button type="button" onClick={handleClear} className="mb-4 w-full text-purple-100 underline">
              {zh ? '清除金鑰' : 'Clear key'}
            </button>
          )}

          {/* 取得 API Key 連結 */}
          <div className="text-center">
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-purple-200 hover:text-white text-sm underline transition-colors"
            >
              {zh ? '前往 Google AI Studio 取得金鑰' : 'Get a key in Google AI Studio'}
            </a>
          </div>
        </div>
      </div>
    </>
  );
};

export default ApiKeyInput;
