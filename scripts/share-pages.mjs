import {shareInfo} from '../src/site/share.ts'

export function sharePages() {
  return {
    name: 'static-share-pages',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        for (const [page, base] of [['game','/'], ['remake','/remake/']]) {
          const asset = bundle[base.slice(1) + 'index.html']
          const template = String(asset.source)
          for (const lang of ['zh', 'en']) {
            const {title, description, path, fields} = shareInfo(page,lang)
            const tags = Object.entries(fields).map(([key,value]) =>
              `<meta ${key.startsWith('og:') ? 'property' : 'name'}="${key}" content="${value}">`).join('\n')
            const source = template.replace('<html lang="zh">', '<html lang="' + lang + '">')
              .replace(/<title>.*?<\/title>/, '<title>' + title + '</title>')
              .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + description + '">')
              .replace('</head>', tags + '\n</head>')
            if (lang === 'zh') asset.source = source
            else this.emitFile({type:'asset',fileName:path.slice(1) + 'index.html',source})
          }
        }
      }
    }
  }
}
