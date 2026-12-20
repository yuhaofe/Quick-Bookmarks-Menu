import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useMemo, useState } from 'preact/hooks';
import {
  DEFAULT_STARTUP_COUNT,
  type DoNotCloseMode,
  type HoverEnterSpeed,
  type LayoutMode,
  type MiddleClickFolderMode,
  type OpenTarget,
  type SortOrder,
  type ThemeMode,
} from '../../utils/config';
import { applyTheme } from '../../utils/theme';
import {
  applyTypography,
  FONT_SIZE_OPTIONS,
  type FontFamilyPreset,
  type FontSizeOption,
  MAX_CUSTOM_FONT_LENGTH,
  sanitizeFontFamily,
} from '../../utils/typography';
import { getShortcutsSettingsUrl } from '../../utils/url';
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
  XIcon,
} from '../Icons';
import SegmentedControl from '../SegmentedControl';
import ToggleSwitch from '../ToggleSwitch';
import './OptionsPage.scss';

const HOMEPAGE_URL = 'https://yuhaofe.com/quick-bookmarks-menu';
const GITHUB_URL = 'https://github.com/yuhaofe/Quick-Bookmarks-Menu';
const ISSUES_URL = 'https://github.com/yuhaofe/Quick-Bookmarks-Menu/issues';

const FONT_SIZE_LABEL_KEYS: Record<FontSizeOption, string> = {
  12: 'font_size_s',
  13: 'font_size_m',
  14: 'font_size_l',
  15: 'font_size_xl',
};

interface OptionsSelectRowProps<T extends string> {
  id: string;
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}

