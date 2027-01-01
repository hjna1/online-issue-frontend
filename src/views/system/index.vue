<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { request } from '@/api/client'

const users = ref<Array<Record<string, unknown>>>([])
const roles = ref<Array<Record<string, unknown>>>([])

onMounted(async () => {
  try {
    const [u, r] = await Promise.all([
      request<Array<Record<string, unknown>>>('/api/system/users'),
      request<Array<Record<string, unknown>>>('/api/system/roles'),
    ])
    users.value = u
    roles.value = r
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '加载失败')
  }
})
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <h2>系统管理</h2>
    </div>
    <el-card class="section">
      <template #header>用户</template>
      <el-table :data="users" stripe>
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="username" label="账号" />
        <el-table-column prop="display_name" label="姓名" />
        <el-table-column prop="roles" label="角色" />
        <el-table-column prop="status" label="状态" width="100" />
      </el-table>
    </el-card>
    <el-card>
      <template #header>角色与数据范围</template>
      <el-table :data="roles" stripe>
        <el-table-column prop="code" label="编码" />
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="data_scope" label="数据范围" />
      </el-table>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.section {
  margin-bottom: 16px;
}
</style>
