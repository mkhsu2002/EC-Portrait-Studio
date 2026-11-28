// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { ApiKeyProvider, useApiKey } from './ApiKeyContext';

const fakeKey = 'synthetic-credential-for-test';
function open(ownerUid?: string, authReady = true) {
  const wrapper = ({ children }: React.PropsWithChildren) =>
    <ApiKeyProvider ownerUid={ownerUid} authReady={authReady}>{children}</ApiKeyProvider>;
  return renderHook(() => useApiKey(), { wrapper });
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  delete window.aistudio;
  localStorage.clear();
  sessionStorage.clear();
});

describe('session Gemini credential', () => {
  it('is memory-only by default even when signed in, and does not import old localStorage', () => {
    localStorage.setItem('gemini_api_key_manual', 'fake-old-value');
    window.aistudio = { hasSelectedApiKey: vi.fn(), openSelectKey: vi.fn() };
    const first = open('account-a');
    expect(first.result.current.getApiKeySource()).toBe('extension');
    expect(first.result.current.getApiKey()).toBe('');
    act(() => { first.result.current.setManualApiKey(fakeKey); });
    expect(first.result.current.getApiKey()).toBe(fakeKey);
    expect(first.result.current.isUsingExtension()).toBe(false);
    expect(localStorage.getItem('gemini_api_key_manual')).toBe('fake-old-value');
    expect(sessionStorage.length).toBe(0);
    first.unmount();
    const next = open('account-a');
    expect(next.result.current.getApiKey()).toBe('');
    expect(next.result.current.getApiKeySource()).toBe('extension');
  });

  it('restores opt-in across reload including the initial unresolved auth state', () => {
    const first = open('account-a');
    act(() => { expect(first.result.current.setManualApiKey(fakeKey, true)).toBe(true); });
    expect(first.result.current.rememberedInTab).toBe(true);
    expect(sessionStorage.length).toBe(1);
    expect(localStorage.length).toBe(0);
    first.unmount();
    const loading = open(undefined, false);
    expect(loading.result.current.getApiKey()).toBe('');
    expect(sessionStorage.length).toBe(1);
    loading.unmount();
    const next = open('account-a');
    expect(next.result.current.getApiKey()).toBe(fakeKey);
    expect(next.result.current.rememberedInTab).toBe(true);
  });

  it.each(['account-b', undefined])('removes the remembered key when auth resolves to %s', (active) => {
    const first = open('account-a');
    act(() => { first.result.current.setManualApiKey(fakeKey, true); });
    first.unmount();
    const next = open(active);
    expect(next.result.current.getApiKey()).toBe('');
    expect(sessionStorage.length).toBe(0);
    next.unmount();
    expect(open('account-a').result.current.getApiKey()).toBe('');
  });

  it('stops remembering without discarding current use, and then clears both on request', () => {
    const view = open('account-a');
    act(() => { view.result.current.setManualApiKey(fakeKey, true); });
    act(() => view.result.current.stopRemembering());
    expect(view.result.current.getApiKey()).toBe(fakeKey);
    expect(view.result.current.rememberedInTab).toBe(false);
    expect(sessionStorage.length).toBe(0);
    act(() => { view.result.current.setManualApiKey(fakeKey, true); });
    act(() => view.result.current.clearManualApiKey());
    expect(view.result.current.getApiKey()).toBe('');
    expect(sessionStorage.length).toBe(0);
  });

  it('overwrites a remembered key in memory only if replacement is not opted in', () => {
    const view = open('account-a');
    act(() => { view.result.current.setManualApiKey(fakeKey, true); });
    act(() => { view.result.current.setManualApiKey('synthetic-replacement'); });
    expect(view.result.current.getApiKey()).toBe('synthetic-replacement');
    expect(sessionStorage.length).toBe(0);
  });

  it('never restores an expired record', () => {
    vi.useFakeTimers();
    const first = open('account-a');
    act(() => { first.result.current.setManualApiKey(fakeKey, true); });
    first.unmount();
    vi.advanceTimersByTime(8 * 60 * 60 * 1000);
    const next = open('account-a');
    expect(next.result.current.getApiKey()).toBe('');
    expect(sessionStorage.length).toBe(0);
  });

  it('falls back to memory if the browser denies storage', () => {
    vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => { throw new Error('blocked'); });
    const view = open('account-a');
    act(() => { expect(view.result.current.setManualApiKey(fakeKey, true)).toBe(false); });
    expect(view.result.current.getApiKey()).toBe(fakeKey);
    expect(view.result.current.rememberedInTab).toBe(false);
    act(() => view.result.current.clearManualApiKey());
    expect(view.result.current.getApiKey()).toBe('');
  });

  it('never stores keys when signed out, even on an explicit set request', () => {
    const view = open();
    act(() => { expect(view.result.current.setManualApiKey(fakeKey, true)).toBe(false); });
    expect(sessionStorage.length).toBe(0);
  });
});
