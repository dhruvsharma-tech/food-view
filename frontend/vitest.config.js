import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test-setup.js',
    restoreMocks: true,
    exclude: ['e2e/**', '**/node_modules/**', '**/.git/**', '**/dist/**'],
  },
});
