import fs from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'

const moduleId = 'virtual:goldstone-knowledge-intro'
const resolvedId = '\0' + moduleId
const fallback = {
  dark: {
    title: 'auto mind = Mind{};',
    description: 'auto question = ask(world);\nauto insight = explore(question);\nmind.connect(insight);',
    lines: ['mind.observe();', 'mind.question();', 'mind.connect();', 'mind.explore();'],
  },
  light: {
    title: '观物明理',
    description: '录所学，存所思。绘图以显其形，推演以明其理。始于一问，察其变，究其本，庶几有所悟。',
    lines: ['令所知昭然不惑'],
  },
}

// This runs only in Vite's Node process. The browser receives plain text data.
function readCopy(raw, backup) {
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const header = text.match(/^---\n([\s\S]*?)\n---(?:\n|$)/)
  if (text.startsWith('---\n') && !header) throw new Error('YAML 头部缺少结束的 ---。')
  const metadata = header ? parse(header[1]) : {}
  if (metadata != null && (typeof metadata !== 'object' || Array.isArray(metadata))) throw new Error('YAML 头部应填写 title、description。')
  const body = header ? text.slice(header[0].length) : text
  const lines = [...new Set(body.replace(/<!--[\s\S]*?-->/g, '').split('\n')
    .map(line => line.trim())
    .filter(line => line && !/^#{1,6}(?:\s|$)/.test(line))
    .map(line => line.replace(/\*\*([^*]+)\*\*/g, '$1')))]
  const field = key => typeof metadata?.[key] === 'string' && metadata[key].trim()
    ? metadata[key].trim() : backup[key]
  return { title: field('title'), description: field('description'), lines: lines.length ? lines : backup.lines }
}

export function knowledgeIntroPlugin() {
  let root, sourceFiles, server, reloadTimer
  const isSource = filename => sourceFiles?.includes(path.resolve(filename))

  function invalidate(filename) {
    if (!isSource(filename)) return
    clearTimeout(reloadTimer)
    reloadTimer = setTimeout(() => {
      const module = server.moduleGraph.getModuleById(resolvedId)
      if (module) server.moduleGraph.invalidateModule(module)
      // Editing intro copy only reloads the Knowledge page, not other pages.
      server.ws.send({ type: 'full-reload', path: '/knowledge.html' })
    }, 60)
  }

  return {
    name: 'goldstone-knowledge-intro',
    configResolved(config) {
      root = config.root
      sourceFiles = ['dark', 'light'].map(theme => path.resolve(root, 'docs/knowledge', theme + '.md'))
    },
    resolveId(id) { if (id === moduleId) return resolvedId },
    load(id) {
      if (id !== resolvedId) return
      const copy = {}
      for (const [index, theme] of ['dark', 'light'].entries()) {
        const filename = sourceFiles[index]
        this.addWatchFile(filename)
        try {
          copy[theme] = readCopy(fs.readFileSync(filename, 'utf8'), fallback[theme])
        } catch (error) {
          copy[theme] = fallback[theme]
          this.warn(`[Knowledge Intro] docs/knowledge/${theme}.md：${error.message} 暂时使用备用文案。`)
        }
      }
      return `export const knowledgeIntroCopy = ${JSON.stringify(copy)};`
    },
    handleHotUpdate({ file }) { if (isSource(file)) return [] },
    configureServer(value) {
      server = value
      server.watcher.add(path.resolve(root, 'docs/knowledge'))
      const events = ['add', 'change', 'unlink']
      for (const event of events) server.watcher.on(event, invalidate)
      server.httpServer?.once('close', () => {
        clearTimeout(reloadTimer)
        for (const event of events) server.watcher.off(event, invalidate)
      })
    },
  }
}
