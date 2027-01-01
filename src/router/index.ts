import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { getToken } from '@/api/client'
import { useAuthStore } from '@/stores/auth'

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: () => import('@/views/login/index.vue') },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      { path: '', redirect: '/issues' },
      {
        path: 'issues',
        name: 'issues',
        component: () => import('@/views/issues/index.vue'),
        meta: { title: '网上问题', permission: 'issue:view' },
      },
      {
        path: 'issues/new',
        name: 'issue-new',
        component: () => import('@/views/issues/create.vue'),
        meta: { title: '新建问题', permission: 'issue:create' },
      },
      {
        path: 'issues/:id',
        name: 'issue-detail',
        component: () => import('@/views/issues/detail.vue'),
        meta: { title: '问题详情', permission: 'issue:view' },
      },
      {
        path: 'config',
        name: 'config',
        component: () => import('@/views/config/index.vue'),
        meta: { title: '网上问题配置', permission: 'config:view' },
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '分析看板', permission: 'dashboard:view' },
      },
      {
        path: 'system',
        name: 'system',
        component: () => import('@/views/system/index.vue'),
        meta: { title: '系统管理', permission: 'system:user:view' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.init()
  }
  if (to.path !== '/login' && !getToken()) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.path === '/login' && auth.isLoggedIn) {
    return { path: '/issues' }
  }
  const permission = to.meta.permission as string | undefined
  if (permission && !auth.hasPermission(permission)) {
    return { path: '/issues' }
  }
  return true
})

export default router
