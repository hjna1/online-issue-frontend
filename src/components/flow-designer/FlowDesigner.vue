<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FieldDefinition } from '@/api/config'
import type { FlowDefinition, FlowEdge, FlowNode } from '@/types/api'

export interface FlowDraft {
  startNode: string
  nodes: FlowNode[]
  edges: FlowEdge[]
}

const props = defineProps<{
  flow: FlowDefinition
  fields: FieldDefinition[]
  editable: boolean
}>()

const emit = defineEmits<{
  save: [payload: FlowDraft]
}>()

const NODE_W = 158
const NODE_H = 64
const COL_GAP = 96
const ROW_GAP = 48
const PAD = 28
const ROLE_OPTIONS = ['ADMIN', 'HANDLER', 'MEMBER', 'CREATOR']

const nodes = ref<FlowNode[]>([])
const edges = ref<FlowEdge[]>([])
const startNodeKey = ref('')
const selectedNodeKey = ref<string | null>(null)
const selectedEdgeId = ref<number | null>(null)
const connectFrom = ref<string | null>(null)
const tempId = ref(-1)

function cloneFlow(flow: FlowDefinition): void {
  nodes.value = Object.values(flow.nodes).map((node) => ({
    ...node,
    allowedRoles: [...node.allowedRoles],
    fieldPermissions: node.fieldPermissions.map((item) => ({ ...item })),
  }))
  edges.value = flow.edges.map((edge) => ({
    ...edge,
    allowedRoles: [...(edge.allowedRoles ?? [])],
  }))
  startNodeKey.value = flow.startNode
  selectedNodeKey.value = null
  selectedEdgeId.value = null
  connectFrom.value = null
}

watch(() => props.flow, cloneFlow, { immediate: true, deep: false })

const selectedNode = computed(
  () => nodes.value.find((node) => node.key === selectedNodeKey.value) ?? null,
)
const selectedEdge = computed(
  () => edges.value.find((edge) => edge.id === selectedEdgeId.value) ?? null,
)

const positions = computed<Record<string, { x: number; y: number }>>(() => {
  const level = new Map<string, number>()
  const visit = (key: string, depth: number): void => {
    if (depth > nodes.value.length + 1) return
    const current = level.get(key)
    if (current !== undefined && current <= depth) return
    level.set(key, depth)
    edges.value
      .filter((edge) => edge.fromNode === key && !edge.reject)
      .forEach((edge) => visit(edge.toNode, depth + 1))
  }
  if (startNodeKey.value) {
    visit(startNodeKey.value, 0)
  }
  const maxLevel = Math.max(0, ...Array.from(level.values()))
  let extra = maxLevel + 1
  nodes.value.forEach((node) => {
    if (!level.has(node.key)) {
      level.set(node.key, extra)
      extra += 1
    }
  })
  const rows = new Map<number, number>()
  const result: Record<string, { x: number; y: number }> = {}
  nodes.value.forEach((node) => {
    const col = level.get(node.key) ?? 0
    const row = rows.get(col) ?? 0
    rows.set(col, row + 1)
    result[node.key] = {
      x: PAD + col * (NODE_W + COL_GAP),
      y: PAD + row * (NODE_H + ROW_GAP),
    }
  })
  return result
})

const canvas = computed(() => {
  const points = Object.values(positions.value)
  const maxX = Math.max(NODE_W + PAD * 2, ...points.map((item) => item.x + NODE_W + PAD))
  const maxY = Math.max(NODE_H + PAD * 2, ...points.map((item) => item.y + NODE_H + PAD))
  return { width: maxX, height: maxY + 80 }
})

interface EdgeShape {
  edge: FlowEdge
  path: string
  labelX: number
  labelY: number
}

const edgeShapes = computed<EdgeShape[]>(() => {
  const list: EdgeShape[] = []
  edges.value.forEach((edge) => {
    const from = positions.value[edge.fromNode]
    const to = positions.value[edge.toNode]
    if (!from || !to) return
    if (to.x <= from.x) {
      const sx = from.x + NODE_W / 2
      const sy = from.y + NODE_H
      const tx = to.x + NODE_W / 2
      const ty = to.y + NODE_H
      const drop = 70 + Math.abs(to.y - from.y) * 0.15
      list.push({
        edge,
        path: `M ${sx} ${sy} C ${sx} ${sy + drop}, ${tx} ${ty + drop}, ${tx} ${ty}`,
        labelX: (sx + tx) / 2,
        labelY: Math.max(sy, ty) + drop * 0.75,
      })
      return
    }
    const x1 = from.x + NODE_W
    const y1 = from.y + NODE_H / 2
    const x2 = to.x
    const y2 = to.y + NODE_H / 2
    const curve = Math.max(50, (x2 - x1) / 2)
    list.push({
      edge,
      path: `M ${x1} ${y1} C ${x1 + curve} ${y1}, ${x2 - curve} ${y2}, ${x2} ${y2}`,
      labelX: (x1 + x2) / 2,
      labelY: (y1 + y2) / 2 - 10,
    })
  })
  return list
})

