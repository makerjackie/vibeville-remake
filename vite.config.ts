import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { sharePages } from './scripts/share-pages.mjs'
import { marked } from 'marked'
import { buildKit, kitPath } from './scripts/remake-kit.mjs'

export default defineConfig({
  appType: 'mpa',
  build: {rollupOptions: {input: ['index.html', 'remake/index.html']}},
  plugins: [{
    name: 'remake-kit',
    load(id) {
      if (id.endsWith('00-workflow.md?article')) {
        return 'export default ' + JSON.stringify(marked.parse(readFileSync(id.split('?')[0], 'utf8')))
      }
    },
    configureServer(server) {
      server.middlewares.use('/' + kitPath, (_req, res) => {
        res.setHeader('Content-Type', 'application/zip')
        res.end(buildKit())
      })
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/(remake\/)?en\/(?=\?|$)/, '/$1index.html')
        next()
      })
    },
    generateBundle() { this.emitFile({type:'asset', fileName:kitPath, source:buildKit()}) }
  }, sharePages()],
  server: {watch: {usePolling:true,interval:250,ignored:['**/.codex-run/**','**/shots/**','**/refs/**']}}
})
