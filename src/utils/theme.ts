import { setToolbarIcon, type ThemePreference } from './colorScheme';

let mql: MediaQueryList | null = null;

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
      applyLightTheme();
      break;
    case 'dark':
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
      if (!mql) {
        mql = window.matchMedia('(prefers-color-scheme: dark)');
        mql.addEventListener('change', colorSchemeTest);
      }
      colorSchemeTest(mql);
      break;
    }
  }
}
