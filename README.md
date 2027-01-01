# online-issue-frontend · 网上问题管理系统前端

Node 24 LTS（本机实测 22.23.4）+ Vue 3.5 + TypeScript 6 + Vite 8 + Element Plus 2.14，独立仓库、独立部署到 Cloudflare Pages。

## 本地启动

```bash
cp .env.example .env.local   # 填入后端地址 VITE_API_BASE_URL
npm install
npx husky                    # 启用提交前钩子
npm run dev                  # http://localhost:5173
```

## 质量门禁

```bash
npm run check    # ESLint + Prettier + Stylelint + vue-tsc 类型检查
npm run build    # 类型检查 + 生产构建（产物 dist/）
```

规则见 `eslint.config.mjs`、`.prettierrc.json`、`stylelint.config.mjs`、`commitlint.config.mjs`、`lint-staged.config.mjs`。
实测（2027-01-01）：`npm run check`、`npm run build` 均通过；构建仅提示单 chunk > 500 kB，后续按路由懒加载拆包。

## 目录与关键组件

```
src/
├── api/                 接口封装（auth / issues / config / meta / dashboard / system）
├── components/
│   ├── dynamic-form/DynamicForm.vue    元数据驱动动态表单
│   └── flow-designer/FlowDesigner.vue  流程编排画布（SVG）
├── layouts/             登录后布局
├── router/              路由与权限守卫
├── stores/              Pinia（auth 等）
├── types/api.ts         接口与模型类型（与后端返回一一对应）
└── views/               登录、问题列表/新建/详情、看板、配置（字段库/模板/流程）
```

### DynamicForm（动态表单）

- 入参：`fields: FieldMeta[]`（来自 `GET /api/meta/form` 或详情里的 `node.fields`）、`v-model`（`Record<string, unknown>`）。
- 按 `widgetType` 渲染 8 种控件：`TEXT / TEXTAREA / SELECT / MULTI_SELECT / DATE / DATETIME / NUMBER / SWITCH`；多选值为数组，提交前用逗号拼接为字符串（后端按 `text` 存储）。
- 按 `permission` 落权：`HIDDEN` 不渲染、`R` 只读禁用、`RW` 可编辑；`required` 参与前端必填校验，最终以后端 `NodePermissionValidator` 校验为准。

### FlowDesigner（流程编排画布）

- 入参：`flow: FlowDefinition`、`fields: FieldDefinition[]`、`editable: boolean`；事件：`save(payload: FlowDraft)`，`FlowDraft = { startNode, nodes, edges }`。
- 交互：点击节点/连线选中并在右侧属性面板编辑；节点含 Key、名称、类型（`START`/`TASK`/`END`）、分类（`NORMAL`/`SYNC_USER`）、协作（`OR` 或签 / `AND` 会签预留）、允许退回、处理角色勾选、字段权限表（`NONE`/`R`/`RW` + 必填）；连线含按钮文案、条件表达式（仅支持 `field == 'value'` / `field != 'value'`）、是否退回。
- 只有 `DRAFT` 状态的流程可编辑，保存走 `PUT /api/config/flows/{id}`（节点与连线全量替换，后端要求节点 Key 非空且唯一、开始节点存在、连线两端节点存在且不能自环）；发布前由后端 `FlowValidator` 再校验一次。

### 问题详情页

- 详情返回 `node`（当前节点可读写字段）与 `actions`（按当前节点出边生成的按钮，含 `edgeId/buttonLabel/conditionExpr`）。
- 流转：点击按钮 → 提交当前节点字段 + `edgeId/toNodeKey` → `POST /api/issues/{id}/transition`；转派走 `POST /api/issues/{id}/transfer`，处理人下拉来自 `GET /api/meta/users`。

## 尚未验证

- 后端未在本机启动（无 PostgreSQL），前端页面只做了类型检查与构建，**未做联调冒烟**；后端起来后按登录 → 新建 → 详情流转 → 配置流程编排顺序走一遍。

## 部署

Cloudflare Pages：构建命令 `npm ci && npm run build`，输出目录 `dist`，环境变量 `VITE_API_BASE_URL` 指向后端域名。
