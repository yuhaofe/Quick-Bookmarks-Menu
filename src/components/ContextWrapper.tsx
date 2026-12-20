import { type ComponentChildren, createContext } from 'preact';
import {
  createDefaultStorage,
  type PreferencesPatch,
  type PreferencesV2,
  type StatePatch,
  type StateV2,
} from '../utils/config';
import type { FolderOpenTarget } from '../utils/folder';
import type { PageType } from '../utils/layout';

export interface Page {
  type: PageType;
  key: string;
}

export interface Message {
  target: string;
  action: string;
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

export interface PendingOpenFolder {
  folderId: string;
  folderTitle: string;
  target: FolderOpenTarget;
  urls: string[];
}

export interface StoreContextValue {
  preferences: PreferencesV2;
  state: StateV2;
  updatePreferences: (patch: PreferencesPatch) => Promise<PreferencesV2>;
  updateState: (patch: StatePatch) => Promise<StateV2>;
}

const defaultStorage = createDefaultStorage();

interface ContextWrapperProps {
  nav: (type: Page['type'], key: Page['key']) => void;
  store: StoreContextValue;
  notify: (msg: Message) => void;
  hide: (key: string) => void;
  openFolder: (folderId: string, folderTitle: string, target: FolderOpenTarget) => Promise<void>;
  children: ComponentChildren;
}

const NavContext = createContext<ContextWrapperProps['nav']>(() => {});
const StoreContext = createContext<StoreContextValue>({
  preferences: defaultStorage.preferences,
  state: defaultStorage.state,
  updatePreferences: async () => defaultStorage.preferences,
  updateState: async () => defaultStorage.state,
});
const NotifyContext = createContext<ContextWrapperProps['notify']>(() => {});
const HideContext = createContext<ContextWrapperProps['hide']>(() => {});
const FolderOpenContext = createContext<ContextWrapperProps['openFolder']>(async () => {});

export default function ContextWrapper({
  nav,
  store,
  notify,
  hide,
  openFolder,
  children,
}: ContextWrapperProps) {
  return (
    <NavContext.Provider value={nav}>
      <StoreContext.Provider value={store}>
        <NotifyContext.Provider value={notify}>
          <HideContext.Provider value={hide}>
            <FolderOpenContext.Provider value={openFolder}>{children}</FolderOpenContext.Provider>
          </HideContext.Provider>
        </NotifyContext.Provider>
      </StoreContext.Provider>
    </NavContext.Provider>
  );
}

export { FolderOpenContext, HideContext, NavContext, NotifyContext, StoreContext };
