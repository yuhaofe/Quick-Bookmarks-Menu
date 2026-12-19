import { render } from 'preact';
import { useState } from 'preact/hooks';
import ContextMenu from '../../components/ContextMenu';
import ContextWrapper, { type Message, type Page } from '../../components/ContextWrapper';
import PopupContainer from '../../components/PopupContainer';
import PopupFooter from '../../components/PopupFooter';
import PopupHeader from '../../components/PopupHeader';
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

  const navigate = (type: Page['type'], key: Page['key']) => {
    if (type === 'folder') {
      setLastFolderId(key);
    } else if (page.type === 'folder') {
      setLastFolderId(page.key);
    }
    setPage({ type, key });
  };

  const goBack = () => {
    const target = lastFolderId || state.startup.folderId || preferences.navigation.rootId || '0';
    setPage({ type: 'folder', key: target });
  };

  const notify = (msg: Message) => {
    setMsgs((prev) => [...prev, msg]);
  };

  const clearMsg = () => {
    setMsgs([]);
  };

  const updatePreferences = async (patch: PreferencesPatch) => {
    const next = await persistPreferences(patch);
    setPreferences(next);
    return next;
  };

  const updateState = async (patch: StatePatch) => {
    const next = await persistState(patch);
    setState(next);
    return next;
  };

  const setItemHide = (key: string) => {
    const hiddenIds = state.hiddenIds.includes(key)
      ? state.hiddenIds.filter((e) => e !== key)
      : state.hiddenIds.concat([key]);
    void updateState({ hiddenIds });
  };

  return (
    <ContextWrapper
      nav={navigate}
      store={{ preferences, state, updatePreferences, updateState }}
      notify={notify}
      hide={setItemHide}
    >
      <PopupHeader
        page={page}
        msgs={msgs}
        clearMsg={clearMsg}
        goBack={goBack}
        horiz={preferences.appearance.layout === 'x'}
      />
      <PopupContainer page={page} hidden={state.hiddenIds} initialItems={props.initialItems} />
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
