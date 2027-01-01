<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import FlowDesigner from '@/components/flow-designer/FlowDesigner.vue'
import type { FlowDraft } from '@/components/flow-designer/FlowDesigner.vue'
import {
  createDraft,
  getFlow,
  listFields,
  listFlows,
  listTemplates,
  publishFlow,
  saveFlow,
  saveField,
} from '@/api/config'
import type { FieldDefinition, FlowSummary } from '@/api/config'
import type { FlowDefinition } from '@/types/api'

const activeTab = ref('flows')
const flows = ref<FlowSummary[]>([])
const fields = ref<FieldDefinition[]>([])
const templates = ref<Array<Record<string, unknown>>>([])
const currentFlow = ref<FlowDefinition | null>(null)
const currentSummary = ref<FlowSummary | null>(null)
const saving = ref(false)
const newField = reactive({ fieldKey: '', label: '', widgetType: 'TEXT', dictCode: '' })

const designerEditable = computed(() => currentSummary.value?.status === 'DRAFT')

async function loadAll(selectId?: number): Promise<void> {
  const [flowList, fieldList, templateList] = await Promise.all([
    listFlows(),
    listFields(),
    listTemplates(),
  ])
  flows.value = flowList
  fields.value = fieldList
  templates.value = templateList
  const target = selectId ? flowList.find((item) => item.id === selectId) : flowList[0]
  if (target) {
    await selectFlow(target.id)
  } else {
    currentFlow.value = null
    currentSummary.value = null
  }
}

async function selectFlow(id: number): Promise<void> {
  currentFlow.value = await getFlow(id)
  currentSummary.value = flows.value.find((item) => item.id === id) ?? null
}

async function handleDraft(id: number): Promise<void> {
  try {
    const created = await createDraft(id)
    ElMessage.success(`已创建草稿，ID：${created.flowId}`)
    await loadAll(created.flowId)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '创建草稿失败')
  }
}

async function handleSave(payload: FlowDraft): Promise<void> {
  if (!currentFlow.value) return
  saving.value = true
  try {
    await saveFlow(currentFlow.value.id, payload)
    ElMessage.success('草稿已保存')
    const flowId = currentFlow.value.id
    await loadAll(flowId)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

async function handlePublish(id: number): Promise<void> {
  try {
    await publishFlow(id)
    ElMessage.success('流程发布成功')
    await loadAll(id)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '发布失败')
  }
}

async function handleAddField(): Promise<void> {
  try {
    await saveField({
      fieldKey: newField.fieldKey,
      label: newField.label,
      widgetType: newField.widgetType,
      dictCode: newField.dictCode || undefined,
    })
    ElMessage.success('字段已保存')
    newField.fieldKey = ''
    newField.label = ''
    fields.value = await listFields()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
  }
}

onMounted(() => {
  void loadAll()
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <h2>网上问题配置</h2>
    </div>
    <el-card>
      <el-tabs v-model="activeTab">
        <el-tab-pane label="流程编排" name="flows">
          <el-table :data="flows" stripe highlight-current-row>
            <el-table-column prop="id" label="ID" width="70" />
            <el-table-column prop="code" label="流程编码" />
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="version" label="版本" width="70" />
            <el-table-column prop="status" label="状态" width="110" />
            <el-table-column label="操作" width="240">
              <template #default="{ row }">
                <el-button link type="primary" @click="selectFlow(row.id)">查看</el-button>
                <el-button link type="primary" @click="handleDraft(row.id)">复制草稿</el-button>
                <el-button
                  v-if="row.status === 'DRAFT'"
                  link
                  type="success"
                  @click="handlePublish(row.id)"
                >
                  发布
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <template v-if="currentFlow">
            <h3 class="sub-title">
              {{ currentFlow.code }} v{{ currentFlow.version }}
              <el-tag
                v-if="currentSummary"
                size="small"
                :type="designerEditable ? 'warning' : 'success'"
              >
                {{ designerEditable ? '草稿（可编辑）' : '已发布（只读，复制草稿后可编辑）' }}
              </el-tag>
            </h3>
            <FlowDesigner
              :flow="currentFlow"
              :fields="fields"
              :editable="designerEditable"
              @save="handleSave"
            />
          </template>
        </el-tab-pane>
        <el-tab-pane label="字段库" name="fields">
          <el-form inline :model="newField">
            <el-form-item label="字段 Key">
              <el-input v-model="newField.fieldKey" placeholder="如 sync_method" />
            </el-form-item>
            <el-form-item label="名称">
              <el-input v-model="newField.label" placeholder="如 同步方式" />
            </el-form-item>
            <el-form-item label="控件">
              <el-select v-model="newField.widgetType">
                <el-option label="单行文本" value="TEXT" />
                <el-option label="多行文本" value="TEXTAREA" />
                <el-option label="下拉选择" value="SELECT" />
                <el-option label="多选" value="MULTI_SELECT" />
                <el-option label="日期" value="DATE" />
                <el-option label="日期时间" value="DATETIME" />
                <el-option label="数字" value="NUMBER" />
                <el-option label="开关" value="SWITCH" />
              </el-select>
            </el-form-item>
            <el-form-item label="字典编码">
              <el-input v-model="newField.dictCode" placeholder="可选，如 PRIORITY" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="handleAddField">保存字段</el-button>
            </el-form-item>
          </el-form>
          <el-table :data="fields" stripe>
            <el-table-column prop="field_key" label="字段 Key" />
            <el-table-column prop="label" label="名称" />
            <el-table-column prop="widget_type" label="控件" />
            <el-table-column prop="dict_code" label="字典" />
          </el-table>
          <h3 class="sub-title">字段控件说明</h3>
          <div class="hint">
            新增字段后，到「流程编排」选中对应节点的「字段权限」表格，为该字段设置 不显示 / 只读 /
            可写 与是否必填；同步用户节点必须保留 sync_* 五个可写必填字段才能发布。
          </div>
        </el-tab-pane>
        <el-tab-pane label="模板" name="templates">
          <el-table :data="templates" stripe>
            <el-table-column prop="code" label="模板编码" />
            <el-table-column prop="name" label="名称" />
            <el-table-column prop="flow_code" label="流程" />
            <el-table-column prop="flow_version" label="流程版本" />
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.sub-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 20px 0 10px;
  font-size: 15px;
}

.hint {
  margin-top: 8px;
  color: #6b7280;
  font-size: 12px;
}
</style>
