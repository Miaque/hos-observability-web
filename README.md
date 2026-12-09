# HOS PULSE · 视觉分析与告警数据流监控大屏

基于 **React 19 + TypeScript + Vite + `@xyflow/react` (React Flow v12) + `@tanstack/react-query` + Tailwind CSS** 构建的独立大屏可观测前端，对接 `hos-platform` `/api/v1/operations/observability/*` 只读观测接口与 `/api/v1/sso` 单点免登。

## 功能概览

- **React Flow 全链路空间拓扑**：三大服务虚线分组域（`hos-analysis`、`hos-event-hub`、`RabbitMQ`）、8 个主干实时节点、5 个分流/终止节点与动态光流粒子边，支持自由拖拽、缩放、Fit View、重置布局与 MiniMap。
- **双视角切换**：支持「仅视觉分析链路」与「全源事件总览（展示旁路非视觉设备汇入）」一键切换。
- **双向链路聚光灯**：按帧 ID、标准事件 ID 或告警 ID 双向追溯，自动暗化无关节点并在画布点亮完整流转路径。
- **底部实时遥测舱**：实时脉冲吞吐曲线、4 阶段 P50/P95 耗时分布、真实 `coverage` 心跳与 `coverage_gap` 完整性状态。
- **演示 / 实时双模式**：默认支持内置 4 态势演示数据零依赖启动，配置好代理与主平台会话后一键切换实时接口。

## 本地启动

```powershell
# 1. 安装依赖
npm install

# 2. 复制环境变量并按需指向 hos-platform 后端
Copy-Item .env.example .env.local

# 3. 启动开发服务（默认端口 5178，自动将 /api/v1 代理到 hos-platform）
npm run dev
```

## 验证命令

```powershell
npm run typecheck
npm run test
npm run build
```
