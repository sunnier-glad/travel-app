# 结伴同行 MVP 设计

## 目标
让用户在发布游记时标记“寻找旅伴”，其他用户可申请同行，作者可同意或拒绝，并在同意后进入私信沟通。

## 范围
- 发布页新增“寻找旅伴”开关和同行信息表单。
- 首页帖子卡片显示“招募中”标签。
- 帖子详情展示同行信息，并对非作者显示“申请同行”按钮。
- 消息中心显示同行申请入口，使用圆角 iOS 风格卡片。
- 作者可同意/拒绝申请；同意后保留申请记录，并可直接私聊。
- 自己的招募帖不显示申请按钮。

## 不做
- 不做匹配算法、支付、实名审核、复杂风控。
- 不把同行申请自动转成好友关系。
- 不删除或改写已有聊天记录。

## 数据模型
`Post` 增加招募字段：`isRecruiting`、`tripStartDate`、`tripPeopleLimit`、`tripBudget`、`tripPreference`。

新增 `TripMateRequest`：记录帖子、作者、申请人、留言、状态、创建时间和更新时间。状态为 `pending`、`accepted`、`rejected`。

## 接口
- `GET /api/trip-mate-requests`：返回收到和发出的同行申请。
- `POST /api/posts/:id/trip-mate-requests`：申请加入同行。
- `POST /api/trip-mate-requests/:id/accept`：作者同意。
- `POST /api/trip-mate-requests/:id/reject`：作者拒绝。

## 前端数据流
启动和刷新会拉取同行申请概览，消息中心按钮显示未处理数量。用户在帖子详情提交申请后，本地刷新同行申请列表；作者同意或拒绝后同样刷新。点击“发消息”复用现有 `openChatForUser`。

## 验证
- 发布招募帖，首页显示“招募中”。
- A 用户申请 B 用户帖子，B 用户消息中心看到同行申请。
- B 用户同意或拒绝后状态变化。
- 自己看自己的帖子不显示申请按钮。
- `npm run lint`、`npm --prefix server run build`、Android 构建通过。
