// 苗床冠幅净距勘查：把冠幅两向读数、净距推算、离线勘查单、入口实测与修剪回查放在一个纯领域层里。
// 这里不碰 localStorage，也不依赖 Vue；页面与持久层只调用这些状态迁移函数。

export type Side = 'west' | 'east'
export type DeviceId = 'foreman-phone' | 'west-entry'
export type Evidence = 'computed' | 'sheet-snapshot' | 'field-slip'
export type Via = 'handheld' | 'cart'

export const BED = 'G2'
export const BED_NAME = 'G2 苗床'
export const LANE_SPACING_CM = 210
export const CART_MIN_CLEARANCE_CM = 75
export const SHEET_WEST_CLEARANCE_CM = 90
export const FIELD_WEST_CLEARANCE_CM = 66
export const SHEET_ID = 'SURV-G2-001'
export const EAST_MISSING_SLOT = 'G2-E2'
export const EAST_ZONE = '东侧分区 GA2-E'
export const WEST_ZONE = '西侧分区 GA2-W'
export const CART_PREP_ENTRY_ID = 'ENTRY-G2-W-PREP'
export const CART_FIELD_ENTRY_ID = 'ENTRY-G2-W-FIELD'
export const PRUNE_DISPATCH_KEY = 'prune:G2:west:handheld'
export const PRUNE_RECORD_ID = 'TRIM-G2-W-01'
export const PRUNE_TODO_ID = 'TODO-G2-W-PRUNE'
export const EAST_TODO_ID = 'TODO-G2-E2'
export const FIRST_WEST_READING_ID = 'RD-G2-W1'
export const SECOND_WEST_READING_ID = 'RD-G2-W2'

export const DEVICE_LABELS: Record<DeviceId, string> = {
  'foreman-phone': '工长手机（旧图）',
  'west-entry': '西侧入口（手持）',
}

export const EVIDENCE_LABELS: Record<Evidence, string> = {
  computed: '两向读数推算',
  'sheet-snapshot': '勘查单快照',
  'field-slip': '入口实测凭据',
}

export const SIDE_LABELS: Record<Side, string> = { west: '西侧', east: '东侧' }

export type Reading = {
  id: string
  bed: string
  side: Side
  slot: string
  plantLabel: string
  canopyCm: number | null
  passId: string | null
  measuredAt: string | null
  measuredBy: string | null
}

export type SideClearance = {
  side: Side
  valueCm: number | null
  source: Evidence
  readingIds: string[]
  missingSlotIds: string[]
  updatedAt: string
  updatedBy: string
  note: string
}

export type Sheet = {
  id: string
  bed: string
  issuedAt: string
  issuedBy: string
  handedTo: DeviceId
  westClearanceCm: number
  westReadingIds: string[]
  westPassId: string
  eastReadingIds: string[]
  eastMissingSlots: string[]
  revision: number
}

export type EntryStatus = '已发手机' | '入口拒绝' | '已进入'

export type EntryRequest = {
  id: string
  bed: string
  side: Side
  /** cart = 小车；handheld = 手持工具从入口登记的作业办理。 */
  mode: 'cart' | 'handheld'
  device: DeviceId
  clearanceCm: number
  evidence: Evidence
  status: EntryStatus
  note: string
  sheetId: string | null
  createdAt: string
}

export type PruneDispatch = {
  key: string
  bed: string
  side: Side
  via: Via
  status: '待接单' | '已排期' | '已完成'
  sourceSheetId: string
  clearanceCm: number
  sheetClearanceCm: number
  /** 断线前已告知手机的派工，手机按旧净距准备；入口实测后核对。 */
  phonePrepClearanceCm: number | null
  recordId: string | null
  createdAt: string
}

export type PruneRecord = {
  id: string
  bed: string
  side: Side
  dispatchKey: string
  via: Via
  /** 真正回查用到的两株：冠幅读数编号，不是推算出来的净距。 */
  readingIds: string[]
  sheetId: string
  clearancesAreEstimated: boolean
  preClearanceCm: number
  postClearanceCm: number
  recordStatus: '待确认' | '已确认'
  submittedAt: string
  note: string
}

export type TodoKind = '复测补测' | '修剪待办'
export type TodoStatus = '待办' | '已完成'

export type Todo = {
  id: string
  bed: string
  side: Side
  kind: TodoKind
  status: TodoStatus
  zone: string
  detail: string
  readingIds: string[]
  sourceSheetId: string | null
  sourceRecordId: string | null
}

export type SyncSummary = {
  syncedAt: string
  entryIds: string[]
  cartEntered: boolean
  pruningDone: boolean
  pruningRecordId: string | null
  eastTodoZone: string | null
  sharedEvents: string[]
}

/** 手机侧留存的旧快照：断线时工长手机只有这一份。 */
export type PhoneSnapshot = {
  sheetId: string
  issuedAt: string
  westClearanceCm: number
  eastMissingSlots: string[]
  takenBy: DeviceId
  syncedAt: string | null
}

