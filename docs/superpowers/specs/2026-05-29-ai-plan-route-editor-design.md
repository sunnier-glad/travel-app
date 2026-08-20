# AI 行程编辑器与联合地图设计

**日期**：2026-05-29  
**项目**：心途 App  
**主题**：AI 行程可编辑化 + 联合地图路线联动

---

## 1. 目标

把现有 `AI 分析` 从“生成一段可查看的文字方案”升级为“可编辑、可保存、可继续由 AI 调整，并且和地图路线同步”的核心能力。

本次设计的目标有三个：

1. 在 `AI 分析页` 中，用户生成方案后可以直接手动编辑标题、摘要、天数和每天的行程项。
2. 在 `我的 AI 方案` 详情中，用户也可以继续编辑已保存的方案，并把修改持久化到后端。
3. 每份方案都绑定一张“联合地图路线”，当文字方案被用户手动修改或被 AI 调整后，地图点位和路线同步刷新。

---

## 2. 范围

### 包含

- `AI 分析页` 中的可编辑方案编辑器
- `我的 AI 方案` 详情页中的编辑模式
- AI 调整时基于“当前最新方案”继续生成
- 地图与行程的双向联动
- 旅行方案的更新接口
- 旅行方案持久化新增路线字段
- 高德地点解析和路线渲染的兜底机制

### 不包含

- 拖拽排序
- 历史版本 / 回滚
- 多人协作编辑
- 导出 PDF / 海报
- 离线地图
- 真实导航跳转

---

## 3. 用户体验目标

### 3.1 AI 分析页

用户填写目的地、预算、天数、偏好后：

1. AI 生成一份旅行方案。
2. 页面展示：
   - 标题
   - 摘要
   - 每天行程
   - 参考站内游记
   - 路线地图
3. 用户可以直接：
   - 编辑标题
   - 编辑摘要
   - 新增一天
   - 删除一天
   - 修改每天标题
   - 新增、删除、修改行程项
   - 修改某个地点文案
4. 用户继续输入“第二天轻松一点”“把下午改成咖啡店”等要求，AI 需要基于当前手改后的最新方案继续调整。
5. 保存后写入“我的 AI 方案”。

### 3.2 我的 AI 方案

用户在个人中心打开某份已保存方案后：

1. 默认先查看详情。
2. 点击编辑进入方案编辑模式。
3. 编辑能力与 `AI 分析页` 保持一致。
4. 可以继续调用 AI 调整。
5. 保存时覆盖当前方案，而不是重复新增。

### 3.3 地图路线

每份方案下都展示一张地图：

- 优先展示真实高德路线
- 如果真实路线拿不到，仍然展示点位 + 连线示意
- 如果个别地点解析失败，保留文字行程，同时在地图中只显示可解析的点

---

## 4. 方案分层

本功能采用混合版路线架构，拆成三层：

### 4.1 文本行程层

由 AI 或用户编辑产生：

- 方案标题
- 方案摘要
- 每天行程
- 参考帖子

### 4.2 结构化路线层

把文本中的关键地点抽成结构化数据：

- 出发城市
- 每天的停靠点
- 点位顺序
- 点位类型
- 点位描述

### 4.3 地图渲染层

地图先做即时可见的兜底展示，再尝试高德真实路径：

1. 先显示 marker
2. 再显示点位连线
3. 如果高德路线规划成功，则替换为真实路径

这样能避免因为某个点失败导致整张地图空白。

---

## 5. 数据模型设计

现有 `TravelPlan` 主要保存文本方案，需要新增路线相关字段。

### 5.1 TravelPlan 路线扩展

建议在前后端统一新增：

- `routeMode`
  - `driving`
  - `walking`
  - `transit`
  - `mixed`

- `routeStops`
  - 结构化数组

### 5.2 RouteStop 结构

每个路线点建议包含：

- `id: string`
- `dayIndex: number`
- `order: number`
- `name: string`
- `type: "start" | "transport" | "spot" | "food" | "stay" | "other"`
- `description: string`
- `amapPoiId: string`
- `longitude: number | null`
- `latitude: number | null`
- `resolvedAddress: string`
- `resolutionStatus: "pending" | "resolved" | "failed"`

### 5.3 RouteSegment 结构

如果要缓存高德路线结果，建议增加：

- `routeSegments`
  - `id`
  - `fromStopId`
  - `toStopId`
  - `mode`
  - `status: "line" | "planned" | "failed"`
  - `polyline: string[]`
  - `distanceText`
  - `durationText`

第一版不要求一定持久化 `routeSegments`，但要预留结构，前端可以先内存计算。

---

## 6. AI 输出契约

当前 AI 方案接口只返回标题、摘要、days、references。  
本次需要扩展成同时返回文本和路线点位。

### 6.1 生成接口返回

`POST /api/ai/trip-plan`

建议返回：

- `title`
- `summary`
- `days`
- `references`
- `routeMode`
- `routeStops`

### 6.2 调整接口返回

`POST /api/ai/trip-plan/adjust`

输入除了现有表单参数外，还要附带当前完整方案：

- 当前标题
- 当前摘要
- 当前 days
- 当前 references
- 当前 routeStops
- 最近对话 history
- 用户新 instruction

输出仍然返回：

- `title`
- `summary`
- `days`
- `references`
- `routeMode`
- `routeStops`

### 6.3 AI 约束

提示词中需要明确：

1. 返回 JSON，不要 Markdown
2. `days` 与 `routeStops` 必须对应
3. 每个路线点都要尽量使用可搜索的地点名
4. “附近小店”“当地咖啡馆”这类过于模糊的词要尽量收敛成可定位名称

---

## 7. 地点解析与地图策略

### 7.1 解析策略

推荐优先使用后端统一做地点解析，原因：

