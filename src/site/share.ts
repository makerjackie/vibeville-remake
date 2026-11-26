import metadata from './metadata.json'
export type Language = 'zh' | 'en'
export type Page = keyof typeof metadata
export function shareInfo(page: Page, lang: Language) {
  const [title, description] = metadata[page][lang]
  const path = (page === 'game' ? '/' : '/remake/') + (lang === 'en' ? 'en/' : '')
  const origin = 'https://vibeville.ynot.games'
  const image = origin + '/remake/share-' + lang + '.jpg'
  const fields = {
    'og:type':'website', 'og:site_name':'VIBEVILLE', 'og:url':origin + path,
    'og:locale':lang === 'en' ? 'en_US' : 'zh_CN', 'og:title':title, 'og:description':description,
    'og:image':image, 'og:image:height':'630', 'og:image:width':'1200',
    'twitter:card':'summary_large_image', 'twitter:title':title, 'twitter:description':description, 'twitter:image':image
  }
  return {title, description, path, fields}
}