function nodeTypeText(node: FlowNode): string {
  const type = node.type === 'START' ? '开始' : node.type === 'END' ? '结束' : '任务'
  const join = node.joinType === 'AND' ? '会签' : '或签'
  return node.category === 'SYNC_USER' ? `${type} · 同步用户` : `${type} · ${join}`
}

function handleNodeClick(key: string): void {
  if (!props.editable) return
  if (connectFrom.value && connectFrom.value !== key) {
    const exists = edges.value.some(
      (edge) => edge.fromNode === connectFrom.value && edge.toNode === key && !edge.reject,
    )
    if (!exists) {
      edges.value.push({
        id: tempId.value,
        fromNode: connectFrom.value,
        toNode: key,
        conditionExpr: null,
        buttonLabel: '提交',
        reject: false,
        allowedRoles: [],
      })
      tempId.value -= 1
    }
    connectFrom.value = null
    return
  }
  selectedNodeKey.value = key
  selectedEdgeId.value = null
}

function handleEdgeClick(id: number): void {
  if (!props.editable) return
  selectedEdgeId.value = id
  selectedNodeKey.value = null
  connectFrom.value = null
}

function handleBlankClick(): void {
  selectedNodeKey.value = null
  selectedEdgeId.value = null
  connectFrom.value = null
}

function nextNodeKey(): string {
  let index = nodes.value.length + 1
  let key = `node_${index}`
  while (nodes.value.some((node) => node.key === key)) {
    index += 1
    key = `node_${index}`
  }
  return key
}

function addNode(): void {
  if (!props.editable) return
  const key = nextNodeKey()
  nodes.value.push({
    key,
    name: '新节点',
    type: 'TASK',
    category: 'NORMAL',
    allowedRoles: [],
    joinType: 'OR',
    allowReject: true,
    fieldPermissions: [],
  })
  selectedNodeKey.value = key
  selectedEdgeId.value = null
}

function startConnect(): void {
  if (!selectedNodeKey.value) {
    ElMessage.warning('请先选中一个节点')
    return
  }
  connectFrom.value = selectedNodeKey.value
}

async function deleteNode(): Promise<void> {
  if (!selectedNode.value) return
  if (selectedNode.value.key === startNodeKey.value) {
    ElMessage.warning('开始节点不可删除')
    return
  }
  try {
    await ElMessageBox.confirm(`确认删除节点「${selectedNode.value.name}」及其连线？`, '删除节点', {
      type: 'warning',
    })
  } catch {
    return
  }
  const key = selectedNode.value.key
  nodes.value = nodes.value.filter((node) => node.key !== key)
  edges.value = edges.value.filter((edge) => edge.fromNode !== key && edge.toNode !== key)
  selectedNodeKey.value = null
}

async function deleteEdge(): Promise<void> {
  if (!selectedEdge.value) return
  edges.value = edges.value.filter((edge) => edge.id !== selectedEdge.value?.id)
  selectedEdgeId.value = null
}

function setStartNode(): void {
  if (selectedNode.value) {
    startNodeKey.value = selectedNode.value.key
  }
}

function toggleRole(key: string, role: string): void {
  const node = nodes.value.find((item) => item.key === key)
  if (!node) return
  node.allowedRoles = node.allowedRoles.includes(role)
    ? node.allowedRoles.filter((item) => item !== role)
    : [...node.allowedRoles, role]
}

function permissionOf(node: FlowNode, fieldKey: string): string {
  return node.fieldPermissions.find((item) => item.fieldKey === fieldKey)?.permission ?? 'NONE'
}

function permissionRequired(node: FlowNode, fieldKey: string): boolean {
  return node.fieldPermissions.find((item) => item.fieldKey === fieldKey)?.required ?? false
}

function setPermission(node: FlowNode, fieldKey: string, permission: string): void {
  const rest = node.fieldPermissions.filter((item) => item.fieldKey !== fieldKey)
  if (permission === 'NONE') {
    node.fieldPermissions = rest
    return
  }
  const required = permission === 'RW' ? permissionRequired(node, fieldKey) : false
  node.fieldPermissions = [...rest, { fieldKey, permission, required }]
}

function setRequired(node: FlowNode, fieldKey: string, required: boolean): void {
  node.fieldPermissions = node.fieldPermissions.map((item) =>
    item.fieldKey === fieldKey ? { ...item, required } : item,
  )
}

