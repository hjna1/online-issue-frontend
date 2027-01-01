<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { listIssues } from '@/api/issues'
import { useAuthStore } from '@/stores/auth'
import type { IssueItem, PageResult } from '@/types/api'

const router = useRouter()
const auth = useAuthStore()
const loading = ref(false)
const filters = reactive({ status: '', priority: '', keyword: '' })
const page = reactive({ page: 1, size: 20 })
const result = ref<PageResult<IssueItem>>({ items: [], total: 0, page: 1, size: 20 })

async function load(): Promise<void> {
  loading.value = true
  try {
    result.value = await listIssues({
      ...filters,
      page: page.page,
      size: page.size,
    })
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载失败')
  } finally {
    loading.value = false
  }
}

function statusLabel(status: string): string {
  return status === 'CLOSED' ? '已关闭' : '处理中'
}

onMounted(load)
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <h2>网上问题</h2>
      <el-button
        v-if="auth.hasPermission('issue:create')"
        type="primary"
        @click="router.push('/issues/new')"
      >
        新建问题
      </el-button>
    </div>
    <el-card>
      <el-form inline :model="filters" @submit.prevent="load">
        <el-form-item label="状态">
          <el-select v-model="filters.status" clearable placeholder="全部" @change="load">
            <el-option label="处理中" value="RUNNING" />
            <el-option label="已关闭" value="CLOSED" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="filters.priority" clearable placeholder="全部" @change="load">
            <el-option label="P0" value="P0" />
            <el-option label="P1" value="P1" />
            <el-option label="P2" value="P2" />
            <el-option label="P3" value="P3" />
          </el-select>
        </el-form-item>
        <el-form-item label="关键字">
          <el-input
            v-model="filters.keyword"
            placeholder="编号或标题"
            clearable
            @keyup.enter="load"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="load">查询</el-button>
        </el-form-item>
      </el-form>
      <el-table v-loading="loading" :data="result.items" stripe>
        <el-table-column prop="issue_no" label="编号" width="160" />
        <el-table-column prop="title" label="标题" min-width="240" />
        <el-table-column prop="priority" label="优先级" width="90" />
        <el-table-column prop="product_code" label="产品" width="120" />
        <el-table-column prop="current_node_key" label="当前节点" width="120" />
        <el-table-column label="状态" width="90">
          <template #default="{ row }">{{ statusLabel(row.status) }}</template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-button link type="primary" @click="router.push(`/issues/${row.id}`)"
              >查看</el-button
            >
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="page.page"
        v-model:page-size="page.size"
        :total="result.total"
        layout="total, prev, pager, next"
        @current-change="load"
      />
    </el-card>
  </div>
</template>
