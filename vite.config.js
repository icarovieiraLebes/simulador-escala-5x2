import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  test: {
    // Testes do domínio rodam em Node; testes de UI declaram `// @vitest-environment jsdom`.
    environment: 'node',
    include: ['tests/**/*.test.{js,jsx}', 'src/**/*.test.{js,jsx}'],
    exclude: ['e2e/**', 'node_modules/**'],
    setupFiles: ['tests/setup.js'],
    testTimeout: 30000,
  },
});