function handleSave(): void {
  emit('save', {
    startNode: startNodeKey.value,
    nodes: nodes.value.map((node) => ({ ...node, allowedRoles: [...node.allowedRoles] })),
    edges: edges.value.map((edge) => ({ ...edge })),
  })
}

function edgeColor(edge: FlowEdge): string {
  if (selectedEdgeId.value === edge.id) return 'var(--el-color-primary)'
  return edge.reject ? 'var(--el-color-warning)' : 'var(--el-color-info)'
}
</script>

<template>
  <div class="designer">
    <div class="toolbar">
      <el-button v-if="editable" type="primary" size="small" @click="addNode">新增节点</el-button>
      <el-button v-if="editable" size="small" :disabled="!selectedNodeKey" @click="startConnect">
        从所选节点连线
      </el-button>
      <el-button v-if="editable" type="success" size="small" @click="handleSave">
        保存草稿
      </el-button>
      <span v-if="connectFrom" class="connect-tip">连线中：请点击目标节点（Esc 取消）</span>
    </div>
    <div class="body">
      <div class="canvas-wrap">
        <svg
          :width="canvas.width"
          :height="canvas.height"
          class="canvas"
          @click.self="handleBlankClick"
        >
          <defs>
            <marker id="fd-arrow" markerWidth="10" markerHeight="8" refX="9" refY="4" orient="auto">
              <path d="M0,0 L10,4 L0,8 Z" fill="context-stroke" />
            </marker>
          </defs>
          <g v-for="shape in edgeShapes" :key="shape.edge.id">
            <path :d="shape.path" class="edge-hit" @click.stop="handleEdgeClick(shape.edge.id)" />
            <path
              :d="shape.path"
              fill="none"
              :stroke="edgeColor(shape.edge)"
              stroke-width="2"
              :stroke-dasharray="shape.edge.reject ? '6 4' : undefined"
              marker-end="url(#fd-arrow)"
            />
            <g @click.stop="handleEdgeClick(shape.edge.id)">
              <rect
                :x="shape.labelX - 34"
                :y="shape.labelY - 11"
                width="68"
                height="22"
                rx="11"
                class="edge-label-bg"
              />
              <text :x="shape.labelX" :y="shape.labelY + 4" text-anchor="middle" class="edge-label">
                {{ shape.edge.buttonLabel || '流转' }}
              </text>
            </g>
          </g>
          <g
            v-for="node in nodes"
            :key="node.key"
            class="node"
            :class="{
              selected: selectedNodeKey === node.key,
              start: startNodeKey === node.key,
              target: connectFrom && connectFrom !== node.key,
            }"
            @click.stop="handleNodeClick(node.key)"
          >
            <rect
              :x="positions[node.key].x"
              :y="positions[node.key].y"
              :width="NODE_W"
              :height="NODE_H"
              rx="10"
            />
            <text
              :x="positions[node.key].x + NODE_W / 2"
              :y="positions[node.key].y + 26"
              text-anchor="middle"
              class="node-name"
            >
              {{ node.name.length > 8 ? `${node.name.slice(0, 8)}…` : node.name }}
            </text>
            <text
              :x="positions[node.key].x + NODE_W / 2"
              :y="positions[node.key].y + 46"
              text-anchor="middle"
              class="node-meta"
            >
              {{ nodeTypeText(node) }}
            </text>
            <title>{{ node.name }}（{{ node.key }}）</title>
          </g>
        </svg>
      </div>
      <div class="panel">
        <template v-if="selectedNode">
          <h4>节点属性</h4>
          <el-form label-width="76px" size="small">
            <el-form-item label="Key">
              <el-input v-model="selectedNode.key" :disabled="!editable" />
            </el-form-item>
            <el-form-item label="名称">
              <el-input v-model="selectedNode.name" :disabled="!editable" />
            </el-form-item>
            <el-form-item label="类型">
              <el-select v-model="selectedNode.type" :disabled="!editable">
                <el-option label="开始" value="START" />
                <el-option label="任务" value="TASK" />
                <el-option label="结束" value="END" />
              </el-select>
            </el-form-item>
            <el-form-item label="分类">
              <el-select v-model="selectedNode.category" :disabled="!editable" clearable>
                <el-option label="普通" value="NORMAL" />
                <el-option label="同步用户" value="SYNC_USER" />
              </el-select>
            </el-form-item>
            <el-form-item label="协作">
              <el-radio-group v-model="selectedNode.joinType" :disabled="!editable">
                <el-radio value="OR">或签</el-radio>
                <el-radio value="AND">会签</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="允许退回">
              <el-switch v-model="selectedNode.allowReject" :disabled="!editable" />
            </el-form-item>
            <el-form-item label="处理角色">
              <el-checkbox-group :model-value="selectedNode.allowedRoles">
                <el-checkbox
                  v-for="role in ROLE_OPTIONS"
                  :key="role"
                  :value="role"
                  :disabled="!editable"
                  @change="toggleRole(selectedNode.key, role)"
                >
                  {{ role }}
                </el-checkbox>
              </el-checkbox-group>
            </el-form-item>
          </el-form>
          <h4>字段权限</h4>
          <el-table :data="fields" size="small" max-height="240" border>
            <el-table-column prop="label" label="字段" min-width="90" />
            <el-table-column label="权限" width="104">
              <template #default="{ row }">
                <el-select
                  :model-value="permissionOf(selectedNode, row.field_key)"
                  size="small"
                  :disabled="!editable"
                  @update:model-value="
                    (value: string) => setPermission(selectedNode!, row.field_key, value)
                  "
                >
                  <el-option label="不显示" value="NONE" />
                  <el-option label="只读" value="R" />
                  <el-option label="可写" value="RW" />
                </el-select>
              </template>
            </el-table-column>
            <el-table-column label="必填" width="56" align="center">
              <template #default="{ row }">
                <el-checkbox
                  :model-value="permissionRequired(selectedNode, row.field_key)"
                  :disabled="!editable || permissionOf(selectedNode, row.field_key) !== 'RW'"
                  @update:model-value="
                    (value: boolean) => setRequired(selectedNode!, row.field_key, value)
                  "
                />
              </template>
            </el-table-column>
          </el-table>
          <div class="panel-actions">
            <el-button
              v-if="editable && selectedNode.key !== startNodeKey"
              size="small"
              @click="setStartNode"
            >
              设为开始节点
            </el-button>
            <el-button
              v-if="editable && selectedNode.key !== startNodeKey"
              size="small"
              type="danger"
              plain
              @click="deleteNode"
            >
              删除节点
            </el-button>
          </div>
        </template>
        <template v-else-if="selectedEdge">
          <h4>连线属性</h4>
          <el-form label-width="76px" size="small">
            <el-form-item label="按钮文字">
              <el-input v-model="selectedEdge.buttonLabel" :disabled="!editable" />
            </el-form-item>
            <el-form-item label="条件表达式">
              <el-input
                v-model="selectedEdge.conditionExpr"
                :disabled="!editable"
                placeholder="如 sync_result == 'ACCEPTED'"
              />
            </el-form-item>
            <el-form-item label="退回连线">
              <el-switch v-model="selectedEdge.reject" :disabled="!editable" />
            </el-form-item>
          </el-form>
          <div class="panel-actions">
            <el-button v-if="editable" size="small" type="danger" plain @click="deleteEdge">
              删除连线
            </el-button>
          </div>
        </template>
        <el-empty v-else description="点击节点或连线查看属性" :image-size="60" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.designer {
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  overflow: hidden;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid #e5e7eb;
  background: #f9fafb;
}

