import { rect } from './pixels.js'
import { createMaze } from './maze.js'
import { createSnake } from './snake.js'
import { createCrystals } from './crystals.js'

export const games = [
  {
    name: '星灯迷宫', create: createMaze, move: '移动',
    goal: '避开巡逻甲虫，点亮迷宫里的全部星灯。',
    actions: { A: '加速', B: '护盾', X: '震退', Y: '重开' },
  },
  {
    name: '贪吃蛇', create: createSnake, move: '转向',
    goal: '吃掉果实让蛇长大，避开墙壁和自己的身体。',
    actions: { A: '加速', B: '减速', X: '掉头', Y: '重开' },
  },
  {
    name: '晶石落块', create: createCrystals, move: '移动',
    goal: '填满整行即可消除，星晶还能引发连锁。W 旋转，S 加速下落。',
    actions: { A: '右旋', B: '左旋', X: '直落', Y: '重开' },
  },
]

export function drawScreen(ctx, session) {
  ctx.save()
  ctx.translate(8, 6)
  ctx.beginPath()
  ctx.rect(0, 0, 160, 80)
  ctx.clip()
  session.draw(ctx)
  // Darkened edges and alternating raster lines on the glass.
  for (let y = 1; y < 80; y += 2) rect(ctx, 0, y, 160, 1, '#100d2817')
  for (const x of [0, 158]) {
    rect(ctx, x, 0, 2, 80, '#110c2244')
    for (const y of [0, 78]) rect(ctx, x, y, 2, 2, '#050916')
  }
  rect(ctx, 0, 0, 160, 2, '#110c2233')
  rect(ctx, 0, 79, 160, 1, '#110c2266')
  ctx.restore()
}
