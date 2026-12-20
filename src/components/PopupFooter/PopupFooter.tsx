import { useContext } from 'preact/hooks';
import { openBookmarkUrl } from '../../utils/open';
import { NavContext, type Page, StoreContext } from '../ContextWrapper';
import { BookmarkIcon, EyeIcon, SettingsIcon } from '../Icons';
import './PopupFooter.scss';

const BOOKMARK_MANAGER_URL = 'chrome://bookmarks';

interface PopupFooterProps {
  page: Page;
  goBack: () => void;
}

export default function PopupFooter(props: PopupFooterProps) {
  const navigate = useContext(NavContext);
  const { preferences } = useContext(StoreContext);

  const onManageClick = () => {
    openBookmarkUrl(
      BOOKMARK_MANAGER_URL,
      preferences.opening.openIn,
      preferences.opening.doNotClose,
    );
  };

  const onManageMouseDown = (e: MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
    }
  };

  const onManageMouseUp = (e: MouseEvent) => {
    if (e.button === 1) {
      e.preventDefault();
      openBookmarkUrl(
        BOOKMARK_MANAGER_URL,
        preferences.opening.openInMiddle,
        preferences.opening.doNotClose,
      );
    }
  };

  const onHiddenClick = (e: MouseEvent) => {
    if (e.currentTarget instanceof HTMLButtonElement) {
      e.currentTarget.blur();
    }
    if (props.page.type !== 'hidden') {
      navigate('hidden', '');
    } else {
      props.goBack();
    }
  };

  const onOptionsClick = (e: MouseEvent) => {
    if (e.currentTarget instanceof HTMLButtonElement) {
      e.currentTarget.blur();
    }
    if (props.page.type !== 'options') {
      navigate('options', '');
    } else {
      props.goBack();
    }
  };

  const manageLabel = chrome.i18n.getMessage('manage');

  return (
    <footer className="popup-footer">
      <div className="popup-footer-manage">
        <button
          type="button"
          className="footer-manage-btn"
          title={manageLabel}
          onClick={onManageClick}
          onMouseDown={onManageMouseDown}
          onMouseUp={onManageMouseUp}
        >
          <span className="footer-manage-icon">
            <BookmarkIcon size={16} />
          </span>
          <span className="footer-manage-text">{manageLabel}</span>
        </button>
      </div>
      <div className="popup-footer-actions">
        {preferences.visibility.showHidden && (
          <button
            type="button"
            className={`footer-icon-btn${props.page.type === 'hidden' ? ' is-active' : ''}`}
            onClick={onHiddenClick}
            title={chrome.i18n.getMessage('hidden_list')}
            aria-label={chrome.i18n.getMessage('hidden_list')}
            aria-pressed={props.page.type === 'hidden'}
          >
            <EyeIcon size={16} />
          </button>
        )}
        <button
          type="button"
          className={`footer-icon-btn${props.page.type === 'options' ? ' is-active' : ''}`}
          onClick={onOptionsClick}
          title={chrome.i18n.getMessage('options')}
          aria-label={chrome.i18n.getMessage('options')}
          aria-pressed={props.page.type === 'options'}
        >
          <SettingsIcon size={16} />
        </button>
      </div>
    </footer>
  );
}
