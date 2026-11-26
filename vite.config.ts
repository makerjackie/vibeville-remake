import { defineConfig } from 'vite'
import { sharePages } from './scripts/share-pages.mjs'

export default defineConfig({
  appType: 'mpa',
  build: {rollupOptions: {input: ['index.html', 'remake/index.html']}},
  plugins: [{
    name: 'language-routes',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(remake\/)?en\/(?=\?|$)/, '/$1index.html')
        next()
      })
    }
  }, sharePages()],
  server: {watch: {usePolling:true,interval:250,ignored:['**/.codex-run/**','**/shots/**','**/refs/**']}}
})
