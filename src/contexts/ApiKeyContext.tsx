import React, { createContext, useContext, useMemo, useCallback, useState } from 'react';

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
  
  /**
   * 設定手動輸入的 API Key（僅在記憶體）
   */
  setManualApiKey: (apiKey: string) => void;
  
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
export const ApiKeyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [manualApiKey, setManualApiKeyState] = useState('');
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

  const setManualApiKey = useCallback((key: string) => {
    setManualApiKeyState(key.replace(/\s+/g, ''));
  }, []);

  const clearManualApiKey = useCallback(() => {
    setManualApiKeyState('');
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

