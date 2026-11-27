import { describe, expect, it } from 'vitest';
import type { FormDataState } from '../types';
import { buildDescriptionRequest, parseDescription } from './descriptionPrompt';

const form: FormDataState = {
  productName: '冬季外套', clothingStyle: 'outdoor', clothingSeason: 'winter',
  modelGender: 'female', background: 'custom', expression: 'neutral', pose: 'standing',
  lighting: 'soft studio', aspectRatio: '9:16', imageModel: 'test',
  faceImage: null, objectImage: { name: 'private-name', data: 'private-bytes', mimeType: 'image/jpeg' },
  poseImage: null, expressionImage: null, angleImage: null, additionalDescription: '',
};

describe('description suggestions', () => {
  it('keeps form choices fixed and sends only reference presence, not files', () => {
    const request = buildDescriptionRequest(form, '', 'silhouette');
    expect(request.systemInstruction).toContain('explicit form choices are fixed');
    expect(JSON.parse(request.contents)).toMatchObject({
      product: '冬季外套', lighting: 'soft studio', aspectRatio: '9:16',
      references: { product: true, face: false }, editorialFocus: 'silhouette',
    });
    expect(request.contents).not.toMatch(/private-name|private-bytes/);
  });

  it('separates editorial rotation from editing the actual user draft', () => {
    const draft = '保留原本的霧灰背景';
    const request = buildDescriptionRequest(form, draft, 'silhouette');
    expect(JSON.parse(request.contents)).toMatchObject({ draft });
    expect(JSON.parse(request.contents)).not.toHaveProperty('editorialFocus');
    expect(request.systemInstruction).toContain('preserve its legitimate content and intent');
  });

  it('does not apply empty, over-limit, multiline or list output', () => {
    expect(parseDescription('   ')).toBeUndefined();
    expect(parseDescription('x'.repeat(501))).toBeUndefined();
    expect(parseDescription('Line 1\nLine 2')).toBeUndefined();
    expect(parseDescription('- first')).toBeUndefined();
    expect(parseDescription('  Clean negative space and subtle contact shadows.  ')).toBe('Clean negative space and subtle contact shadows.');
  });
});
