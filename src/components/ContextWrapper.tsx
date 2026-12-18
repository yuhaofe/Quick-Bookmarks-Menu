import { type ComponentChildren, createContext } from 'preact';
import type { Dispatch, StateUpdater } from 'preact/hooks';
import type { Configuration } from '../utils/config';

export type { Configuration };

export interface Page {
  type: 'folder' | 'search' | 'hidden' | 'options';
  key: string;
}

export interface Message {
  target: string;
  action: string;
}

interface ContextWrapperProps {
  nav: (type: Page['type'], key: Page['key']) => void;
  config: [Configuration, Dispatch<StateUpdater<Configuration>>];
  notify: (msg: Message) => void;
  hide: (key: string) => void;
  children: ComponentChildren;
}

const NavContext = createContext<ContextWrapperProps['nav']>(() => {});
const ConfigContext = createContext<ContextWrapperProps['config']>([{} as Configuration, () => {}]);
const NotifyContext = createContext<ContextWrapperProps['notify']>(() => {});
const HideContext = createContext<ContextWrapperProps['hide']>(() => {});

export default function ContextWrapper({
  nav,
  config,
  notify,
  hide,
  children,
}: ContextWrapperProps) {
  return (
    <NavContext.Provider value={nav}>
      <ConfigContext.Provider value={config}>
        <NotifyContext.Provider value={notify}>
          <HideContext.Provider value={hide}>{children}</HideContext.Provider>
        </NotifyContext.Provider>
      </ConfigContext.Provider>
    </NavContext.Provider>
  );
}

export { ConfigContext, HideContext, NavContext, NotifyContext };
