import type { RefObject } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { hasActiveOverlay, shouldStartTypeToSearch } from '../../utils/keyboard';
import { shouldTriggerSearch } from '../../utils/search';
import {
  type Message,
  NavContext,
  type Page,
  type PendingOpenFolder,
  StoreContext,
} from '../ContextWrapper';
import { ArrowLeftIcon, InfoIcon, SearchIcon, XIcon } from '../Icons';
import BookmarkPath, { type BookmarkPathProps } from './BookmarkPath';
import './PopupHeader.scss';

interface PopupMessageProps {
  msg: Message;
  onClose: () => void;
}

function PopupMessage(props: PopupMessageProps) {
  const onCloseRef = useRef(props.onClose);
  onCloseRef.current = props.onClose;

  useEffect(() => {
    const closeTimer = window.setTimeout(() => {
      onCloseRef.current();
    }, props.msg.durationMs ?? 1600);
    return () => {
      window.clearTimeout(closeTimer);
    };
  }, [props.msg]);

  return (
    <div className="msg-banner" role="status" aria-live="polite">
      <InfoIcon size={15} className="msg-icon" />
      <span className="msg-text">
        {props.msg.target && <strong className="msg-target">{props.msg.target}</strong>}
        <span>{props.msg.action}</span>
      </span>
      {props.msg.actionLabel && props.msg.onAction && (
        <button type="button" className="msg-action-btn" onClick={() => props.msg.onAction?.()}>
          {props.msg.actionLabel}
        </button>
      )}
      <button
        type="button"
        className="msg-dismiss"
        onClick={() => onCloseRef.current()}
        aria-label={chrome.i18n.getMessage('dismiss')}
      >
        <XIcon size={14} />
      </button>
    </div>
  );
}

interface ConfirmOpenBannerProps {
  pending: PendingOpenFolder;
  onConfirm: () => void;
  onCancel: () => void;
}

function ConfirmOpenBanner(props: ConfirmOpenBannerProps) {
  const onCancelRef = useRef(props.onCancel);
  onCancelRef.current = props.onCancel;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        if (document.querySelector('.context-menu.show-flex')) {
          return;
        }
        e.preventDefault();
        onCancelRef.current();
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  const messageKey =
    props.pending.target === 'window' ? 'confirm_open_all_window' : 'confirm_open_all';
  const promptText = chrome.i18n.getMessage(messageKey, [String(props.pending.urls.length)]);
  const detailTitle = props.pending.folderTitle
    ? `${props.pending.folderTitle} · ${promptText}`
    : promptText;

  return (
    <div className="confirm-banner" role="alertdialog" aria-label={promptText} title={detailTitle}>
      <InfoIcon size={15} className="msg-icon" />
      <span className="confirm-text">{promptText}</span>
      <div className="confirm-actions">
        <button type="button" className="confirm-btn-secondary" onClick={props.onCancel}>
          {chrome.i18n.getMessage('confirm_cancel_action')}
        </button>
        <button type="button" className="confirm-btn-primary" onClick={props.onConfirm}>
          {chrome.i18n.getMessage('confirm_open_action')}
        </button>
      </div>
    </div>
  );
}

export interface SearchInputActions {
  focus: (appendChar?: string) => void;
}

interface PopupHeaderProps {
  page: Page;
  horiz: boolean;
  msgs: Message[];
  clearMsg: () => void;
  goBack: () => void;
  pendingOpenFolder: PendingOpenFolder | null;
  onConfirmOpenFolder: () => void;
  onCancelOpenFolder: () => void;
  onParentFolderChange: (parentId: string | null) => void;
  onFocusFirstResult: () => void;
  searchActionsRef: RefObject<SearchInputActions | null>;
  editTitle?: string;
}