export type ClearanceState = {
  readings: Reading[]
  clearances: Record<Side, SideClearance>
  sheet: Sheet | null
  phoneSnapshot: PhoneSnapshot | null
  entries: EntryRequest[]
  dispatches: PruneDispatch[]
  records: PruneRecord[]
  todos: Todo[]
  sync: SyncSummary | null
}

export type Config = {
  westClearanceCm: number
  fieldClearanceCm: number
  cartMinClearanceCm: number
  laneSpacingCm: number
}

export type Outcome = { ok: boolean; message: string }

export function defaultConfig(): Config {
  return {
    westClearanceCm: SHEET_WEST_CLEARANCE_CM,
    fieldClearanceCm: FIELD_WEST_CLEARANCE_CM,
    cartMinClearanceCm: CART_MIN_CLEARANCE_CM,
    laneSpacingCm: LANE_SPACING_CM,
  }
}

/** 净距 = 株间通道间距 − 单株冠幅（取东西冠幅与南北冠幅的较大值）。 */
export function computeClearance(canopyCm: number, laneSpacingCm: number = LANE_SPACING_CM): number {
  return laneSpacingCm - canopyCm
}

/** 冠幅两向读数：东西向与南北向的较大值参与净距推算。 */
export function canopySpan(eastWestCm: number, northSouthCm: number): number {
  return Math.max(eastWestCm, northSouthCm)
}

export function makesCartPass(clearanceCm: number, minimum: number = CART_MIN_CLEARANCE_CM): boolean {
  return clearanceCm >= minimum
}

/** 按一侧的全部读数重新推算净距；有缺项就明确停在“不成立”。 */
export function deriveSideClearance(
  side: Side,
  readings: Reading[],
  config: Config = defaultConfig(),
): SideClearance {
  const sideReadings = readings.filter((item) => item.side === side)
  const missing = sideReadings.filter((item) => item.canopyCm === null)
  if (missing.length) {
    return {
      side,
      valueCm: null,
      source: 'computed',
      readingIds: sideReadings.map((item) => item.id),
      missingSlotIds: missing.map((item) => item.slot),
      updatedAt: '',
      updatedBy: '',
      note: `${SIDE_LABELS[side]}缺 ${missing[0].slot} 冠幅读数，净距不可推算`,
    }
  }
  const computed = config.laneSpacingCm - Math.max(...sideReadings.map((item) => Number(item.canopyCm)))
  return {
    side,
    valueCm: computed,
    source: 'computed',
    readingIds: sideReadings.map((item) => item.id),
    missingSlotIds: [],
    updatedAt: '',
    updatedBy: '',
    note: `${SIDE_LABELS[side]}由两株同次读数推算，冠幅取大值`,
  }
}

export function defaultState(config: Config = defaultConfig()): ClearanceState {
  const readings: Reading[] = [
    {
      id: FIRST_WEST_READING_ID,
      bed: BED,
      side: 'west',
      slot: 'G2-W1',
      plantLabel: '西侧第 1 株',
      canopyCm: 120,
      passId: 'PASS-G2-W-1118',
      measuredAt: '2026-11-18',
      measuredBy: '技术员',
    },
    {
      id: SECOND_WEST_READING_ID,
      bed: BED,
      side: 'west',
      slot: 'G2-W2',
      plantLabel: '西侧第 2 株',
      canopyCm: 118,
      passId: 'PASS-G2-W-1118',
      measuredAt: '2026-11-18',
      measuredBy: '技术员',
    },
    {
      id: 'RD-G2-E1',
      bed: BED,
      side: 'east',
      slot: 'G2-E1',
      plantLabel: '东侧第 1 株',
      canopyCm: 116,
      passId: 'PASS-G2-E-1118',
      measuredAt: '2026-11-18',
      measuredBy: '技术员',
    },
    {
      id: 'RD-G2-E2',
      bed: BED,
      side: 'east',
      slot: EAST_MISSING_SLOT,
      plantLabel: '东侧第 2 株',
      canopyCm: null,
      passId: null,
      measuredAt: null,
      measuredBy: null,
    },
  ]
  const clearances: Record<Side, SideClearance> = {
    west: {
      side: 'west',
      valueCm: computeClearance(120, config.laneSpacingCm),
      source: 'computed',
      readingIds: [FIRST_WEST_READING_ID, SECOND_WEST_READING_ID],
      missingSlotIds: [],
      updatedAt: '2026-11-18',
      updatedBy: '技术员',
      note: '两株同次测量算出 90 厘米，写入勘查单',
    },
    east: {
      side: 'east',
      valueCm: null,
      source: 'computed',
      readingIds: ['RD-G2-E1', 'RD-G2-E2'],
      missingSlotIds: [EAST_MISSING_SLOT],
      updatedAt: '',
      updatedBy: '',
      note: '东侧缺一株读数，净距不可推算，按分区领复测',
    },
  }
  const todos: Todo[] = [
    {
      id: EAST_TODO_ID,
      bed: BED,
      side: 'east',
      kind: '复测补测',
      status: '待办',
      zone: EAST_ZONE,
      detail: `${EAST_MISSING_SLOT} 缺冠幅读数，净距不可推算；本侧仍按原分区领复测`,
      readingIds: ['RD-G2-E2'],
      sourceSheetId: SHEET_ID,
      sourceRecordId: null,
    },
    {
      id: PRUNE_TODO_ID,
      bed: BED,
      side: 'west',
      kind: '修剪待办',
      status: '待办',
      zone: WEST_ZONE,
      detail: `西侧净距 ${config.westClearanceCm} 厘米低于小车最小净距 ${config.cartMinClearanceCm} 厘米，按勘查单安排手持修剪`,
      readingIds: [FIRST_WEST_READING_ID, SECOND_WEST_READING_ID],
      sourceSheetId: SHEET_ID,
      sourceRecordId: null,
    },
  ]
  const sheet: Sheet = {
    id: SHEET_ID,
    bed: BED,
    issuedAt: '2026-11-19',
    issuedBy: '技术员',
    handedTo: 'foreman-phone',
    westClearanceCm: config.westClearanceCm,
    westReadingIds: [FIRST_WEST_READING_ID, SECOND_WEST_READING_ID],
    westPassId: 'TREE-G2-W1/TREE-G2-W2',
    eastReadingIds: ['RD-G2-E1'],
    eastMissingSlots: [EAST_MISSING_SLOT],
    revision: 1,
  }
  return {
    readings,
    clearances,
    sheet,
    phoneSnapshot: null,
    entries: [],
    dispatches: [],
    records: [],
    todos,
    sync: null,
  }
}

