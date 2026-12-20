import { useCallback, useRef, useState } from 'preact/hooks';
import type { Message, PendingOpenFolder } from '../components/ContextWrapper';
import type { DoNotCloseMode, SortOrder } from '../utils/config';
import {
  collectFolderBookmarkUrls,
  FOLDER_OPEN_CONFIRM_THRESHOLD,
  type FolderOpenTarget,
  openFolderUrls,
} from '../utils/folder';
import { shouldKeepPopupOpen } from '../utils/open';

interface UseFolderBatchOpenOptions {
  hiddenIds: readonly string[];
  sortOrder: SortOrder;
  doNotClose: DoNotCloseMode;
  notify: (msg: Message) => void;
  clearMsg: () => void;
}

export function useFolderBatchOpen({
  hiddenIds,
  sortOrder,
  doNotClose,
  notify,
  clearMsg,
}: UseFolderBatchOpenOptions) {
  const [pendingOpenFolder, setPendingOpenFolder] = useState<PendingOpenFolder | null>(null);
  const pendingRef = useRef(pendingOpenFolder);
  pendingRef.current = pendingOpenFolder;
  const optionsRef = useRef({ hiddenIds, sortOrder, doNotClose });
  optionsRef.current = { hiddenIds, sortOrder, doNotClose };

  const executeOpenFolder = useCallback(
    async (folderTitle: string, target: FolderOpenTarget, urls: readonly string[]) => {
      const keepOpen = shouldKeepPopupOpen(optionsRef.current.doNotClose, 'background');
      const result = await openFolderUrls(urls, target, keepOpen);
      if (result.opened === 0 && urls.length > 0) {
        notify({
          target: folderTitle,
          action: chrome.i18n.getMessage('folder_open_failed'),
        });
      }
    },
    [notify],
  );

  const requestOpenFolder = useCallback(
    async (folderId: string, folderTitle: string, target: FolderOpenTarget) => {
      let children: chrome.bookmarks.BookmarkTreeNode[] = [];
      try {
        children = await chrome.bookmarks.getChildren(folderId);
      } catch {
        notify({
          target: folderTitle,
          action: chrome.i18n.getMessage('folder_open_failed'),
        });
        return;
      }
      const urls = collectFolderBookmarkUrls(children, {
        hiddenIds: optionsRef.current.hiddenIds,
        sortOrder: optionsRef.current.sortOrder,
      });
      if (urls.length === 0) {
        setPendingOpenFolder(null);
        notify({
          target: folderTitle,
          action: chrome.i18n.getMessage('folder_empty_openable'),
        });
        return;
      }
      if (urls.length > FOLDER_OPEN_CONFIRM_THRESHOLD) {
        clearMsg();
        setPendingOpenFolder({ folderId, folderTitle, target, urls });
        return;
      }
      setPendingOpenFolder(null);
      await executeOpenFolder(folderTitle, target, urls);
    },
    [notify, clearMsg, executeOpenFolder],
  );

  const confirmOpenFolder = useCallback(() => {
    const pending = pendingRef.current;
    if (!pending) {
      return;
    }
    pendingRef.current = null;
    setPendingOpenFolder(null);
    void executeOpenFolder(pending.folderTitle, pending.target, pending.urls);
  }, [executeOpenFolder]);

  const cancelOpenFolder = useCallback(() => {
    pendingRef.current = null;
    setPendingOpenFolder(null);
  }, []);

  return {
    pendingOpenFolder,
    requestOpenFolder,
    confirmOpenFolder,
    cancelOpenFolder,
  };
}
