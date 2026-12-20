export const FONT_FAMILY_PRESETS = [
  'default',
  'yahei',
  'segoe',
  'noto',
  'serif',
  'mono',
  'custom',
] as const;

export type FontFamilyPreset = (typeof FONT_FAMILY_PRESETS)[number];

export const FONT_SIZE_OPTIONS = [12, 13, 14, 15] as const;

export type FontSizeOption = (typeof FONT_SIZE_OPTIONS)[number];

export const DEFAULT_FONT_FAMILY: FontFamilyPreset = 'default';
export const DEFAULT_FONT_SIZE: FontSizeOption = 13;
export const MAX_CUSTOM_FONT_LENGTH = 64;

export const FONT_LINE_HEIGHTS: Record<FontSizeOption, number> = {
  12: 16,
  13: 18,
  14: 20,
  15: 21,
};

const PRESET_FONT_STACKS: Record<Exclude<FontFamilyPreset, 'custom'>, string> = {
  default: 'var(--font-sans-base)',
  yahei: '"Microsoft YaHei", "Microsoft YaHei UI", var(--font-sans-base)',
  segoe: '"Segoe UI", "Microsoft YaHei", var(--font-sans-base)',
  noto: '"Noto Sans SC", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", var(--font-sans-base)',
  serif: 'Georgia, "Songti SC", "SimSun", serif',
  mono: 'ui-monospace, "Cascadia Mono", "SFMono-Regular", Consolas, "Microsoft YaHei", monospace',
};

export interface TypographySettings {
  fontFamily: FontFamilyPreset;
  customFontFamily: string;
  fontSize: FontSizeOption;
}

export function sanitizeFontFamily(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const cleaned = raw
    .replace(/[;{}'"\\\r\n\t]/g, '')
    .split(',')
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter((part) => part.length > 0)
    .join(', ');
  return cleaned.slice(0, MAX_CUSTOM_FONT_LENGTH).trim();
}

export function normalizeFontSize(raw: unknown): FontSizeOption {
  if (typeof raw === 'number' && (FONT_SIZE_OPTIONS as readonly number[]).includes(raw)) {
    return raw as FontSizeOption;
  }
  return DEFAULT_FONT_SIZE;
}

export function resolveFontStack(preset: FontFamilyPreset, customFontFamily: string): string {
  if (preset !== 'custom') {
    return PRESET_FONT_STACKS[preset];
  }
  const sanitized = sanitizeFontFamily(customFontFamily);
  if (!sanitized) {
    return PRESET_FONT_STACKS.default;
  }
  const quoted = sanitized
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => `"${part}"`)
    .join(', ');
  return quoted ? `${quoted}, var(--font-sans-base)` : PRESET_FONT_STACKS.default;
}

export function applyTypography(settings: TypographySettings): void {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty(
    '--font-sans',
    resolveFontStack(settings.fontFamily, settings.customFontFamily),
  );
  rootStyle.setProperty('--bookmark-font-size', `${settings.fontSize}px`);
  rootStyle.setProperty('--bookmark-line-height', `${FONT_LINE_HEIGHTS[settings.fontSize]}px`);
}
