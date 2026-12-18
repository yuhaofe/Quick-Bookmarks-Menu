import { useContext, useEffect, useRef } from 'preact/hooks';
import { HOVER_ENTER_DELAY_MS } from '../../utils/interaction';
import { NavContext, NotifyContext, StoreContext } from '../ContextWrapper';
import { ChevronRightIcon, FolderIcon } from '../Icons';
import './BookmarkPath.scss';

export interface BookmarkPathProps {
  id: string;
  title: string;
  first?: boolean;
  last?: boolean;
}

export default function BookmarkPath(props: BookmarkPathProps) {
  const navigate = useContext(NavContext);
  const { preferences, updateState } = useContext(StoreContext);
  const notify = useContext(NotifyContext);
  const hoverTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (hoverTimeoutRef.current !== null) {
        window.clearTimeout(hoverTimeoutRef.current);
      }
    };
  }, []);

  const openFolder = () => {
    navigate('folder', props.id);
  };

  const onMouseOver = () => {
    if (preferences.navigation.hoverEnter === 'off' || props.last) return;
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
    }
    hoverTimeoutRef.current = window.setTimeout(() => {
      hoverTimeoutRef.current = null;
      openFolder();
    }, HOVER_ENTER_DELAY_MS[preferences.navigation.hoverEnter]);
  };

  const onMouseOut = () => {
    if (hoverTimeoutRef.current !== null) {
      window.clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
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
    <div className="bookmark-path-segment">
      {!props.first && <ChevronRightIcon size={12} className="bookmark-path-sep" />}
      <button
        type="button"
        className={`bookmark-path${props.last ? ' is-current' : ''}`}
        onClick={onClick}
        onMouseOver={onMouseOver}
        onMouseOut={onMouseOut}
        title={props.last ? chrome.i18n.getMessage('set_startup') : props.title}
      >
        {props.first && <FolderIcon size={13} className="bookmark-path-icon" />}
        <span className="bookmark-path-text">{props.title}</span>
      </button>
    </div>
  );
}
