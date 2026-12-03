export const pointerModes = Object.freeze([
  Object.freeze({ id: 'plain', name: '普通指针', declaration: 'int* p = &a;', canWrite: true, canRetarget: true }),
  Object.freeze({ id: 'pointee-const', name: '常量指针', declaration: 'const int* p = &a;', canWrite: false, canRetarget: true }),
  Object.freeze({ id: 'pointer-const', name: '指针常量', declaration: 'int* const p = &a;', canWrite: true, canRetarget: false }),
  Object.freeze({ id: 'both-const', name: '常量指针常量', declaration: 'const int* const p = &a;', canWrite: false, canRetarget: false }),
])

export function getPointerMode(modeId) {
  const mode = pointerModes.find(item => item.id === modeId)
  if (!mode) throw new RangeError(`Unknown pointer mode: ${modeId}`)
  return mode
}

export function createPointerState(modeId = 'plain') {
  getPointerMode(modeId)
  return { modeId, target: 'a', values: { a: 10, b: 20 } }
}

function checkTarget(target) {
  if (target !== 'a' && target !== 'b') throw new RangeError('Target must be a or b')
}

function checkValue(value) {
  if (!Number.isInteger(value) || value < -99 || value > 99) throw new RangeError('The demo accepts integers from -99 to 99')
}

export function applyPointerOperation(state, operation, payload) {
  const mode = getPointerMode(state.modeId)
  checkTarget(state.target)
  if (operation === 'write') {
    checkValue(payload)
    return {
      allowed: mode.canWrite,
      next: mode.canWrite ? { ...state, values: { ...state.values, [state.target]: payload } } : state,
      statement: `*p = ${payload};`, kind: 'write', target: state.target, value: payload,
      reason: mode.canWrite ? `通过 *p，把 ${state.target} 的值改为 ${payload}。` : 'const 限制通过 *p 写入；这条赋值不能通过编译，原值保持不变。',
    }
  }
  if (operation === 'retarget') {
    checkTarget(payload)
    return {
      allowed: mode.canRetarget,
      next: mode.canRetarget ? { ...state, target: payload, values: { ...state.values } } : state,
      statement: `p = &${payload};`, kind: 'retarget', target: payload,
      reason: mode.canRetarget ? `p 保存的地址变为 &${payload}，之后 *p 访问 ${payload}。` : 'p 本身带 const，初始化后不能重新赋值；即使地址相同也不允许。',
    }
  }
  if (operation === 'direct') {
    checkTarget(payload?.target)
    checkValue(payload?.value)
    return {
      allowed: true,
      next: { ...state, values: { ...state.values, [payload.target]: payload.value } },
      statement: `${payload.target} = ${payload.value};`, kind: 'direct', target: payload.target, value: payload.value,
      reason: `本例 ${payload.target} 是普通 int，可通过变量名修改；const 指针不会把原变量变成常量。`,
    }
  }
  throw new RangeError(`Unknown operation: ${operation}`)
}

// Both orientations use the same polyline timing for their moving data/address token.
export function pointOnPolyline(points, progress) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError('At least two points are required')
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]))
  let distance = lengths.reduce((sum, length) => sum + length, 0) * Math.min(1, Math.max(0, progress))
  for (let index = 0; index < lengths.length; index++) {
    if (distance <= lengths[index] || index === lengths.length - 1) {
      const ratio = lengths[index] ? Math.min(1, distance / lengths[index]) : 0
      return [points[index][0] + (points[index + 1][0] - points[index][0]) * ratio, points[index][1] + (points[index + 1][1] - points[index][1]) * ratio]
    }
    distance -= lengths[index]
  }
  return points.at(-1)
}
