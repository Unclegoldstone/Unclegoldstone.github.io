import { pageTransition } from './config.js'

// Map coordinates use the original 1672×941 canvas.
// Arrivals meet each front step; paths and landmarks share this space.
export const worldLocations = {
  home: { name: '小站入口', arrival: [1078, 516] },
  blog: { name: 'Blogs', arrival: [738, 368] },
  works: { name: 'Works', arrival: [440, 493], icon: { x: 335, y: 295, width: 210, height: 210 } },
  knowledge: { name: 'Knowledge', arrival: [820, 709], icon: { x: 735, y: 545, width: 185, height: 169 } },
  playground: { name: '创意体验室', arrival: [1380, 416], icon: { x: 1304, y: 269, width: 152, height: 152 } },
}

// Each path is both the visible dashed route and the traveler's motion path.
// A route is reused in reverse when returning to its source.
export const worldRoutes = [
  { id: 'home-blog', from: 'home', to: 'blog', path: pageTransition.path },
  { id: 'home-works', from: 'home', to: 'works', path: 'M 1078 516 C 1000 555, 900 520, 780 520 S 570 570, 440 493' },
  { id: 'blog-works', from: 'blog', to: 'works', path: 'M 738 368 C 680 420, 560 420, 440 493' },
  { id: 'home-knowledge', from: 'home', to: 'knowledge', path: 'M 1078 516 C 1080 610, 1000 680, 945 715 Q 875 750, 820 709' },
  { id: 'blog-knowledge', from: 'blog', to: 'knowledge', path: 'M 738 368 C 755 465, 670 535, 690 635 C 700 695, 735 725, 775 725 Q 800 725, 820 709' },
  { id: 'works-knowledge', from: 'works', to: 'knowledge', path: 'M 440 493 C 435 585, 530 650, 625 680 S 720 725, 775 725 Q 800 725, 820 709' },
  { id: 'home-playground', from: 'home', to: 'playground', path: 'M 1078 516 C 1140 547, 1195 466, 1235 466 L 1315 466 Q 1361 466, 1380 416' },
]

export function findWorldRoute(from, to) {
  const route = worldRoutes.find(route => (route.from === from && route.to === to) || (route.to === from && route.from === to))
  return route ? { ...route, reverse: route.from !== from } : null
}

// All trips to the east bank share the same bridge, reached via the village gate.
export function worldJourney(from, to) {
  if (from === to) return []
  const direct = findWorldRoute(from, to)
  if (direct) return [direct]
  const viaGate = [findWorldRoute(from, 'home'), findWorldRoute('home', to)]
  return viaGate.every(Boolean) ? viaGate : []
}