function OptionsSelectRow<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
}: OptionsSelectRowProps<T>) {
  return (
    <div className="options-row">
      <label className="options-label" for={id}>
        {label}
      </label>
      <div className="options-select-wrap">
        <select
          id={id}
          className="options-select"
          value={value}
          onChange={(e) => {
            if (e.currentTarget instanceof HTMLSelectElement) {
              onChange(e.currentTarget.value as T);
            }
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon size={14} className="options-select-chevron" />
      </div>
    </div>
  );
}

interface OptionsLinkRowProps {
  label: string;
  title?: string;
  meta?: ComponentChildren;
  onClick: () => void;
}

function OptionsLinkRow({ label, title, meta, onClick }: OptionsLinkRowProps) {
  return (
    <button type="button" className="options-link-row" title={title} onClick={onClick}>
      <span className="options-label">{label}</span>
      <span className="options-link-meta">{meta ?? <ExternalLinkIcon size={14} />}</span>
    </button>
  );
}

export default function OptionsPage() {
  const version = chrome.runtime.getManifest().version;
  const navigate = useContext(NavContext);
  const { preferences, state, updatePreferences, updateState } = useContext(StoreContext);
  const [rootOptions, setRootOptions] = useState<{ label: string; value: string }[]>([
    { label: chrome.i18n.getMessage('home'), value: '0' },
  ]);
  const [startupTitle, setStartupTitle] = useState('');
  const [customFontDraft, setCustomFontDraft] = useState(preferences.appearance.customFontFamily);

  useEffect(() => {
    setCustomFontDraft(preferences.appearance.customFontFamily);
  }, [preferences.appearance.customFontFamily]);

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
          { label: chrome.i18n.getMessage('home'), value: rootNode.id },
          ...results.map((result) => ({ label: result.title, value: result.id })),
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

  const staticOptions = useMemo(
    () => ({
      open: [
        { value: 'new' as OpenTarget, label: chrome.i18n.getMessage('open_in_new') },
        { value: 'current' as OpenTarget, label: chrome.i18n.getMessage('open_in_current') },
        { value: 'background' as OpenTarget, label: chrome.i18n.getMessage('open_in_background') },
      ],
      middleClickFolder: [
        {
          value: 'off' as MiddleClickFolderMode,
          label: chrome.i18n.getMessage('middle_click_folder_off'),
        },
        {
          value: 'tabs' as MiddleClickFolderMode,
          label: chrome.i18n.getMessage('middle_click_folder_tabs'),
        },
        {
          value: 'window' as MiddleClickFolderMode,
          label: chrome.i18n.getMessage('middle_click_folder_window'),
        },
      ],
      keepOpen: [
        { value: 'none' as DoNotCloseMode, label: chrome.i18n.getMessage('do_not_close_none') },
        {
          value: 'current' as DoNotCloseMode,
          label: chrome.i18n.getMessage('do_not_close_current'),
        },
        {
          value: 'background' as DoNotCloseMode,
          label: chrome.i18n.getMessage('do_not_close_background'),
        },
        { value: 'both' as DoNotCloseMode, label: chrome.i18n.getMessage('do_not_close_both') },
      ],
      hover: [
        { value: 'off' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_off') },
        { value: 'slow' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_slow') },
        { value: 'medium' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_medium') },
        { value: 'fast' as HoverEnterSpeed, label: chrome.i18n.getMessage('hover_enter_fast') },
      ],
      theme: [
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
      ],
      layout: [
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
      ],
      fontSize: FONT_SIZE_OPTIONS.map((size) => ({
        value: String(size),
        label: chrome.i18n.getMessage(FONT_SIZE_LABEL_KEYS[size]),
        title: `${size}px`,
      })),
      fontPreset: [
        {
          value: 'default' as FontFamilyPreset,
          label: chrome.i18n.getMessage('font_preset_default'),
        },
        { value: 'yahei' as FontFamilyPreset, label: chrome.i18n.getMessage('font_preset_yahei') },
        { value: 'segoe' as FontFamilyPreset, label: chrome.i18n.getMessage('font_preset_segoe') },
        { value: 'noto' as FontFamilyPreset, label: chrome.i18n.getMessage('font_preset_noto') },
        { value: 'serif' as FontFamilyPreset, label: chrome.i18n.getMessage('font_preset_serif') },
        { value: 'mono' as FontFamilyPreset, label: chrome.i18n.getMessage('font_preset_mono') },
        {
          value: 'custom' as FontFamilyPreset,
          label: chrome.i18n.getMessage('font_preset_custom'),
        },
      ],
      sort: [
        { value: 'default' as SortOrder, label: chrome.i18n.getMessage('sort_default') },
        { value: 'recent' as SortOrder, label: chrome.i18n.getMessage('sort_recent') },
        { value: 'name' as SortOrder, label: chrome.i18n.getMessage('sort_name') },
        { value: 'reverse' as SortOrder, label: chrome.i18n.getMessage('sort_reverse') },
      ],
    }),
    [],
  );

  const onFontSizeChange = (value: string) => {
    const fontSize = Number(value) as FontSizeOption;
    applyTypography({ ...preferences.appearance, fontSize });
    void updatePreferences({ appearance: { fontSize } });
  };

  const onFontPresetChange = (fontFamily: FontFamilyPreset) => {
    applyTypography({ ...preferences.appearance, fontFamily });
    void updatePreferences({ appearance: { fontFamily } });
  };

  const commitCustomFont = (raw: string) => {
    const customFontFamily = sanitizeFontFamily(raw);
    setCustomFontDraft(customFontFamily);
    applyTypography({ ...preferences.appearance, fontFamily: 'custom', customFontFamily });
    void updatePreferences({ appearance: { fontFamily: 'custom', customFontFamily } });
  };

  const onCustomFontKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && e.currentTarget instanceof HTMLInputElement) {
      e.preventDefault();
      commitCustomFont(customFontDraft);
      e.currentTarget.blur();
    }
  };

  const onRootChange = (nextRoot: string) => {
    void updatePreferences({ navigation: { rootId: nextRoot } });
    void updateState({ startup: { folderId: nextRoot, itemCount: DEFAULT_STARTUP_COUNT } });
  };

  const onSortOrderChange = (sortOrder: SortOrder) => {
    void updatePreferences({ navigation: { sortOrder } });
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
            options={staticOptions.open}
            onChange={(val) => void updatePreferences({ opening: { openIn: val } })}
          />
        </div>
        <div className="options-subgroup" role="group" aria-labelledby="middle-click-heading">
          <span id="middle-click-heading" className="options-label">
            {chrome.i18n.getMessage('open_in_middle')}
          </span>
          <div className="options-subgroup-rows">
            <div className="options-row">
              <span className="options-label">
                {chrome.i18n.getMessage('middle_click_bookmarks')}
              </span>
              <SegmentedControl
                ariaLabel={chrome.i18n.getMessage('middle_click_bookmarks')}
                value={preferences.opening.openInMiddle}
                options={staticOptions.open}
                onChange={(val) => void updatePreferences({ opening: { openInMiddle: val } })}
              />
            </div>
            <div className="options-row">
              <span className="options-label">
                {chrome.i18n.getMessage('middle_click_folders')}
              </span>
              <SegmentedControl
                ariaLabel={chrome.i18n.getMessage('middle_click_folders')}
                value={preferences.opening.middleClickFolder}
                options={staticOptions.middleClickFolder}
                onChange={(val) => void updatePreferences({ opening: { middleClickFolder: val } })}
              />
            </div>
          </div>
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('do_not_close')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('do_not_close')}
            value={preferences.opening.doNotClose}
            options={staticOptions.keepOpen}
            onChange={(val) => void updatePreferences({ opening: { doNotClose: val } })}
          />
        </div>
        <OptionsLinkRow
          label={chrome.i18n.getMessage('keyboard_shortcuts')}
          title={chrome.i18n.getMessage('keyboard_shortcuts_hint')}
          onClick={() => openExternal(getShortcutsSettingsUrl())}
        />
      </section>

      <section className="options-group">
        <h2 className="options-group-title">
          {chrome.i18n.getMessage('options_group_navigation')}
        </h2>
        <OptionsSelectRow
          id="root-folder-select"
          label={chrome.i18n.getMessage('root_folder')}
          value={preferences.navigation.rootId}
          options={rootOptions}
          onChange={onRootChange}
        />
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('hover_enter')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('hover_enter')}
            value={preferences.navigation.hoverEnter}
            options={staticOptions.hover}
            onChange={(val) => void updatePreferences({ navigation: { hoverEnter: val } })}
          />
        </div>
        <div className="options-row" title={chrome.i18n.getMessage('startup_folder_hint')}>
          <span className="options-label">{chrome.i18n.getMessage('startup_folder')}</span>
          <span className="options-value-muted">{startupTitle}</span>
        </div>
        <OptionsSelectRow
          id="sort-order-select"
          label={chrome.i18n.getMessage('sort_order')}
          value={preferences.navigation.sortOrder}
          options={staticOptions.sort}
          onChange={onSortOrderChange}
        />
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
            options={staticOptions.theme}
            onChange={onThemeChange}
          />
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('scroll_layout')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('scroll_layout')}
            value={preferences.appearance.layout}
            options={staticOptions.layout}
            onChange={(val) => void updatePreferences({ appearance: { layout: val } })}
          />
        </div>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('font_size')}</span>
          <SegmentedControl
            ariaLabel={chrome.i18n.getMessage('font_size')}
            value={String(preferences.appearance.fontSize)}
            options={staticOptions.fontSize}
            onChange={onFontSizeChange}
          />
        </div>
        <OptionsSelectRow
          id="font-family-select"
          label={chrome.i18n.getMessage('font_family')}
          value={preferences.appearance.fontFamily}
          options={staticOptions.fontPreset}
          onChange={onFontPresetChange}
        />
        {preferences.appearance.fontFamily === 'custom' && (
          <div className="options-custom-font-wrap">
            <input
              type="text"
              className="options-text-input"
              maxLength={MAX_CUSTOM_FONT_LENGTH}
              value={customFontDraft}
              placeholder={chrome.i18n.getMessage('font_custom_placeholder')}
              aria-label={chrome.i18n.getMessage('font_family')}
              onInput={(e) => {
                if (e.currentTarget instanceof HTMLInputElement) {
                  setCustomFontDraft(e.currentTarget.value);
                }
              }}
              onBlur={() => commitCustomFont(customFontDraft)}
              onKeyDown={onCustomFontKeyDown}
            />
            {customFontDraft.length > 0 && (
              <button
                type="button"
                className="options-input-clear"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => commitCustomFont('')}
                title={chrome.i18n.getMessage('dismiss')}
                aria-label={chrome.i18n.getMessage('dismiss')}
              >
                <XIcon size={12} />
              </button>
            )}
          </div>
        )}
        <div className="options-font-preview" aria-hidden="true">
          {chrome.i18n.getMessage('font_preview_sample')}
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
        <OptionsLinkRow
          label={chrome.i18n.getMessage('manage_hidden_items')}
          meta={
            <>
              <span>{state.hiddenIds.length}</span>
              <ChevronRightIcon size={15} className="options-link-chevron" />
            </>
          }
          onClick={() => navigate('hidden', '')}
        />
      </section>

      <section className="options-group">
        <h2 className="options-group-title">{chrome.i18n.getMessage('options_group_about')}</h2>
        <div className="options-row">
          <span className="options-label">{chrome.i18n.getMessage('about_version')}</span>
          <span className="options-value-muted options-version">v{version}</span>
        </div>
        <OptionsLinkRow
          label={chrome.i18n.getMessage('about_homepage')}
          onClick={() => openExternal(HOMEPAGE_URL)}
        />
        <OptionsLinkRow
          label={chrome.i18n.getMessage('about_github')}
          onClick={() => openExternal(GITHUB_URL)}
        />
        <OptionsLinkRow
          label={chrome.i18n.getMessage('about_feedback')}
          onClick={() => openExternal(ISSUES_URL)}
        />
        <div className="options-about-footer">MIT · yuhaofe</div>
      </section>
    </div>
  );
}
