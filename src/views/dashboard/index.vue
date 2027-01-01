<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchDistribution, fetchEfficiency, fetchSummary, fetchTrend } from '@/api/dashboard'
import type { DistributionData, SummaryData } from '@/api/dashboard'
import type { DashboardScope } from '@/types/api'

const scope = ref<DashboardScope>('ALL_RELATED')
const loading = ref(false)
const summary = ref<SummaryData>({ total: 0, running: 0, closed: 0, high_open: 0, overdue: 0 })
const distribution = ref<DistributionData>({ byStatus: [], byPriority: [], byProduct: [] })
const trend = ref<Array<{ day: string; created: number; closed: number }>>([])
const avgCloseHours = ref(0)

async function load(): Promise<void> {
  loading.value = true
  try {
    const [s, d, t, e] = await Promise.all([
      fetchSummary(scope.value),
      fetchDistribution(scope.value),
      fetchTrend(scope.value),
      fetchEfficiency(scope.value),
    ])
    summary.value = s
    distribution.value = d
    trend.value = t
    avgCloseHours.value = e.avgCloseHours
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载看板失败')
  } finally {
    loading.value = false
  }
}

function percent(count: number): number {
  if (summary.value.total === 0) return 0
  return Math.round((count / summary.value.total) * 100)
}

watch(scope, load)
onMounted(load)
</script>

<template>
  <div v-loading="loading" class="page-container">
    <div class="page-header">
      <h2>网上问题分析看板</h2>
      <el-radio-group v-model="scope">
        <el-radio-button value="ALL_RELATED">全部相关</el-radio-button>
        <el-radio-button value="MY_TODO">仅待我处理</el-radio-button>
        <el-radio-button value="MY_CREATED">我创建的</el-radio-button>
        <el-radio-button value="MY_HANDLED">我参与处理的</el-radio-button>
      </el-radio-group>
    </div>
    <el-row :gutter="16">
      <el-col :span="6"
        ><el-card
          ><div class="metric-label">单据总数</div>
          <div class="metric">{{ summary.total }}</div></el-card
        ></el-col
      >
      <el-col :span="6"
        ><el-card
          ><div class="metric-label">处理中</div>
          <div class="metric">{{ summary.running }}</div></el-card
        ></el-col
      >
      <el-col :span="6"
        ><el-card
          ><div class="metric-label">高优未解决</div>
          <div class="metric warn">{{ summary.high_open }}</div></el-card
        ></el-col
      >
      <el-col :span="6"
        ><el-card
          ><div class="metric-label">超时单</div>
          <div class="metric danger">{{ summary.overdue }}</div></el-card
        ></el-col
      >
    </el-row>
    <el-row :gutter="16" class="mt">
      <el-col :span="8">
        <el-card>
          <template #header>状态分布</template>
          <div v-for="item in distribution.byStatus" :key="item.key" class="bar-row">
            <span>{{ item.key }}</span>
            <el-progress :percentage="percent(item.count)" :stroke-width="14" />
            <span>{{ item.count }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>优先级分布</template>
          <div v-for="item in distribution.byPriority" :key="item.key" class="bar-row">
            <span>{{ item.key }}</span>
            <el-progress :percentage="percent(item.count)" :stroke-width="14" />
            <span>{{ item.count }}</span>
          </div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card>
          <template #header>时效</template>
          <p>
            平均关闭时长：<strong>{{ avgCloseHours.toFixed(1) }}</strong> 小时
          </p>
          <p class="hint">统计口径：{{ scope }}（与数据权限叠加）</p>
        </el-card>
      </el-col>
    </el-row>
    <el-card class="mt">
      <template #header>近 30 天新建 / 关闭趋势</template>
      <el-table :data="trend" max-height="320">
        <el-table-column prop="day" label="日期" />
        <el-table-column prop="created" label="新建" />
        <el-table-column prop="closed" label="关闭" />
      </el-table>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.metric-label {
  color: #6b7280;
  font-size: 13px;
}

.metric {
  margin-top: 8px;
  font-size: 28px;
  font-weight: 600;
}

.warn {
  color: #d97706;
}

.danger {
  color: #dc2626;
}

.mt {
  margin-top: 16px;
}

.bar-row {
  display: grid;
  grid-template-columns: 90px 1fr 40px;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

.hint {
  color: #6b7280;
  font-size: 12px;
}
</style>
