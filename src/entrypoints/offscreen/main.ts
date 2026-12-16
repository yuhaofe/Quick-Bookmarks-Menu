import { COLOR_SCHEME_CHANGED_MSG, startColorSchemeWatcher } from '../../utils/colorScheme';

startColorSchemeWatcher((scheme) => {
  chrome.runtime
    .sendMessage({
      type: COLOR_SCHEME_CHANGED_MSG,
      value: scheme,
    })
    .catch(() => {
      // Ignore transient errors while the service worker is starting up
    });
});