/** 某一侧的完整勘查视图：哪些已实测、哪些还缺、净距凭哪份证据成立。 */
export function sideBoard(state: ClearanceState, side: Side) {
  const readings = state.readings
    .filter((reading) => reading.side === side)
    .map((reading) => ({
      ...reading,
      measured: reading.canopyCm !== null,
      statusLabel: reading.canopyCm === null ? '待复测' : '已实测',
    }))
  const clearance = state.clearances[side]
  return {
    side,
    label: SIDE_LABELS[side],
    readings,
    clearance,
    missingSlotIds: clearance.missingSlotIds,
    measuredCount: readings.filter((reading) => reading.measured).length,
    missingCount: readings.filter((reading) => !reading.measured).length,
    evidenceLabel: clearance.valueCm === null ? '未成立' : EVIDENCE_LABELS[clearance.source],
    cartPass: clearance.valueCm === null ? null : makesCartPass(clearance.valueCm),
  }
}

export function todoFor(state: ClearanceState, id: string): Todo | undefined {
  return state.todos.find((todo) => todo.id === id)
}

export function ensureEastRetestTodo(state: ClearanceState): ClearanceState {
  if (state.todos.some((todo) => todo.id === EAST_TODO_ID)) return state
  return {
    ...state,
    todos: [
      ...state.todos,
      {
        id: EAST_TODO_ID,
        bed: BED,
        side: 'east',
        kind: '复测补测',
        status: '待办',
        zone: EAST_ZONE,
        detail: `${EAST_MISSING_SLOT} 缺冠幅读数，本侧复测待办`,
        readingIds: ['RD-G2-E2'],
        sourceSheetId: state.sheet?.id ?? null,
        sourceRecordId: null,
      },
    ],
  }
}

export function issueSheetToForeman(state: ClearanceState, at: string): { state: ClearanceState; sheet: Sheet } {
  const sheet: Sheet = state.sheet ?? {
    id: SHEET_ID,
    bed: BED,
    issuedAt: at,
    issuedBy: '技术员',
    handedTo: 'foreman-phone',
    westClearanceCm: SHEET_WEST_CLEARANCE_CM,
    westReadingIds: [FIRST_WEST_READING_ID, SECOND_WEST_READING_ID],
    westPassId: 'TREE-G2-W1/TREE-G2-W2',
    eastReadingIds: ['RD-G2-E1'],
    eastMissingSlots: [EAST_MISSING_SLOT],
    revision: 1,
  }
  const handed: Sheet = {
    ...sheet,
    issuedAt: at,
    handedTo: 'foreman-phone',
  }
  return {
    state: {
      ...state,
      sheet: handed,
      phoneSnapshot: {
        sheetId: handed.id,
        issuedAt: handed.issuedAt,
        westClearanceCm: handed.westClearanceCm,
        eastMissingSlots: [...handed.eastMissingSlots],
        takenBy: 'foreman-phone',
        syncedAt: null,
      },
    },
    sheet: handed,
  }
}

