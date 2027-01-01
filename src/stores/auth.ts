import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { fetchMe, logout as clearTokens } from '@/api/auth'
import { getToken } from '@/api/client'
import type { AuthUser } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const initialized = ref(false)
  const isLoggedIn = computed(() => user.value !== null && getToken() !== null)

  function hasPermission(permission: string): boolean {
    if (!user.value) return false
    return user.value.roles.includes('ADMIN') || user.value.permissions.includes(permission)
  }

  async function init(): Promise<void> {
    if (!getToken()) {
      initialized.value = true
      return
    }
    try {
      user.value = await fetchMe()
    } catch {
      clearTokens()
      user.value = null
    } finally {
      initialized.value = true
    }
  }

  function setUser(value: AuthUser): void {
    user.value = value
    initialized.value = true
  }

  function logout(): void {
    clearTokens()
    user.value = null
  }

  return { user, initialized, isLoggedIn, hasPermission, init, setUser, logout }
})
