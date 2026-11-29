import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Относительные пути: сайт работает и в корне домена, и в подпапке GitHub Pages
  // (https://<user>.github.io/<repo>/). Роутинг — hash (#/topic/pod), поэтому 404.html не нужен.
  base: './',
  // Сканировать только index.html (в _source лежат HTML-экспорты переписки)
  optimizeDeps: { entries: ['index.html'] },
  server: { watch: { ignored: ['**/_source/**'] } },
})
