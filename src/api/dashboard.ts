import { request } from './client'
import type { DashboardScope } from '@/types/api'

export interface SummaryData {
  total: number
  running: number
  closed: number
  high_open: number
  overdue: number
}

export interface DistributionData {
  byStatus: Array<{ key: string; count: number }>
  byPriority: Array<{ key: string; count: number }>
  byProduct: Array<{ key: string; count: number }>
}

export function fetchSummary(scope: DashboardScope): Promise<SummaryData> {
  return request<SummaryData>(`/api/dashboard/summary?scope=${scope}`)
}

export function fetchDistribution(scope: DashboardScope): Promise<DistributionData> {
  return request<DistributionData>(`/api/dashboard/distribution?scope=${scope}`)
}

export function fetchTrend(
  scope: DashboardScope,
  days = 30,
): Promise<Array<{ day: string; created: number; closed: number }>> {
  return request(`/api/dashboard/trend?scope=${scope}&days=${days}`)
}

export function fetchEfficiency(scope: DashboardScope): Promise<{ avgCloseHours: number }> {
  return request<{ avgCloseHours: number }>(`/api/dashboard/efficiency?scope=${scope}`)
}