export function entryGate(
  entry: Pick<EntryRequest, 'clearanceCm' | 'evidence' | 'mode'>,
  config: Config = defaultConfig(),
): Outcome {
  if (entry.mode === 'handheld') {
    return { ok: true, message: `手持作业从入口进入，凭实测 ${entry.clearanceCm} 厘米登记` }
  }
  if (entry.evidence === 'computed') {
    return { ok: false, message: `拒绝：${entry.clearanceCm} 厘米是推算值，不是实测` }
  }
  if (entry.evidence === 'sheet-snapshot') {
    return {
      ok: false,
      message: `拒绝：${entry.clearanceCm} 厘米只是手机里的勘查单快照，不是入口实测凭据`,
    }
  }
  if (entry.evidence === 'field-slip') {
    if (!makesCartPass(entry.clearanceCm, config.cartMinClearanceCm)) {
      return { ok: false, message: `拒绝：入口实测 ${entry.clearanceCm} 厘米低于小车最小净距 ${config.cartMinClearanceCm} 厘米` }
    }
    return { ok: true, message: `放行：入口实测 ${entry.clearanceCm} 厘米达到小车最小净距` }
  }
  return { ok: false, message: `拒绝：${entry.clearanceCm} 厘米没有可用凭据` }
}

/** 断线后工长在旧手机上尝试登记小车入场：只有旧图，不能完成登记。 */
export function attemptPhoneCartEntry(
  state: ClearanceState,
  at: string,
  config: Config = defaultConfig(),
): { state: ClearanceState; ok: boolean; message: string } {
  const snapshot = state.phoneSnapshot
  const sheet = state.sheet
  if (!snapshot && !sheet) {
    return { state, ok: false, message: '手机上没有勘查单，不能登记小车入场' }
  }
  const phoneCm = snapshot?.westClearanceCm ?? sheet!.westClearanceCm
  const phoneSheetId = snapshot?.sheetId ?? sheet!.id
  const prep = state.entries.find((entry) => entry.id === CART_PREP_ENTRY_ID)
  const entry: EntryRequest = prep ?? {
    id: CART_PREP_ENTRY_ID,
    bed: BED,
    side: 'west',
    mode: 'cart',
    device: 'foreman-phone',
    clearanceCm: phoneCm,
    evidence: 'sheet-snapshot',
    status: '已发手机',
    note: '',
    sheetId: phoneSheetId,
    createdAt: at,
  }
  const gate = entryGate(entry, config)
  const blocked: EntryRequest = {
    ...entry,
    status: '入口拒绝',
    note: `手机内只有 ${phoneSheetId} 快照 ${phoneCm} 厘米，不是入口实测；${gate.message}`,
  }
  return {
    state: { ...state, entries: [...state.entries.filter((item) => item.id !== blocked.id), blocked] },
    ok: false,
    message: gate.message,
  }
}

export function entryById(state: ClearanceState, id: string): EntryRequest | undefined {
  return state.entries.find((entry) => entry.id === id)
}

export const HANDHELD_ENTRY_ID = 'ENTRY-G2-W-HANDHELD'

/** 手持工具从西侧入口登记并实做修整：入口实测已成立，派工直接落到这次实测上。 */
export function registerHandheldWorkAtEntry(
  state: ClearanceState,
  input: { by: string; at: string; postClearanceCm?: number },
  config: Config = defaultConfig(),
): { state: ClearanceState; ok: boolean; message: string } {
  const west = state.clearances.west
  if (west.source !== 'field-slip' || west.valueCm === null) {
    return { state, ok: false, message: '西侧入口还没实量，手持登记要先有入口实测凭据' }
  }
  const sheet = state.sheet
  const dispatchKeyValue = PRUNE_DISPATCH_KEY
  const existing = state.dispatches.find((dispatch) => dispatch.key === dispatchKeyValue)
  const dispatch: PruneDispatch = existing ?? {
    key: dispatchKeyValue,
    bed: BED,
    side: 'west',
    via: 'handheld',
    status: '已排期',
    sourceSheetId: sheet?.id ?? SHEET_ID,
    clearanceCm: west.valueCm,
    sheetClearanceCm: sheet?.westClearanceCm ?? SHEET_WEST_CLEARANCE_CM,
    phonePrepClearanceCm: sheet?.westClearanceCm ?? SHEET_WEST_CLEARANCE_CM,
    recordId: null,
    createdAt: input.at,
  }
  let next: ClearanceState = {
    ...state,
    dispatches: existing ? state.dispatches : [...state.dispatches, dispatch],
  }
  let recordId = dispatch.recordId
  if (!recordId) {
    const completed = completePrune(next, {
      dispatchKey: dispatch.key,
      by: input.by,
      at: input.at,
      postClearanceCm: input.postClearanceCm,
    })
    if (!completed.ok) return { state, ok: false, message: completed.message }
    next = completed.state
    recordId = completed.record?.id ?? null
  }
  const handheldEntry: EntryRequest = {
    id: HANDHELD_ENTRY_ID,
    bed: BED,
    side: 'west',
    mode: 'handheld',
    device: 'west-entry',
    clearanceCm: west.valueCm,
    evidence: 'field-slip',
    status: '已进入',
    note: '手持工具从西侧入口登记，凭实测进窄道实做修剪',
    sheetId: sheet?.id ?? null,
    createdAt: input.at,
  }
  let entries = next.entries.filter((entry) => entry.id !== HANDHELD_ENTRY_ID)
  // 手机里的 90 厘米旧准备不会因为入口实量变成实测，仍是未进入的一条待提交记录。
  entries.push(handheldEntry)
  next = { ...next, entries }
  return {
    state: next,
    ok: true,
    message: `手持工具已从西侧入口登记，用实测 ${west.valueCm} 厘米进窄道实做修剪；手持修剪记录 ${recordId} 不重派`,
  }
}

