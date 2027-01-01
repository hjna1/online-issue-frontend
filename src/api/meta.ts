import { request } from './client'
import type { FormMeta, UserOption } from '@/types/api'

export function getFormMeta(templateCode?: string): Promise<FormMeta> {
  const query = templateCode ? `?templateCode=${encodeURIComponent(templateCode)}` : ''
  return request<FormMeta>(`/api/meta/form${query}`)
}

export function listUserOptions(): Promise<UserOption[]> {
  return request<UserOption[]>('/api/meta/users')
}
