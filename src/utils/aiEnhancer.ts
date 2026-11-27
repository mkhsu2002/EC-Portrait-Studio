import { GoogleGenAI } from '@google/genai';
import type { FormDataState } from '../types';
import { DESCRIPTION_MODEL } from './geminiModels';
import { handleError } from './errorHandler';
import { buildDescriptionRequest, parseDescription, type DescriptionLanguage } from './descriptionPrompt';

export interface AIResponse {
  success: boolean;
  content?: string;
  error?: string;
}

export async function enhanceDescription(
  currentDescription: string,
  formData: FormDataState,
  apiKey: string,
  direction: string,
  language: DescriptionLanguage,
): Promise<AIResponse> {
  if (!apiKey) return { success: false };
  try {
    const ai = new GoogleGenAI({ apiKey });
    const { systemInstruction, contents } = buildDescriptionRequest(formData, currentDescription, direction, language);
    const response = await ai.models.generateContent({
      model: DESCRIPTION_MODEL,
      contents,
      config: {
        systemInstruction,
        httpOptions: { retryOptions: { attempts: 1 } },
        maxOutputTokens: 512,
      },
    });
    if (response.candidates?.[0]?.finishReason === 'MAX_TOKENS') return { success: false };
    const content = parseDescription(response.text, language);
    return content ? { success: true, content } : { success: false };
  } catch (error: unknown) {
    const appError = handleError(error);
    return { success: false, error: appError.userMessage || appError.message };
  }
}
