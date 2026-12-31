import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../backend', '')

  const site = loadEnv(mode, '.', ['VITE_PUBLIC_SITE_URL', 'VERCEL_PROJECT_PRODUCTION_URL'])
  const origin = site.VITE_PUBLIC_SITE_URL || (site.VERCEL_PROJECT_PRODUCTION_URL && `https://${site.VERCEL_PROJECT_PRODUCTION_URL}`)

  return {
    devtools: {
      apply: 'serve',
    },
    plugins: [react(), {
      name: 'jara-social-preview',
      transformIndexHtml(html) {
        if (!origin) return html
        const base = new URL(origin).origin
        return html.replaceAll('content="/jara-power.png"', `content="${base}/jara-power.png"`)
          .replace('</head>', `  <meta property="og:url" content="${base}/" />\n  </head>`)
      },
    }],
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
