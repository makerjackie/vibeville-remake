import { original, setupLanguage, type Language } from '../site/locale'
import workflowZh from '../../remake-kit/zh/00-workflow.md?article'
import workflowEn from '../../remake-kit/en/00-workflow.md?article'
import { copy, type CopyRequest } from './clipboard'
import './style.css'

const sources = import.meta.glob<string>('../../remake-kit/*/0[1-4]-*.md', {eager:true, query:'?raw', import:'default'})
const files = ['01-brief','02-round2','03-round3','04-no-video-template']
const keys = ['saffron_t03','saffron_t21','tern_t04','tern_t10']
const ids = Object.keys(import.meta.glob('/public/remake/refs/*.jpg')).map(path => path.split('/').pop()!.slice(0,-4)).sort()
const ref = (id: string) => '/remake/refs/' + id + '.jpg'
const compare = (id: string, round: string) => '/remake/compare/' + id + '-' + round + '.webp'
const zip = '/remake/vibeville-kit.zip'
const byId = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
let tab = 0
let timer: number

function toast(message: string) {
  const el = byId('toast')
  clearTimeout(timer)
  el.textContent = message
  el.classList.add('open')
  timer = window.setTimeout(() => el.classList.remove('open'), 4500)
}

function render(lang: Language) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en
  const town = t('/', '/en/')
  const round = (n: number) => t('第' + ['','一','二','三'][n] + '轮', 'Round ' + n)
  const labels = [t('前后对比','Comparisons'), t('流程与经验','Field notes'), t('复刻工具包','Remake kit')]
  const tabs = [t('第一轮需求','First brief'),t('第二轮反馈','Round two'),t('第三轮反馈','Round three'),t('无视频模板','Without footage')]
  const prompts = files.map(file => sources['../../remake-kit/' + lang + '/' + file + '.md'])
  const originalLink = '<a href="' + original + '">Danny Postma</a>'
  const title = (id: string) => id.startsWith('tern') ? t('燕鸥湾','Tern Inlet') : t('藏红湾','Saffron Reach')
  const timestamp = (id: string) => '0:' + id.slice(-2)
  const back = t('← 回到小镇', '← Back to the village')
  const views = [t('染坊与布架','The dyers’ quarter'),t('月下码头','Moonlight on the quay'),t('沙滩与帆船','The boat landing'),t('山脊与柏树林','Cypresses along the inlet')]
  const briefLabel = t('复制提示词','Copy prompt')
  const saveLabel = t('下载','Download')
  const imageLabel = t('复制图片','Copy image')
  const cmd = [
    'mkdir vibeville-remake', 'cd vibeville-remake', 'git init',
    'curl -fL https://vibeville.ynot.games' + zip + ' -o kit.zip', 'unzip -q kit.zip',
    'cp ' + lang + '/BRIEF.md BRIEF.md',
    'codex exec -m gpt-6.2-astra -c model_reasoning_effort="xhigh" ' +
      keys.map(id => '-i refs/' + id + '.jpg').join(' ') + ' "' +
      t('读 BRIEF.md 并执行，按 M0 到 M4 自主推进，不要中途停下来问我。','Read BRIEF.md and carry it out. Work independently through M0 to M4 without stopping to ask me.') + '"'
  ].join(' && \\\n')
  byId<HTMLAnchorElement>('home').href = town
  document.querySelector('nav')!.setAttribute('aria-label', t('教程目录','Guide contents'))
  document.querySelectorAll('nav a').forEach((a,i) => a.textContent = labels[i])
  byId('guide-content').innerHTML = `
    <section class="intro">
      <div class="intro-copy"><a class="back" href="${town}">${back}</a>
        <h1>${t('如何复刻','Remaking')}<br><em>Vibeville</em></h1>
        <p class="lede">${t('从 16 张参考帧出发，用三轮提示词，把视频里的海边小镇做成可以漫步的 3D 世界。','Sixteen stills, three rounds of prompts, and two coastal villages you can walk through. Here’s how we built them.')}</p>
        <a class="cta" href="#kit">${t('获取复刻工具包','Get the remake kit')} ↓</a>
        <p class="credit">${t('原作','Original by')} ${originalLink} · ${t('非官方复刻','Unofficial remake')}<br>${t('参考帧截自原推文视频，版权归原作者。','Reference frames are taken from the original clips and belong to their creator.')}</p>
      </div>
      <figure class="hero"><img src="/remake/harbor.webp" alt="${views[0]}" width="1440" height="700" fetchpriority="high">
        <figcaption><span>${title(keys[0])} · ${views[0]}</span><span>${round(3)} / ${timestamp(keys[0])}</span></figcaption></figure>
    </section>
    <section id="compare"><h2>${labels[0]}</h2><p>${t('拖动分隔线，或用方向键比较同一机位的原片与第三轮画面。','Drag the divider or use the arrow keys to compare the footage with the third build from the same viewpoint.')}</p>
      <div class="pairs">${keys.map((id,i) => `<figure>
        <div class="split"><img loading="lazy" src="${compare(id,'final')}" alt="${round(3)}">
          <img class="before" loading="lazy" src="${compare(id,'original')}" alt="${t('原片','Source')}">
          <span class="tag">${t('原片','Source')}</span><span class="tag after">${round(3)}</span><i aria-hidden="true"><b>↔</b></i>
          <input type="range" min="0" max="100" value="50" aria-label="${views[i]} · ${labels[0]}"></div>
        <figcaption><strong>${views[i]}</strong><span>${title(id)} / ${timestamp(id)}</span></figcaption></figure>`).join('')}
      </div>
      <h3 id="results-title"></h3>
      <div class="rounds">${[1,2,3].map(n => `<figure><img loading="lazy" src="${compare(keys[0], n===3?'final':'r'+n)}" alt="${views[0]} · ${round(n)}"><figcaption>${round(n)}</figcaption></figure>`).join('')}</div>
      <div id="results"></div>
    </section>
    <section id="workflow"><h2>${labels[1]}</h2><div class="article">${lang==='zh'?workflowZh:workflowEn}</div></section>
    <section id="kit"><h2>${labels[2]}</h2>
      <div class="kit-actions"><div><h3>${t('从第一轮开始','Start with the first brief')}</h3>
        <p>${t('带上需求和四张关键帧，交给你使用的编程 agent。','Take the brief and four key frames to your coding agent.')}</p></div>
        <div class="action-row"><button id="all" class="cta">${t('一键复制','Copy brief + frames')}</button>
        <a class="button" href="${zip}" download>${t('下载复刻包 .zip','Download kit .zip')} ↓</a></div>
        <small>${t('粘贴到 ChatGPT 或 Codex App 时，如果只出现文字或图片，请用下方的「复制提示词」或「复制四帧拼图」补上。','When you paste into ChatGPT or the Codex App, you may see only text or only the image. Use “Copy prompt” or “Copy four-frame sheet” below to add the missing part.')}</small></div>
      <h3>${t('参考图画廊','Reference gallery')}</h3>
      <p>16 ${t('张视频原帧。标记为「关键帧」的四张，通过 -i 附给了 Codex。','stills from the clips. The four marked “Key frame” were attached to Codex with -i.')}</p>
      <button id="sheet">${t('复制四帧拼图','Copy four-frame sheet')}</button>
      <div class="gallery">${ids.map(id => `<figure>
        <div class="thumb"><img loading="lazy" width="384" height="220" src="/remake/thumbs/${id}.webp" alt="${title(id)} · ${timestamp(id)}">
        ${keys.includes(id)?'<span class="tag">'+t('关键帧','Key frame')+'</span>':''}</div>
        <figcaption>${id}</figcaption><div class="actions"><button data-image="${id}" aria-label="${imageLabel} · ${id}">${imageLabel}</button><a download href="${ref(id)}" aria-label="${saveLabel} · ${id}">${saveLabel} ↓</a></div></figure>`).join('')}</div>
      <h3>${t('提示词','The prompts')}</h3>
      <div class="tabs" role="tablist" aria-label="${t('提示词','Prompts')}">${tabs.map((s,i) => `<button id="tab-${i}" role="tab" aria-controls="prompt-panel">${s}</button>`).join('')}</div>
      <div id="prompt-panel" role="tabpanel"><pre id="prompt" tabindex="0"></pre>
      <div class="tools"><span id="length"></span><button id="copy-prompt">${briefLabel}</button></div></div>
      <h3>Codex CLI</h3><p>${t('在终端粘贴运行。Claude Code 等其他编程 agent 也能使用同一份提示词和参考图。','Paste this into your terminal. The same prompts and references work with Claude Code and other coding agents.')}</p>
      <pre id="cmd" tabindex="0"></pre><button id="copy-cli">${t('复制 CLI 命令','Copy CLI command')}</button>
    </section>`
  document.querySelector('footer')!.innerHTML = `<p>VIBEVILLE · ${t('原作','Original by')} ${originalLink}</p><p>${t('本站由 Codex gpt-6.2-astra 制作，Claude 遥控。','Built by Codex gpt-6.2-astra, directed by Claude.')} <a href="https://ynot.games">ynot.games ↗</a></p>`
  const article = document.querySelector('.article')!
  article.querySelector('h1')?.remove()
  const table = article.querySelector('table')!
  const heading = table.previousElementSibling!
  byId('results-title').textContent = heading.textContent
  heading.remove()
  const summary = table.nextElementSibling!
  byId('results').append(table,summary)
  article.querySelectorAll('h2').forEach(h => {
    const sub = document.createElement('h3')
    sub.textContent = h.textContent
    h.replaceWith(sub)
  })
  document.querySelectorAll<HTMLInputElement>('.split input').forEach(input => {
    input.oninput = () => input.parentElement!.style.setProperty('--divider', input.value + '%')
  })
  function selectTab(i: number) {
    tab = i
    document.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((button,j) => {
      button.setAttribute('aria-selected', String(i===j))
      button.tabIndex = i===j ? 0 : -1
    })
    byId('prompt-panel').setAttribute('aria-labelledby','tab-' + i)
    byId('prompt').textContent = prompts[i]
    byId('prompt').scrollTop = 0
    byId('length').textContent = [...prompts[i]].length.toLocaleString(lang) + t(' 字符',' characters')
  }
  document.querySelectorAll<HTMLButtonElement>('[role="tab"]').forEach((b,i) => {
    b.onclick = () => selectTab(i)
    b.onkeydown = e => {
      const target = {ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4,Home:0,End:3}[e.key]
      if (target === undefined) return
      e.preventDefault()
      selectTab(target)
      byId('tab-'+target).focus()
    }
  })
  selectTab(tab)
  async function write(request: CopyRequest) {
    let ok
    try { ok = await copy(request) } catch {
      toast(t('复制与下载失败，请重试或下载复刻包。','Copy and download failed. Try again or download the kit.'))
      return
    }
    toast(ok ? t('已复制到剪贴板','Copied to clipboard') : t('无法复制，已转为下载。','Clipboard unavailable. Download started.'))
  }
  const images = keys.map(ref)
  byId('all').onclick = () => write({text:prompts[0], images, filename:'vibeville-kit.zip', fallbackURL:zip})
  byId('sheet').onclick = () => write({images, filename:'vibeville-frames.png'})
  document.querySelectorAll<HTMLButtonElement>('[data-image]').forEach(b => {
    const id = b.dataset.image!
    b.onclick = () => write({images:[ref(id)], filename:id+'.jpg', fallbackURL:ref(id)})
  })
  byId('copy-prompt').onclick = () => write({text:prompts[tab], filename:files[tab]+'.md'})
  byId('cmd').textContent = cmd
  byId('copy-cli').onclick = () => write({text:cmd, filename:'start-vibeville.sh'})
}
setupLanguage('remake', render)
