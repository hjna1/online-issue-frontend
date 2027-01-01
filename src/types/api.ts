export interface Result<T> {
  code: number
  message: string
  data: T
  traceId?: string
}

export interface PageResult<T> {
  items: T[]
  total: number
  page: number
  size: number
}

export interface AuthUser {
  userId: number
  username: string
  displayName: string
  deptId: number | null
  roles: string[]
  permissions: string[]
  dataScope: string
}

export interface ProviderInfo {
  type: string
  enabled: boolean
}

export interface TokenPair {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export interface IssueItem {
  id: number
  issue_no: string
  title: string
  status: string
  priority: string
  product_code: string | null
  current_node_key: string
  creator_id: number
  created_at: string
  updated_at: string
}

export interface DictOption {
  code: string
  label: string
}

export interface FieldMeta {
  fieldKey: string
  label: string
  widgetType: string
  dictCode: string | null
  defaultValue: string | null
  maxLength: number | null
  required: boolean
  permission: string
  options: DictOption[]
}

export interface TemplateSummary {
  id: number
  code: string
  name: string
  flowCode: string
  flowVersion: number
  issueTypeCode: string | null
}

export interface FormMeta {
  template: TemplateSummary | null
  nodeKey: string
  nodeName: string
  fields: FieldMeta[]
  templates: TemplateSummary[]
}

export interface NodeView {
  key: string
  name: string
  category: string | null
  joinType: string
  allowReject: boolean
  fields: FieldMeta[]
}

export interface TransitionAction {
  edgeId: number
  toNode: string
  toNodeName: string
  buttonLabel: string
  conditionExpr: string | null
}

export interface UserOption {
  id: number
  username: string
  displayName: string
}

export interface IssueDetail extends IssueItem {
  issue_type_code: string | null
  flow_definition_id: number
  closed_at: string | null
  fields: Record<string, string>
  node: NodeView | null
  actions: TransitionAction[]
  tasks: Array<{
    id: number
    node_key: string
    assignee_id: number
    status: string
    join_type: string
  }>
  logs: Array<{
    id: number
    from_node_key: string | null
    to_node_key: string
    action: string
    operator_id: number
    comment: string | null
    created_at: string
  }>
}

export interface FlowNode {
  key: string
  name: string
  type: string
  category: string | null
  allowedRoles: string[]
  joinType: string
  allowReject: boolean
  fieldPermissions: Array<{ fieldKey: string; permission: string; required: boolean }>
}

export interface FlowEdge {
  id: number
  fromNode: string
  toNode: string
  conditionExpr: string | null
  buttonLabel: string
  reject: boolean
  allowedRoles: string[]
}

export interface FlowDefinition {
  id: number
  code: string
  version: number
  startNode: string
  nodes: Record<string, FlowNode>
  edges: FlowEdge[]
}

export type DashboardScope = 'ALL_RELATED' | 'MY_TODO' | 'MY_CREATED' | 'MY_HANDLED'
