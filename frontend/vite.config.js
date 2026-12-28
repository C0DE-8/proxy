import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../backend', '')

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target: `http://localhost:${env.PORT || '3000'}`,
          changeOrigin: true,
        },
      },
    },
  }
})
