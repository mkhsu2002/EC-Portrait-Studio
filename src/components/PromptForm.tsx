import React from "react";
import type { FormDataState } from "../types";
import {
  CLOTHING_STYLES,
  EXPRESSIONS,
  LIGHTING_CONDITIONS,
  ASPECT_RATIOS,
  BACKGROUNDS,
  BACKGROUND_CATEGORIES,
  CLOTHING_SEASONS,
  FEMALE_POSES,
  MALE_POSES,
  MODEL_GENDERS,
  IMAGE_MODELS,
} from "../constants";
import InputGroup from "./InputGroup";
import SpinnerIcon from "./icons/SpinnerIcon";
import RemoveIcon from "./icons/RemoveIcon";
import BackgroundSelect from "./BackgroundSelect";
import { useTranslation } from "../contexts/TranslationContext";
import { useApiKey } from "../contexts/ApiKeyContext";
import { enhanceDescription } from "../utils/aiEnhancer";
import { useRef, useState } from "react";
import { DESCRIPTION_DIRECTIONS, descriptionContext } from "../utils/descriptionPrompt";
import { MAX_DESCRIPTION_LENGTH } from "../utils/validation";
import { ESTIMATED_TWD_PER_USD, imageOutputEstimateTwd } from "../utils/imagePricing";

interface PromptFormProps {
  formData: FormDataState;
  onFormChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFileRemove: (name: "faceImage" | "objectImage" | "poseImage" | "expressionImage" | "angleImage") => void;
  onGenerate: () => void;
  isLoading: boolean;
}

