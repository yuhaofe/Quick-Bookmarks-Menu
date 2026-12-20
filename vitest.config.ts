import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig({
  plugins: [WxtVitest({ imports: false })],
  test: {
    environment: 'happy-dom',
  },
});
