export type Language = 'zh' | 'en'
export type Page = 'game' | 'remake'
export const original = 'https://x.com/dannypostma/status/2125521082711244920'
const storageKey = 'vibeville.language'
const translations = {
  game: {
    zh: ['VIBEVILLE · 海边小镇', '在藏红湾和燕鸥湾漫步，看风车转动，等码头的灯火亮起。Danny Postma 的 VIBEVILLE 非官方复刻。'],
    en: ['VIBEVILLE · The coastal villages', 'Walk through Saffron Reach and Tern Inlet, from the turning windmill to the lanterns on the quay. An unofficial remake of Danny Postma’s VIBEVILLE.']
  },
  remake: {
    zh: ['如何复刻 VIBEVILLE · 小镇制作手记', '从 16 张参考帧到两个可以漫步的海边小镇。查看三轮对比，下载完整提示词和参考图。'],
    en: ['Remaking VIBEVILLE · Field notes', 'Follow three rounds of work from 16 reference frames to two walkable coastal villages. Take the prompts and reference images with you.']
  }
}
export function setupLanguage(page: Page, render: (lang: Language) => void) {
  const url = new URL(location.href)
  let saved: string | null = null
  try { saved = localStorage.getItem(storageKey) } catch { /* Private browsing */ }
  const query = url.searchParams.get('lang')
  const initial = query === 'en' || query === 'zh' ? query :
    url.pathname.endsWith('/en/') || saved === 'en' ? 'en' : 'zh'
  const choices = document.querySelectorAll<HTMLButtonElement>('[data-lang]')
  function apply(lang: Language, clicked = false) {
    document.documentElement.lang = lang
    const [title, description] = translations[page][lang]
    document.title = title
    document.querySelector('meta[name="description"]')!.setAttribute('content', description)
    try { localStorage.setItem(storageKey, lang) } catch { /* Storage is optional */ }
    if (clicked) {
      url.searchParams.set('lang', lang)
      url.pathname = page === 'game' ? '/' : '/remake/'
      if (lang === 'en') url.pathname += 'en/'
      history.replaceState(null, '', url)
    }
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)))
    render(lang)
  }
  choices.forEach(button => button.onclick = () => apply(button.dataset.lang as Language, true))
  apply(initial)
}
