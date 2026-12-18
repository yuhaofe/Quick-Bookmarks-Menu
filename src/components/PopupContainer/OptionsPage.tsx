import { useEffect, useState } from 'preact/hooks';
import { normalizeTheme } from '../../utils/colorScheme';
import { applyTheme } from '../../utils/theme';
import OptionsItemComponent, { type OptionsItem } from './OptionsItem';
import './OptionsPage.scss';

const optionsItems: OptionsItem[] = [
  {
    name: 'open_in',
    storage: 'openIn',
    type: 'radio',
    options: [
      {
        name: 'open_in_new',
        value: 'new',
      },
      {
        name: 'open_in_current',
        value: 'current',
      },
      {
        name: 'open_in_background',
        value: 'background',
      },
    ],
  },
  {
    name: 'open_in_middle',
    storage: 'openInMiddle',
    type: 'radio',
    options: [
      {
        name: 'open_in_new',
        value: 'new',
      },
      {
        name: 'open_in_current',
        value: 'current',
      },
      {
        name: 'open_in_background',
        value: 'background',
      },
    ],
  },
  {
    name: 'do_not_close',
    storage: 'doNotClose',
    type: 'radio',
    options: [
      {
        name: 'do_not_close_none',
        value: 'none',
      },
      {
        name: 'do_not_close_current',
        value: 'current',
      },
      {
        name: 'do_not_close_background',
        value: 'background',
      },
      {
        name: 'do_not_close_both',
        value: 'both',
      },
    ],
  },
  {
    name: 'hover_enter',
    storage: 'hoverEnter',
    type: 'radio',
    options: [
      {
        name: 'hover_enter_off',
        value: 'off',
      },
      {
        name: 'hover_enter_slow',
        value: 'slow',
      },
      {
        name: 'hover_enter_medium',
        value: 'medium',
      },
      {
        name: 'hover_enter_fast',
        value: 'fast',
      },
    ],
  },
  {
    name: 'root_folder',
    storage: 'root',
    type: 'radio',
    options: [{ name: '', value: '0' }],
    callback: (val) => {
      if (typeof val === 'string') {
        chrome.storage.local.set({ startup: [val, 18] });
      }
    },
  },
  {
    name: 'color_theme',
    storage: 'theme',
    type: 'radio',
    options: [
      {
        name: 'auto',
        value: 'auto',
      },
      {
        name: 'light',
        value: 'light',
      },
      {
        name: 'dark',
        value: 'dark',
      },
    ],
    callback: (val) => {
      applyTheme(normalizeTheme(val));
    },
  },
  {
    name: 'scroll_layout',
    storage: 'scroll',
    type: 'radio',
    options: [
      {
        name: 'scroll_layout_y',
        value: 'y',
      },
      {
        name: 'scroll_layout_x',
        value: 'x',
      },
    ],
  },
  {
    name: 'show_hidden',
    storage: 'showHidden',
    type: 'checkbox',
    options: [{ name: '', value: false }],
  },
];

export default function OptionsPage() {
  const [items, setItems] = useState<OptionsItem[]>(optionsItems);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const root = await chrome.bookmarks.get('0');
      const rootNode = root[0];
      if (!rootNode || cancelled) return;
      const results = await chrome.bookmarks.getChildren('0');
      if (cancelled) return;
      const rootOptions = [
        { name: chrome.i18n.getMessage('home'), value: rootNode.id },
        ...results.map((result) => ({ name: result.title, value: result.id })),
      ];
      setItems(
        optionsItems.map((item) =>
          item.name === 'root_folder' ? { ...item, options: rootOptions } : item,
        ),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="options-page">
      {items.map((item) => (
        <OptionsItemComponent key={item.name} {...item} />
      ))}
    </div>
  );
}
