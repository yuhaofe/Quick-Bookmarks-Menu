import { render } from 'preact';
import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import ContextMenu from '../../components/ContextMenu';
import ContextWrapper, { type Message, type Page } from '../../components/ContextWrapper';
import PopupContainer from '../../components/PopupContainer';
import type { BookmarkEditSavedInfo } from '../../components/PopupContainer/EditBookmarkPage';
import PopupFooter from '../../components/PopupFooter';
import PopupHeader, { type SearchInputActions } from '../../components/PopupHeader';
import { useFolderBatchOpen } from '../../hooks/useFolderBatchOpen';
import {
  initStorage,
  loadStorage,
  normalizeStorageV2,
  type PreferencesPatch,
  updatePreferences as persistPreferences,
  updateState as persistState,
  type StatePatch,
  type StorageSchemaV2,
} from '../../utils/config';
import { clearKeyboardNavigation } from '../../utils/interaction';
import { applyPopupWidth, calcPopupLayout, countVisibleItems } from '../../utils/layout';
import { applyTheme } from '../../utils/theme';
import { applyTypography } from '../../utils/typography';
import './Popup.scss';

interface PopupProps {
  storage: StorageSchemaV2;
  initialItems: chrome.bookmarks.BookmarkTreeNode[];
}

function Popup(props: PopupProps) {
  const [preferences, setPreferences] = useState(props.storage.preferences);
  const [state, setState] = useState(props.storage.state);
  const [page, setPage] = useState<Page>({
    type: 'folder',
    key: props.storage.state.startup.folderId,
  });
  const [lastFolderId, setLastFolderId] = useState(props.storage.state.startup.folderId);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const pageRef = useRef(page);
  pageRef.current = page;
  const lastFolderIdRef = useRef(lastFolderId);
  lastFolderIdRef.current = lastFolderId;
  const hiddenIdsRef = useRef(state.hiddenIds);
  hiddenIdsRef.current = state.hiddenIds;
  const fallbackFolderIdRef = useRef(
    state.startup.folderId || preferences.navigation.rootId || '0',
  );
  fallbackFolderIdRef.current = state.startup.folderId || preferences.navigation.rootId || '0';

  const editReturnPageRef = useRef<Page | null>(null);
  const searchActionsRef = useRef<SearchInputActions | null>(null);
  const focusFirstResultRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    window.addEventListener('pointermove', clearKeyboardNavigation, { passive: true });
    return () => {
      window.removeEventListener('pointermove', clearKeyboardNavigation);
    };
  }, []);

  const notify = useCallback((msg: Message) => {
    setMsgs((prev) => [...prev, msg]);
  }, []);

  const clearMsg = useCallback(() => {
    setMsgs([]);
  }, []);

  const { pendingOpenFolder, requestOpenFolder, confirmOpenFolder, cancelOpenFolder } =
    useFolderBatchOpen({
      hiddenIds: state.hiddenIds,
      sortOrder: preferences.navigation.sortOrder,
      doNotClose: preferences.opening.doNotClose,
      notify,
      clearMsg,
    });

  const blurActiveListItem = useCallback(() => {
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement.closest('.bookmark-list')
    ) {
      document.activeElement.blur();
    }
  }, []);

  const navigate = useCallback(
    (type: Page['type'], key: Page['key']) => {
      const currentPage = pageRef.current;
      if (type === 'edit') {
        if (currentPage.type !== 'edit') {
          editReturnPageRef.current = currentPage;
        }
        setEditTitle(chrome.i18n.getMessage('edit_bookmark_title'));
        blurActiveListItem();
      } else if (type === 'folder') {
        editReturnPageRef.current = null;
        setLastFolderId(key);
        blurActiveListItem();
      } else {
        editReturnPageRef.current = null;
        if (currentPage.type === 'folder') {
          setLastFolderId(currentPage.key);
        }
      }
      cancelOpenFolder();
      setPage({ type, key });
    },
    [blurActiveListItem, cancelOpenFolder],
  );

  const goBack = useCallback(() => {
    const currentPage = pageRef.current;
    if (currentPage.type === 'edit' && editReturnPageRef.current) {
      const returnPage = editReturnPageRef.current;
      editReturnPageRef.current = null;
      cancelOpenFolder();
      setPage(returnPage);
      return;
    }
    editReturnPageRef.current = null;
    const target = lastFolderIdRef.current || fallbackFolderIdRef.current;
    blurActiveListItem();
    cancelOpenFolder();
    setPage({ type: 'folder', key: target });
  }, [blurActiveListItem, cancelOpenFolder]);

  const handleEditHeaderTitleChange = useCallback((nextTitle: string) => {
    setEditTitle(nextTitle);
  }, []);

  const handleEditSaved = useCallback(
    (info: BookmarkEditSavedInfo) => {
      const undo = async () => {
        clearMsg();
        try {
          await chrome.bookmarks.update(info.id, info.undoChanges);
          notify({
            target: info.undoChanges.title ?? info.title,
            action: chrome.i18n.getMessage('edit_undone'),
          });
        } catch {
          notify({
            target: info.title,
            action: chrome.i18n.getMessage('edit_save_failed'),
          });
        }
      };

      goBack();
      setMsgs([
        {
          target: info.title,
          action: chrome.i18n.getMessage('edit_saved'),
          actionLabel: chrome.i18n.getMessage('undo'),
          onAction: () => void undo(),
          durationMs: 5000,
        },
      ]);
    },
    [clearMsg, goBack, notify],
  );

  const handleParentFolderChange = useCallback((nextParentId: string | null) => {
    setParentFolderId(nextParentId);
  }, []);

  const handleFocusFirstResult = useCallback(() => {
    focusFirstResultRef.current?.();
  }, []);

  const handleFocusSearchInput = useCallback((appendChar?: string) => {
    searchActionsRef.current?.focus(appendChar);
  }, []);

  const handleGoParent = useCallback(() => {
    const currentPage = pageRef.current;
    if (currentPage.type === 'folder') {
      if (parentFolderId) {
        navigate('folder', parentFolderId);
      }
      return;
    }
    if (currentPage.type === 'hidden') {
      goBack();
    }
  }, [parentFolderId, navigate, goBack]);

  const updatePreferences = useCallback(async (patch: PreferencesPatch) => {
    const next = await persistPreferences(patch);
    setPreferences(next);
    return next;
  }, []);

  const updateState = useCallback(async (patch: StatePatch) => {
    const next = await persistState(patch);
    setState(next);
    return next;
  }, []);

  const setItemHide = useCallback(
    (key: string) => {
      const currentHidden = hiddenIdsRef.current;
      const hiddenIds = currentHidden.includes(key)
        ? currentHidden.filter((e) => e !== key)
        : currentHidden.concat([key]);
      void updateState({ hiddenIds });
    },
    [updateState],
  );

  const store = useMemo(
    () => ({ preferences, state, updatePreferences, updateState }),
    [preferences, state, updatePreferences, updateState],
  );

  return (
    <ContextWrapper
      nav={navigate}
      store={store}
      notify={notify}
      hide={setItemHide}
      openFolder={requestOpenFolder}
    >
      <PopupHeader
        page={page}
        msgs={msgs}
        clearMsg={clearMsg}
        goBack={goBack}
        horiz={preferences.appearance.layout === 'x'}
        pendingOpenFolder={pendingOpenFolder}
        onConfirmOpenFolder={confirmOpenFolder}
        onCancelOpenFolder={cancelOpenFolder}
        onParentFolderChange={handleParentFolderChange}
        onFocusFirstResult={handleFocusFirstResult}
        searchActionsRef={searchActionsRef}
        editTitle={editTitle}
      />
      <PopupContainer
        page={page}
        hidden={state.hiddenIds}
        initialItems={props.initialItems}
        focusFirstResultRef={focusFirstResultRef}
        onFocusSearchInput={handleFocusSearchInput}
        onGoParent={
          (page.type === 'folder' && parentFolderId) || page.type === 'hidden'
            ? handleGoParent
            : undefined
        }
        onEditHeaderTitleChange={handleEditHeaderTitleChange}
        onEditSaved={handleEditSaved}
        onEditCancel={goBack}
      />
      <PopupFooter page={page} goBack={goBack} />
      <ContextMenu />
    </ContextWrapper>
  );
}