export default function PopupHeader(props: PopupHeaderProps) {
  const [paths, setPaths] = useState<BookmarkPathProps[]>([]);
  const [searchText, setSearchText] = useState('');
  const searchTextRef = useRef(searchText);
  searchTextRef.current = searchText;
  const searchInput = useRef<HTMLInputElement>(null);
  const inputTimeoutRef = useRef<number | null>(null);
  const navigate = useContext(NavContext);
  const { preferences, state } = useContext(StoreContext);

  const rootId =
    preferences.navigation.rootId && !Number.isNaN(Number(preferences.navigation.rootId))
      ? preferences.navigation.rootId
      : '0';

  const clearSearchTimeout = () => {
    if (inputTimeoutRef.current !== null) {
      window.clearTimeout(inputTimeoutRef.current);
      inputTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearSearchTimeout();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadPath = async (id: string, newPaths: BookmarkPathProps[]) => {
      const results = await chrome.bookmarks.get(id);
      if (cancelled) {
        return;
      }
      const first = results[0];
      if (!first) {
        return;
      }
      const path: BookmarkPathProps = {
        id,
        title: id === '0' ? chrome.i18n.getMessage('home') : first.title,
      };
      newPaths.unshift(path);
      if (id === rootId || !first.parentId) {
        const firstPath = newPaths[0];
        if (firstPath) {
          firstPath.first = true;
        }
        const lastPath = newPaths[newPaths.length - 1];
        if (lastPath) {
          lastPath.last = true;
        }
        setPaths(newPaths);
        const parent = newPaths.length >= 2 ? newPaths[newPaths.length - 2] : undefined;
        props.onParentFolderChange(parent ? parent.id : null);
        return;
      }
      await loadPath(first.parentId, newPaths);
    };

    if (props.page.type === 'folder') {
      void loadPath(props.page.key, []);
    } else {
      props.onParentFolderChange(null);
    }
    if (props.page.type === 'search') {
      searchInput.current?.focus();
    } else {
      clearSearchTimeout();
    }

    return () => {
      cancelled = true;
    };
  }, [props.page, rootId, props.onParentFolderChange]);

  useEffect(() => {
    const handleChanged = (id: string, changeInfo: { title: string; url?: string }) => {
      if (id === '0' || changeInfo.title === undefined) {
        return;
      }
      setPaths((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          if (item.id !== id || item.title === changeInfo.title) {
            return item;
          }
          changed = true;
          return { ...item, title: changeInfo.title };
        });
        return changed ? next : prev;
      });
    };
    chrome.bookmarks.onChanged.addListener(handleChanged);
    return () => {
      chrome.bookmarks.onChanged.removeListener(handleChanged);
    };
  }, []);

  const enterSearch = (initialText = '') => {
    searchTextRef.current = initialText;
    setSearchText(initialText);
    clearSearchTimeout();
    if (initialText.length > 0 && shouldTriggerSearch(initialText)) {
      navigate('search', initialText.trim());
    } else {
      navigate('search', '');
    }
  };

  useEffect(() => {
    if (props.page.type !== 'folder') {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!shouldStartTypeToSearch(e)) {
        return;
      }
      e.preventDefault();
      enterSearch(e.key);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [props.page.type, props.page.key]);

  useEffect(() => {
    if (props.page.type === 'folder') {
      return;
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        clearSearchTimeout();
        props.goBack();
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('keydown', handleEscape);
    };
  }, [props.page.type, props.goBack]);

  const onInput = (e: Event) => {
    if (!(e.target instanceof HTMLInputElement)) {
      return;
    }
    const keyword = e.target.value;
    searchTextRef.current = keyword;
    setSearchText(keyword);
    clearSearchTimeout();

    const trimmed = keyword.trim();
    if (trimmed.length === 0) {
      navigate('search', '');
      return;
    }
    if (!shouldTriggerSearch(keyword)) {
      return;
    }

    inputTimeoutRef.current = window.setTimeout(() => {
      inputTimeoutRef.current = null;
      navigate('search', trimmed);
    }, 300);
  };

  const onSearchKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' && !e.isComposing && !hasActiveOverlay()) {
      e.preventDefault();
      props.onFocusFirstResult();
    }
  };

  props.searchActionsRef.current = {
    focus: (appendChar?: string) => {
      if (appendChar) {
        const nextText = `${searchTextRef.current}${appendChar}`;
        searchTextRef.current = nextText;
        setSearchText(nextText);
        clearSearchTimeout();
        const trimmed = nextText.trim();
        if (trimmed.length > 0 && shouldTriggerSearch(nextText)) {
          inputTimeoutRef.current = window.setTimeout(() => {
            inputTimeoutRef.current = null;
            navigate('search', trimmed);
          }, 300);
        }
      }
      searchInput.current?.focus();
      window.requestAnimationFrame(() => {
        const input = searchInput.current;
        if (input) {
          input.focus();
          const len = input.value.length;
          input.setSelectionRange(len, len);
        }
      });
    },
  };

  const onClearSearch = () => {
    clearSearchTimeout();
    searchTextRef.current = '';
    setSearchText('');
    navigate('search', '');
    searchInput.current?.focus();
  };

  const onExitSubView = () => {
    clearSearchTimeout();
    props.goBack();
  };

  const latestMsg = props.msgs[props.msgs.length - 1];

  return (
    <header className={`popup-header popup-header-${props.horiz ? 'horiz' : 'vert'}`}>
      {props.page.type === 'folder' && (
        <>
          <nav
            className="popup-header-path"
            aria-label={chrome.i18n.getMessage('breadcrumb_label')}
          >
            {paths.map((path) => (
              <BookmarkPath key={path.id} {...path} />
            ))}
          </nav>
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => enterSearch('')}
            title={chrome.i18n.getMessage('toggle_search')}
            aria-label={chrome.i18n.getMessage('toggle_search')}
          >
            <SearchIcon size={18} />
          </button>
        </>
      )}

      {props.page.type === 'search' && (
        <div className="popup-header-search-bar">
          <SearchIcon size={16} className="popup-header-search-icon" />
          <input
            className="popup-header-search"
            type="text"
            placeholder={chrome.i18n.getMessage('search_placeholder')}
            onInput={onInput}
            onKeyDown={onSearchKeyDown}
            value={searchText}
            ref={searchInput}
          />
          {searchText.length > 0 && (
            <button
              type="button"
              className="header-clear-btn"
              onClick={onClearSearch}
              title={chrome.i18n.getMessage('clear_search')}
              aria-label={chrome.i18n.getMessage('clear_search')}
            >
              <XIcon size={14} />
            </button>
          )}
          <button
            type="button"
            className="header-esc-chip"
            onClick={onExitSubView}
            title={chrome.i18n.getMessage('back')}
          >
            {chrome.i18n.getMessage('esc_hint')}
          </button>
        </div>
      )}

      {props.page.type === 'hidden' && (
        <>
          <button
            type="button"
            className="header-icon-btn"
            onClick={onExitSubView}
            title={chrome.i18n.getMessage('back')}
            aria-label={chrome.i18n.getMessage('back')}
          >
            <ArrowLeftIcon size={16} />
          </button>
          <div className="popup-header-title">
            <span>{chrome.i18n.getMessage('hidden_list')}</span>
            <span className="popup-header-badge">{state.hiddenIds.length}</span>
          </div>
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => enterSearch('')}
            title={chrome.i18n.getMessage('toggle_search')}
            aria-label={chrome.i18n.getMessage('toggle_search')}
          >
            <SearchIcon size={18} />
          </button>
        </>
      )}

      {props.page.type === 'options' && (
        <>
          <button
            type="button"
            className="header-icon-btn"
            onClick={onExitSubView}
            title={chrome.i18n.getMessage('back')}
            aria-label={chrome.i18n.getMessage('back')}
          >
            <ArrowLeftIcon size={16} />
          </button>
          <div className="popup-header-title">
            <span>{chrome.i18n.getMessage('options')}</span>
          </div>
          <div className="header-spacer" />
        </>
      )}

      {props.page.type === 'edit' && (
        <>
          <button
            type="button"
            className="header-icon-btn"
            onClick={onExitSubView}
            title={chrome.i18n.getMessage('back')}
            aria-label={chrome.i18n.getMessage('back')}
          >
            <ArrowLeftIcon size={16} />
          </button>
          <div className="popup-header-title">
            <span>{props.editTitle || chrome.i18n.getMessage('edit_bookmark_title')}</span>
          </div>
          <div className="header-spacer" />
        </>
      )}

      {props.pendingOpenFolder ? (
        <ConfirmOpenBanner
          pending={props.pendingOpenFolder}
          onConfirm={props.onConfirmOpenFolder}
          onCancel={props.onCancelOpenFolder}
        />
      ) : (
        latestMsg && <PopupMessage msg={latestMsg} onClose={props.clearMsg} />
      )}
    </header>
  );
}
