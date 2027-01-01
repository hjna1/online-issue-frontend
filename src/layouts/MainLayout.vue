<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const activeMenu = computed(() => {
  const path = route.path
  if (path.startsWith('/issues')) return '/issues'
  return path
})

async function handleLogout(): Promise<void> {
  await ElMessageBox.confirm('确认退出登录？', '提示', { type: 'warning' })
  auth.logout()
  await router.push('/login')
}
</script>

<template>
  <el-container class="layout">
    <el-aside width="220px" class="aside">
      <div class="brand">网上问题管理系统</div>
      <el-menu :default-active="activeMenu" router class="menu">
        <el-menu-item v-if="auth.hasPermission('issue:view')" index="/issues">
          网上问题
        </el-menu-item>
        <el-menu-item v-if="auth.hasPermission('config:view')" index="/config">
          网上问题配置
        </el-menu-item>
        <el-menu-item v-if="auth.hasPermission('dashboard:view')" index="/dashboard">
          分析看板
        </el-menu-item>
        <el-menu-item v-if="auth.hasPermission('system:user:view')" index="/system">
          系统管理
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <span class="title">{{ (route.meta.title as string) || '网上问题管理系统' }}</span>
        <div class="user">
          <span>{{ auth.user?.displayName }}</span>
          <el-button link type="primary" @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped lang="scss">
@use '@/styles/variables.scss' as v;

.layout {
  height: 100%;
}

.aside {
  background: #fff;
  border-right: 1px solid v.$color-border;
}

.brand {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  font-size: 16px;
  font-weight: 600;
  border-bottom: 1px solid v.$color-border;
}

.menu {
  border-right: none;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid v.$color-border;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.user {
  display: flex;
  align-items: center;
  gap: 12px;
}

.main {
  padding: 0;
}
</style>
