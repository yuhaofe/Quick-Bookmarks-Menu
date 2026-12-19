import { describe, expect, it } from 'vitest';
import {
  applyTypography,
  MAX_CUSTOM_FONT_LENGTH,
  normalizeFontSize,
  resolveFontStack,
  sanitizeFontFamily,
} from './typography';

describe('sanitizeFontFamily', () => {
  it('strips unsafe CSS characters, trims whitespace, and preserves comma-separated names', () => {
    expect(sanitizeFontFamily('  "MiSans" ; } { \n  LXGW   WenKai  ')).toBe('MiSans LXGW WenKai');
    expect(sanitizeFontFamily("  MiSans, 'LXGW  WenKai', \\Consolas  ")).toBe(
      'MiSans, LXGW WenKai, Consolas',
    );
    expect(sanitizeFontFamily(123)).toBe('');
    expect(sanitizeFontFamily('   ')).toBe('');
  });

  it('caps custom font family length', () => {
    const long = 'A'.repeat(MAX_CUSTOM_FONT_LENGTH + 20);
    expect(sanitizeFontFamily(long).length).toBe(MAX_CUSTOM_FONT_LENGTH);
  });
});

describe('normalizeFontSize', () => {
  it('accepts supported sizes and falls back to 13 otherwise', () => {
    expect(normalizeFontSize(12)).toBe(12);
    expect(normalizeFontSize(13)).toBe(13);
    expect(normalizeFontSize(14)).toBe(14);
    expect(normalizeFontSize(15)).toBe(15);
    expect(normalizeFontSize(16)).toBe(13);
    expect(normalizeFontSize(11)).toBe(13);
    expect(normalizeFontSize('14')).toBe(13);
    expect(normalizeFontSize(undefined)).toBe(13);
  });
});

describe('resolveFontStack', () => {
  it('returns curated preset stacks and quotes sanitized custom fonts with fallback', () => {
    expect(resolveFontStack('default', '')).toBe('var(--font-sans-base)');
    expect(resolveFontStack('yahei', '')).toContain('Microsoft YaHei');
    expect(resolveFontStack('mono', '')).toContain('monospace');
    expect(resolveFontStack('custom', 'MiSans, LXGW WenKai')).toBe(
      '"MiSans", "LXGW WenKai", var(--font-sans-base)',
    );
    expect(resolveFontStack('custom', '   ;"\n  ')).toBe('var(--font-sans-base)');
  });
});

describe('applyTypography', () => {
  it('writes global font family and bookmark-scoped size CSS custom properties', () => {
    applyTypography({ fontFamily: 'custom', customFontFamily: 'MiSans', fontSize: 15 });
    expect(document.documentElement.style.getPropertyValue('--font-sans')).toBe(
      '"MiSans", var(--font-sans-base)',
    );
    expect(document.documentElement.style.getPropertyValue('--bookmark-font-size')).toBe('15px');
    expect(document.documentElement.style.getPropertyValue('--bookmark-line-height')).toBe('21px');
  });
});
