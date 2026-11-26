import { cpSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

export const kitPath = 'remake/vibeville-kit.zip'

export function buildKit() {
  const stage = mkdtempSync(join(tmpdir(), 'vibeville-kit-'))
  try {
    const files = ['README.md', 'BRIEF.md']
    cpSync('remake-kit/README.md', join(stage, 'README.md'))
    cpSync('remake-kit/zh/01-brief.md', join(stage, 'BRIEF.md'))
    for (const lang of ['zh', 'en']) {
      mkdirSync(join(stage, lang))
      for (const doc of readdirSync('remake-kit/' + lang).filter(f => f.endsWith('.md')).sort()) {
        const name = lang + '/' + (doc === '01-brief.md' ? 'BRIEF.md' : doc)
        files.push(name)
        cpSync('remake-kit/' + lang + '/' + doc, join(stage, name))
      }
    }
    cpSync('public/remake/refs', join(stage, 'refs'), {recursive: true})
    files.push(...readdirSync(join(stage, 'refs')).sort().map(f => 'refs/' + f))
    execFileSync('zip', ['-q', '-X', 'kit.zip', ...files], {cwd: stage})
    return readFileSync(join(stage, 'kit.zip'))
  } finally { rmSync(stage, {recursive: true, force: true}) }
}
