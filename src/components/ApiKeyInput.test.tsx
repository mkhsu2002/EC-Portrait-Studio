// @vitest-environment jsdom
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiKeyProvider } from '../contexts/ApiKeyContext';
import ApiKeyInput from './ApiKeyInput';

vi.mock('../contexts/TranslationContext', () => ({ useTranslation: () => ({ language: 'zh' }) }));

afterEach(() => sessionStorage.clear());

const openDialog = () =>
  render(<ApiKeyProvider ownerUid="synthetic-account"><ApiKeyInput showOnMount /></ApiKeyProvider>);

describe('tab key preference in settings', () => {
  it('requires an explicit check and save, never pre-fills the secret, and can clear it', () => {
    openDialog();
    const checkbox = screen.getByRole<HTMLInputElement>('checkbox', { name: '在此分頁暫存金鑰' });
    const field = screen.getByLabelText<HTMLInputElement>('Gemini API Key', { selector: 'input' });
    expect(checkbox.checked).toBe(false);
    fireEvent.change(field, { target: { value: 'synthetic-key-for-interface-test' } });
    fireEvent.click(checkbox);
    expect(sessionStorage.length).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: '儲存金鑰' }));
    expect(sessionStorage.length).toBe(1);
    expect(field.value).toBe('');
    expect(screen.getByText('目前已在此分頁暫存，尚未驗證。')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '清除金鑰' }));
    expect(sessionStorage.length).toBe(0);
    expect(screen.queryByText('目前已在此分頁暫存，尚未驗證。')).toBeNull();
  });
});
