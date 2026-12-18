import { describe, expect, it } from 'vitest';
import { shouldTriggerSearch } from './search';

describe('shouldTriggerSearch', () => {
  it('skips empty and whitespace-only keywords', () => {
    expect(shouldTriggerSearch('')).toBe(false);
    expect(shouldTriggerSearch('   ')).toBe(false);
  });

  it('skips single ASCII/Latin letters, digits, and punctuation to avoid slow searches', () => {
    expect(shouldTriggerSearch('a')).toBe(false);
    expect(shouldTriggerSearch('Z')).toBe(false);
    expect(shouldTriggerSearch('1')).toBe(false);
    expect(shouldTriggerSearch(' e ')).toBe(false);
    expect(shouldTriggerSearch('.')).toBe(false);
    expect(shouldTriggerSearch('é')).toBe(false);
  });

  it('allows single CJK characters', () => {
    expect(shouldTriggerSearch('书')).toBe(true);
    expect(shouldTriggerSearch(' 图 ')).toBe(true);
    expect(shouldTriggerSearch('あ')).toBe(true);
    expect(shouldTriggerSearch('ア')).toBe(true);
    expect(shouldTriggerSearch('한')).toBe(true);
  });

  it('allows keywords with 2 or more non-whitespace characters', () => {
    expect(shouldTriggerSearch('ab')).toBe(true);
    expect(shouldTriggerSearch('a b')).toBe(true);
    expect(shouldTriggerSearch('书签')).toBe(true);
    expect(shouldTriggerSearch('  gh  ')).toBe(true);
  });
});