- 高德 Key 集中管理
- 前端更轻
- 便于日志排查
- AI 调整后统一重算路线

后端逻辑：

1. 接收 `routeStops`
2. 对每个 stop 按 `name + destination + fromCity` 组合做高德搜索
3. 记录：
   - `amapPoiId`
   - `longitude`
   - `latitude`
   - `resolvedAddress`
   - `resolutionStatus`

### 7.2 路线策略

对每个相邻 stop：

1. 如果两端坐标都有值，优先调用高德路线规划
2. 如果路线规划成功，用真实 path
3. 如果路线规划失败，退回为简单连线
4. 如果点位缺失，则该段跳过，只显示已有点

### 7.3 前端展示策略

地图组件收到的结果分三种情况：

- `planned`：真实路径
- `line`：示意连线
- `failed`：只有点位，没有路径

UI 上不强提示失败，但可以在调试日志中保留原因。

---

## 8. 前端架构

### 8.1 共用编辑器

建议抽一个统一编辑器，例如：

- `PlanEditor`
  - 管理标题、摘要、days、routeStops 的编辑状态

- `PlanDayEditor`
  - 单日编辑器

- `PlanStopEditor`
  - 行程项 / 地点项编辑器

- `PlanRouteMap`
  - 地图展示组件

### 8.2 AI 分析页接入

`AiAnalysisScreen` 需要从“只读结果卡片”升级为：

- 可查看
- 可进入编辑状态
- 可继续 AI 调整
- 可保存
- 可显示地图

### 8.3 我的 AI 方案接入

`ProfileScreen` 中的方案详情页需要支持：

- 查看模式
- 编辑模式
- 地图展示
- 继续 AI 调整
- 保存覆盖

---

## 9. 后端架构

### 9.1 TravelPlan 接口

需要补齐：

- `GET /api/travel-plans`
- `POST /api/travel-plans`
- `PATCH /api/travel-plans/:id`
- `DELETE /api/travel-plans/:id`

当前已有 `GET / POST / DELETE`，本次新增 `PATCH`。

### 9.2 存储结构

Prisma `TravelPlan` 建议新增：

- `routeMode String`
- `routeStops Json`
- 可选 `routeSegments Json`

如果当前表结构不适合 `Json`，也可以先用字符串化 JSON 存储，保持和现有 `preferences / itinerary / references` 的模式一致，减少改动范围。

### 9.3 AI 路由

需要更新：

- `server/src/routes/ai.ts`
- `server/src/services/ai.ts`

使其支持 `routeStops` 的输入输出和调整逻辑。

---

## 10. 错误处理与兜底

### 10.1 AI 失败

- 沿用现有本地 fallback 方案
- fallback 也要生成基础 `routeStops`

### 10.2 地点解析失败

- 行程文本照常保留
- stop 标记为 `failed`
- 地图尽量显示其他点

### 10.3 路线规划失败

- 不阻断整份方案
- 该段改为简单连线

### 10.4 编辑冲突

第一版不做多人协作，不处理并发编辑冲突，只按最后一次保存覆盖。

---

## 11. 边界与取舍

### 第一版明确不做

- 拖拽排序
- 历史版本
- 自动时间轴推算
- 酒店 / 景点实时票价
- 真正导航跳转
- 多地图供应商切换

### 第一版允许简化

- 行程项顺序调整可先做“上移 / 下移”，不做拖拽
- `routeSegments` 可先只在前端内存维护
- 地图默认先做 `driving`，再逐步支持 `walking / transit`

---

## 12. 验证方式

### 12.1 前端

- 生成 AI 方案后显示地图
- 手动改某地点后地图刷新
- 新增 / 删除行程项后地图同步
- AI 调整后文本和地图同步变化
- 保存后重新进入方案详情仍然保留
- `AI 分析页` 和 `我的 AI 方案` 两边编辑行为一致

### 12.2 后端

- 旅行方案新增 `PATCH` 更新接口通过校验
- AI 接口能返回 `routeStops`
- 地点解析失败不会导致整份方案失败

### 12.3 工程验证

- `npm run lint`
- `npm --prefix server run build`
- AI/TravelPlan 相关测试
- Android 构建
- 浏览器或真机检查地图展示和编辑流程

---

## 13. 子 agent 拆分建议

只有在用户确认设计和实施计划后才创建子 agent。

建议拆分如下：

### Agent 1：代码探索

只负责：

- 梳理 `AiAnalysisScreen`
- 梳理 `ProfileScreen` 方案详情
- 梳理 `travelPlans` 前后端接口
- 梳理当前高德接入点

不修改业务文件。

### Agent 2：后端方案与 AI

只负责：

- Prisma 方案字段扩展
- `travelPlans` 更新接口
- AI 输入输出结构扩展
- 路线点位存储结构

### Agent 3：前端方案编辑器

只负责：

- 统一 `PlanEditor`
- `AI 分析页` 编辑能力
- `我的 AI 方案` 详情编辑能力

### Agent 4：地图路线

只负责：

- `PlanRouteMap`
- marker / 连线 / 真实路径渲染
- 地点解析和路线兜底展示

### Agent 5：验证

只负责：

- lint
- build
- Android 构建
- 关键交互验证

主 Codex 负责：

- 审查 agent 结果
- 冲突合并
- 回归验证
- 最终交付说明

---

## 14. 推荐结论

推荐按一个完整子项目推进，但实现上采用“混合版路线架构”：

1. 先让 AI 输出结构化地点顺序
2. 再做高德地点解析
3. 地图优先展示点位和连线
4. 高德真实路线成功时替换该段
5. 编辑和 AI 调整都驱动同一份结构化方案数据

这样可以在不把范围做炸的前提下，让 `AI 分析` 真正升级成产品核心功能。
