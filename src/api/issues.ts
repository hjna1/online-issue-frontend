import { request } from './client'
import type { IssueDetail, IssueItem, PageResult } from '@/types/api'

export interface IssueListParams {
  status?: string
  priority?: string
  keyword?: string
  page?: number
  size?: number
}

export function listIssues(params: IssueListParams): Promise<PageResult<IssueItem>> {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      query.set(key, String(value))
    }
  })
  return request<PageResult<IssueItem>>(`/api/issues?${query.toString()}`)
}

export function getIssue(id: number): Promise<IssueDetail> {
  return request<IssueDetail>(`/api/issues/${id}`)
}

export function createIssue(payload: {
  templateCode?: string
  title: string
  fields: Record<string, unknown>
}): Promise<{ issueId: number; issueNo: string }> {
  return request('/api/issues', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function transitionIssue(
  id: number,
  payload: { edgeId?: number; buttonLabel?: string; fields: Record<string, unknown> },
): Promise<Record<string, unknown>> {
  return request(`/api/issues/${id}/transition`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function rejectIssue(id: number, comment: string): Promise<Record<string, unknown>> {
  return request(`/api/issues/${id}/reject`, {
    method: 'POST',
    body: JSON.stringify({ comment }),
  })
}

export function transferIssue(id: number, targetUserId: number): Promise<Record<string, unknown>> {
  return request(`/api/issues/${id}/transfer`, {
    method: 'POST',
    body: JSON.stringify({ targetUserId, comment: '' }),
  })
}
