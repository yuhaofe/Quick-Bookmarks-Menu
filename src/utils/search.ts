const CJK_CHAR_PATTERN = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;

/**
 * Determine whether a keyword should trigger chrome.bookmarks.search().
 * - Keywords with 2+ non-whitespace characters always trigger search.
 * - Single CJK characters trigger search because they carry high semantic density
 *   and match far fewer bookmarks than single Latin letters or digits.
 * - Single ASCII/Latin letters or digits are skipped to avoid slow broad matches.
 */
export function shouldTriggerSearch(keyword: string): boolean {
  const trimmed = keyword.trim();
  if (trimmed.length >= 2) {
    return true;
  }
  if (trimmed.length === 1) {
    return CJK_CHAR_PATTERN.test(trimmed);
  }
  return false;
}
