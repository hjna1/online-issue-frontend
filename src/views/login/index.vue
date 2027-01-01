<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchProviders, passwordLogin } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import type { ProviderInfo } from '@/types/api'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ username: 'admin', password: '' })
const loading = ref(false)
const providers = ref<ProviderInfo[]>([])

onMounted(async () => {
  providers.value = await fetchProviders()
})

async function handleSubmit(): Promise<void> {
  loading.value = true
  try {
    const user = await passwordLogin(form.username, form.password)
    auth.setUser(user)
    const redirect = route.query.redirect as string | undefined
    await router.push(redirect || '/issues')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '登录失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <el-card class="login-card">
      <h2 class="title">网上问题管理系统</h2>
      <el-form :model="form" label-width="80px" @submit.prevent="handleSubmit">
        <el-form-item label="账号">
          <el-input v-model="form.username" placeholder="请输入账号" autocomplete="username" />
        </el-form-item>
        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            autocomplete="current-password"
            show-password
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" class="submit" @click="handleSubmit">
            登录
          </el-button>
        </el-form-item>
      </el-form>
      <div v-if="providers.length > 1" class="hint">其他登录方式暂未启用（按 D-05 预留接口）</div>
    </el-card>
  </div>
</template>

<style scoped lang="scss">
.login-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.login-card {
  width: 400px;
}

.title {
  margin: 0 0 24px;
  text-align: center;
  font-size: 20px;
}

.submit {
  width: 100%;
}

.hint {
  color: #6b7280;
  font-size: 12px;
  text-align: center;
}
</style>
