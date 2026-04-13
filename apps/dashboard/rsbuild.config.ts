import { defineConfig } from '@rsbuild/core';
import { pluginReact } from '@rsbuild/plugin-react';

export default defineConfig({
  plugins: [pluginReact()],
  source: {
    define: {
      'import.meta.env.PUBLIC_API_URL': JSON.stringify(
        process.env.PUBLIC_API_URL || 'http://localhost:8080',
      ),
      'import.meta.env.PUBLIC_DASHBOARD_API_KEY': JSON.stringify(
        process.env.PUBLIC_DASHBOARD_API_KEY || '',
      ),
    },
  },
});
