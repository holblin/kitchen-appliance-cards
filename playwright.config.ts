import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './stories',
  fullyParallel: true,
  use: { baseURL: 'http://127.0.0.1:6007/kitchen-appliance-cards/' },
  webServer: {
    command: 'vite preview --outDir storybook-static --base /kitchen-appliance-cards/ --host 127.0.0.1 --port 6007 --strictPort',
    url: 'http://127.0.0.1:6007/kitchen-appliance-cards/index.html',
  },
});
