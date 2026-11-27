import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { GoogleGenAI } from "@google/genai";
import type { FormDataState, ImageResult, ShotLabelKey } from '../types';
import type { GeminiResponse, GeminiCandidate } from '../types/api';
import { resolveImageBytes, base64ToBlob } from '../utils/imageUtils';
import { buildApiBasePrompt, addShotInstruction, addReferenceImageInstructions } from '../utils/promptBuilder';
import { useApiKey } from './ApiKeyContext';
import { extractInlineImage, requestCommerceImage, requestGeminiImage } from '../utils/geminiImage';
import { COMMERCE_IMAGE_MODEL, normalizeImageModel } from '../utils/geminiModels';
import { generatePortraitCinemagraph } from '../utils/geminiVideo';

interface ApiContextValue {
  // Gemini API 相關
  generateImage: (formData: FormDataState, shot: ShotLabelKey, label: string, signal?: AbortSignal) => Promise<ImageResult>;
  generateVideo: (imageSrc: string, aspectRatio: string, signal?: AbortSignal) => Promise<string>;
  
  // 工具函數
  checkApiKeyAvailable: () => boolean;
}

const ApiContext = createContext<ApiContextValue | undefined>(undefined);

export const ApiProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 使用 ApiKeyContext 統一管理 API Key
  const apiKeyContext = useApiKey();
  
  // 檢查 API Key 是否可用
  const checkApiKeyAvailable = useCallback((): boolean => {
    return apiKeyContext.isApiKeyAvailable();
  }, [apiKeyContext]);
  
  // 初始化 Gemini AI 客戶端
  const getGeminiClient = useCallback((): GoogleGenAI | null => {
    const apiKey = apiKeyContext.getApiKey();
    
    // 確保 API Key 格式正確（移除所有空白字符）
    const cleanedApiKey = apiKey ? apiKey.trim().replace(/\s+/g, '') : '';
    
    // 使用此工作階段手動輸入的 API Key
    if (cleanedApiKey) {
      try {
        return new GoogleGenAI({ apiKey: cleanedApiKey });
      } catch (error) {
        console.error('[API] GoogleGenAI 初始化失敗:', error);
        throw new Error(`API Key 初始化失敗: ${error instanceof Error ? error.message : '未知錯誤'}`);
      }
    }
    
    // 如果有擴充功能，擴充功能會自動注入 API Key
    if (apiKeyContext.isUsingExtension()) {
      try {
        // 擴充功能會自動處理 API Key，傳入空字串即可
        return new GoogleGenAI({ apiKey: '' });
      } catch (error) {
        console.error('[API] 擴充功能初始化失敗:', error);
        return null;
      }
    }
    
    return null;
  }, [apiKeyContext]);
  
  // 解析 Gemini 回應中的圖片候選
  const extractCandidates = useCallback((rawResponse: GeminiResponse): GeminiCandidate[] | undefined => {
    if (rawResponse?.candidates) return rawResponse.candidates;
    if (rawResponse?.response?.candidates) return rawResponse.response.candidates;
    if (Array.isArray(rawResponse?.inlinedResponses)) {
      const inlineMatch = rawResponse.inlinedResponses.find(
        (item) => item?.response?.candidates && item.response.candidates.length > 0
      );
      if (inlineMatch?.response?.candidates) return inlineMatch.response.candidates;
    }
    if (Array.isArray(rawResponse?.response?.inlinedResponses)) {
      const inlineMatch = rawResponse.response.inlinedResponses.find(
        (item) => item?.response?.candidates && item.response.candidates.length > 0
      );
      if (inlineMatch?.response?.candidates) return inlineMatch.response.candidates;
    }
    return undefined;
  }, []);
  
  // 生成圖片（支援取消）
  const generateImage = useCallback(async (
    formData: FormDataState,
    shot: ShotLabelKey,
    label: string,
    signal?: AbortSignal
  ): Promise<ImageResult> => {
    const client = getGeminiClient();
    if (!client) {
      throw new Error("API Key is not available. Enter a Gemini API key or use the AI Studio key picker.");
    }
    
    // 檢查擴充功能（如果使用）
    if (apiKeyContext.isUsingExtension()) {
      const hasKey = await apiKeyContext.checkExtensionApiKey();
      if (!hasKey) {
        await apiKeyContext.openExtensionKeySelector();
        throw new Error("Please select API Key in browser extension");
      }
    }
    
    if (shot === 'specialAngle' && !formData.angleImage) throw new Error('Upload a reference for the special angle.');
    const references = [formData.faceImage, formData.objectImage, formData.poseImage, formData.expressionImage, formData.angleImage];
    const parts = [
      ...references.flatMap(image => image ? [{ inlineData: { data: image.data, mimeType: image.mimeType } }] : []),
      { text: addReferenceImageInstructions(addShotInstruction(buildApiBasePrompt(formData), shot), formData) },
    ];
    const model = normalizeImageModel(formData.imageModel);
    let image: { base64: string; mimeType: string } | undefined;
    if (model === COMMERCE_IMAGE_MODEL) {
      image = await requestCommerceImage(client, parts, formData.aspectRatio, signal);
    } else {
      const response = await requestGeminiImage(client, model, parts, formData.aspectRatio, signal);
      image = extractInlineImage(extractCandidates(response as GeminiResponse)?.[0]?.content?.parts ?? []);
      if (!image) throw new Error(response.promptFeedback?.blockReason ?? 'Gemini did not return an embedded image.');
    }
    const blobUrl = URL.createObjectURL(base64ToBlob(image.base64, image.mimeType));
    return { src: blobUrl, blobUrl, label, labelKey: shot, videoSrc: null, isGeneratingVideo: false, videoError: null };
  }, [getGeminiClient, extractCandidates, apiKeyContext]);
  
  // 生成影片（支援取消）
  const generateVideo = useCallback(async (
    imageSrc: string,
    aspectRatio: string,
    signal?: AbortSignal
  ): Promise<string> => {
    const client = getGeminiClient();
    if (!client) {
      throw new Error("API Key is not available");
    }
    
    // 檢查擴充功能
    if (apiKeyContext.isUsingExtension()) {
      const hasKey = await apiKeyContext.checkExtensionApiKey();
      if (!hasKey) {
        await apiKeyContext.openExtensionKeySelector();
        throw new Error("Please select API Key in browser extension");
      }
    }
    
    const { imageBytes, mimeType } = await resolveImageBytes(imageSrc);

    if (signal?.aborted) {
      throw new Error('Request cancelled');
    }

    const video = await generatePortraitCinemagraph(client, imageBytes, mimeType, aspectRatio, signal);
    return URL.createObjectURL(base64ToBlob(video.data, "video/mp4"));
  }, [getGeminiClient, apiKeyContext]);

  const value = useMemo<ApiContextValue>(
    () => ({
      generateImage,
      generateVideo,
      checkApiKeyAvailable,
    }),
    [
      generateImage,
      generateVideo,
      checkApiKeyAvailable,
    ]
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
};

export const useApi = (): ApiContextValue => {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error("useApi must be used within ApiProvider");
  }
  return context;
};