/** 缺项补测：只补本侧缺的那株，净距重新按两株读数推算，并把本侧复测待办关掉。 */
export function submitRetest(
  state: ClearanceState,
  input: { side: Side; slot: string; canopyCm: number; by: string; at: string },
  config: Config = defaultConfig(),
): { state: ClearanceState; ok: boolean; message: string } {
  const slot = state.readings.find((reading) => reading.side === input.side && reading.slot === input.slot)
  if (!slot) {
    return { state, ok: false, message: `${SIDE_LABELS[input.side]}没有 ${input.slot} 这个测点` }
  }
  const readings = state.readings.map((reading) =>
    reading.id === slot.id
      ? {
          ...reading,
          canopyCm: input.canopyCm,
          passId: `PASS-G2-${input.side === 'west' ? 'W' : 'E'}-${input.at.slice(5, 10).replace('-', '')}`,
          measuredAt: input.at,
          measuredBy: input.by,
        }
      : reading,
  )
  const derived = deriveSideClearance(input.side, readings, config)
  if (derived.valueCm === null) {
    return { state, ok: false, message: derived.note }
  }
  const todoId = input.side === 'east' ? EAST_TODO_ID : PRUNE_TODO_ID
  return {
    state: {
      ...state,
      readings,
      clearances: {
        ...state.clearances,
        [input.side]: { ...derived, updatedAt: input.at, updatedBy: input.by },
      },
      todos: state.todos.map((todo) =>
        todo.id === todoId
          ? {
              ...todo,
              status: input.side === 'east' ? '已完成' as TodoStatus : todo.status,
              detail: input.side === 'east'
                ? `${input.slot} 已补测 ${input.canopyCm} 厘米，东侧净距 ${derived.valueCm} 厘米`
                : todo.detail,
            }
          : todo,
      ),
    },
    ok: true,
    message: `${SIDE_LABELS[input.side]}${input.slot} 已补测 ${input.canopyCm} 厘米，本侧净距 ${derived.valueCm} 厘米`,
  }
}

/** 入口实量：把西侧净距按实测凭据更正，并登记这次“凭实测”的入场办理。 */
export function recordFieldMeasurement(
  state: ClearanceState,
  input: { side: Side; valueCm: number; by: string; at: string; entryId?: string; mode?: 'cart' | 'handheld' },
  config: Config = defaultConfig(),
): { state: ClearanceState; ok: boolean; message: string; conflict: boolean } {
  const side = input.side
  const previous = state.clearances[side]
  const previousValue = previous.valueCm ?? (side === 'west' ? state.sheet?.westClearanceCm ?? null : null)
  const corrected: SideClearance = {
    ...previous,
    valueCm: input.valueCm,
    source: 'field-slip',
    updatedAt: input.at,
    updatedBy: input.by,
    note: `${input.by}入口实测 ${input.valueCm} 厘米，凭实测凭据更正`,
    missingSlotIds: previous.missingSlotIds,
  }
  const mode = input.mode ?? 'cart'
  const fallbackEntryId = side === 'west'
    ? mode === 'cart' ? CART_FIELD_ENTRY_ID : HANDHELD_ENTRY_ID
    : `ENTRY-G2-${side}-${mode}`
  const entry: EntryRequest = {
    id: input.entryId ?? fallbackEntryId,
    bed: BED,
    side,
    mode,
    device: 'west-entry',
    clearanceCm: input.valueCm,
    evidence: 'field-slip',
    status: '入口拒绝',
    note: '',
    sheetId: state.sheet?.id ?? null,
    createdAt: input.at,
  }
  const gate = entryGate(entry, config)
  const conflict = previousValue !== null && previousValue !== input.valueCm
  const registered: EntryRequest = {
    ...entry,
    status: gate.ok ? '已进入' : '入口拒绝',
    note: conflict
      ? `与手机端 ${previousValue} 厘米的入场准备冲突，以入口实测 ${input.valueCm} 厘米为准；${gate.message}`
      : gate.message,
  }
  const hasPhonePrep = state.entries.some((item) => item.id === CART_PREP_ENTRY_ID)
  const phonePrepConflicting = hasPhonePrep && conflict && side === 'west'
  const entries = [
    ...state.entries
      .filter((item) => item.id !== registered.id)
      .map((item) =>
        phonePrepConflicting && item.id === CART_PREP_ENTRY_ID
          ? {
              ...item,
              status: '入口拒绝' as EntryStatus,
              note: `入口实测 ${input.valueCm} 厘米，手机按旧单 ${previousValue} 厘米的入场准备没有进入，待入口提交实际结果`,
            }
          : item,
      ),
    registered,
  ]
  const eastTodo = state.todos.find((todo) => todo.id === EAST_TODO_ID)
  return {
    state: {
      ...state,
      clearances: { ...state.clearances, [side]: corrected },
      entries,
      todos: side === 'east'
        ? state.todos.map((todo) =>
            todo.id === EAST_TODO_ID && eastTodo
              ? { ...todo, status: '已完成' as TodoStatus, detail: `东侧入口实测 ${input.valueCm} 厘米，${EAST_MISSING_SLOT} 复测已回填` }
              : todo,
          )
        : state.todos,
    },
    ok: gate.ok,
    message: conflict
      ? `${SIDE_LABELS[side]}已更正为 ${input.valueCm} 厘米；与手机端 ${previousValue} 厘米的入场准备冲突，以实测凭据为准。${gate.message}`
      : `${SIDE_LABELS[side]}已更正为 ${input.valueCm} 厘米。${gate.message}`,
    conflict,
  }
}

