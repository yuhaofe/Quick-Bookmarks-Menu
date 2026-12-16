import { defineBackground } from 'wxt/utils/define-background';

export default defineBackground({
  type: 'module',
  main() {
    let creating: Promise<void> | null; // A global promise to avoid concurrency issues

    chrome.runtime.onInstalled.addListener(init);
    chrome.runtime.onStartup.addListener(init);

    chrome.runtime.onMessage.addListener(async (message) => {
      if (message.type === 'COLOR_SCHEME_CHANGED') {
        const { theme } = await chrome.storage.local.get(['theme']);
        if (theme !== 'auto') {
          return;
        }
        switch (message.value) {
          case 'dark':
            chrome.action.setIcon({
              path: {
                '16': '/icons/qbm16-dark.png',
                '32': '/icons/qbm32-dark.png',
              },
            });
            break;
          case 'light':
            chrome.action.setIcon({
              path: {
                '16': '/icons/qbm16.png',
                '32': '/icons/qbm32.png',
              },
            });
            break;
          default:
            break;
        }
      }
    });

    async function init() {
      await initConfig();
      await setupOffscreenDocument('offscreen.html');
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

    async function setupOffscreenDocument(path: string) {
      // Check all windows controlled by the service worker to see if one
      // of them is the offscreen document with the given path
      const offscreenUrl = chrome.runtime.getURL(path);
      const existingContexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
        documentUrls: [offscreenUrl],
      });

      if (existingContexts.length > 0) {
        return;
      }

      // create offscreen document
      if (creating) {
        await creating;
      } else {
        creating = chrome.offscreen.createDocument({
          url: path,
          reasons: ['MATCH_MEDIA'],
          justification: 'listen to system light/dark mode change',
        });
        await creating;
        creating = null;
      }
    }
  },
});
