import { defineConfig } from 'vite'

export default defineConfig({
  server: {watch: {usePolling:true,interval:250,ignored:['**/.codex-run/**','**/shots/**','**/refs/**']}}
})