/** 手机重新联网/入口核对时，用本机实测凭据识别旧单不可准入。 */
export function verifyPhonePrepAtGate(
  state: ClearanceState,
  config: Config = defaultConfig(),
): Outcome {
  const prep = state.entries.find((entry) => entry.id === CART_PREP_ENTRY_ID)
  if (!prep) {
    return { ok: false, message: '手机端没有已发的小车入场准备' }
  }
  const field = state.entries.find((entry) => entry.evidence === 'field-slip')
  if (!field) {
    return { ok: false, message: `手机端准备 ${prep.clearanceCm} 厘米未经入口实测核对，不能进入` }
  }
  const gate = entryGate(field, config)
  return {
    ok: gate.ok,
    message: `入口核对手持实测 ${field.clearanceCm} 厘米：${gate.message}；手机端 ${prep.clearanceCm} 厘米的旧单不能当作实测，需由入口更正`,
  }
}

export function dispatchKey(side: Side, via: Via): string {
  return `prune:G2:${side}:${via}`
}

/** 凭勘查单安排修剪：西侧窄道小车过不去，只能派手持；有车作业先按净距核查。 */
export function submitPruningRequest(
  state: ClearanceState,
  input: { side: Side; via: Via; by: string; at: string },
  config: Config = defaultConfig(),
): { state: ClearanceState; ok: boolean; message: string; dispatch?: PruneDispatch } {
  const key = dispatchKey(input.side, input.via)
  const existing = state.dispatches.find((dispatch) => dispatch.key === key)
  if (existing) {
    return {
      state,
      ok: false,
      message: existing.recordId
        ? `${SIDE_LABELS[input.side]}${input.via === 'handheld' ? '手持' : '有车'}修剪已完成并回填，不重复派发`
        : `${SIDE_LABELS[input.side]}已有${input.via === 'handheld' ? '手持' : '有车'}修剪派工（${existing.status}），不重复派发`,
    }
  }
  const sheet = state.sheet
  if (!sheet) {
    return { state, ok: false, message: '没有净距勘查单，不能安排修剪' }
  }
  if (input.side === 'west' && input.via === 'cart') {
    return {
      state,
      ok: false,
      message: `G2 西侧最早按勘查单 ${sheet.westClearanceCm} 厘米准备，窄道连 ${config.cartMinClearanceCm} 厘米都不到，不能派有车作业；改派手持修剪`,
    }
  }
  const sideClearance = state.clearances[input.side]
  if (sideClearance.valueCm === null) {
    return {
      state,
      ok: false,
      message: `${SIDE_LABELS[input.side]}缺 ${sideClearance.missingSlotIds.join('、')} 读数，净距未成立；先请人补测本侧`,
    }
  }
  if (input.via === 'cart' && !makesCartPass(sideClearance.valueCm, config.cartMinClearanceCm)) {
    return {
      state,
      ok: false,
      message: `有车作业不能进窄道：${SIDE_LABELS[input.side]}净距 ${sideClearance.valueCm} 厘米低于 ${config.cartMinClearanceCm} 厘米，改派手持修剪`,
    }
  }
  const dispatch: PruneDispatch = {
    key,
    bed: BED,
    side: input.side,
    via: input.via,
    status: '已排期',
    sourceSheetId: sheet.id,
    clearanceCm: sideClearance.valueCm,
    sheetClearanceCm: input.side === 'west' ? sheet.westClearanceCm : Number.NaN,
    phonePrepClearanceCm: sheet.westClearanceCm,
    recordId: null,
    createdAt: input.at,
  }
  return {
    state: { ...state, dispatches: [...state.dispatches, dispatch] },
    ok: true,
    message: `已凭净距勘查单 ${sheet.id} 安排${SIDE_LABELS[input.side]}${input.via === 'handheld' ? '手持' : '有车'}修剪`,
    dispatch,
  }
}

