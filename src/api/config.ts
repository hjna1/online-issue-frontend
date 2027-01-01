import { request } from './client'
import type { FlowDefinition, FlowEdge, FlowNode } from '@/types/api'

export interface FlowSummary {
  id: number
  code: string
  name: string
  version: number
  status: string
  start_node: string
}

export interface FieldDefinition {
  id: number
  field_key: string
  label: string
  widget_type: string
  dict_code: string | null
}

export interface FlowDraftPayload {
  startNode: string
  nodes: FlowNode[]
  edges: FlowEdge[]
}

export function listFlows(): Promise<FlowSummary[]> {
  return request<FlowSummary[]>('/api/config/flows')
}

export function getFlow(id: number): Promise<FlowDefinition> {
  return request<FlowDefinition>(`/api/config/flows/${id}`)
}

export function createDraft(flowId: number): Promise<{ flowId: number }> {
  return request(`/api/config/flows/${flowId}/draft`, { method: 'POST' })
}

export function saveFlow(flowId: number, payload: FlowDraftPayload): Promise<{ flowId: number }> {
  return request(`/api/config/flows/${flowId}`, { method: 'PUT', body: JSON.stringify(payload) })
}

export function publishFlow(flowId: number): Promise<Record<string, unknown>> {
  return request(`/api/config/flows/${flowId}/publish`, { method: 'POST' })
}

export function listFields(): Promise<FieldDefinition[]> {
  return request<FieldDefinition[]>('/api/config/fields')
}

export function saveField(payload: {
  fieldKey: string
  label: string
  widgetType: string
  dictCode?: string
}): Promise<{ fieldKey: string }> {
  return request('/api/config/fields', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function listTemplates(): Promise<Array<Record<string, unknown>>> {
  return request('/api/config/templates')
}
