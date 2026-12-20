import { defineBackground } from 'wxt/utils/define-background';
import { handleColorSchemeMessage, normalizeTheme, syncThemeWatcher } from '../utils/colorScheme';
import { initStorage, type PreferencesV2 } from '../utils/config';

function readChangedTheme(value: unknown): unknown {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  const appearance = (value as Partial<PreferencesV2>).appearance;
  return typeof appearance === 'object' && appearance !== null ? appearance.theme : undefined;
}

export default defineBackground({
  type: 'module',
  main() {
    chrome.runtime.onInstalled.addListener(init);
    chrome.runtime.onStartup.addListener(init);
    chrome.runtime.onMessage.addListener(handleColorSchemeMessage);

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local') {
        return;
      }
      if (changes.preferences) {
        const nextTheme = readChangedTheme(changes.preferences.newValue);
        const prevTheme = readChangedTheme(changes.preferences.oldValue);
        if (nextTheme !== prevTheme && nextTheme !== undefined) {
          void syncThemeWatcher(normalizeTheme(nextTheme));
        }
        return;
      }
      if (changes.theme) {
        void syncThemeWatcher(normalizeTheme(changes.theme.newValue));
      }
    });

    async function init() {
      try {
        const storage = await initStorage();
        await syncThemeWatcher(normalizeTheme(storage.preferences.appearance.theme));
      } catch (error) {
        console.error('Initialization failed:', error);
      }
    }
  },
});