export function completePrune(
  state: ClearanceState,
  input: { dispatchKey: string; by: string; at: string; postClearanceCm?: number },
): { state: ClearanceState; ok: boolean; message: string; record?: PruneRecord } {
  const dispatch = state.dispatches.find((item) => item.key === input.dispatchKey)
  if (!dispatch) {
    return { state, ok: false, message: '没有对应的修剪派工' }
  }
  if (dispatch.status === '已完成' || dispatch.recordId) {
    return { state, ok: false, message: '这次修剪已有完成记录，不重复回填，不重派' }
  }
  const sideClearance = state.clearances[dispatch.side]
  const readings = state.readings.filter((reading) => sideClearance.readingIds.includes(reading.id))
  const first = readings.find((reading) => reading.id === FIRST_WEST_READING_ID) ?? readings[0]
  const second = readings.find((reading) => reading.id === SECOND_WEST_READING_ID) ?? readings[1]
  if (!first || !second) {
    return { state, ok: false, message: '修剪记录找不到当时用的两次冠幅读数' }
  }
  const record: PruneRecord = {
    id: PRUNE_RECORD_ID,
    bed: BED,
    side: dispatch.side,
    dispatchKey: dispatch.key,
    via: dispatch.via,
    readingIds: [first.id, second.id],
    sheetId: dispatch.sourceSheetId,
    clearancesAreEstimated: true,
    preClearanceCm: dispatch.clearanceCm,
    postClearanceCm: input.postClearanceCm ?? dispatch.clearanceCm + 22,
    recordStatus: '已确认',
    submittedAt: input.at,
    note: `${input.by}凭净距勘查单完成${dispatch.via === 'handheld' ? '手持' : '有车'}修剪，结果回填冠幅测量待办`,
  }
  const dispatches = state.dispatches.map((item) =>
    item.key === dispatch.key ? { ...item, status: '已完成' as const, recordId: record.id } : item,
  )
  const todos: Todo[] = state.todos.some((todo) => todo.id === PRUNE_TODO_ID)
    ? state.todos.map((todo) =>
        todo.id === PRUNE_TODO_ID
          ? {
              ...todo,
              status: '已完成' as TodoStatus,
              detail: `修剪结果已回填：修剪前 ${record.preClearanceCm} 厘米 → 修剪后 ${record.postClearanceCm} 厘米，凭 ${record.sheetId}`,
              sourceRecordId: record.id,
              readingIds: [...record.readingIds],
            }
          : todo,
      )
    : [
        ...state.todos,
        {
          id: PRUNE_TODO_ID,
          bed: BED,
          side: dispatch.side,
          kind: '修剪待办' as TodoKind,
          status: '已完成' as TodoStatus,
          zone: WEST_ZONE,
          detail: `修剪结果已回填：修剪前 ${record.preClearanceCm} 厘米 → 修剪后 ${record.postClearanceCm} 厘米，凭 ${record.sheetId}`,
          readingIds: [...record.readingIds],
          sourceSheetId: record.sheetId,
          sourceRecordId: record.id,
        },
      ]
  return {
    state: { ...state, dispatches, records: [...state.records, record], todos },
    ok: true,
    message: `${SIDE_LABELS[dispatch.side]}修剪完成，结果已回到冠幅测量待办`,
    record,
  }
}

/** 恢复联网后提交两个入口的实际结果。 */
export function syncEntries(
  state: ClearanceState,
  at: string,
): { state: ClearanceState; summary: SyncSummary; duplicates: string[] } {
  const duplicates = state.records.filter((record) => record.id === PRUNE_RECORD_ID).length > 1
    ? [PRUNE_RECORD_ID]
    : []
  const pruningRecord = state.records.find((record) => record.id === PRUNE_RECORD_ID)
  const entered = state.entries.some((entry) => entry.mode === 'cart' && entry.status === '已进入')
  const eastTodo = state.todos.find((todo) => todo.id === EAST_TODO_ID)
  const sharedEvents = [
    `提交 ${state.entries.length} 条入口办理结果：${state.entries.map((entry) => `${entry.id}=${entry.status}`).join('、') || '无'}`,
    pruningRecord
      ? `修剪记录 ${pruningRecord.id} 已确认（${pruningRecord.via === 'handheld' ? '手持' : '有车'}），不重派`
      : '暂无修剪结果',
    entered ? '小车被记成已进入' : '小车没有被记成已进入',
    eastTodo ? `东侧复测待办仍在 ${eastTodo.zone}` : '东侧复测待办缺失',
  ]
  const summary: SyncSummary = {
    syncedAt: at,
    entryIds: state.entries.map((entry) => entry.id),
    cartEntered: entered,
    pruningDone: Boolean(pruningRecord),
    pruningRecordId: pruningRecord?.id ?? null,
    eastTodoZone: eastTodo?.zone ?? null,
    sharedEvents,
  }
  return {
    state: {
      ...state,
      entries: state.entries,
      sync: summary,
      phoneSnapshot: state.phoneSnapshot
        ? { ...state.phoneSnapshot, syncedAt: at }
        : null,
    },
    summary,
    duplicates,
  }
}

