import { defaultState, type ClearanceState } from '@/domain/clearance'

// 冠幅净距勘查单独存一份本机数据：勘查单、读数、入口办理和待办都在这里，
// 与苗木标记本的其他模块共用浏览器 localStorage，但不会互相覆盖。
const STORAGE_KEY = 'nursery-marker:clearance'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function storageAvailable(): boolean {
  return typeof window !== 'undefined' && Boolean(window.localStorage)
}

export function loadClearanceState(): ClearanceState {
  if (!storageAvailable()) return defaultState()
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const seeded = defaultState()
    saveClearanceState(seeded)
    return seeded
  }
  try {
    return { ...defaultState(), ...(JSON.parse(raw) as ClearanceState) }
  } catch {
    const seeded = defaultState()
    saveClearanceState(seeded)
    return seeded
  }
}

export function saveClearanceState(state: ClearanceState): ClearanceState {
  if (storageAvailable()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }
  return state
}

export function resetClearanceState(): ClearanceState {
  return saveClearanceState(clone(defaultState()))
}

export function clearanceStorageKey(): string {
  return STORAGE_KEY
}
