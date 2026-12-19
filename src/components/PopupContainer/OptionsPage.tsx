import { useContext, useEffect, useState } from 'preact/hooks';
import {
  DEFAULT_STARTUP_COUNT,
  type DoNotCloseMode,
  type HoverEnterSpeed,
  type LayoutMode,
  type OpenTarget,
  type ThemeMode,
} from '../../utils/config';
import { applyTheme } from '../../utils/theme';
import { NavContext, StoreContext } from '../ContextWrapper';
import {
  AutoThemeIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  HorizontalLayoutIcon,
  MoonIcon,
  SunIcon,
  VerticalLayoutIcon,
} from '../Icons';
import SegmentedControl from '../SegmentedControl';
import ToggleSwitch from '../ToggleSwitch';
import './OptionsPage.scss';

const HOMEPAGE_URL = 'https://yuhaofe.com/quick-bookmarks-menu';
const GITHUB_URL = 'https://github.com/yuhaofe/Quick-Bookmarks-Menu';
const ISSUES_URL = 'https://github.com/yuhaofe/Quick-Bookmarks-Menu/issues';

export default function OptionsPage() {
  const version = chrome.runtime.getManifest().version;
  const navigate = useContext(NavContext);
  const { preferences, state, updatePreferences, updateState } = useContext(StoreContext);
  const [rootOptions, setRootOptions] = useState<{ name: string; value: string }[]>([
    { name: chrome.i18n.getMessage('home'), value: '0' },
  ]);
  const [startupTitle, setStartupTitle] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const root = await chrome.bookmarks.get('0');
        const rootNode = root[0];
        if (!rootNode || cancelled) return;
        const results = await chrome.bookmarks.getChildren('0');
        if (cancelled) return;
        setRootOptions([
          { name: chrome.i18n.getMessage('home'), value: rootNode.id },
          ...results.map((result) => ({ name: result.title, value: result.id })),
        ]);
      } catch {
        // Ignore if root cannot be queried
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const folderId = state.startup.folderId;
    if (folderId === '0') {
      setStartupTitle(chrome.i18n.getMessage('home'));
      return;
    }
    chrome.bookmarks
      .get(folderId)
      .then((results) => {
        if (!cancelled) {
          setStartupTitle(results[0]?.title || chrome.i18n.getMessage('home'));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStartupTitle(chrome.i18n.getMessage('home'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [state.startup.folderId]);

  const openOptions = [
    { value: 'new' as OpenTarget, label: chrome.i18n.getMessage('open_in_new') },
    { value: 'current' as OpenTarget, label: chrome.i18n.getMessage('open_in_current') },
    { value: 'background' as OpenTarget, label: chrome.i18n.getMessage('open_in_background') },
  ];

  const keepOpenOptions = [
    { value: 'none' as DoNotCloseMode, label: chrome.i18n.getMessage('do_not_close_none') },
    { value: 'current' as DoNotCloseMode, label: chrome.i18n.getMessage('do_not_close_current') },
    {
      value: 'background' as DoNotCloseMode,
      label: chrome.i18n.getMessage('do_not_close_background'),
    },
    { value: 'both' as DoNotCloseMode, label: chrome.i18n.getMessage('do_not_close_both') },
  ];

  const hoverOptions = [
    { value: 'off' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_off') },
    { value: 'slow' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_slow') },
    { value: 'medium' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_medium') },
    { value: 'fast' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_fast') },
  ];

  const themeOptions = [
    {
      value: 'auto' as ThemeMode,
      label: chrome.i18n.getMessage('auto'),
      icon: <AutoThemeIcon size={14} />,
    },
    {
      value: 'light' as ThemeMode,
      label: chrome.i18n.getMessage('light'),
      icon: <SunIcon size={14} />,
    },
    {
      value: 'dark' as ThemeMode,
      label: chrome.i18n.getMessage('dark'),
      icon: <MoonIcon size={14} />,
    },
  ];

  const layoutOptions = [
    {
      value: 'y' as LayoutMode,
      label: chrome.i18n.getMessage('scroll_layout_y'),
      icon: <VerticalLayoutIcon size={14} />,
    },
    {
      value: 'x' as LayoutMode,
      label: chrome.i18n.getMessage('scroll_layout_x'),
      icon: <HorizontalLayoutIcon size={14} />,
    },
  ];

  const onRootChange = (e: Event) => {
    if (!(e.currentTarget instanceof HTMLSelectElement)) {
      return;
    }
    const nextRoot = e.currentTarget.value;
    void updatePreferences({ navigation: { rootId: nextRoot } });
    void updateState({ startup: { folderId: nextRoot, itemCount: DEFAULT_STARTUP_COUNT } });
  };

  const onThemeChange = (theme: ThemeMode) => {
    void updatePreferences({ appearance: { theme } });
    applyTheme(theme);
  };

  const openExternal = (url: string) => {
    void chrome.tabs.create({ url, active: true });
  };

  return (
    <div className="options-page">
      <section className="options-group">
        <h2 className="options-group-title">{chrome.i18n.getMessage('options_group_opening')}</h2>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('open_in')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('open_in')}
            value={preferences.opening.openIn}
            options={openOptions}
            onChange={(val) => void updatePreferences({ opening: { openIn: val } })}
          />
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('open_in_middle')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('open_in_middle')}
            value={preferences.opening.openInMiddle}
            options={openOptions}
            onChange={(val) => void updatePreferences({ opening: { openInMiddle: val } })}
          />
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('do_not_close')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('do_not_close')}
            value={preferences.opening.doNotClose}
            options={keepOpenOptions}
            onChange={(val) => void updatePreferences({ opening: { doNotClose: val } })}
          />
        </div>
      </section>

      <section className="options-group">
        <h2 className="options-group-title">
          {chrome.i18n.getMessage('options_group_navigation')}
        </h2>
        <div className="options-row">
          <label className="options-label" for="root-folder-select">
            {chrome.i18n.getMessage('root_folder')}
          </label>
          <div className="options-select-wrap">
            <select
              id="root-folder-select"
              className="options-select"
              value={preferences.navigation.rootId}
              onChange={onRootChange}
            >
              {rootOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.name}
                </option>
              ))}
            </select>
            <ChevronDownIcon size={14} className="options-select-chevron" />
          </div>
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('hover_enter')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('hover_enter')}
            value={preferences.navigation.hoverEnter}
            options={hoverOptions}
            onChange={(val) => void updatePreferences({ navigation: { hoverEnter: val } })}
          />
        </div>
        <div className="options-row" title={chrome.i18n.getMessage('startup_folder_hint')}>
          <span className="options-label">{chrome.i18n.getMessage('startup_folder')}</span>
          <span className="options-value-muted">{startupTitle}</span>
        </div>
      </section>

      <section className="options-group">
        <h2 className="options-group-title">
          {chrome.i18n.getMessage('options_group_appearance')}
        </h2>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('color_theme')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('color_theme')}
            value={preferences.appearance.theme}
            options={themeOptions}
            onChange={onThemeChange}
          />
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('scroll_layout')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('scroll_layout')}
            value={preferences.appearance.layout}
            options={layoutOptions}
            onChange={(val) => void updatePreferences({ appearance: { layout: val } })}
          />
        </div>
      </section>

      <section className="options-group">
        <h2 className="options-group-title">
          {chrome.i18n.getMessage('options_group_visibility')}
        </h2>
        <div className="options-row">
          <label className="options-label" for="show-hidden-toggle">
            {chrome.i18n.getMessage('show_hidden')}
          </label>
          <ToggleSwitch
            id="show-hidden-toggle"
            checked={preferences.visibility.showHidden}
            ariaLabel={chrome.i18n.getMessage('show_hidden')}
            onChange={(checked) => void updatePreferences({ visibility: { showHidden: checked } })}
          />
        </div>
        <button type="button" className="options-link-row" onClick={() => navigate('hidden', '')}>
          <span className="options-label">{chrome.i18n.getMessage('manage_hidden_items')}</span>
          <span className="options-link-meta">
            <span>{state.hiddenIds.length}</span>
            <ChevronRightIcon size={15} />
          </span>
        </button>
      </section>

      <section className="options-group">
        <h2 className="options-group-title">{chrome.i18n.getMessage('options_group_about')}</h2>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('about_version')}</span>
          <span className="options-value-muted options-version">v{version}</span>
        </div>
        <button
          type="button"
          className="options-link-row"
          onClick={() => openExternal(HOMEPAGE_URL)}
        >
          <span className="options-label">{chrome.i18n.getMessage('about_homepage')}</span>
          <span className="options-link-meta">
            <ExternalLinkIcon size={14} />
          </span>
        </button>
        <button type="button" className="options-link-row" onClick={() => openExternal(GITHUB_URL)}>
          <span className="options-label">{chrome.i18n.getMessage('about_github')}</span>
          <span className="options-link-meta">
            <ExternalLinkIcon size={14} />
          </span>
        </button>
        <button type="button" className="options-link-row" onClick={() => openExternal(ISSUES_URL)}>
          <span className="options-label">{chrome.i18n.getMessage('about_feedback')}</span>
          <span className="options-link-meta">
            <ExternalLinkIcon size={14} />
          </span>
        </button>
        <div className="options-about-footer">MIT · yuhaofe</div>
      </section>
    </div>
  );
}
