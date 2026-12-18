import { useContext } from 'preact/hooks';
import { NavContext, type Page, StoreContext } from '../ContextWrapper';
import { EyeIcon, SettingsIcon } from '../Icons';
import BookmarkItem, { type BookmarkItemProps } from '../PopupContainer/BookmarkItem';
import './PopupFooter.scss';

interface PopupFooterProps {
  page: Page;
  goBack: () => void;
}

export default function PopupFooter(props: PopupFooterProps) {
  const navigate = useContext(NavContext);
  const { preferences } = useContext(StoreContext);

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

  const manageProps: BookmarkItemProps = {
    id: '',
    type: 'manage',
    title: chrome.i18n.getMessage('manage'),
    url: 'chrome://bookmarks',
    active: true,
  };

  return (
    <footer className="popup-footer">
      <div className="popup-footer-manage">
        <BookmarkItem {...manageProps} />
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
            <EyeIcon size={15} />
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
          <SettingsIcon size={15} />
        </button>
      </div>
    </footer>
  );
}
