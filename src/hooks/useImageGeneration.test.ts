// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { FormDataState, ShotLabelKey } from '../types';
import { useImageGeneration } from './useImageGeneration';

const { generateImage } = vi.hoisted(() => ({ generateImage: vi.fn() }));
vi.mock('../contexts/ApiContext', () => ({ useApi: () => ({ generateImage }) }));
vi.mock('../contexts/TranslationContext', () => ({
  useTranslation: () => ({ t: { errors: { general: 'failed' } }, translateShotLabel: (shot: ShotLabelKey) => shot }),
}));

const form = { productName: 'sample' } as FormDataState;
const result = (shot: ShotLabelKey) => ({ label: shot, labelKey: shot, src: 'data:image/png;base64,AQID' });

describe('shot generation state', () => {
  it('preserves prior successes and retries only the failed shot', async () => {
    generateImage.mockReset().mockResolvedValueOnce(result('fullBody')).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(result('medium'));
    const hook = renderHook(useImageGeneration);
    await act(async () => { await hook.result.current.generate(form, 'fullBody', true); });
    await act(async () => { await hook.result.current.generate(form, 'medium', false); });
    expect(hook.result.current.images.map(image => image.labelKey)).toEqual(['fullBody']);
    expect(hook.result.current.failure?.shot).toBe('medium');
    await act(async () => { await hook.result.current.generate(form, 'medium', false); });
    expect(hook.result.current.images.map(image => image.labelKey)).toEqual(['fullBody', 'medium']);
    expect(generateImage.mock.calls.map(call => call[1])).toEqual(['fullBody', 'medium', 'medium']);
  });

  it('ignores late results after cancellation and does not replace the new request', async () => {
    let finish: (image: ReturnType<typeof result>) => void = () => {};
    generateImage.mockReset().mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValueOnce(result('closeUp'));
    const hook = renderHook(useImageGeneration);
    let request: Promise<unknown>;
    act(() => { request = hook.result.current.generate(form, 'medium', false); });
    const signal = generateImage.mock.calls[0][3] as AbortSignal;
    act(() => hook.result.current.cancel());
    expect(signal.aborted).toBe(true);
    await act(async () => { await hook.result.current.generate(form, 'closeUp', false); });
    await act(async () => { finish(result('medium')); await request!; });
    expect(hook.result.current.images.map(image => image.labelKey)).toEqual(['closeUp']);
    expect(hook.result.current.isLoading).toBe(false);
  });
});
