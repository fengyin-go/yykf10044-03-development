import { computed, ref } from 'vue'

import { loadClearanceState, resetClearanceState, saveClearanceState } from '@/data/clearance-store'
import {
  defaultConfig,
  type ClearanceState,
  type DeviceId,
} from '@/domain/clearance'

// 本页把其中一部设备的离线副本模拟出来：在浏览器离线时，手机只剩断线前带走的勘查单快照；
// 联网后仍以本机存储为准，两边一起提交核对。
const offline = ref(typeof navigator !== 'undefined' && !navigator.onLine)
const activeDevice = ref<DeviceId>('west-entry')
const config = defaultConfig()
const state = ref<ClearanceState>(loadClearanceState())

const DEVICE_LABELS: Record<DeviceId, string> = {
  'foreman-phone': '工长手机（旧图）',
  'west-entry': '西侧入口（手持）',
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { offline.value = false })
  window.addEventListener('offline', () => { offline.value = true })
}

function commit(next: ClearanceState) {
  state.value = saveClearanceState(next)
}

export function useClearance() {
  function reset() {
    state.value = resetClearanceState()
    activeDevice.value = 'west-entry'
  }

  const snapshot = computed(() => state.value.phoneSnapshot)
  const deviceLabel = computed(() => DEVICE_LABELS[activeDevice.value])

  return {
    config,
    state,
    offline,
    snapshot,
    activeDevice,
    deviceLabel,
    commit,
    reset,
  }
}
