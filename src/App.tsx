import type { FormDataState, ShotLabelKey } from './types';
import React, { useState, useEffect, lazy, Suspense } from 'react';
import Header from './components/Header';
import AuthGate from './components/AuthGate';
import ErrorBoundary from './components/ErrorBoundary';
import SpinnerIcon from './components/icons/SpinnerIcon';
import { useAuth } from './contexts/AuthContext';
import { TranslationProvider, useTranslation } from './contexts/TranslationContext';
import { ApiKeyProvider, useApiKey } from './contexts/ApiKeyContext';
import { ApiProvider, useApi } from './contexts/ApiContext';
import ApiKeyInput from './components/ApiKeyInput';
import { buildDisplayPrompt } from './utils/promptBuilder';
import { validateFormData } from './utils/validation';
import { useDebounce } from './hooks/useDebounce';
import { useFormData } from './hooks/useFormData';
import { useImageGeneration } from './hooks/useImageGeneration';
import { useHistory } from './hooks/useHistory';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { handleError, logError } from './utils/errorHandler';
import FirebaseErrorDisplay from './components/FirebaseErrorDisplay';
import ErrorToast from './components/ErrorToast';
import { firebaseDiagnostics } from './firebase';

// 程式碼分割：延遲載入主要組件
const PromptForm = lazy(() => import('./components/PromptForm'));
const PromptDisplay = lazy(() => import('./components/PromptDisplay'));
const HistoryPanel = lazy(() => import('./components/HistoryPanel'));

// Loading 組件
const ComponentLoader: React.FC = () => (
  <div className="flex items-center justify-center p-8">
    <SpinnerIcon className="w-8 h-8 animate-spin text-blue-500" />
  </div>
);

