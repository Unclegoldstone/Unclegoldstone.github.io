import { knowledgeDomains, knowledgeErrors, fieldLoaders } from 'virtual:goldstone-knowledge/overview'

export { knowledgeDomains, knowledgeErrors }

export async function loadKnowledgeField(id) {
  const loader = Object.hasOwn(fieldLoaders, id) && fieldLoaders[id]
  return loader ? (await loader()).default : []
}

export async function loadKnowledgeEntry(id) {
  const { entryLoaders } = await import('virtual:goldstone-knowledge/entry-loaders')
  const loader = Object.hasOwn(entryLoaders, id) && entryLoaders[id]
  return loader ? (await loader()).default : null
}

export async function getKnowledgeVisualization(id) {
  const { visualizationLoaders } = await import('virtual:goldstone-knowledge/visualizations')
  const loader = Object.hasOwn(visualizationLoaders, id) && visualizationLoaders[id]
  return loader ? (await loader()).default : null
}
