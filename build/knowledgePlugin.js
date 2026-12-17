import fs from 'node:fs'
import path from 'node:path'
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml'
import { parsePost } from '../src/lib/markdown.js'

const prefix = 'virtual:goldstone-knowledge/'
const resolvedPrefix = '\0' + prefix
const slash = value => value.replaceAll('\\', '/')
const validId = value => typeof value === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(value)
const excluded = name => name.startsWith('.') || /^_?template$/i.test(name)
const inside = (directory, filename) => {
  const relative = path.relative(directory, filename)
  return relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
const decodeHtml = value => value.replace(/&(?:amp|quot|apos|lt|gt|#39);/g, entity => ({ '&amp;': '&', '&quot;': '"', '&apos;': "'", '&#39;': "'", '&lt;': '<', '&gt;': '>' }[entity]))

function files(directory) {
  if (!fs.existsSync(directory)) return []
  return fs.readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
    if (excluded(entry.name) || entry.isSymbolicLink()) return []
    const filename = path.join(directory, entry.name)
    return entry.isDirectory() ? files(filename) : [filename]
  })
}

// All Markdown/YAML parsing stays in Vite's Node process. Browser modules contain
// only overview metadata, separately loaded field lists, and individual details.
export function knowledgePlugin() {
  let root, server, cache, reloadTimer
  const resourceDependencies = new Set()
  const contentRoot = () => path.join(root, 'src/knowledge')
  const isContent = filename => inside(contentRoot(), path.resolve(filename)) || resourceDependencies.has(path.resolve(filename))

  function collect(context) {
    if (cache) return cache
    const domains = [], records = [], errors = [], domainIds = new Set(), entryIds = new Set()
    resourceDependencies.clear()
    const directory = contentRoot()
    context.addWatchFile(directory)
    const warn = (filename, error) => {
      const item = { filename: slash(path.relative(root, filename)), message: error.message || String(error) }
      errors.push(item)
      context.warn(`[Knowledge] ${item.filename}: ${item.message}`)
    }
    const folders = fs.existsSync(directory) ? fs.readdirSync(directory, { withFileTypes: true }).filter(entry => entry.isDirectory() && !entry.isSymbolicLink() && !excluded(entry.name)).sort((a, b) => a.name.localeCompare(b.name)) : []
    for (const folder of folders) {
      const domainDirectory = path.join(directory, folder.name)
      const domainFile = path.join(domainDirectory, 'domain.yml')
      const folderSortedTopics = new Set()
      context.addWatchFile(domainFile)
      let domain
      try {
        if (!fs.existsSync(domainFile)) throw new Error('领域目录缺少 domain.yml。')
        const source = parseYaml(fs.readFileSync(domainFile, 'utf8'))
        if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('domain.yml 必须填写领域信息。')
        if (!validId(source.id) || typeof source.name !== 'string' || !source.name.trim()) throw new Error('领域 id 或 name 无效；id 只能使用文字、数字、短横线和下划线。')
        if (domainIds.has(source.id)) throw new Error(`领域 id 重复：${source.id}`)
        if (!Array.isArray(source.topics)) throw new Error('topics 必须是分类列表；尚无分类时请填写 topics: []。')
        const topicIds = new Set()
        const topics = source.topics.map(topic => {
          if (!validId(topic?.id) || typeof topic.name !== 'string' || !topic.name.trim()) throw new Error('每个分类都需要有效的 id 和 name。')
          if (topicIds.has(topic.id)) throw new Error(`分类 id 重复：${topic.id}`)
          topicIds.add(topic.id)
          if (topic.sort === 'folder') folderSortedTopics.add(topic.id)
          return { id: topic.id, name: topic.name.trim(), count: 0 }
        })
        domain = { id: source.id, name: source.name.trim(), en: typeof source.en === 'string' ? source.en.trim() : '', description: typeof source.description === 'string' ? source.description.trim() : '', topics, count: 0, order: Number.isFinite(source.order) ? source.order : domains.length }
        domainIds.add(domain.id)
        domains.push(domain)
      } catch (error) {
        warn(domainFile, error)
        continue
      }

      for (const filename of files(domainDirectory).filter(file => path.basename(file) === 'index.md')) {
        context.addWatchFile(filename)
        try {
          const raw = fs.readFileSync(filename, 'utf8').replace(/^\uFEFF/, '')
          const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/.exec(raw)
          if (!match) throw new Error('缺少 YAML 头部（---）。')
          const meta = parseYaml(match[1])
          if (!meta || typeof meta !== 'object' || Array.isArray(meta)) throw new Error('YAML 头部必须填写条目信息。')
          // Drafts are excluded before validating their incomplete authoring fields.
          if (meta.draft === true) continue
          if (meta.draft !== undefined && typeof meta.draft !== 'boolean') throw new Error('draft 必须是 true 或 false。')
          if (!validId(meta.id)) throw new Error('条目 id 无效；请使用文字、数字、短横线和下划线，且在整个知识站中保持唯一。')
          if (entryIds.has(meta.id)) throw new Error(`条目 id 重复：${meta.id}`)
          if (typeof meta.title !== 'string' || !meta.title.trim()) throw new Error('请填写 title。')
          if (!domain.topics.some(topic => topic.id === meta.topic)) throw new Error(`未知分类 ${String(meta.topic || '（空）')}；请使用当前领域 domain.yml 中的 topic id。`)
          if (meta.domain !== undefined && meta.domain !== domain.id) throw new Error(`领域由文件目录决定，应为 ${domain.id}；请删除或修正 domain 字段。`)
          if (meta.description !== undefined && typeof meta.description !== 'string') throw new Error('description 必须是文字。')
          if (meta.tags !== undefined && (!Array.isArray(meta.tags) || meta.tags.some(tag => typeof tag !== 'string'))) throw new Error('tags 必须是文字列表，例如 [向量, 矩阵]。')
          const date = meta.date === undefined ? '' : String(meta.date)
          if (date && !validDate(date)) throw new Error('date 必须是有效的 YYYY-MM-DD 日期。')
          if (meta.date !== undefined && !date) throw new Error('填写 date 时请使用有效的 YYYY-MM-DD 日期，或删除该字段。')
          const entryDirectory = path.dirname(filename), assets = new Map()
          const resolveAsset = (src, image = false) => {
            if (typeof src !== 'string' || !src.trim()) throw new Error('资源路径不能为空。')
            if (/^https?:\/\//i.test(src)) return src
            if (/^\/\//.test(src) || /^[a-z][a-z\d+.-]*:/i.test(src)) throw new Error(`不支持的资源地址：${src}`)
            let decoded
            try { decoded = decodeURI(src).replaceAll('\\', '/') } catch { throw new Error(`资源路径编码无效：${src}`) }
            const [, pathname, suffix = ''] = /^([^?#]*)([?#].*)?$/.exec(decoded)
            if (!pathname) throw new Error(`资源路径不能为空：${src}`)
            const publicAsset = pathname.startsWith('/')
            const base = publicAsset ? path.join(root, 'public') : entryDirectory
            const resolved = path.resolve(base, publicAsset ? pathname.replace(/^\/+/, '') : pathname)
            if (inside(base, resolved)) {
              resourceDependencies.add(resolved)
              context.addWatchFile(resolved)
            }
            if (!inside(base, resolved) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile() || !inside(fs.realpathSync(base), fs.realpathSync(resolved))) throw new Error(`找不到资源 ${src}；本地资源应放在条目文件夹内，或使用 public 下的绝对路径。`)
            if (image && !/\.(?:png|jpe?g|webp|gif|svg|avif)$/i.test(resolved)) throw new Error(`图片格式不支持：${src}`)
            // Assets are imported into the detail module and receive Vite's base
            // path and production hashing. No entry assets enter the overview.
            const token = `__GS_KNOWLEDGE_ASSET_${assets.size}__`
            assets.set(token, publicAsset ? { public: pathname.replace(/^\/+/, ''), suffix } : { filename: resolved, suffix })
            return token
          }
          // Reuse the site's sanitized renderer, image compatibility, TOC, and
          // typography without requiring a publication date for knowledge notes.
          const rendered = parsePost(`---\n${stringifyYaml({ title: meta.title.trim(), slug: meta.id, date: date || '1970-01-01', excerpt: meta.description || '' })}---\n${match[2]}`, slash(filename), src => resolveAsset(src, true))
          const html = rendered.html.replace(/(<a\b[^>]*\bhref=")([^"]*)(")/g, (all, before, href, after) => {
            const value = decodeHtml(href)
            if (!value || value.startsWith('#') || value.startsWith('__GS_KNOWLEDGE_ASSET_') || /^(?:https?:|mailto:|tel:)/i.test(value)) return all
            return before + resolveAsset(value) + after
          })
          const visualization = path.join(entryDirectory, 'Visualization.vue')
          const hasVisualization = fs.existsSync(visualization) && fs.statSync(visualization).isFile()
          if (hasVisualization) context.addWatchFile(visualization)
          const entry = { id: meta.id, title: meta.title.trim(), description: meta.description?.trim() || rendered.excerpt, domain: domain.id, topic: meta.topic, tags: [...new Set((meta.tags || []).map(tag => tag.trim()).filter(Boolean))], date, hasVisualization }
          entryIds.add(entry.id)
          const sortPath = folderSortedTopics.has(entry.topic) ? slash(path.relative(domainDirectory, entryDirectory)) : ''
          records.push({ sortPath, meta: entry, detail: { ...entry, html, toc: rendered.toc }, assets, visualization: hasVisualization ? visualization : null })
          domain.count++
          domain.topics.find(topic => topic.id === entry.topic).count++
        } catch (error) {
          warn(filename, error)
        }
      }
    }
    domains.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
    const folderNames = new Intl.Collator('zh-CN', { numeric: true })
    records.sort((a, b) => folderNames.compare(a.sortPath, b.sortPath)
      || b.meta.date.localeCompare(a.meta.date)
      || a.meta.title.localeCompare(b.meta.title, 'zh-CN')
      || a.meta.id.localeCompare(b.meta.id))
    return cache = { domains: domains.map(({ order, ...domain }) => domain), records, errors }
  }

  function detailModule(record) {
    const imports = [], variables = new Map()
    for (const [token, asset] of record.assets) {
      const variable = `asset${variables.size}`
      variables.set(token, { variable, suffix: asset.suffix })
      if (asset.public) imports.push(`const ${variable}=import.meta.env.BASE_URL+${JSON.stringify(asset.public)};`)
      else imports.push(`import ${variable} from ${JSON.stringify('/' + slash(path.relative(root, asset.filename)) + '?url')};`)
    }
    let expression = JSON.stringify(record.detail)
    for (const [token, { variable, suffix }] of variables) expression = expression.replaceAll(token, `"+escapeAssetUrl(${variable}+${JSON.stringify(suffix)})+"`)
    if (variables.size) imports.push(`const escapeAssetUrl=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');`)
    return imports.join('\n') + '\nexport default ' + expression + ';'
  }

  function invalidate(filename) {
    if (!isContent(filename)) return
    cache = null
    clearTimeout(reloadTimer)
    reloadTimer = setTimeout(() => {
      for (const module of server.moduleGraph.idToModuleMap.values()) if (module.id?.startsWith(resolvedPrefix)) server.moduleGraph.invalidateModule(module)
      server.ws.send({ type: 'full-reload' })
    }, 60)
  }

  return {
    name: 'goldstone-knowledge',
    configResolved(config) { root = config.root },
    buildStart() { cache = null },
    resolveId(id) { if (id.startsWith(prefix)) return resolvedPrefix + id.slice(prefix.length) },
    load(id) {
      if (!id.startsWith(resolvedPrefix)) return
      const data = collect(this), name = id.slice(resolvedPrefix.length)
      if (name === 'overview') return `export const knowledgeDomains=${JSON.stringify(data.domains)};\nexport const knowledgeErrors=${JSON.stringify(data.errors)};\nexport const fieldLoaders={${data.domains.map(domain => `${JSON.stringify(domain.id)}:()=>import(${JSON.stringify(prefix + 'field/' + encodeURIComponent(domain.id))})`).join(',')}};`
      if (name === 'entry-loaders') return `export const entryLoaders={${data.records.map(record => `${JSON.stringify(record.meta.id)}:()=>import(${JSON.stringify(prefix + 'entry/' + encodeURIComponent(record.meta.id))})`).join(',')}};`
      if (name === 'visualizations') return `export const visualizationLoaders={${data.records.filter(record => record.visualization).map(record => `${JSON.stringify(record.meta.id)}:()=>import(${JSON.stringify('/' + slash(path.relative(root, record.visualization)))})`).join(',')}};`
      const [kind, encoded] = name.split('/')
      const key = decodeURIComponent(encoded || '')
      if (kind === 'field') return `export default ${JSON.stringify(data.records.filter(record => record.meta.domain === key).map(record => record.meta))};`
      if (kind === 'entry') {
        const record = data.records.find(record => record.meta.id === key)
        if (record) return detailModule(record)
      }
      throw new Error(`未知知识内容模块：${name}`)
    },
    configureServer(value) {
      server = value
      server.watcher.add(contentRoot())
      const events = ['add', 'change', 'unlink', 'addDir', 'unlinkDir']
      for (const event of events) server.watcher.on(event, invalidate)
      server.httpServer?.once('close', () => {
        clearTimeout(reloadTimer)
        for (const event of events) server.watcher.off(event, invalidate)
      })
    },
  }
}
