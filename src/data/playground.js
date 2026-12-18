const entries = import.meta.glob('../playground/*/index.json', { eager: true, import: 'default' })
const media = import.meta.glob(['../playground/*/cover.webp', '../playground/*/preview.webm'], {
  eager: true, query: '?url', import: 'default',
})

// Vite resolves only the URLs here. The browser fetches a preview on demand.
export const experiences = Object.keys(entries).sort().map(path => {
  const directory = path.slice(0, path.lastIndexOf('/'))
  return {
    ...entries[path],
    cover: media[`${directory}/cover.webp`],
    preview: media[`${directory}/preview.webm`],
  }
})
