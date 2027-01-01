import { request, setTokens } from './client'
import type { AuthUser, ProviderInfo, TokenPair } from '@/types/api'

export function fetchProviders(): Promise<ProviderInfo[]> {
  return request<ProviderInfo[]>('/api/auth/providers')
}

export async function passwordLogin(username: string, password: string): Promise<AuthUser> {
  const pair = await request<TokenPair>('/api/auth/password/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
  setTokens(pair.accessToken, pair.refreshToken)
  return pair.user
}

export function fetchMe(): Promise<AuthUser> {
  return request<AuthUser>('/api/auth/me')
}

export function logout(): void {
  localStorage.removeItem('online_issue_access_token')
  localStorage.removeItem('online_issue_refresh_token')
}