const FileInput: React.FC<{
  label: string;
  name: "faceImage" | "objectImage" | "poseImage" | "expressionImage" | "angleImage";
  file: { name: string; data?: string; mimeType?: string } | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onFileRemove: PromptFormProps["onFileRemove"];
  selectLabel: string;
  removeLabel: string;
}> = ({ label, name, file, onFileChange, onFileRemove, selectLabel, removeLabel }) => {
  const previewUrl = file?.data 
    ? `data:${file.mimeType || 'image/png'};base64,${file.data}` 
    : null;

  return (
    <InputGroup label={label}>
      <div className="relative group">
        {!file ? (
          <label
            htmlFor={name}
            className="w-full cursor-pointer bg-slate-700/50 border-2 border-dashed border-slate-600 rounded-lg p-4 text-slate-400 hover:bg-slate-700/80 hover:border-blue-500/50 transition-all flex flex-col justify-center items-center gap-2 group-hover:text-slate-300"
          >
            <div className="p-3 rounded-full bg-slate-800 text-slate-500 group-hover:text-blue-400 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </div>
            <span className="text-sm font-medium">{selectLabel}</span>
            <input
              id={name}
              name={name}
              type="file"
              onChange={onFileChange}
              className="sr-only"
              accept="image/png, image/jpeg"
            />
          </label>
        ) : (
          <div className="relative w-full aspect-square bg-slate-900 rounded-lg border border-slate-700 overflow-hidden shadow-inner group">
            {previewUrl && (
              <img
                src={previewUrl}
                alt={`${label} preview`}
                className="w-full h-full object-cover"
                loading="lazy"
                decoding="async"
              />
            )}
            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-2 text-center">
              <span className="text-xs text-slate-300 mb-2 truncate w-full px-2">{file.name}</span>
              <button
                type="button"
                onClick={() => onFileRemove(name)}
                className="bg-red-500/80 hover:bg-red-500 text-white p-2 rounded-full transition-colors shadow-lg"
                title={removeLabel}
              >
                <RemoveIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </InputGroup>
  );
};

const PromptForm: React.FC<PromptFormProps> = React.memo(({
  formData,
  onFormChange,
  onFileChange,
  onFileRemove,
  onGenerate,
  isLoading,
}) => {
  const { t, language, translateOption } = useTranslation();
  const { getApiKey } = useApiKey();
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [suggestion, setSuggestion] = useState<{ text: string; source: string } | null>(null);
  const [descriptionError, setDescriptionError] = useState('');
  const pending = useRef(false);
  const lastDirection = useRef<string | undefined>(undefined);
  const descriptionSource = JSON.stringify([language, descriptionContext(formData), formData.additionalDescription]);
  const visibleSuggestion = suggestion?.source === descriptionSource ? suggestion : null;
  const zh = language === 'zh';

  const handleEnhanceDescription = async (editing: boolean) => {
    if (pending.current) return;
    const apiKey = getApiKey();
    setDescriptionError('');
    if (!apiKey) {
      setDescriptionError(t.errors.missingApiKey);
      return;
    }
    pending.current = true;
    setSuggestion(null);
    setIsEnhancing(true);
    const choices = DESCRIPTION_DIRECTIONS.filter(direction => direction !== lastDirection.current);
    const direction = choices[Math.floor(Math.random() * choices.length)];
    if (!editing) lastDirection.current = direction;
    try {
      const response = await enhanceDescription(editing ? formData.additionalDescription : '', formData, apiKey, direction, language);
      if (response.success && response.content) {
        setSuggestion({ text: response.content, source: descriptionSource });
      } else {
        setDescriptionError(response.error || (zh ? '沒有收到可用的建議，原文未更改。' : 'No usable suggestion. Your draft is unchanged.'));
      }
    } finally {
      pending.current = false;
      setIsEnhancing(false);
    }
  };

  const applyDescription = () => {
    if (!visibleSuggestion) return;
    onFormChange({ target: { name: 'additionalDescription', value: visibleSuggestion.text } } as React.ChangeEvent<HTMLTextAreaElement>);
    setSuggestion(null);
  };

  return (
    <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
      <h2 className="text-2xl font-semibold mb-6 text-slate-200">{t.form.title}</h2>
      <div className="space-y-6">
        <InputGroup label={t.form.productName}>
          <input
            type="text"
            name="productName"
            value={formData.productName}
            onChange={onFormChange}
            maxLength={100}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            placeholder="例如：登山後背包"
          />
        </InputGroup>

        <InputGroup label={t.form.clothingStyle}>
          <select
            name="clothingStyle"
            value={formData.clothingStyle}
            onChange={onFormChange}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            {CLOTHING_STYLES.map((style) => (
              <option key={style} value={style}>
                {translateOption("clothingStyle", style)}
              </option>
            ))}
          </select>
        </InputGroup>

        <InputGroup label={t.form.clothingSeason}>
          <select
            name="clothingSeason"
            value={formData.clothingSeason}
            onChange={onFormChange}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            {CLOTHING_SEASONS.map((season) => (
              <option key={season} value={season}>
                {translateOption("clothingSeason", season)}
              </option>
            ))}
          </select>
        </InputGroup>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <FileInput
            label={t.form.faceImage}
            name="faceImage"
            file={formData.faceImage}
            onFileChange={onFileChange}
            onFileRemove={onFileRemove}
            selectLabel={t.form.selectFile}
            removeLabel={t.form.removeFile}
          />
          <FileInput
            label={t.form.objectImage}
            name="objectImage"
            file={formData.objectImage}
            onFileChange={onFileChange}
            onFileRemove={onFileRemove}
            selectLabel={t.form.selectFile}
            removeLabel={t.form.removeFile}
          />
          <FileInput
            label={t.form.poseImage}
            name="poseImage"
            file={formData.poseImage}
            onFileChange={onFileChange}
            onFileRemove={onFileRemove}
            selectLabel={t.form.selectFile}
            removeLabel={t.form.removeFile}
          />
          <FileInput
            label={t.form.expressionImage}
            name="expressionImage"
            file={formData.expressionImage}
            onFileChange={onFileChange}
            onFileRemove={onFileRemove}
            selectLabel={t.form.selectFile}
            removeLabel={t.form.removeFile}
          />
          <FileInput
            label={t.form.angleImage}
            name="angleImage"
            file={formData.angleImage}
            onFileChange={onFileChange}
            onFileRemove={onFileRemove}
            selectLabel={t.form.selectFile}
            removeLabel={t.form.removeFile}
          />
        </div>

        <InputGroup label={t.form.background}>
          <BackgroundSelect
            value={formData.background}
            onChange={(value) => {
              const syntheticEvent = {
                target: { name: 'background', value },
              } as React.ChangeEvent<HTMLSelectElement>;
              onFormChange(syntheticEvent);
            }}
            name="background"
          />
        </InputGroup>

        <InputGroup label={
          <span>{t.form.additionalDescription}</span>
        }>
          <div className="mb-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => void handleEnhanceDescription(false)} disabled={isEnhancing || isLoading}
              className="rounded bg-indigo-600 px-2 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50">
              {zh ? 'AI 隨機提案' : 'AI suggest a direction'}
            </button>
            <button type="button" onClick={() => void handleEnhanceDescription(true)} disabled={isEnhancing || isLoading || !formData.additionalDescription.trim()}
              className="rounded border border-indigo-400/50 px-2 py-1.5 text-xs font-semibold text-indigo-100 hover:bg-indigo-700/50 disabled:opacity-50">
              {zh ? 'AI 潤飾原文' : 'AI refine my draft'}
            </button>
            {isEnhancing && <span role="status" className="self-center text-xs text-slate-300">{t.form.enhancing}</span>}
          </div>
          <textarea
            name="additionalDescription"
            aria-label={t.form.additionalDescription}
            value={formData.additionalDescription}
            onChange={onFormChange}
            rows={3}
            maxLength={MAX_DESCRIPTION_LENGTH}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            placeholder={t.form.additionalPlaceholder}
          />
          <div className="text-xs text-slate-400 mt-1 text-right">
            {formData.additionalDescription.length}/{MAX_DESCRIPTION_LENGTH}
          </div>
          {descriptionError && <p role="alert" className="mt-2 text-sm text-amber-200">{descriptionError}</p>}
          {visibleSuggestion && (
            <div className="mt-2 space-y-2 rounded border border-indigo-400/40 bg-slate-900/40 p-3">
              <p className="text-xs font-semibold text-indigo-200">{zh ? 'AI 建議 · 尚未套用' : 'AI suggestion · not applied'}</p>
              <p className="break-words text-sm text-slate-200">{visibleSuggestion.text}</p>
              <button type="button" onClick={applyDescription} className="mr-3 rounded bg-indigo-600 px-2 py-1 text-xs font-semibold text-white">{zh ? '套用建議' : 'Apply suggestion'}</button>
              <button type="button" onClick={() => setSuggestion(null)} className="px-2 py-1 text-xs text-slate-300 underline">{zh ? '保留原文' : 'Keep my draft'}</button>
            </div>
          )}
        </InputGroup>

        <InputGroup label={t.form.modelGender}>
          <select
            name="modelGender"
            value={formData.modelGender}
            onChange={onFormChange}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            {MODEL_GENDERS.map((gender) => (
              <option key={gender} value={gender}>
                {translateOption("modelGender", gender)}
              </option>
            ))}
          </select>
        </InputGroup>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InputGroup label={t.form.expression}>
            <select
              name="expression"
              value={formData.expression}
              onChange={onFormChange}
              className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            >
              {EXPRESSIONS.map((exp) => (
                <option key={exp} value={exp}>
                  {translateOption("expression", exp)}
                </option>
              ))}
            </select>
          </InputGroup>
          <InputGroup label={t.form.pose}>
            <select
              name="pose"
              value={formData.pose}
              onChange={onFormChange}
              className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            >
              {(formData.modelGender === "女性模特兒" ? FEMALE_POSES : MALE_POSES).map((pose) => (
                <option key={pose} value={pose}>
                  {translateOption("pose", pose)}
                </option>
              ))}
            </select>
          </InputGroup>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InputGroup label={t.form.lighting}>
            <select
              name="lighting"
              value={formData.lighting}
              onChange={onFormChange}
              className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            >
              {LIGHTING_CONDITIONS.map((light) => (
                <option key={light} value={light}>
                  {translateOption("lighting", light)}
                </option>
              ))}
            </select>
          </InputGroup>
          <InputGroup label={t.form.aspectRatio}>
            <select
              name="aspectRatio"
              value={formData.aspectRatio}
              onChange={onFormChange}
              className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
            >
              {ASPECT_RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio}
                </option>
              ))}
            </select>
          </InputGroup>
        </div>

        <InputGroup label={t.form.imageModel}>
          <select
            name="imageModel"
            value={formData.imageModel}
            onChange={onFormChange}
            className="w-full bg-slate-700 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
          >
            {IMAGE_MODELS.map((model) => {
              const estimate = imageOutputEstimateTwd(model);
              return (
                <option key={model} value={model}>
                  {translateOption("imageModel", model)}
                  {estimate && (zh ? ` · 約 NT$${estimate}／張` : ` · ~NT$${estimate}/image`)}
                </option>
              );
            })}
          </select>
          <p className="mt-2 text-xs text-slate-300">
            {zh
              ? `估價僅含影像輸出，以 US$1 ≈ NT$${ESTIMATED_TWD_PER_USD} 換算，不含文字、參考圖、推理與稅費。`
              : `Image output only, using US$1 ≈ NT$${ESTIMATED_TWD_PER_USD}; excludes text, reference images, reasoning and taxes.`}
          </p>
          <p className="mt-1 text-xs text-slate-300">
            {zh ? '三款生圖模型都需啟用 Gemini API 計費，與 Gemini 訂閱無關。' : 'All three image models require Gemini API billing, separate from a Gemini subscription.'}
            {' '}
            <a className="underline" href="https://aistudio.google.com/docs/pricing#gemini-nano-banana-2.1" target="_blank" rel="noopener noreferrer">
              {zh ? 'Google 官方定價' : 'Google pricing'}
            </a>
          </p>
        </InputGroup>
      </div>
      <div className="mt-8">
        <button
          onClick={onGenerate}
          disabled={isLoading}
          className="w-full flex justify-center items-center gap-2 bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-500 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed"
          aria-live="polite"
        >
          {isLoading ? (
            <>
              <SpinnerIcon className="w-5 h-5 animate-spin" />
              {t.form.generating}
            </>
          ) : (
            language === "zh" ? "生成第一張（全身）" : "Generate first shot (full body)"
          )}
        </button>
      </div>
    </div>
  );
});

PromptForm.displayName = 'PromptForm';

export default PromptForm;
