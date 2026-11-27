// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiKeyProvider, useApiKey } from './ApiKeyContext';

afterEach(() => {
  delete window.aistudio;
  localStorage.clear();
});

describe('session Gemini credential', () => {
  it('does not import browser persistence; manual wins over AI Studio and is lost on remount', () => {
    localStorage.setItem('gemini_api_key_manual', 'fake-old-value');
    window.aistudio = { hasSelectedApiKey: vi.fn(), openSelectKey: vi.fn() };
    const first = renderHook(() => useApiKey(), { wrapper: ApiKeyProvider });
    expect(first.result.current.getApiKeySource()).toBe('extension');
    expect(first.result.current.getApiKey()).toBe('');
    act(() => first.result.current.setManualApiKey(' fake-new-value '));
    expect(first.result.current.getApiKey()).toBe('fake-new-value');
    expect(first.result.current.isUsingExtension()).toBe(false);
    expect(localStorage.getItem('gemini_api_key_manual')).toBe('fake-old-value');
    expect(sessionStorage.length).toBe(0);
    first.unmount();
    const next = renderHook(() => useApiKey(), { wrapper: ApiKeyProvider });
    expect(next.result.current.getApiKey()).toBe('');
    expect(next.result.current.getApiKeySource()).toBe('extension');
  });
});