/** 既有修剪回查：它到底用了哪两次冠幅、哪份净距。 */
export function tracePruneRecord(state: ClearanceState, recordId: string = PRUNE_RECORD_ID) {
  const record = state.records.find((item) => item.id === recordId)
  if (!record) return null
  const readings = state.readings.filter((reading) => record.readingIds.includes(reading.id))
  const canopyValues = readings.map((reading) => Number(reading.canopyCm))
  const computedClearanceCm = readings.length === 2 && readings.every((reading) => reading.canopyCm !== null)
    ? LANE_SPACING_CM - Math.max(...canopyValues)
    : null
  const dispatch = state.dispatches.find((item) => item.key === record.dispatchKey)
  return {
    record,
    readings,
    computedClearanceCm,
    fieldClearanceCm: state.clearances[record.side].valueCm,
    sheetClearanceCm: state.sheet?.westClearanceCm ?? null,
    sheetId: record.sheetId,
    /** 断线前附件：手边那份 90 厘米警告值，只记录当时看到什么。 */
    sheetWarningCm: dispatch?.sheetClearanceCm ?? state.sheet?.westClearanceCm ?? null,
  }
}

export function assignRemainingTodos(state: ClearanceState) {
  return state.todos.filter((todo) => todo.status === '待办').map((todo) => ({
    id: todo.id,
    side: todo.side,
    kind: todo.kind,
    zone: todo.zone,
    detail: todo.detail,
  }))
}

/** 场景核对：断线取证 → 手机登记被拦 → 实测更正冲突 → 手持修剪 → 联网提交。 */
export function scenarioChecks(state: ClearanceState, config: Config = defaultConfig()) {
  const phoneEntry = state.entries.find((entry) => entry.id === CART_PREP_ENTRY_ID)
  const fieldEntry = state.entries.find((entry) => entry.id === CART_FIELD_ENTRY_ID)
  const handheldDispatch = state.dispatches.find((dispatch) => dispatch.key === PRUNE_DISPATCH_KEY)
  const pruningRecord = state.records.find((record) => record.id === PRUNE_RECORD_ID)
  const eastTodo = state.todos.find((todo) => todo.id === EAST_TODO_ID)
  const phoneSnapshotCm = state.phoneSnapshot?.westClearanceCm ?? state.sheet?.westClearanceCm ?? null
  return [
    {
      key: 'phone-rejected',
      label: '旧手机只有旧图，不能完成小车入场登记',
      ok: !phoneEntry || phoneEntry.status !== '已发手机',
      detail: phoneEntry ? `${phoneEntry.id}：${phoneEntry.status}` : '尚未尝试',
    },
    {
      key: 'west-corrected',
      label: '西侧净距已按入口实测更正到 66 厘米',
      ok: state.clearances.west.valueCm === config.fieldClearanceCm && state.clearances.west.source === 'field-slip',
      detail: `当前 ${state.clearances.west.valueCm} 厘米 / ${EVIDENCE_LABELS[state.clearances.west.source]}`,
    },
    {
      key: 'conflict-kept-field',
      label: '手机 90 厘米准备与入口 66 厘米并存的冲突以实测为准',
      ok: Boolean(fieldEntry) && fieldEntry!.clearanceCm === config.fieldClearanceCm && Boolean(phoneEntry),
      detail: fieldEntry
        ? `${fieldEntry.id}：${fieldEntry.clearanceCm} 厘米，${fieldEntry.status}；手机端 ${phoneSnapshotCm} 厘米`
        : '入口尚未登记',
    },
    {
      key: 'cart-not-entered',
      label: '小车没有被记成已进入',
      ok: !state.entries.some((entry) => entry.mode === 'cart' && entry.status === '已进入'),
      detail: state.entries.map((entry) => `${entry.id}=${entry.status}`).join('、') || '无入场办理',
    },
    {
      key: 'handheld-not-redispatched',
      label: '已做出的手持修剪不被重派',
      ok: Boolean(handheldDispatch && handheldDispatch.recordId && pruningRecord),
      detail: handheldDispatch ? `${handheldDispatch.key}：${handheldDispatch.status}` : '尚未派工',
    },
    {
      key: 'prune-traceable',
      label: '既有修剪能回查真正用的两次冠幅',
      ok: Boolean(pruningRecord && pruningRecord.readingIds.length === 2),
      detail: pruningRecord ? pruningRecord.readingIds.join(' + ') : '暂无修剪记录',
    },
    {
      key: 'east-retest-stays',
      label: '东侧仍能按原分区领复测',
      ok: Boolean(eastTodo && eastTodo.status === '待办' && eastTodo.zone === EAST_ZONE),
      detail: eastTodo ? `${eastTodo.zone} / ${eastTodo.status}` : '缺少东侧待办',
    },
  ]
}