const AppContent: React.FC = () => {
  const { user, initializing } = useAuth();
  const { t, language, translateShotLabel } = useTranslation();
  const api = useApi();
  const { isApiKeyAvailable } = useApiKey();

  // 使用自訂 Hooks 管理狀態
  const formDataHook = useFormData();
  const { formData } = formDataHook;
  const imageGeneration = useImageGeneration();
  const [series, setSeries] = useState<FormDataState | null>(null);
  const history = useHistory();

  const [generatedPrompt, setGeneratedPrompt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);

  // 使用防抖動處理 prompt 生成，減少不必要的重新計算
  const debouncedFormData = useDebounce(formData, 500);

  useEffect(() => {
    // 此詠唱僅用於顯示和複製。
    // 實際的生成邏輯會為每個鏡頭使用獨立的詠唱。
    const prompt = buildDisplayPrompt(debouncedFormData);
    setGeneratedPrompt(prompt);
  }, [debouncedFormData]);

  // 檢查是否需要顯示 API Key 設定對話框
  useEffect(() => {
    if (user && !initializing && !isApiKeyAvailable()) {
      // 延遲顯示，讓頁面先載入
      const timer = setTimeout(() => {
        setShowApiKeyModal(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [user, initializing]); // 移除 isApiKeyAvailable，因為它是函數

  // 處理檔案變更錯誤
  const handleFileChangeWithError = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      await formDataHook.handleFileChange(e);
      setError(null);
      setShowErrorToast(false);
    } catch (err) {
      const appError = handleError(err);
      const errorMessage = appError.userMessage || appError.message;
      setError(errorMessage);
      setShowErrorToast(true);
    }
  };

  const runShot = async (shot: ShotLabelKey, source: FormDataState, newSeries: boolean) => {
    if (imageGeneration.isLoading) return;
    setError(null);
    setShowErrorToast(false);
    const validation = validateFormData(source);
    if (!validation.valid) {
      setError(Object.values(validation.errors)[0] || t.errors.general);
      return;
    }
    if (!user || !api.checkApiKeyAvailable()) {
      setError(user ? t.errors.missingApiKey : t.errors.mustLogin);
      return;
    }
    const image = await imageGeneration.generate(source, shot, newSeries);
    if (!image) return;
    if (newSeries) setSeries(source);
    void history.saveHistoryRecord(source, [image]);
  };
  const handleGenerate = () => runShot('fullBody', formData, true);

  const handleRestoreHistory = (item: typeof history.history[0]) => {
    const restored = history.restoreFormDataFromHistory(item.formData);
    formDataHook.setFormData(restored);
    imageGeneration.reset();
    setSeries(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteHistory = async (recordId: string) => {
    try {
      await history.deleteHistoryRecord(recordId);
    } catch (error) {
      const appError = handleError(error);
      setError(appError.userMessage || appError.message);
    }
  };

  // 鍵盤快捷鍵支援（放在 handleGenerate 定義之後）
  useKeyboardShortcuts({
    'ctrl+enter': handleGenerate,
    'meta+enter': handleGenerate,
  });

  // 檢查 Firebase 初始化狀態
  if (firebaseDiagnostics.hasInitializationError || firebaseDiagnostics.missingVars.length > 0) {
    return (
      <FirebaseErrorDisplay
        missingVars={firebaseDiagnostics.missingVars}
        initializationError={
          firebaseDiagnostics.hasInitializationError
            ? new Error('Firebase 初始化失敗，請檢查環境變數設定')
            : null
        }
      />
    );
  }

  if (initializing) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center">
        <p className="text-slate-400 text-lg">{t.general.initializing}</p>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  return (
    <div className="bg-slate-900 min-h-screen text-slate-100 font-sans p-4 sm:p-6 md:p-8">
      {/* API Key 設定模態對話框 */}
      {showApiKeyModal && (
        <ApiKeyInput
          showOnMount={true}
          onClose={() => setShowApiKeyModal(false)}
        />
      )}
      {showErrorToast && error && (
        <ErrorToast
          message={error}
          onClose={() => {
            setShowErrorToast(false);
            setError(null);
          }}
          autoClose={true}
          autoCloseDelay={8000}
        />
      )}
      <div className="max-w-7xl mx-auto">
        <Header />
        <main className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <div className="flex flex-col gap-8">
            <Suspense fallback={<ComponentLoader />}>
              <PromptForm
                formData={formData}
                onFormChange={formDataHook.handleFormChange}
                onFileChange={handleFileChangeWithError}
                onFileRemove={formDataHook.handleFileRemove}
                onGenerate={handleGenerate}
                isLoading={imageGeneration.isLoading}
              />
            </Suspense>
            <Suspense fallback={<ComponentLoader />}>
              <HistoryPanel
                history={history.history}
                uid={user.uid}
                error={history.error}
                onRestore={handleRestoreHistory}
                onDelete={handleDeleteHistory}
                isLoading={history.isLoading}
              />
            </Suspense>
          </div>
          <div className="sticky top-8 space-y-4">
            {imageGeneration.activeShot && (
              <div role="status" className="p-3 text-sm text-slate-200">
                {translateShotLabel(imageGeneration.activeShot)} ·{' '}
                <button type="button" onClick={imageGeneration.cancel} className="underline">
                  {language === 'zh' ? '停止等待' : 'Stop waiting'}
                </button>
                <p>{language === 'zh' ? '已送出的請求仍可能計費。' : 'A request already sent may still be billed.'}</p>
              </div>
            )}
            {imageGeneration.failure && (
              <div role="status" className="p-3 text-sm text-amber-200">
                {translateShotLabel(imageGeneration.failure.shot)}：{imageGeneration.failure.message}{' '}
                <button type="button" className="underline" onClick={() => {
                  const pending = imageGeneration.failure;
                  if (pending) void runShot(pending.shot, pending.form, pending.newSeries);
                }}>{language === 'zh' ? '只重試此張' : 'Retry this shot only'}</button>
              </div>
            )}
            {series && (
              <div className="p-3 text-sm text-slate-200">
                <p>{language === 'zh' ? '用本組設定加拍（每次一張，Google 可能計費）' : 'Add a shot using this series’ settings (one request per shot; Google charges may apply).'}</p>
                {(series.angleImage ? ['medium', 'closeUp', 'specialAngle'] as const : ['medium', 'closeUp'] as const).map(shot => (
                  <button type="button" key={shot} disabled={imageGeneration.isLoading || imageGeneration.images.some(image => image.labelKey === shot)} className="mr-3 underline disabled:opacity-50" onClick={() => void runShot(shot, series, false)}>
                    {translateShotLabel(shot)}
                  </button>
                ))}
              </div>
            )}
            <Suspense fallback={<ComponentLoader />}>
              <PromptDisplay
                prompt={generatedPrompt}
                images={imageGeneration.images}
                isLoading={imageGeneration.isLoading && imageGeneration.images.length === 0}
                error={imageGeneration.images.length ? null : error}
                productName={formData.productName}
                aspectRatio={formData.aspectRatio}
              />
            </Suspense>
          </div>
        </main>
        <footer className="text-center py-8 mt-8 text-slate-500 text-sm">
          Copyright 2025 @{' '}
          <a
            href="https://flypigai.icareu.tw/"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-300 transition-colors"
          >
            FlyPig AI
          </a>
        </footer>
      </div>
    </div>
  );
};

const CredentialScope: React.FC = () => {
  const { user, initializing } = useAuth();
  const ownerUid = user?.uid;
  return (
    <ApiKeyProvider key={initializing ? "loading" : ownerUid ? `user:${ownerUid}` : "signed-out"} ownerUid={ownerUid} authReady={!initializing}>
      <ApiProvider><AppContent /></ApiProvider>
    </ApiKeyProvider>
  );
};

const App: React.FC = () => (
  <ErrorBoundary>
    <TranslationProvider>
      <CredentialScope />
    </TranslationProvider>
  </ErrorBoundary>
);

export default App;
