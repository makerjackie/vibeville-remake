import { shareInfo, type Page, type Language } from './share'
export type { Language } from './share'
export const original = 'https://x.com/dannypostma/status/2125521082711244920'
export const repository = 'https://github.com/makerjackie/vibeville-remake'
const storageKey = 'vibeville.language'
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
    const {title, description, path, fields} = shareInfo(page,lang)
    document.title = title
    document.querySelector('meta[name="description"]')!.setAttribute('content', description)
    for (const [field, value] of Object.entries(fields)) {
      document.querySelector(`meta[property="${field}"], meta[name="${field}"]`)?.setAttribute('content',value)
    }
    try { localStorage.setItem(storageKey, lang) } catch { /* Storage is optional */ }
    const current = new URL(location.href)
    if (clicked || current.pathname !== path) {
      if (clicked) current.searchParams.set('lang', lang)
      current.pathname = path
      history.replaceState(null, '', current)
    }
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === lang)))
    render(lang)
  }
  choices.forEach(button => button.onclick = () => apply(button.dataset.lang as Language, true))
  apply(initial)
}
