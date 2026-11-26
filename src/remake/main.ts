import { original, repository, setupLanguage, type Language } from '../site/locale'
import oneshotZh from '../../remake-kit/oneshot.zh.md?raw'
import oneshotEn from '../../remake-kit/oneshot.en.md?raw'
import conceptZh from '../../remake-kit/image-prompt.zh.md?raw'
import conceptEn from '../../remake-kit/image-prompt.en.md?raw'
import { copyGrid, gridURL } from './clipboard'
import './style.css'

const byId = (id: string) => document.getElementById(id)!
let timer: number

function toast(message: string) {
  const el = byId('toast')
  clearTimeout(timer)
  el.textContent = message
  timer = window.setTimeout(() => { el.textContent = '' }, 4500)
}

function render(lang: Language) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en
  const prompt = t(oneshotZh, oneshotEn)
  const concept = t(conceptZh, conceptEn)
  const back = byId('back') as HTMLAnchorElement
  back.href = t('/', '/en/')
  back.textContent = t('← 回到小镇', '← Back to the village')
  byId('toast').textContent = ''
  byId('guide-content').innerHTML = `
    <section class="intro">
      <div class="intro-copy">
        <h1>${t('如何复刻', 'How to remake <em>Vibeville</em>')}</h1>
        <p class="lede">${t('复制下面这段提示词和参考图，交给 Codex（或 Claude Code 等编程 agent），一次就能复刻出这个小镇。', 'Copy the prompt and reference image into Codex, Claude Code or another coding agent to recreate this village in one pass.')}</p>
        <div class="actions">
          <button class="primary" id="all"><span class="copy-icon" aria-hidden="true"></span>${t('一键复制：提示词 + 参考图', 'Copy prompt + reference image')}</button>
          <div class="secondary"><button id="copy-prompt">${t('只复制提示词', 'Copy prompt only')}</button>
          <button id="copy-grid">${t('只复制参考图', 'Copy image only')}</button></div>
        </div>
        <p class="hint">${t('粘贴到 Codex App 或 ChatGPT 时，如果只带上了文字或只带上了图片，用旁边的小按钮补上。', 'If only the text or the image appears when you paste into the Codex App or ChatGPT, use the smaller buttons to copy the missing part.')}</p>
      </div>
      <figure>
        <a href="${gridURL}" target="_blank" rel="noopener">
          <img src="/remake/reference-grid.webp" width="2048" height="1174" alt="${t('参考拼图。上排为藏红湾白天染坊近景和夜晚全景，下排为燕鸥湾白天码头与旅行者近景和白天全景。', 'Reference grid. Top row: the dye works in Saffron Reach by day, then the village at night. Bottom row: Tern Inlet by day, with the traveler at the dock and a wide view.')}">
        </a>
        <figcaption><span>${t('参考拼图', 'Reference grid')}</span><a href="${gridURL}" target="_blank" rel="noopener">PNG · 2048 × 1174 ↗</a></figcaption>
      </figure>
    </section>
    <div class="prompts">
      <section>
        <div class="section-head"><h2 id="prompt-title">${t('提示词全文', 'Full prompt')}</h2>
        <button id="expand" aria-expanded="false" aria-controls="prompt"></button></div>
        <pre id="prompt" tabindex="0" aria-labelledby="prompt-title"></pre>
      </section>
      <section>
        <div class="section-head"><h2 id="concept-title">${t('没有参考图？先用这段提示词生成', 'Need reference images? Generate them first')}</h2>
        <button id="copy-concept">${t('复制', 'Copy')}</button></div>
        <pre id="concept" tabindex="0" aria-labelledby="concept-title"></pre>
        <p class="hint">${t('生成 4 张图后，把它们连同上面的提示词一起交给 Codex，并把提示词开头对附图的说明改成你自己的图。', 'Once you have four images, give them to Codex with the full prompt above. Update its opening description to match your images.')}</p>
      </section>
    </div>`
  document.querySelector('footer')!.innerHTML = `<span>${t('原作', 'Original by')} <a href="${original}">Danny Postma</a> · ${t('非官方复刻 · 参考帧截自原视频，版权归原作者', 'Unofficial remake · Reference frames from the original footage. All rights belong to the original creator.')}</span><span>${t('由 Codex gpt-6.2-astra 制作', 'Built by Codex gpt-6.2-astra')} · <a href="${repository}">${t('GitHub 源码', 'Source on GitHub')}</a></span>`
  byId('prompt').textContent = prompt
  byId('concept').textContent = concept
  const expand = byId('expand')
  expand.textContent = t('展开', 'Expand')
  expand.onclick = () => {
    const expanded = byId('prompt').classList.toggle('expanded')
    expand.setAttribute('aria-expanded', String(expanded))
    expand.textContent = expanded ? t('收起', 'Collapse') : t('展开', 'Expand')
  }

  function onCopy(id: string, write: () => Promise<void>) {
    byId(id).onclick = async () => {
      byId('toast').textContent = ''
      try {
        await write()
        toast(t('已复制到剪贴板', 'Copied to clipboard'))
      } catch {
        toast(t('复制失败。可手动选择提示词，或打开 PNG 保存参考图。', 'Copy failed. Select the prompt manually or open the PNG to save the image.'))
      }
    }
  }
  onCopy('all', () => copyGrid(prompt))
  onCopy('copy-grid', () => copyGrid())
  onCopy('copy-prompt', () => navigator.clipboard.writeText(prompt))
  onCopy('copy-concept', () => navigator.clipboard.writeText(concept))
}

setupLanguage('remake', render)
