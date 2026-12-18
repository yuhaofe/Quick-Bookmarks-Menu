import { defineBackground } from 'wxt/utils/define-background';
import { handleColorSchemeMessage, normalizeTheme, syncThemeWatcher } from '../utils/colorScheme';
import { initConfig } from '../utils/config';

export default defineBackground({
  type: 'module',
  main() {
    chrome.runtime.onInstalled.addListener(init);
    chrome.runtime.onStartup.addListener(init);
    chrome.runtime.onMessage.addListener(handleColorSchemeMessage);

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== 'local' || !changes.theme) {
        return;
      }
      void syncThemeWatcher(normalizeTheme(changes.theme.newValue));
    });

    async function init() {
      try {
        const qbm = await initConfig();
        await syncThemeWatcher(normalizeTheme(qbm.theme));
      } catch (error) {
        console.error('Initialization failed:', error);
      }
    }
  },
});
