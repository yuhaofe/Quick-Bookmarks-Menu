import { useContext, useEffect, useRef } from 'preact/hooks';
import { NavContext, NotifyContext, StoreContext } from '../ContextWrapper';
import './BookmarkPath.scss';

export interface BookmarkPathProps {
  id: string;
  title: string;
  last?: boolean;
}

export default function BookmarkPath(props: BookmarkPathProps) {
  const navigate = useContext(NavContext);
  const { preferences, updateState } = useContext(StoreContext);
  const notify = useContext(NotifyContext);
  const clickTimeoutRef = useRef<number | null>(null);

  const hoverEnterSpeed = {
    slow: 800,
    medium: 500,
    fast: 200,
  };

  useEffect(() => {
    return () => {
      if (clickTimeoutRef.current !== null) {
        window.clearTimeout(clickTimeoutRef.current);
      }
    };
  }, []);

  const openFolder = () => {
    navigate('folder', props.id);
  };

  const onMouseOver = () => {
    if (preferences.navigation.hoverEnter === 'off' || props.last) return;
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
    }
    clickTimeoutRef.current = window.setTimeout(() => {
      clickTimeoutRef.current = null;
      openFolder();
    }, hoverEnterSpeed[preferences.navigation.hoverEnter]);
  };

  const onMouseOut = () => {
    if (clickTimeoutRef.current !== null) {
      window.clearTimeout(clickTimeoutRef.current);
      clickTimeoutRef.current = null;
    }
  };

  const onClick = async () => {
    if (props.last) {
      const results = await chrome.bookmarks.getChildren(props.id);
      await updateState({ startup: { folderId: props.id, itemCount: results.length } });
      notify({ target: props.title, action: chrome.i18n.getMessage('set_startup_done') });
    } else {
      openFolder();
    }
  };

  return (
    <button
      type="button"
      className="bookmark-path"
      role="link"
      tabIndex={0}
      onClick={onClick}
      onMouseOver={onMouseOver}
      onMouseOut={onMouseOut}
      title={props.last ? chrome.i18n.getMessage('set_startup') : ''}
    >
      <span className="bookmark-path-text">{props.title}</span>
    </button>
  );
}
