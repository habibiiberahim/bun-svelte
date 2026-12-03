import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'

const sscasnProxy = {
  '/api/sscasn': {
    target: 'https://api-rekrutmen.bkn.go.id',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/api\/sscasn/, '/portal/api'),
    headers: {
      Origin: 'https://sscasn.bkn.go.id',
      Referer: 'https://sscasn.bkn.go.id/',
      'User-Agent':
        'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    },
  },
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [svelte()],
  server: {
    proxy: sscasnProxy,
  },
  preview: {
    proxy: sscasnProxy,
  },
})
