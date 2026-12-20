import { useContext } from 'preact/hooks';
import { useHoverOpen } from '../../hooks/useHoverOpen';
import { NavContext, NotifyContext, StoreContext } from '../ContextWrapper';
import { ChevronRightIcon } from '../Icons';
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

  const openFolder = () => {
    navigate('folder', props.id);
  };

  const { handleMouseOver, handleMouseOut } = useHoverOpen({
    speed: preferences.navigation.hoverEnter,
    enabled: !props.last,
    onOpen: openFolder,
  });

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
      {!props.first && <ChevronRightIcon size={13} className="bookmark-path-sep" />}
      <button
        type="button"
        className={`bookmark-path${props.last ? ' is-current' : ''}`}
        onClick={onClick}
        onMouseOver={handleMouseOver}
        onMouseOut={handleMouseOut}
        title={props.last ? chrome.i18n.getMessage('set_startup') : props.title}
      >
        <span className="bookmark-path-text">{props.title}</span>
      </button>
    </div>
  );
}
