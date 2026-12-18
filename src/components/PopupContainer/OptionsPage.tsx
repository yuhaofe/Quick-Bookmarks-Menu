import { useContext, useEffect, useState } from 'preact/hooks';
import { normalizeTheme } from '../../utils/colorScheme';
import {
  DEFAULT_STARTUP_COUNT,
  type DoNotCloseMode,
  type HoverEnterSpeed,
  type LayoutMode,
  type OpenTarget,
  type PreferencesV2,
} from '../../utils/config';
import { applyTheme } from '../../utils/theme';
import { StoreContext } from '../ContextWrapper';
import OptionsItemComponent, { type OptionsItem, type OptionValue } from './OptionsItem';
import './OptionsPage.scss';

function buildOptionsItems(
  preferences: PreferencesV2,
  rootOptions: { name: string; value: string }[],
  onChange: (storage: string, val: OptionValue) => Promise<void>,
): OptionsItem[] {
  return [
    {
      name: 'open_in',
      storage: 'openIn',
      type: 'radio',
      value: preferences.opening.openIn,
      options: [
        { name: 'open_in_new', value: 'new' },
        { name: 'open_in_current', value: 'current' },
        { name: 'open_in_background', value: 'background' },
      ],
      onChange: (val) => onChange('openIn', val),
    },
    {
      name: 'open_in_middle',
      storage: 'openInMiddle',
      type: 'radio',
      value: preferences.opening.openInMiddle,
      options: [
        { name: 'open_in_new', value: 'new' },
        { name: 'open_in_current', value: 'current' },
        { name: 'open_in_background', value: 'background' },
      ],
      onChange: (val) => onChange('openInMiddle', val),
    },
    {
      name: 'do_not_close',
      storage: 'doNotClose',
      type: 'radio',
      value: preferences.opening.doNotClose,
      options: [
        { name: 'do_not_close_none', value: 'none' },
        { name: 'do_not_close_current', value: 'current' },
        { name: 'do_not_close_background', value: 'background' },
        { name: 'do_not_close_both', value: 'both' },
      ],
      onChange: (val) => onChange('doNotClose', val),
    },
    {
      name: 'hover_enter',
      storage: 'hoverEnter',
      type: 'radio',
      value: preferences.navigation.hoverEnter,
      options: [
        { name: 'hover_enter_off', value: 'off' },
        { name: 'hover_enter_slow', value: 'slow' },
        { name: 'hover_enter_medium', value: 'medium' },
        { name: 'hover_enter_fast', value: 'fast' },
      ],
      onChange: (val) => onChange('hoverEnter', val),
    },
    {
      name: 'root_folder',
      storage: 'root',
      type: 'radio',
      value: preferences.navigation.rootId,
      options: rootOptions,
      onChange: (val) => onChange('root', val),
    },
    {
      name: 'color_theme',
      storage: 'theme',
      type: 'radio',
      value: preferences.appearance.theme,
      options: [
        { name: 'auto', value: 'auto' },
        { name: 'light', value: 'light' },
        { name: 'dark', value: 'dark' },
      ],
      onChange: (val) => onChange('theme', val),
    },
    {
      name: 'scroll_layout',
      storage: 'scroll',
      type: 'radio',
      value: preferences.appearance.layout,
      options: [
        { name: 'scroll_layout_y', value: 'y' },
        { name: 'scroll_layout_x', value: 'x' },
      ],
      onChange: (val) => onChange('scroll', val),
    },
    {
      name: 'show_hidden',
      storage: 'showHidden',
      type: 'checkbox',
      value: preferences.visibility.showHidden,
      options: [{ name: '', value: false }],
      onChange: (val) => onChange('showHidden', val),
    },
  ];
}

export default function OptionsPage() {
  const { preferences, updatePreferences, updateState } = useContext(StoreContext);
  const [rootOptions, setRootOptions] = useState<{ name: string; value: string }[]>([
    { name: chrome.i18n.getMessage('home'), value: '0' },
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const root = await chrome.bookmarks.get('0');
      const rootNode = root[0];
      if (!rootNode || cancelled) return;
      const results = await chrome.bookmarks.getChildren('0');
      if (cancelled) return;
      setRootOptions([
        { name: chrome.i18n.getMessage('home'), value: rootNode.id },
        ...results.map((result) => ({ name: result.title, value: result.id })),
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOptionChange = async (storage: string, val: OptionValue) => {
    switch (storage) {
      case 'openIn':
        if (typeof val === 'string') {
          await updatePreferences({ opening: { openIn: val as OpenTarget } });
        }
        break;
      case 'openInMiddle':
        if (typeof val === 'string') {
          await updatePreferences({ opening: { openInMiddle: val as OpenTarget } });
        }
        break;
      case 'doNotClose':
        if (typeof val === 'string') {
          await updatePreferences({ opening: { doNotClose: val as DoNotCloseMode } });
        }
        break;
      case 'hoverEnter':
        if (typeof val === 'string') {
          await updatePreferences({ navigation: { hoverEnter: val as HoverEnterSpeed } });
        }
        break;
      case 'root':
        if (typeof val === 'string') {
          await updatePreferences({ navigation: { rootId: val } });
          await updateState({ startup: { folderId: val, itemCount: DEFAULT_STARTUP_COUNT } });
        }
        break;
      case 'theme': {
        const theme = normalizeTheme(val);
        await updatePreferences({ appearance: { theme } });
        applyTheme(theme);
        break;
      }
      case 'scroll':
        if (typeof val === 'string') {
          await updatePreferences({ appearance: { layout: val as LayoutMode } });
        }
        break;
      case 'showHidden':
        if (typeof val === 'boolean') {
          await updatePreferences({ visibility: { showHidden: val } });
        }
        break;
      default:
        break;
    }
  };

  const items = buildOptionsItems(preferences, rootOptions, handleOptionChange);

  return (
    <div className="options-page">
      {items.map((item) => (
        <OptionsItemComponent key={item.name} {...item} />
      ))}
    </div>
  );
}
