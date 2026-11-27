// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { version } from '../package.json';
import { appVersion } from './version';
import Header from './components/Header';
import AuthGate from './components/AuthGate';

const state = vi.hoisted(() => ({ language: 'zh' }));

vi.mock('./contexts/AuthContext', () => ({ useAuth: () => ({ user: null }) }));
vi.mock('./contexts/TranslationContext', () => ({
  useTranslation: () => {
    const title = state.language === 'zh' ? '電商人像攝影棚' : 'AI Digital Portrait Studio';
    return { t: { header: { title }, auth: { appTitle: title }, authErrors: {} } };
  },
}));
vi.mock('./components/ApiKeyInput', () => ({ default: () => null }));

it.each(['zh', 'en'])('shows the package version in the %s sign-in and studio headings', (language) => {
  state.language = language;
  for (const View of [Header, AuthGate]) {
    const markup = renderToStaticMarkup(<View />);
    const heading = markup.match(/<h1[^>]*>.*?<\/h1>/)?.[0];
    expect(heading).toContain(language === 'zh' ? '電商人像攝影棚' : 'AI Digital Portrait Studio');
    expect(heading).toContain(appVersion);
  }
});

it('keeps the release paperwork aligned with the package version', () => {
  const read = (file: string) => readFileSync(file, 'utf8');
  const lock = JSON.parse(read('package-lock.json'));
  expect(lock.version).toBe(version);
  expect(lock.packages[''].version).toBe(version);
  expect(JSON.parse(read('metadata.json')).name.endsWith(` ${appVersion}`)).toBe(true);
  for (const [file, label] of [['README.md', '版本：'], ['README.en.md', 'Version: ']]) {
    expect(read(file)).toContain(`**${label}${appVersion}**`);
  }
});
