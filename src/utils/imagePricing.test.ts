import { expect, it } from 'vitest';
import { IMAGE_MODELS } from '../constants';
import { imageOutputEstimateTwd } from './imagePricing';

it('shows the approximate TWD image output cost for all three menu tiers', () => {
  expect(IMAGE_MODELS.map(imageOutputEstimateTwd)).toEqual(['1.1', '1.7', '4.4']);
  expect(imageOutputEstimateTwd('unknown')).toBeUndefined();
  expect(imageOutputEstimateTwd('toString')).toBeUndefined();
});
