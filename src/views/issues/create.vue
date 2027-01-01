<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import DynamicForm from '@/components/dynamic-form/DynamicForm.vue'
import { createIssue } from '@/api/issues'
import { getFormMeta } from '@/api/meta'
import type { FieldMeta, FormMeta } from '@/types/api'

const router = useRouter()
const loading = ref(false)
const submitting = ref(false)
const meta = ref<FormMeta | null>(null)
const selectedTemplate = ref('')
const fields = ref<Record<string, unknown>>({})

function applyDefaults(
  fieldList: FieldMeta[],
  current: Record<string, unknown>,
): Record<string, unknown> {
  const next: Record<string, unknown> = {}
  fieldList.forEach((field) => {
    if (field.defaultValue !== null && field.defaultValue !== '') {
      next[field.fieldKey] = field.defaultValue
    } else if (field.fieldKey in current) {
      next[field.fieldKey] = current[field.fieldKey]
    } else if (field.widgetType === 'MULTI_SELECT') {
      next[field.fieldKey] = []
    } else if (field.widgetType === 'SWITCH') {
      next[field.fieldKey] = false
    } else {
      next[field.fieldKey] = ''
    }
  })
  return next
}

async function loadMeta(templateCode?: string): Promise<void> {
  loading.value = true
  try {
    const result = await getFormMeta(templateCode)
    meta.value = result
    selectedTemplate.value = result.template?.code ?? ''
    fields.value = applyDefaults(result.fields, fields.value)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载表单失败')
  } finally {
    loading.value = false
  }
}

function handleTemplateChange(code: string): void {
  void loadMeta(code || undefined)
}

function missingRequired(): string[] {
  if (!meta.value) return []
  return meta.value.fields
    .filter((field) => field.required && field.permission !== 'R' && field.permission !== 'HIDDEN')
    .filter((field) => {
      const value = fields.value[field.fieldKey]
      if (Array.isArray(value)) return value.length === 0
      return value === null || value === undefined || String(value).trim() === ''
    })
    .map((field) => field.label)
}

async function handleSubmit(): Promise<void> {
  const missing = missingRequired()
  if (missing.length > 0) {
    ElMessage.warning(`请填写必填项：${missing.join('、')}`)
    return
  }
  const title = String(fields.value.title ?? '').trim()
  if (!title) {
    ElMessage.warning('请填写问题标题')
    return
  }
  submitting.value = true
  try {
    const created = await createIssue({
      templateCode: selectedTemplate.value || undefined,
      title,
      fields: { ...fields.value },
    })
    ElMessage.success(`创建成功：${created.issueNo}`)
    await router.push(`/issues/${created.issueId}`)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '创建失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  void loadMeta()
})
</script>

<template>
  <div v-loading="loading" class="page-container">
    <div class="page-header">
      <h2>新建网上问题</h2>
    </div>
    <el-card class="form-card">
      <el-form v-if="meta && meta.templates.length > 0" label-width="110px">
        <el-form-item label="问题模板">
          <el-select
            :model-value="selectedTemplate"
            placeholder="默认模板"
            @update:model-value="handleTemplateChange"
          >
            <el-option
              v-for="item in meta.templates"
              :key="item.code"
              :label="item.name"
              :value="item.code"
            />
          </el-select>
          <span class="hint">切换模板会重新加载字段与默认值</span>
        </el-form-item>
      </el-form>
      <template v-if="meta && meta.fields.length > 0">
        <DynamicForm v-model="fields" :fields="meta.fields" />
        <div class="actions">
          <el-button type="primary" :loading="submitting" @click="handleSubmit">提交</el-button>
          <el-button @click="router.back()">取消</el-button>
        </div>
      </template>
      <el-empty
        v-else-if="!loading"
        description="当前流程未配置录入字段，请先到「网上问题配置」维护字段库"
      />
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.form-card {
  max-width: 800px;
}

.actions {
  display: flex;
  gap: 12px;
  padding-left: 110px;
}

.hint {
  margin-left: 12px;
  color: #6b7280;
  font-size: 12px;
}
</style>
