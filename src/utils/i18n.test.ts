import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface LocaleEntry {
  message: string;
  placeholders?: Record<string, { content: string; example?: string }>;
}

type LocaleMessages = Record<string, LocaleEntry>;

const LOCALES_DIR = resolve(process.cwd(), 'public/_locales');

function loadLocale(locale: string): LocaleMessages {
  const filePath = resolve(LOCALES_DIR, locale, 'messages.json');
  return JSON.parse(readFileSync(filePath, 'utf8')) as LocaleMessages;
}

const allLocales = readdirSync(LOCALES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();

const enMessages = loadLocale('en');
const enKeys = Object.keys(enMessages).sort();

describe('i18n locale bundles', () => {
  it('includes all expected Tier-1 and Tier-2 locales', () => {
    expect(allLocales).toEqual([
      'de',
      'en',
      'es',
      'fr',
      'ja',
      'ko',
      'pt_BR',
      'ru',
      'zh_CN',
      'zh_TW',
    ]);
  });

  for (const locale of allLocales) {
    it(`${locale} matches en keys, has non-empty messages, and preserves placeholders`, () => {
      const messages = loadLocale(locale);
      const keys = Object.keys(messages).sort();

      expect(keys).toEqual(enKeys);

      for (const key of enKeys) {
        const entry = messages[key];
        const enEntry = enMessages[key];
        expect(typeof entry?.message, `${locale}.${key} message`).toBe('string');
        expect(entry?.message.trim().length, `${locale}.${key} non-empty`).toBeGreaterThan(0);

        if (enEntry?.placeholders) {
          expect(entry?.placeholders, `${locale}.${key} placeholders`).toBeDefined();
          const expectedNames = Object.keys(enEntry.placeholders).sort();
          const actualNames = Object.keys(entry?.placeholders ?? {}).sort();
          expect(actualNames, `${locale}.${key} placeholder names`).toEqual(expectedNames);

          for (const name of expectedNames) {
            expect(entry?.placeholders?.[name]?.content, `${locale}.${key}.${name} content`).toBe(
              enEntry.placeholders[name]?.content,
            );
            const token = `$${name.toUpperCase()}$`;
            expect(entry?.message.toUpperCase(), `${locale}.${key} token ${token}`).toContain(
              token,
            );
          }
        }
      }
    });
  }
});
