<template>
  <section class="page" data-module="canopy">
    <header class="page-head">
      <div>
        <h2>冠幅测量 · {{ BED_NAME }}净距勘查</h2>
        <p class="page-desc">
          东西两向冠幅读数推算苗床净距；手机带走勘查单，入口按实测核对小车能不能进窄道，修剪凭净距单安排。
        </p>
      </div>
      <div class="page-actions">
        <button class="btn" data-testid="reset-clearance" type="button" @click="reset">重置勘查</button>
      </div>
    </header>

    <div class="clearance-banner" :class="offline ? 'is-offline' : 'is-online'" data-testid="connection-banner">
      <strong>{{ offline ? '离线：本机只有已同步到手的勘查单' : '在线：可提交入口结果' }}</strong>
      <span>{{ offline ? '手机没有来得及同步两部设备的更正结果' : '离线期间的结果可以一并提交核对' }}</span>
    </div>

    <div class="stat-row">
      <article class="stat-card">
        <span class="stat-label">西侧净距</span>
        <strong class="stat-value">{{ westClearance?.valueCm ?? '未成立' }} 厘米</strong>
        <span class="stat-hint">{{ westEvidence }}</span>
      </article>
      <article class="stat-card">
        <span class="stat-label">小车最小净距</span>
        <strong class="stat-value">{{ config.cartMinClearanceCm }} 厘米</strong>
        <span class="stat-hint">西侧 {{ westClearance?.valueCm ?? '—' }} 厘米{{ westCartPass ? '可过' : '过不去' }}</span>
      </article>
      <article class="stat-card">
        <span class="stat-label">东侧待复测</span>
        <strong class="stat-value">{{ sides[1].missingCount }} 株</strong>
        <span class="stat-hint">{{ eastClearance?.missingSlotIds.join('、') || '读数齐全' }}</span>
      </article>
      <article class="stat-card">
        <span class="stat-label">尚未关闭的待办</span>
        <strong class="stat-value">{{ openTodos.length }}</strong>
        <span class="stat-hint">复测与修剪都回到冠幅测量</span>
      </article>
    </div>

    <section class="panel-grid">
      <article
        v-for="side in sides"
        :key="side.side"
        class="panel side-panel"
        :data-testid="`side-${side.side}`"
      >
        <header class="panel-head">
          <h3>{{ side.label }}冠幅与净距</h3>
          <span class="pill" :class="side.clearance.valueCm === null ? 'pill-warn' : 'pill-ok'">
            {{ side.clearance.valueCm === null ? '净距未成立' : `${side.clearance.valueCm} 厘米` }}
          </span>
        </header>
        <p class="panel-note">{{ side.clearance.note }}</p>
        <table class="mini-table">
          <thead>
            <tr><th>位置</th><th>冠幅</th><th>状态</th><th>凭据</th></tr>
          </thead>
          <tbody>
            <tr
              v-for="reading in side.readings"
              :key="reading.id"
              :data-testid="`reading-${reading.slot}`"
            >
              <td>{{ reading.slot }}<small>{{ reading.plantLabel }}</small></td>
              <td>{{ reading.canopyCm === null ? '缺' : `${reading.canopyCm} 厘米` }}</td>
              <td>
                <span class="tag" :class="reading.measured ? 'tag-ok' : 'tag-warn'">{{ reading.statusLabel }}</span>
              </td>
              <td>{{ reading.measured ? reading.passId ?? '—' : '待补测' }}</td>
            </tr>
          </tbody>
        </table>
        <footer class="side-foot">
          <span>净距凭据：{{ side.evidenceLabel }}</span>
          <span v-if="side.cartPass !== null">小车{{ side.cartPass ? '可过' : '不可过' }}</span>
          <span v-else>无法核查小车净距</span>
        </footer>

        <form
          v-if="side.missingCount > 0"
          class="inline-form"
          data-testid="retest-form"
          @submit.prevent="submitRetestFor(side.side)"
        >
          <label>
            <span>补测 {{ side.missingSlotIds.join('、') }} 冠幅（厘米）</span>
            <input v-model="retestValue" data-testid="retest-input" type="number" min="0" step="1" />
          </label>
          <button class="btn" data-testid="retest-submit" type="submit">本侧补测回填</button>
        </form>
        <p v-if="side.missingCount > 0" class="form-hint">实测缺项留本侧复测待办，不借用另一侧的读数。</p>

        <form
          v-if="side.side === 'west'"
          class="inline-form"
          data-testid="field-measure-form"
          @submit.prevent="submitFieldMeasurement"
        >
          <label>
            <span>入口实测净距（厘米）</span>
            <input v-model="fieldValue" data-testid="field-measure-input" type="number" min="0" step="1" />
          </label>
          <button class="btn primary" data-testid="field-measure-submit" type="submit">
            入口实量并更正西侧
          </button>
        </form>
        <p class="form-hint">入口人凭手边的实测凭据更正；手机端的旧单不因此变成实测。</p>
      </article>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h3>净距勘查单</h3>
        <span class="pill pill-warn">{{ SHEET_ID }} · 第 {{ sheet?.revision ?? 0 }} 版</span>
      </header>
      <div class="sheet-body" data-testid="clearance-sheet">
        <div><span>苗床</span><strong>{{ BED_NAME }}</strong></div>
        <div><span>西侧净距（单上）</span><strong>{{ sheet?.westClearanceCm }} 厘米</strong></div>
        <div><span>西侧读数</span><strong>{{ sheet?.westReadingIds.join(' + ') }}</strong></div>
        <div><span>东侧缺项</span><strong>{{ sheet?.eastMissingSlots.join('、') || '无' }}</strong></div>
        <div><span>发到</span><strong>{{ sheet ? deviceLabel(sheet.handedTo) : '尚未发出' }}</strong></div>
        <div><span>发出时间</span><strong>{{ sheet?.issuedAt ?? '—' }}</strong></div>
      </div>
      <div class="sheet-body" data-testid="phone-snapshot">
        <div>
          <span>手机内快照</span>
          <strong>{{ snapshot ? `${snapshot.westClearanceCm} 厘米` : '未带走' }}</strong>
        </div>
        <div><span>快照缺项</span><strong>{{ snapshot?.eastMissingSlots.join('、') || '—' }}</strong></div>
        <div><span>同步状态</span><strong>{{ snapshot ? (snapshot.syncedAt ? `已同步 ${snapshot.syncedAt}` : '未同步入口更正') : '—' }}</strong></div>
        <div><span>现场实测凭据</span><strong>{{ westClearance.valueCm }} 厘米</strong></div>
      </div>
      <footer class="panel-actions">
        <button class="btn primary" data-testid="issue-sheet" type="button" @click="issueSheet">
          断线前把勘查单交到工长手机
        </button>
        <span class="form-hint">交出的是 {{ sheet?.westClearanceCm }} 厘米的西侧单；东侧缺读数只标待复测，不填数字。</span>
      </footer>
    </section>

    <section class="panel" data-testid="phone-view">
      <header class="panel-head">
        <h3>手机勘查视图（工长随身）</h3>
        <span class="pill pill-warn">{{ snapshot ? '只有旧图' : '还没有带走勘查单' }}</span>
      </header>
      <div v-if="snapshot" class="phone-card">
        <p class="phone-title">{{ BED_NAME }}西侧 · {{ snapshot.westClearanceCm }} 厘米</p>
        <p class="phone-sub">来自 {{ snapshot.issuedAt }} 的勘查单快照，手机没有同步入口更正</p>
        <ul>
          <li>西侧：凭两株读数 {{ sheet?.westReadingIds.join('、') }} 推算，快照值 {{ snapshot.westClearanceCm }} 厘米（不能当实测）</li>
          <li>东侧：{{ snapshot.eastMissingSlots.join('、') }} 仍缺读数，按原分区领复测</li>
          <li>小车：至少要 {{ config.cartMinClearanceCm }} 厘米才能通过，快照不满足入口登记条件</li>
        </ul>
      </div>
      <p v-else class="form-hint">先在上一节把勘查单交到手机，手机勘查视图才会出现这张西侧单。</p>
      <div class="phone-card entry-card">
        <p class="phone-title">入口实测凭据</p>
        <p class="phone-sub">{{ westClearance?.updatedBy || '入口人' }} · {{ westClearance?.updatedAt || '未实量' }}</p>
        <ul>
          <li>西侧：{{ westClearance?.valueCm ?? '—' }} 厘米（{{ sides[0].evidenceLabel }}）</li>
          <li>东侧：{{ sides[1].missingCount ? `${eastClearance?.missingSlotIds.join('、')} 待复测` : `净距 ${eastClearance?.valueCm} 厘米` }}</li>
          <li>手机快照同步：{{ snapshot?.syncedAt ? `已同步 ${snapshot.syncedAt}` : '尚未同步' }}</li>
        </ul>
      </div>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h3>小车入场办理</h3>
        <span class="pill" :class="cartEntered ? 'pill-warn' : 'pill-ok'">{{ cartEntered ? '已进入' : '未进入' }}</span>
      </header>
      <div class="panel-actions">
        <button class="btn" data-testid="phone-cart-entry" type="button" @click="phoneCartEntry">
          工长在旧手机登记小车入场
        </button>
        <button class="btn" data-testid="gate-verify" type="button" @click="verifyAtGate">
          入口凭手持实测核对手机准备
        </button>
        <button class="btn primary" data-testid="handheld-entry" type="button" @click="handheldEntry">
          手持工具从西侧入口登记并实做
        </button>
      </div>
      <table class="mini-table">
        <thead>
          <tr><th>办理</th><th>工具/设备</th><th>净距</th><th>凭据</th><th>结果</th></tr>
        </thead>
        <tbody>
          <tr v-for="entry in entries" :key="entry.id" :data-testid="`entry-${entry.id}`">
            <td>{{ entry.id }}<small>{{ entry.createdAt }}</small></td>
            <td>{{ entry.mode === 'handheld' ? '手持工具' : '小车' }} · {{ deviceLabel(entry.device) }}</td>
            <td>{{ entry.clearanceCm }} 厘米</td>
            <td>{{ evidenceLabel(entry.evidence) }}</td>
            <td>
              <span class="tag" :class="entry.status === '已进入' ? 'tag-ok' : 'tag-warn'">{{ entry.status }}</span>
              <small>{{ entry.note }}</small>
            </td>
          </tr>
          <tr v-if="!entries.length">
            <td colspan="5" class="empty-state">还没有入场办理</td>
          </tr>
        </tbody>
      </table>
      <p class="form-hint">只有旧图的手机不能完成小车入场登记；手边有实测凭据的入口仍可确认 66 厘米，并让手持工具进窄道实做。</p>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h3>凭净距勘查单安排修剪</h3>
        <span class="pill">{{ pruningRecord ? '已回填' : '待安排' }}</span>
      </header>
      <div class="panel-actions">
        <button class="btn primary" data-testid="dispatch-handheld" type="button" @click="dispatchPrune('handheld')">
          西侧派手持修剪
        </button>
        <button class="btn" data-testid="dispatch-cart" type="button" @click="dispatchPrune('cart')">
          西侧派有车修剪
        </button>
        <button class="btn" data-testid="complete-prune" type="button" @click="completePrune">
          回填手持修剪结果
        </button>
      </div>
      <div v-if="dispatches.length" class="dispatch-list">
        <p v-for="dispatch in dispatches" :key="dispatch.key" :data-testid="`dispatch-${dispatch.key}`">
          <strong>{{ dispatch.key }}</strong>
          · {{ dispatch.via === 'handheld' ? '手持' : '有车' }} · {{ dispatch.status }}
          · 净距 {{ dispatch.clearanceCm }} 厘米（单上 {{ dispatch.sheetClearanceCm }}）
        </p>
      </div>
      <div v-if="trace" class="trace" data-testid="prune-trace">
        <h4>既有修剪回查</h4>
        <p>
          修剪记录 {{ trace.record.id }} 用的是
          <strong>{{ trace.readings.map((item) => `${item.slot}: ${item.canopyCm} 厘米`).join('、') }}</strong>
          ，推算净距 {{ trace.computedClearanceCm }} 厘米；入口实测 {{ trace.fieldClearanceCm }} 厘米。
        </p>
      </div>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h3>冠幅测量待办</h3>
        <span class="pill">{{ openTodos.length }} 项未关闭</span>
      </header>
      <table class="mini-table">
        <thead>
          <tr><th>待办</th><th>侧</th><th>类别</th><th>分区</th><th>状态</th><th>说明</th></tr>
        </thead>
        <tbody>
          <tr v-for="todo in todos" :key="todo.id" :data-testid="`todo-${todo.id}`">
            <td>{{ todo.id }}</td>
            <td>{{ sideName(todo.side) }}</td>
            <td>{{ todo.kind }}</td>
            <td>{{ todo.zone }}</td>
            <td><span class="tag" :class="todo.status === '已完成' ? 'tag-ok' : 'tag-warn'">{{ todo.status }}</span></td>
            <td>{{ todo.detail }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="panel">
      <header class="panel-head">
        <h3>恢复联网后提交两个入口的实际结果</h3>
        <span class="pill" :class="syncSummary ? 'pill-ok' : 'pill-warn'">{{ syncSummary ? '已提交' : '待提交' }}</span>
      </header>
      <div class="panel-actions">
        <button class="btn primary" data-testid="sync-entries" type="button" @click="syncNow">
          提交入口结果
        </button>
      </div>
      <ul v-if="syncSummary" class="sync-list" data-testid="sync-summary">
        <li v-for="event in syncSummary.sharedEvents" :key="event">{{ event }}</li>
      </ul>
    </section>

    <section class="panel" data-testid="scenario-checks">
      <header class="panel-head">
        <h3>勘查核对</h3>
        <span class="pill">按现场顺序</span>
      </header>
      <ul class="check-list">
        <li
          v-for="check in checks"
          :key="check.key"
          :class="check.ok ? 'check-ok' : 'check-pending'"
          :data-testid="`check-${check.key}`"
        >
          <span>{{ check.ok ? '已核对' : '待核对' }}</span>
          <strong>{{ check.label }}</strong>
          <small>{{ check.detail }}</small>
        </li>
      </ul>
    </section>

    <p v-if="lastMessage" class="last-message" data-testid="last-message">{{ lastMessage }}</p>

    <footer class="page-foot">
      <span>净距勘查单、两条入口办理与修剪回填都留在本机，恢复联网后逐条核对。</span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { resetClearanceState } from '@/data/clearance-store'
import { useClearance } from '@/composables/useClearance'
import {
  BED_NAME,
  DEVICE_LABELS,
  EVIDENCE_LABELS,
  FIELD_WEST_CLEARANCE_CM,
  PRUNE_DISPATCH_KEY,
  SHEET_ID,
  SIDE_LABELS,
  attemptPhoneCartEntry,
  completePrune as completePruneState,
  defaultConfig,
  issueSheetToForeman,
  recordFieldMeasurement,
  registerHandheldWorkAtEntry,
  scenarioChecks,
  sideBoard,
  submitPruningRequest,
  submitRetest,
  syncEntries,
  tracePruneRecord,
  verifyPhonePrepAtGate,
  type DeviceId,
  type Evidence,
  type Side,
  type Via,
} from '@/domain/clearance'

const { state, offline, commit, reset: resetState, snapshot } = useClearance()
const config = defaultConfig()
const fieldValue = ref(String(FIELD_WEST_CLEARANCE_CM))
const retestValue = ref('121')
const lastMessage = ref('')
const at = () => new Date().toISOString().slice(0, 16).replace('T', ' ')

const sheet = computed(() => state.value.sheet)
const sides = computed(() => [sideBoard(state.value, 'west'), sideBoard(state.value, 'east')])
const westClearance = computed(() => sides.value[0].clearance)
const eastClearance = computed(() => sides.value[1].clearance)
const westEvidence = computed(() => `${sides.value[0].evidenceLabel} · ${westClearance.value.updatedAt || '未更新'}`)
const westCartPass = computed(() => sides.value[0].cartPass === true)
const entries = computed(() => state.value.entries)
const cartEntered = computed(() => entries.value.some((entry) => entry.mode === 'cart' && entry.status === '已进入'))
const dispatches = computed(() => state.value.dispatches)
const pruningRecord = computed(() => state.value.records.find((record) => record.id === 'TRIM-G2-W-01'))
const trace = computed(() => tracePruneRecord(state.value))
const todos = computed(() => state.value.todos)
const openTodos = computed(() => todos.value.filter((todo) => todo.status === '待办'))
const syncSummary = computed(() => state.value.sync)
const checks = computed(() => scenarioChecks(state.value))

function deviceLabel(device: DeviceId) {
  return DEVICE_LABELS[device]
}
function evidenceLabel(evidence: Evidence) {
  return EVIDENCE_LABELS[evidence]
}
function sideName(side: Side) {
  return SIDE_LABELS[side]
}

function reset() {
  resetState()
  fieldValue.value = String(FIELD_WEST_CLEARANCE_CM)
  lastMessage.value = '勘查数据已重置'
}

function issueSheet() {
  const result = issueSheetToForeman(state.value, at())
  commit(result.state)
  lastMessage.value = `已将 ${result.sheet.westClearanceCm} 厘米的西侧勘查单 ${result.sheet.id} 交到工长手机；东侧仍缺一株读数`
}

function phoneCartEntry() {
  const result = attemptPhoneCartEntry(state.value, at())
  commit(result.state)
  lastMessage.value = result.message
}

function submitFieldMeasurement() {
  const value = Number(fieldValue.value)
  if (!Number.isFinite(value) || value < 0) {
    lastMessage.value = '请填入入口实量的净距厘米数'
    return
  }
  const result = recordFieldMeasurement(state.value, {
    side: 'west',
    valueCm: value,
    by: '入口人',
    at: at(),
  })
  commit(result.state)
  lastMessage.value = result.message
}

function submitRetestFor(side: Side) {
  const value = Number(retestValue.value)
  if (!Number.isFinite(value) || value <= 0) {
    lastMessage.value = '请填入补测的冠幅厘米数'
    return
  }
  const slot = side === 'west' ? 'G2-W1' : 'G2-E2'
  const result = submitRetest(state.value, { side, slot, canopyCm: value, by: '技术员', at: at() })
  if (result.ok) commit(result.state)
  lastMessage.value = result.message
}

function verifyAtGate() {
  const result = verifyPhonePrepAtGate(state.value)
  lastMessage.value = result.message
}

function handheldEntry() {
  const result = registerHandheldWorkAtEntry(state.value, {
    by: '工长',
    at: at(),
    postClearanceCm: 88,
  })
  commit(result.state)
  lastMessage.value = result.message
}

function dispatchPrune(via: Via) {
  const result = submitPruningRequest(state.value, {
    side: 'west',
    via,
    by: '工长',
    at: at(),
  })
  if (result.ok) commit(result.state)
  lastMessage.value = result.message
}

function completePrune() {
  const result = completePruneState(state.value, {
    dispatchKey: PRUNE_DISPATCH_KEY,
    by: '工长',
    at: at(),
    postClearanceCm: 88,
  })
  if (result.ok) commit(result.state)
  lastMessage.value = result.message
}

function syncNow() {
  const result = syncEntries(state.value, at())
  commit(result.state)
  lastMessage.value = result.duplicates.length
    ? `提交完成，但发现重复修剪记录：${result.duplicates.join('、')}`
    : '两个入口的实际结果已提交'
}
</script>
