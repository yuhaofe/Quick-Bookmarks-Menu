import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { shouldTriggerSearch } from '../../utils/search';
import { type Message, NavContext, type Page, StoreContext } from '../ContextWrapper';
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
    }, 1000);
    return () => {
      window.clearTimeout(closeTimer);
    };
  }, [props.msg]);

  return (
    <div className="msg-banner">
      {props.msg.target && <span className="msg-target">{props.msg.target}</span>}
      <span>{props.msg.action}</span>
    </div>
  );
}

interface PopupHeaderProps {
  page: Page;
  horiz: boolean;
  msgs: Message[];
  clearMsg: () => void;
}

export default function PopupHeader(props: PopupHeaderProps) {
  const [paths, setPaths] = useState<BookmarkPathProps[]>([]);
  const [empty, setEmpty] = useState(true);
  const [lastId, setLastId] = useState('0');
  const [searchText, setSearchText] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const inputTimeoutRef = useRef<number | null>(null);
  const navigate = useContext(NavContext);
  const { preferences } = useContext(StoreContext);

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
        const lastPath = newPaths[newPaths.length - 1];
        if (lastPath) {
          lastPath.last = true;
        }
        setPaths(newPaths);
        setEmpty(false);
        return;
      }
      await loadPath(first.parentId, newPaths);
    };

    if (props.page.type === 'folder') {
      void loadPath(props.page.key, []);
    }
    if (props.page.type === 'search') {
      searchInput.current?.focus();
    } else {
      clearSearchTimeout();
    }

    return () => {
      cancelled = true;
    };
  }, [props.page, rootId]);

  const enterSearch = () => {
    if (props.page.type === 'folder') {
      setLastId(props.page.key);
    }
    setSearchText('');
    navigate('search', '');
  };

  useEffect(() => {
    if (props.page.type !== 'folder') {
      return;
    }
    const handleKeyDown = () => {
      enterSearch();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [props.page.type, props.page.key]);

  const onInput = (e: Event) => {
    if (!(e.target instanceof HTMLInputElement)) {
      return;
    }
    const keyword = e.target.value;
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
    }, 400);
  };

  const switchView = () => {
    if (props.page.type !== 'search') {
      enterSearch();
    } else {
      clearSearchTimeout();
      navigate('folder', lastId);
    }
  };

  return (
    <div className={`popup-header popup-header-${props.horiz ? 'horiz' : 'vert'}`}>
      <div
        className={`popup-header-path${empty ? ' popup-header-path-empty' : ''} ${props.page.type === 'folder' ? 'show-flex' : 'hide'}`}
      >
        {paths.map((path) => (
          <BookmarkPath key={path.id} {...path} />
        ))}
      </div>
      <input
        className={`popup-header-search ${props.page.type === 'search' ? 'show-flex' : 'hide'}`}
        type="text"
        onInput={onInput}
        value={searchText}
        ref={searchInput}
      />
      <div
        className={`popup-header-hidden ${props.page.type === 'hidden' ? 'show-inline' : 'hide'}`}
      >
        {chrome.i18n.getMessage('hidden_list')}
      </div>
      <div
        className={`popup-header-hidden ${props.page.type === 'options' ? 'show-inline' : 'hide'}`}
      >
        {chrome.i18n.getMessage('options')}
      </div>
      <button
        type="button"
        className="search-button"
        onClick={switchView}
        aria-label="toggle search"
      />
      {props.msgs.map((msg, index) => (
        <PopupMessage
          key={`${msg.target}:${msg.action}:${index}`}
          msg={msg}
          onClose={props.clearMsg}
        />
      ))}
    </div>
  );
}
