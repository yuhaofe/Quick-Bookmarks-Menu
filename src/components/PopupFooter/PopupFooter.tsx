import { useContext, useState } from 'preact/hooks';
import { NavContext, type Page, StoreContext } from '../ContextWrapper';
import BookmarkItem, { type BookmarkItemProps } from '../PopupContainer/BookmarkItem';
import './PopupFooter.scss';

interface PopupFooterProps {
  page: Page;
}

export default function PopupFooter(props: PopupFooterProps) {
  const [lastId, setLastId] = useState('0');
  const navigate = useContext(NavContext);
  const { preferences, state } = useContext(StoreContext);

  const onHiddenClick = (e: MouseEvent) => {
    if (e.currentTarget instanceof HTMLButtonElement) {
      e.currentTarget.blur();
    }
    if (props.page.type !== 'hidden') {
      if (props.page.type === 'folder') {
        setLastId(props.page.key);
      }
      navigate('hidden', '');
    } else {
      navigate('folder', lastId);
    }
  };

  const onOptionsClick = (e: MouseEvent) => {
    if (e.currentTarget instanceof HTMLButtonElement) {
      e.currentTarget.blur();
    }
    if (props.page.type !== 'options') {
      if (props.page.type === 'folder') {
        setLastId(props.page.key);
      }
      navigate('options', '');
    } else {
      navigate('folder', state.startup.folderId);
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
    <div className="popup-footer">
      <BookmarkItem {...manageProps} />
      <button
        type="button"
        className={`hidden-button hidden-button-${preferences.visibility.showHidden ? 'show' : 'hide'}`}
        onClick={onHiddenClick}
        title={chrome.i18n.getMessage('hidden_list')}
      />
      <button
        type="button"
        className="options-button options-button-show"
        onClick={onOptionsClick}
        title={chrome.i18n.getMessage('options')}
      />
    </div>
  );
}
