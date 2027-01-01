<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import DynamicForm from '@/components/dynamic-form/DynamicForm.vue'
import { getIssue, rejectIssue, transferIssue, transitionIssue } from '@/api/issues'
import { listUserOptions } from '@/api/meta'
import { useAuthStore } from '@/stores/auth'
import type { FieldMeta, IssueDetail, UserOption } from '@/types/api'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const issue = ref<IssueDetail | null>(null)
const loading = ref(false)
const submitting = ref(false)
const formValues = ref<Record<string, unknown>>({})
const userOptions = ref<UserOption[]>([])
const transferTarget = ref<number | undefined>(undefined)

const issueId = computed(() => Number(route.params.id))
const isClosed = computed(() => issue.value?.status === 'CLOSED')
const nodeFields = computed(() => issue.value?.node?.fields ?? [])
const editableFields = computed(() => nodeFields.value.filter((field) => field.permission === 'RW'))
const actions = computed(() => issue.value?.actions ?? [])

function blank(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0
  return value === null || value === undefined || String(value).trim() === ''
}

function initFormValues(detail: IssueDetail): void {
  const values: Record<string, unknown> = {}
  detail.node?.fields.forEach((field) => {
    const existing = detail.fields[field.fieldKey]
    if (existing !== undefined && existing !== '') {
      values[field.fieldKey] =
        field.widgetType === 'MULTI_SELECT' && typeof existing === 'string'
          ? existing.split(',').filter((item) => item !== '')
          : existing
    } else {
      values[field.fieldKey] = field.widgetType === 'MULTI_SELECT' ? [] : (field.defaultValue ?? '')
    }
  })
  formValues.value = values
}

async function load(): Promise<void> {
  loading.value = true
  try {
    const detail = await getIssue(issueId.value)
    issue.value = detail
    initFormValues(detail)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载失败')
  } finally {
    loading.value = false
  }
}

async function loadUsers(): Promise<void> {
  try {
    userOptions.value = await listUserOptions()
  } catch {
    userOptions.value = []
  }
}

function collectFields(): Record<string, unknown> {
  const payload: Record<string, unknown> = {}
  editableFields.value.forEach((field) => {
    const value = formValues.value[field.fieldKey]
    if (value !== undefined) {
      payload[field.fieldKey] = value
    }
  })
  return payload
}

function missingRequired(fields: FieldMeta[]): string[] {
  return fields
    .filter((field) => field.required && blank(formValues.value[field.fieldKey]))
    .map((field) => field.label)
}

async function handleAction(edgeId: number, buttonLabel: string): Promise<void> {
  const missing = missingRequired(editableFields.value)
  if (missing.length > 0) {
    ElMessage.warning(`请填写必填项：${missing.join('、')}`)
    return
  }
  submitting.value = true
  try {
    await transitionIssue(issueId.value, { edgeId, buttonLabel, fields: collectFields() })
    ElMessage.success('流转成功')
    await load()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '流转失败')
  } finally {
    submitting.value = false
  }
}

async function handleReject(): Promise<void> {
  let reason = ''
  try {
    const result = await ElMessageBox.prompt('请填写退回原因', '退回', {
      inputType: 'textarea',
      confirmButtonText: '确认退回',
      inputValidator: (value: string) => (value && value.trim() ? true : '退回原因必填'),
    })
    reason = result.value
  } catch {
    return
  }
  try {
    await rejectIssue(issueId.value, reason)
    ElMessage.success('已退回')
    await load()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '退回失败')
  }
}

async function handleTransfer(): Promise<void> {
  if (!transferTarget.value) {
    ElMessage.warning('请选择转派目标')
    return
  }
  try {
    await transferIssue(issueId.value, transferTarget.value)
    ElMessage.success('已转派')
    transferTarget.value = undefined
    await load()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '转派失败')
  }
}

onMounted(() => {
  void load()
  void loadUsers()
})
</script>

<template>
  <div v-loading="loading" class="page-container">
    <div class="page-header">
      <h2>{{ issue?.title || '问题详情' }}</h2>
      <el-button @click="router.back()">返回</el-button>
    </div>
    <el-row :gutter="16">
      <el-col :span="16">
        <el-card class="section">
          <template #header>基本信息</template>
          <el-descriptions v-if="issue" :column="2" border>
            <el-descriptions-item label="编号">{{ issue.issue_no }}</el-descriptions-item>
            <el-descriptions-item label="状态">{{ issue.status }}</el-descriptions-item>
            <el-descriptions-item label="当前节点">
              {{ issue.node?.name || issue.current_node_key }}
            </el-descriptions-item>
            <el-descriptions-item label="优先级">{{ issue.priority }}</el-descriptions-item>
            <el-descriptions-item label="产品">{{ issue.product_code }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ issue.created_at }}</el-descriptions-item>
          </el-descriptions>
        </el-card>
        <el-card v-if="nodeFields.length > 0" class="section">
          <template #header>
            当前节点字段（{{ issue?.node?.name || issue?.current_node_key }}）
          </template>
          <DynamicForm v-model="formValues" :fields="nodeFields" :disabled="isClosed" />
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="section">
          <template #header>处理</template>
          <div v-if="!isClosed" class="actions">
            <el-button
              v-for="action in actions"
              :key="action.edgeId"
              type="primary"
              :loading="submitting"
              @click="handleAction(action.edgeId, action.buttonLabel)"
            >
              {{ action.buttonLabel }}
            </el-button>
            <el-button v-if="auth.hasPermission('issue:reject')" @click="handleReject">
              退回
            </el-button>
          </div>
          <div v-else class="hint">单据已关闭</div>
          <div v-if="!isClosed && auth.hasPermission('issue:transfer')" class="transfer">
            <el-select v-model="transferTarget" placeholder="选择转派对象" filterable>
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.displayName"
                :value="user.id"
              />
            </el-select>
            <el-button @click="handleTransfer">转派</el-button>
          </div>
        </el-card>
        <el-card class="section">
          <template #header>流转记录</template>
          <el-timeline v-if="issue">
            <el-timeline-item v-for="log in issue.logs" :key="log.id" :timestamp="log.created_at">
              {{ log.from_node_key || '创建' }} → {{ log.to_node_key }}（{{ log.action }}）
              <div v-if="log.comment" class="hint">{{ log.comment }}</div>
            </el-timeline-item>
          </el-timeline>
          <div v-else class="hint">暂无记录</div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped lang="scss">
.section {
  margin-bottom: 16px;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.transfer {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.hint {
  color: #6b7280;
  font-size: 12px;
}
</style>
