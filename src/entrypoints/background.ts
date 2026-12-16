import { defineBackground } from 'wxt/utils/define-background';
import { handleColorSchemeMessage, normalizeTheme, syncThemeWatcher } from '../utils/colorScheme';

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
      const qbm = await initConfig();
      await syncThemeWatcher(normalizeTheme(qbm.theme));
    }

    async function initConfig() {
      const stored = await chrome.storage.local.get([
        'openIn',
        'openInMiddle',
        'doNotClose',
        'hoverEnter',
        'startup',
        'root',
        'theme',
        'scroll',
        'hidden',
        'showHidden',
      ]);

      const qbm = {
        startup: ['1', 18] as [string, number],
        openIn: 'new',
        openInMiddle: 'background',
        doNotClose: 'none',
        hoverEnter: 'medium',
        root: '0',
        theme: 'auto',
        scroll: 'y',
        hidden: [] as string[],
        showHidden: false,
      };

      const startup = stored.startup as [string, number] | string | undefined;
      if (!startup) {
        const results = await chrome.bookmarks.get('1'); // check for mobile browser
        if (!Array.isArray(results) || !results.length) {
          qbm.startup = ['0', 18];
        }
        chrome.storage.local.set({ startup: qbm.startup });
      } else if (typeof startup === 'string' || !startup[1]) {
        // check for old format
        chrome.storage.local.set({ startup: [startup, 18] });
      } else {
        qbm.startup = startup;
      }

      const emptyOrSet = <K extends keyof typeof qbm>(
        name: K,
        value: (typeof qbm)[K] | undefined,
      ) => {
        if (!value) {
          chrome.storage.local.set({ [name]: qbm[name] });
        } else {
          qbm[name] = value;
        }
      };

      emptyOrSet('openIn', stored.openIn as string | undefined);
      emptyOrSet('openInMiddle', stored.openInMiddle as string | undefined);
      emptyOrSet('doNotClose', stored.doNotClose as string | undefined);
      emptyOrSet('hoverEnter', stored.hoverEnter as string | undefined);
      emptyOrSet('root', stored.root as string | undefined);
      emptyOrSet('theme', stored.theme as string | undefined);
      emptyOrSet('scroll', stored.scroll as string | undefined);
      emptyOrSet('hidden', stored.hidden as string[] | undefined);
      emptyOrSet('showHidden', stored.showHidden as boolean | undefined);

      return qbm;
    }
  },
});
