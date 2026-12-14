import test from 'node:test';
import assert from 'node:assert/strict';
import { getResponsiveLayoutTier, shouldShowRotatePrompt } from './orientation';

test('desktop landscape never shows rotate prompt', () => {
  assert.equal(
    shouldShowRotatePrompt({ width: 1440, height: 900, isCoarsePointer: false }),
    false
  );
  assert.equal(
    shouldShowRotatePrompt({ width: 1280, height: 720, isCoarsePointer: false }),
    false
  );
});

test('wide desktop portrait window without coarse pointer stays usable', () => {
  assert.equal(
    shouldShowRotatePrompt({ width: 900, height: 1050, isCoarsePointer: false }),
    false
  );
});

test('mobile portrait shows rotate prompt', () => {
  assert.equal(
    shouldShowRotatePrompt({ width: 390, height: 844, isCoarsePointer: true }),
    true
  );
  assert.equal(
    shouldShowRotatePrompt({ width: 390, height: 844, isCoarsePointer: false }),
    true
  );
  assert.equal(
    shouldShowRotatePrompt({ width: 412, height: 915, isCoarsePointer: true }),
    true
  );
});

test('mobile landscape hides rotate prompt and selects compact-landscape tier', () => {
  assert.equal(
    shouldShowRotatePrompt({ width: 844, height: 390, isCoarsePointer: true }),
    false
  );
  assert.equal(getResponsiveLayoutTier(844, 390), 'compact-landscape');
  assert.equal(getResponsiveLayoutTier(1440, 900), 'standard');
});
