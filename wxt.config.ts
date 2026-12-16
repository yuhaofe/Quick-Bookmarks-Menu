import preact from '@preact/preset-vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  imports: false,
  vite: () => ({
    plugins: [preact()],
  }),
  manifest: {
    name: '__MSG_extname__',
    description: '__MSG_extdesc__',
    default_locale: 'en',
    icons: {
      16: 'icons/qbm16.png',
      32: 'icons/qbm32.png',
      48: 'icons/qbm48.png',
      128: 'icons/qbm128.png',
    },
    action: {
      default_title: '__MSG_tooltip__',
      default_icon: {
        16: 'icons/qbm16.png',
        32: 'icons/qbm32.png',
      },
    },
    permissions: ['bookmarks', 'favicon', 'storage', 'offscreen'],
  },
  zip: {
    artifactTemplate: '{{name}}-{{version}}-{{browser}}.zip',
  },
});