.connect-tip {
  color: #d97706;
  font-size: 12px;
}

.body {
  display: flex;
  min-height: 360px;
}

.canvas-wrap {
  flex: 1;
  overflow: auto;
  background-color: #fafafa;
  background-image: radial-gradient(#e5e7eb 1px, transparent 1px);
  background-size: 16px 16px;
}

.canvas {
  display: block;
}

.edge-hit {
  fill: none;
  stroke: transparent;
  stroke-width: 14;
  cursor: pointer;
}

.edge-label-bg {
  fill: #fff;
  stroke: #e5e7eb;
}

.edge-label {
  fill: #4b5563;
  font-size: 11px;
  cursor: pointer;
}

.node {
  cursor: pointer;
}

.node rect {
  fill: #fff;
  stroke: #9ca3af;
  stroke-width: 1.5;
}

.node.start rect {
  stroke: #16a34a;
}

.node.selected rect {
  stroke: var(--el-color-primary);
  stroke-width: 2.5;
}

.node.target rect {
  stroke: #d97706;
  stroke-dasharray: 5 3;
}

.node-name {
  fill: #111827;
  font-size: 13px;
  font-weight: 600;
}

.node-meta {
  fill: #6b7280;
  font-size: 11px;
}

.panel {
  width: 340px;
  padding: 12px;
  border-left: 1px solid #e5e7eb;
  overflow: auto;
  max-height: 560px;
}

.panel h4 {
  margin: 0 0 10px;
  font-size: 14px;
}

.panel h4:not(:first-child) {
  margin-top: 14px;
}

.panel-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
</style>
