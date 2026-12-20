import { setToolbarIcon, type ThemePreference } from './colorScheme';

let mql: MediaQueryList | null = null;
let mqlListener: ((e: MediaQueryListEvent) => void) | null = null;

function detachColorSchemeListener() {
  if (mql && mqlListener) {
    mql.removeEventListener('change', mqlListener);
  }
  mql = null;
  mqlListener = null;
}

export function applyTheme(theme: ThemePreference) {
  const rootElm = document.documentElement;

  const applyDarkTheme = () => {
    rootElm.classList.add('theme-dark');
    rootElm.classList.remove('theme-light');
    setToolbarIcon('dark');
  };

  const applyLightTheme = () => {
    rootElm.classList.add('theme-light');
    rootElm.classList.remove('theme-dark');
    setToolbarIcon('light');
  };

  switch (theme) {
    case 'light':
      detachColorSchemeListener();
      applyLightTheme();
      break;
    case 'dark':
      detachColorSchemeListener();
      applyDarkTheme();
      break;
    default: {
      const colorSchemeTest = (e: MediaQueryListEvent | MediaQueryList) => {
        if (e.matches) {
          applyDarkTheme();
        } else {
          applyLightTheme();
        }
      };
      if (!mql || !mqlListener) {
        detachColorSchemeListener();
        mql = window.matchMedia('(prefers-color-scheme: dark)');
        mqlListener = colorSchemeTest;
        mql.addEventListener('change', mqlListener);
      }
      colorSchemeTest(mql);
      break;
    }
  }
}