const localizedTitle = chrome.i18n.getMessage('tooltip');
if (localizedTitle) {
  document.title = localizedTitle;
}

// Preload storage and startup folder items before first render so popup opens at its final size
loadStorage()
  .catch((error) => {
    console.error('Failed to load config:', error);
    return normalizeStorageV2(undefined);
  })
  .then(async (storage) => {
    // Ensure legacy v1 storage migrates cleanly even if popup opens before SW onInstalled completes
    void initStorage().catch((error) => {
      console.error('Failed to initialize storage:', error);
    });

    let initialItems: chrome.bookmarks.BookmarkTreeNode[] = [];
    try {
      initialItems = await chrome.bookmarks.getChildren(storage.state.startup.folderId);
    } catch (error) {
      console.error('Failed to load startup bookmarks:', error);
      // Graceful fallback to root folder if startup folder was deleted
      if (storage.state.startup.folderId !== storage.preferences.navigation.rootId) {
        try {
          initialItems = await chrome.bookmarks.getChildren(storage.preferences.navigation.rootId);
          storage.state.startup.folderId = storage.preferences.navigation.rootId;
        } catch {
          initialItems = [];
        }
      }
    }

    const layout = calcPopupLayout({
      pageType: 'folder',
      scroll: storage.preferences.appearance.layout,
      itemCount: countVisibleItems(
        initialItems,
        storage.state.hiddenIds,
        storage.preferences.visibility.showHidden,
      ),
    });
    applyPopupWidth(layout.width);
    applyTheme(storage.preferences.appearance.theme);
    applyTypography(storage.preferences.appearance);

    const app = document.getElementById('app');
    if (app) {
      render(<Popup storage={storage} initialItems={initialItems} />, app);
    }
  });
