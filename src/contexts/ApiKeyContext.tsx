import React, { createContext, useContext, useMemo, useCallback, useLayoutEffect, useEffect, useState } from 'react';

import { readTabCredential, removeTabCredential, writeTabCredential } from './tabCredential';

// 定義 AIStudio 介面
declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

export interface ApiKeyContextValue {
  /**
   * 取得 API Key
   * 優先順序：手動輸入 > AI Studio
   */
  getApiKey: () => string;
  
  /**
   * 檢查 API Key 是否可用
   */
  isApiKeyAvailable: () => boolean;
  
  /**
   * 檢查是否使用瀏覽器擴充功能
   */
  isUsingExtension: () => boolean;
  
  /**
   * 檢查擴充功能是否已選擇 API Key（非同步）
   */
  checkExtensionApiKey: () => Promise<boolean>;
  
  /**
   * 開啟擴充功能的 API Key 選擇介面
   */
  openExtensionKeySelector: () => Promise<void>;
  
  /**
   * 取得 API Key 來源類型
   */
  getApiKeySource: () => 'manual' | 'extension' | 'none';
  
  // Returns true only if the user opted in and the tab write succeeded.
  setManualApiKey: (apiKey: string, rememberInTab?: boolean) => boolean;
  rememberedInTab: boolean;
  stopRemembering: () => void;
  
  /**
   * 清除手動輸入的 API Key
   */
  clearManualApiKey: () => void;
  

}

const ApiKeyContext = createContext<ApiKeyContextValue | undefined>(undefined);

/**
 * API Key Context Provider
 * 統一管理 API Key 的取得與使用
 */
export const ApiKeyProvider: React.FC<{
  children: React.ReactNode;
  ownerUid?: string;
  authReady?: boolean;
}> = ({ children, ownerUid, authReady = true }) => {
  // CredentialScope remounts this provider when the authenticated account changes.
  const [{ key: manualApiKey, expiresAt }, setCredential] = useState<{
    key: string;
    expiresAt: number | null;
  }>(() => {
    const record = authReady && ownerUid ? readTabCredential() : null;
    return record && record.uid === ownerUid
      ? { key: record.key, expiresAt: record.expiresAt }
      : { key: '', expiresAt: null };
  });
  const rememberedInTab = expiresAt !== null;

  useLayoutEffect(() => {
    // Firebase briefly reports no user during reload. Do not clear at that point.
    if (!authReady) return;
    if (!ownerUid || readTabCredential()?.uid !== ownerUid) removeTabCredential();
  }, [authReady, ownerUid]);

  const stopRemembering = useCallback(() => {
    removeTabCredential();
    setCredential((current) => ({ ...current, expiresAt: null }));
  }, []);

  useEffect(() => {
    if (expiresAt === null) return;
    const timer = window.setTimeout(stopRemembering, Math.max(0, expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [expiresAt, stopRemembering]);
  const getApiKey = useCallback(() => manualApiKey, [manualApiKey]);
  const getApiKeySource = useCallback((): 'manual' | 'extension' | 'none' => {
    if (manualApiKey) return 'manual';
    return typeof window !== 'undefined' && window.aistudio ? 'extension' : 'none';
  }, [manualApiKey]);
  const isUsingExtension = useCallback(() => getApiKeySource() === 'extension', [getApiKeySource]);
  const isApiKeyAvailable = useCallback(() => getApiKeySource() !== 'none', [getApiKeySource]);

  /**
   * 檢查擴充功能是否已選擇 API Key（非同步）
   */
  const checkExtensionApiKey = useCallback(async (): Promise<boolean> => {
    if (typeof window !== 'undefined' && window.aistudio) {
      try {
        return await window.aistudio.hasSelectedApiKey();
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  /**
   * 開啟擴充功能的 API Key 選擇介面
   */
  const openExtensionKeySelector = useCallback(async (): Promise<void> => {
    if (typeof window !== 'undefined' && window.aistudio) {
      try {
        await window.aistudio.openSelectKey();
      } catch (error) {
        throw new Error('無法開啟 AI Studio 的金鑰選擇介面');
      }
    } else {
      throw new Error('瀏覽器擴充功能不可用');
    }
  }, []);

  const setManualApiKey = useCallback((key: string, rememberInTab = false) => {
    const normalized = key.replace(/\s+/g, '');
    removeTabCredential();
    const expiry = normalized && rememberInTab && authReady && ownerUid
      ? writeTabCredential(ownerUid, normalized)
      : null;
    setCredential({ key: normalized, expiresAt: expiry });
    return expiry !== null;
  }, [authReady, ownerUid]);

  const clearManualApiKey = useCallback(() => {
    removeTabCredential();
    setCredential({ key: '', expiresAt: null });
  }, []);

  const value = useMemo<ApiKeyContextValue>(
    () => ({
      getApiKey,
      isApiKeyAvailable,
      isUsingExtension,
      checkExtensionApiKey,
      openExtensionKeySelector,
      getApiKeySource,
      setManualApiKey,
      clearManualApiKey,
      rememberedInTab,
      stopRemembering,
    }),
    [
      getApiKey,
      isApiKeyAvailable,
      isUsingExtension,
      checkExtensionApiKey,
      openExtensionKeySelector,
      getApiKeySource,
      setManualApiKey,
      clearManualApiKey,
      rememberedInTab,
      stopRemembering,
    ]
  );

  return <ApiKeyContext.Provider value={value}>{children}</ApiKeyContext.Provider>;
};

/**
 * Hook to use ApiKeyContext
 * @throws Error if used outside ApiKeyProvider
 */
export const useApiKey = (): ApiKeyContextValue => {
  const context = useContext(ApiKeyContext);
  if (!context) {
    throw new Error('useApiKey must be used within ApiKeyProvider');
  }
  return context;
};

