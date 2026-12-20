import type { DoNotCloseMode, OpenTarget } from './config';

export function shouldKeepPopupOpen(doNotClose: DoNotCloseMode, target: OpenTarget): boolean {
  if (doNotClose === 'both') {
    return true;
  }
  if (target === 'current') {
    return doNotClose === 'current';
  }
  return doNotClose === 'background';
}

export function openBookmarkUrl(
  url: string | undefined,
  target: OpenTarget,
  doNotClose: DoNotCloseMode,
): boolean {
  if (!url) {
    return false;
  }

  switch (target) {
    case 'new':
    case 'background':
      chrome.tabs.create({ url, active: target === 'new' });
      break;
    default:
      chrome.tabs.update({ url });
      break;
  }

  if (!shouldKeepPopupOpen(doNotClose, target)) {
    window.close();
  }
  return true;
}
