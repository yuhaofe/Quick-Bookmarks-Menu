import { render } from 'preact';
import { useState } from 'preact/hooks';
import ContextMenu from '../../components/ContextMenu';
import ContextWrapper, {
  type Configuration,
  type Message,
  type Page,
} from '../../components/ContextWrapper';
import PopupContainer from '../../components/PopupContainer';
import PopupFooter from '../../components/PopupFooter';
import PopupHeader from '../../components/PopupHeader';
import { loadConfig, normalizeConfig } from '../../utils/config';
import { applyPopupWidth, calcPopupLayout, countVisibleItems } from '../../utils/layout';
import { applyTheme } from '../../utils/theme';
import './Popup.scss';

interface PopupProps {
  config: Configuration;
  initialItems: chrome.bookmarks.BookmarkTreeNode[];
}

function Popup(props: PopupProps) {
  const [config, setConfig] = useState(props.config);
  const [page, setPage] = useState<Page>({ type: 'folder', key: config.startup[0] });
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [hidden, setHidden] = useState(config.hidden);

  const navigate = (type: Page['type'], key: Page['key']) => {
    setPage({ type, key });
  };

  const notify = (msg: Message) => {
    setMsgs([...msgs, msg]);
  };

  const clearMsg = () => {
    setMsgs([]);
  };

  const setItemHide = (key: string) => {
    let newHidden: string[];
    if (hidden.includes(key)) {
      newHidden = hidden.filter((e) => e !== key);
    } else {
      newHidden = hidden.concat([key]);
    }
    chrome.storage.local.set({ hidden: newHidden }).then(() => {
      setHidden(newHidden);
    });
  };

  return (
    <ContextWrapper nav={navigate} config={[config, setConfig]} notify={notify} hide={setItemHide}>
      <PopupHeader page={page} msgs={msgs} clearMsg={clearMsg} horiz={config.scroll === 'x'} />
      <PopupContainer page={page} hidden={hidden} initialItems={props.initialItems} />
      <PopupFooter page={page} hidden={hidden} />
      <ContextMenu />
    </ContextWrapper>
  );
}

const localizedTitle = chrome.i18n.getMessage('tooltip');
if (localizedTitle) {
  document.title = localizedTitle;
}

// Preload config and startup folder items before first render so popup opens at its final size
loadConfig()
  .catch((error) => {
    console.error('Failed to load config:', error);
    return normalizeConfig(undefined);
  })
  .then(async (config) => {
    let initialItems: chrome.bookmarks.BookmarkTreeNode[] = [];
    try {
      initialItems = await chrome.bookmarks.getChildren(config.startup[0]);
    } catch (error) {
      console.error('Failed to load startup bookmarks:', error);
    }

    const layout = calcPopupLayout({
      pageType: 'folder',
      scroll: config.scroll,
      itemCount: countVisibleItems(initialItems, config.hidden, config.showHidden),
    });
    applyPopupWidth(layout.width);
    applyTheme(config.theme);

    const app = document.getElementById('app');
    if (app) {
      render(<Popup config={config} initialItems={initialItems} />, app);
    }
  });
