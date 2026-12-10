/** React Flow 默认空间拓扑坐标、服务分组域及 14 条边定义。 */

import type { Edge, Node } from '@xyflow/react'

import type {
  ObservabilityFlowResponse,
  ObservabilityNodeId,
  ObservabilitySourceScope,
  ObservabilityTraceResponse,
} from '@/types/observability'
import { formatCount } from '@/utils/format'

export interface GroupNodeData extends Record<string, unknown> {
  title: string
  badge: string
  accent: string
  width: number
  height: number
}

export type HandleSide = 'top' | 'right' | 'bottom' | 'left'

export interface NodeHandleSpec {
  id: HandleSide
  type: 'source' | 'target'
}

interface StageSpec {
  nodeId: ObservabilityNodeId
  width: number
  height: number
  stageTag: string
  title: string
  accent: string
  mainText: string
  unitText: string
  sub1: string
  sub2: string
  warnValue?: boolean
}

export interface StageNodeData extends StageSpec, Record<string, unknown> {
  handles: NodeHandleSpec[]
  isAlert: boolean
  isDimmed: boolean
  isSpotlight: boolean
}

interface SinkSpec {
  nodeId: ObservabilityNodeId
  width: number
  height: number
  stageTag: string
  title: string
  accent: string
  mainText: string
  unitText: string
  sub1: string
  handlePos: 'top' | 'bottom'
}

export interface SinkNodeData extends SinkSpec, Record<string, unknown> {
  isAlert: boolean
  isDimmed: boolean
  isSpotlight: boolean
}

export interface NodeStaticMeta {
  stageTag: string
  title: string
  sub: string
  table: string
  accent: string
}

/** 节点元信息（用于画布与右侧透视舱 Hero 卡片统一口径）。 */
export const NODE_STATIC_META: Record<ObservabilityNodeId, NodeStaticMeta> = {
  n_cam: {
    stageTag: 'SOURCE',
    title: '视频源接入矩阵',
    sub: '预期运行摄像头',
    table: 'input_interruption',
    accent: 'var(--obs-chart-1)',
  },
  n_frame: {
    stageTag: '01 · 选帧',
    title: '抽帧与任务接纳',
    sub: 'FrameSelector · FrameChannel',
    table: 'frame_minute / frame_admission',
    accent: 'var(--obs-chart-1)',
  },
  n_screen: {
    stageTag: '02A · 初筛',
    title: '多模态模型初筛',
    sub: 'qwen_screening',
    table: 'model_request (qwen_screening)',
    accent: 'var(--obs-chart-2)',
  },
  n_review: {
    stageTag: '02B · 复核',
    title: '复核与框定位',
    sub: 'verification / grounding',
    table: 'model_request / model_finished',
    accent: 'var(--obs-chart-2)',
  },
  n_detect: {
    stageTag: '03A · 源推',
    title: 'Detection 与源推送',
    sub: 'EventPublisher → MQ',
    table: 'detection / source_publish',
    accent: 'var(--obs-chart-3)',
  },
  n_other_src: {
    stageTag: '非视觉汇入',
    title: '其他设备事件源',
    sub: 'MQTT / HTTP / WS / YOLO',
    table: 'ingest_receipt (non-llm)',
    accent: 'var(--obs-chart-6)',
  },
  n_ingest: {
    stageTag: '03B · 标准化',
    title: '接收与事件标准化',
    sub: 'hos-event-hub Ingest',
    table: 'standard_event / ingest_receipt',
    accent: 'var(--obs-chart-3)',
  },
  n_rule: {
    stageTag: '04 · 规则',
    title: '规则裁决与多源聚合',
    sub: 'AlertRouting · 去重产出',
    table: 'rule_decision / rule_result',
    accent: 'var(--obs-chart-4)',
  },
  n_mq: {
    stageTag: '05 · 投递',
    title: 'RabbitMQ 告警总线',
    sub: 'exchange.publish 尝试',
    table: 'alert_publish_attempt',
    accent: 'var(--obs-success)',
  },
  n_plat_consume: {
    stageTag: '06 · 消费',
    title: '平台告警消费接纳',
    sub: 'alarm-worker · MQ Consumer',
    table: 'pipeline_fact (platform_alarm_consume)',
    accent: 'var(--obs-primary)',
  },
  n_plat_review: {
    stageTag: '07 · 审核',
    title: '人工审核与免审门禁',
    sub: 'AlarmReviewService · 免审规则',
    table: 'pipeline_fact (platform_alarm_review)',
    accent: 'var(--obs-primary)',
  },
  n_plat_alarm: {
    stageTag: '08 · 上屏',
    title: '正式告警落库与上屏',
    sub: 'AlarmEventService · SSE 上屏',
    table: 'pipeline_fact (platform_alarm_persist)',
    accent: 'var(--obs-success)',
  },
  s_skip: {
    stageTag: '正常收敛',
    title: '静默滤除 / 通道淘汰',
    sub: '未接纳或跳过帧分流',
    table: 'frame_minute / frame_skipped',
    accent: 'var(--obs-muted)',
  },
  s_nodet: {
    stageTag: '自然终止',
    title: '无检出 / 复核驳回',
    sub: '初筛直停 + 复核驳回汇总',
    table: 'analysis_finished',
    accent: 'var(--obs-muted)',
  },
  s_ingerr: {
    stageTag: '重复/失败',
    title: '重复事件 & 接入失败',
    sub: '保留 device_id + tenant_id',
    table: 'duplicate_event / ingest_failure',
    accent: 'var(--obs-error)',
  },
  s_rfilt: {
    stageTag: '规则拦截',
    title: '区域 / 时间 / 条件未中',
    sub: '全量留痕可审计',
    table: 'rule_decision (trace)',
    accent: 'var(--obs-warning)',
  },
  s_dlvfail: {
    stageTag: '发送前失败',
    title: '连接 / 准备 / 序列化',
    sub: 'outcome != publish (不重计)',
    table: 'delivery_failure',
    accent: 'var(--obs-error)',
  },
  s_plat_drop: {
    stageTag: '消费异常',
    title: '消费拒收 / 丢弃 / 重入队',
    sub: '校验失败 · 设备缺失 · 临时重队',
    table: 'pipeline_fact (platform_alarm_consume)',
    accent: 'var(--obs-error)',
  },
  s_plat_rej: {
    stageTag: '审核驳回',
    title: '人工 / 视觉审核驳回',
    sub: '误报 · 重复 · 人工忽略',
    table: 'pipeline_fact (platform_alarm_review)',
    accent: 'var(--obs-warning)',
  },
  s_plat_dedup: {
    stageTag: '去重合并',
    title: '同 Key 告警去重吸收',
    sub: '累加 occurrence_count 不重复建单',
    table: 'pipeline_fact (platform_alarm_persist)',
    accent: 'var(--obs-muted)',
  },
}

export interface PulseEdgeData extends Record<string, unknown> {
  accent: string
  label: string
  kind: 'main' | 'branch' | 'bypass'
  isAlert: boolean
  isDimmed: boolean
  isSpotlight: boolean
  flowing: boolean
}

export const DEFAULT_NODE_POSITIONS: Record<ObservabilityNodeId, { x: number; y: number }> = {
  n_cam: { x: 40, y: 215 },
  n_frame: { x: 345, y: 202 },
  n_screen: { x: 675, y: 208 },
  n_review: { x: 1005, y: 206 },
  n_detect: { x: 1335, y: 208 },
  n_other_src: { x: 1665, y: 82 },
  n_ingest: { x: 1665, y: 208 },
  n_rule: { x: 1995, y: 202 },
  n_mq: { x: 2325, y: 208 },
  n_plat_consume: { x: 2655, y: 206 },
  n_plat_review: { x: 2985, y: 206 },
  n_plat_alarm: { x: 3315, y: 206 },
  s_skip: { x: 345, y: 452 },
  s_nodet: { x: 840, y: 452 },
  s_ingerr: { x: 1665, y: 452 },
  s_rfilt: { x: 1995, y: 452 },
  s_dlvfail: { x: 2325, y: 452 },
  s_plat_drop: { x: 2655, y: 452 },
  s_plat_rej: { x: 2985, y: 452 },
  s_plat_dedup: { x: 3315, y: 452 },
}

const SERVICE_GROUPS: Array<{ id: string; x: number; y: number; data: GroupNodeData }> = [
  {
    id: 'g_analysis',
    x: 18,
    y: 36,
    data: {
      title: 'hos-analysis · 视觉接入与多模态分析服务',
      badge: 'RequestWriter → hos_observability',
      accent: 'var(--obs-chart-1)',
      width: 1552,
      height: 534,
    },
  },
  {
    id: 'g_eventhub',
    x: 1628,
    y: 36,
    data: {
      title: 'hos-event-hub · 事件标准化与规则引擎',
      badge: 'PipelineObservations',
      accent: 'var(--obs-chart-3)',
      width: 604,
      height: 534,
    },
  },
  {
    id: 'g_mq',
    x: 2292,
    y: 36,
    data: {
      title: 'RabbitMQ 告警总线',
      badge: 'exchange',
      accent: 'var(--obs-success)',
      width: 270,
      height: 534,
    },
  },
  {
    id: 'g_platform',
    x: 2620,
    y: 36,
    data: {
      title: 'hos-platform · 告警消费、审核与正式上屏',
      badge: 'PlatformObservationWriter',
      accent: 'var(--obs-primary)',
      width: 934,
      height: 534,
    },
  },
]

interface EdgeSpec {
  id: string
  source: ObservabilityNodeId
  sourceHandle: 'top' | 'right' | 'bottom' | 'left'
  target: ObservabilityNodeId
  targetHandle: 'top' | 'right' | 'bottom' | 'left'
  kind: 'main' | 'branch' | 'bypass'
  accent: string
}

export const EDGE_SPECS: EdgeSpec[] = [
  { id: 'e_cam_frame', source: 'n_cam', sourceHandle: 'right', target: 'n_frame', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-1)' },
  { id: 'e_frame_scr', source: 'n_frame', sourceHandle: 'right', target: 'n_screen', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-1)' },
  { id: 'e_scr_rev', source: 'n_screen', sourceHandle: 'right', target: 'n_review', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-2)' },
  { id: 'e_rev_det', source: 'n_review', sourceHandle: 'right', target: 'n_detect', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-2)' },
  { id: 'e_det_ing', source: 'n_detect', sourceHandle: 'right', target: 'n_ingest', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-3)' },
  { id: 'e_ing_rule', source: 'n_ingest', sourceHandle: 'right', target: 'n_rule', targetHandle: 'left', kind: 'main', accent: 'var(--obs-chart-4)' },
  { id: 'e_rule_mq', source: 'n_rule', sourceHandle: 'right', target: 'n_mq', targetHandle: 'left', kind: 'main', accent: 'var(--obs-success)' },
  { id: 'e_mq_pcon', source: 'n_mq', sourceHandle: 'right', target: 'n_plat_consume', targetHandle: 'left', kind: 'main', accent: 'var(--obs-success)' },
  { id: 'e_pcon_prev', source: 'n_plat_consume', sourceHandle: 'right', target: 'n_plat_review', targetHandle: 'left', kind: 'main', accent: 'var(--obs-primary)' },
  { id: 'e_prev_palm', source: 'n_plat_review', sourceHandle: 'right', target: 'n_plat_alarm', targetHandle: 'left', kind: 'main', accent: 'var(--obs-primary)' },
  { id: 'e_pcon_palm', source: 'n_plat_consume', sourceHandle: 'top', target: 'n_plat_alarm', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-chart-3)' },
  { id: 'e_other_ing', source: 'n_other_src', sourceHandle: 'bottom', target: 'n_ingest', targetHandle: 'top', kind: 'bypass', accent: 'var(--obs-chart-6)' },
  { id: 'e_frame_skip', source: 'n_frame', sourceHandle: 'bottom', target: 's_skip', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-muted)' },
  { id: 'e_scr_nodet', source: 'n_screen', sourceHandle: 'bottom', target: 's_nodet', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-muted)' },
  { id: 'e_rev_nodet', source: 'n_review', sourceHandle: 'bottom', target: 's_nodet', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-muted)' },
  { id: 'e_ing_err', source: 'n_ingest', sourceHandle: 'bottom', target: 's_ingerr', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-error)' },
  { id: 'e_rule_filt', source: 'n_rule', sourceHandle: 'bottom', target: 's_rfilt', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-warning)' },
  { id: 'e_mq_fail', source: 'n_mq', sourceHandle: 'bottom', target: 's_dlvfail', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-error)' },
  { id: 'e_pcon_drop', source: 'n_plat_consume', sourceHandle: 'bottom', target: 's_plat_drop', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-error)' },
  { id: 'e_prev_rej', source: 'n_plat_review', sourceHandle: 'bottom', target: 's_plat_rej', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-warning)' },
  { id: 'e_palm_dedup', source: 'n_plat_alarm', sourceHandle: 'bottom', target: 's_plat_dedup', targetHandle: 'top', kind: 'branch', accent: 'var(--obs-muted)' },
]

/** 根据当前视角可见的 EDGE_SPECS 自动推导每个节点的全部锚点与方向，确保锚点与边定义永不脱节。 */
export function deriveNodeHandles(
  nodeId: ObservabilityNodeId,
  sourceScope: ObservabilitySourceScope,
): NodeHandleSpec[] {
  const handles: NodeHandleSpec[] = []
  const seen = new Set<string>()
  for (const edge of EDGE_SPECS) {
    if (edge.kind === 'bypass' && sourceScope !== 'all') continue
    if (edge.source === nodeId) {
      const key = `source:${edge.sourceHandle}`
      if (!seen.has(key)) {
        seen.add(key)
        handles.push({ id: edge.sourceHandle, type: 'source' })
      }
    }
    if (edge.target === nodeId) {
      const key = `target:${edge.targetHandle}`
      if (!seen.has(key)) {
        seen.add(key)
        handles.push({ id: edge.targetHandle, type: 'target' })
      }
    }
  }
  return handles
}

/** 根据后端快照、聚光灯状态与用户拖拽后的位置，构建 React Flow 节点列表。 */
export function buildFlowNodes(
  flow: ObservabilityFlowResponse,
  sourceScope: ObservabilitySourceScope,
  selectedNodeId: ObservabilityNodeId,
  spotlight: ObservabilityTraceResponse | null,
  customPositions: Partial<Record<ObservabilityNodeId, { x: number; y: number }>>,
): Node[] {
  const alertNodeSet = new Set(flow.health.alerts.flatMap((a) => a.node_ids))
  const spotSet = spotlight ? new Set(spotlight.highlight_nodes) : null
  if (spotlight && spotSet) {
    // 拓扑兜底：任何被点亮的边，其两端节点都必须处于高亮态，避免中转节点变暗。
    const spotEdgeSet = new Set(spotlight.highlight_edges)
    for (const edge of EDGE_SPECS) {
      if (spotEdgeSet.has(edge.id)) {
        spotSet.add(edge.source)
        spotSet.add(edge.target)
      }
    }
  }

  const n = flow.nodes
  const pos = (id: ObservabilityNodeId) => customPositions[id] || DEFAULT_NODE_POSITIONS[id]
  const stateFlags = (id: ObservabilityNodeId) => ({
    isAlert: alertNodeSet.has(id) || n[id]?.status === 'error',
    isDimmed: Boolean(spotSet && !spotSet.has(id)),
    isSpotlight: Boolean(spotSet && spotSet.has(id)),
  })

  const groupNodes: Node<GroupNodeData>[] = SERVICE_GROUPS.map((g) => ({
    id: g.id,
    type: 'serviceGroup',
    position: { x: g.x, y: g.y },
    width: g.data.width,
    height: g.data.height,
    initialWidth: g.data.width,
    initialHeight: g.data.height,
    data: g.data,
    draggable: false,
    selectable: false,
    focusable: false,
    zIndex: -10,
  }))

  const cam = n.n_cam
  const frame = n.n_frame
  const screen = n.n_screen
  const review = n.n_review
  const detect = n.n_detect
  const ingest = n.n_ingest
  const rule = n.n_rule
  const mq = n.n_mq
  const pcon = n.n_plat_consume
  const prev = n.n_plat_review
  const palm = n.n_plat_alarm

  const interrupted = Number(cam?.extra?.interrupted || 0)
  const waitP50 = frame?.extra?.wait_p50_ms as number | null | undefined
  const pushP50 = ingest?.extra?.push_p50_ms as number | null | undefined
  const pubP50 = mq?.extra?.publish_p50_ms as number | null | undefined
  const pconP50 = pcon?.extra?.consume_p50_ms as number | null | undefined
  const unknownUsage = Number(review?.extra?.unknown_usage || 0)
  const gapCount = Number(ingest?.extra?.gap_count || 0)

  const stageSpecs: StageSpec[] = [
    {
      nodeId: 'n_cam',
      width: 185,
      height: 122,
      stageTag: 'SOURCE',
      title: '视频源接入矩阵',
      accent: 'var(--obs-chart-1)',
      mainText: flow.data_source === 'daily' ? `${cam?.secondary ?? 0}` : `${cam?.primary ?? 0}`,
      unitText: flow.data_source === 'daily' ? '台能力设备' : '路活跃',
      sub1:
        flow.data_source === 'daily'
          ? '日报口径 · 视觉分析设备'
          : interrupted > 0
            ? `${interrupted} 路拉流中断!`
            : '0 路拉流中断',
      sub2:
        flow.data_source === 'daily'
          ? '活跃路数见 24h 内实时视图'
          : `已接入能力设备 ${cam?.secondary ?? 0} 台`,
      warnValue: interrupted > 0,
    },
    {
      nodeId: 'n_frame',
      width: 205,
      height: 148,
      stageTag: '01 · 选帧',
      title: '抽帧与任务接纳',
      accent: 'var(--obs-chart-1)',
      mainText: formatCount(frame?.primary ?? 0),
      unitText: '送模帧',
      sub1: `候选 ${formatCount(Number(frame?.extra?.candidate || 0))} → 选中 ${formatCount(frame?.secondary ?? 0)}`,
      sub2: waitP50 != null ? `等待送模 P50 ${Math.round(waitP50)}ms` : 'FrameSelector · Channel',
    },
    {
      nodeId: 'n_screen',
      width: 205,
      height: 136,
      stageTag: '02A · 初筛',
      title: '多模态模型初筛',
      accent: 'var(--obs-chart-2)',
      mainText: formatCount(screen?.primary ?? 0),
      unitText: '次初筛',
      sub1: '无候选帧直接终止不进复核',
      sub2: 'qwen_screening',
    },
    {
      nodeId: 'n_review',
      width: 205,
      height: 140,
      stageTag: '02B · 复核',
      title: '复核与框定位',
      accent: 'var(--obs-chart-2)',
      mainText: formatCount(review?.primary ?? 0),
      unitText: '次复核',
      sub1: `总请求 ${formatCount(flow.kpis.model_requests)} (${flow.kpis.requests_per_frame.toFixed(2)}×/帧)`,
      sub2: `未知用量 ${formatCount(unknownUsage)} 次`,
      warnValue: unknownUsage > 30,
    },
    {
      nodeId: 'n_detect',
      width: 205,
      height: 136,
      stageTag: '03A · 源推',
      title: 'Detection 与源推送',
      accent: 'var(--obs-chart-3)',
      mainText: formatCount(detect?.primary ?? 0),
      unitText: '组检出',
      sub1: '绑定 frame_id ↔ group_key',
      sub2: '带租户/设备推至 RabbitMQ',
    },
    {
      nodeId: 'n_ingest',
      width: 205,
      height: 136,
      stageTag: '03B · 标准化',
      title: '接收与事件标准化',
      accent: 'var(--obs-chart-3)',
      mainText: formatCount(ingest?.primary ?? 0),
      unitText: '标准事件',
      sub1:
        sourceScope === 'all'
          ? `视觉 ${formatCount(Math.max(0, (ingest?.primary ?? 0) - flow.kpis.non_vision_events))} + 其他 ${formatCount(flow.kpis.non_vision_events)}`
          : pushP50 != null
            ? `持久化去重 · 推送 P50 ${Math.round(pushP50)}ms`
            : '持久化 ID 去重',
      sub2: gapCount > 0 ? '存在观测覆盖缺口' : '接收链路完整',
      warnValue: gapCount > 0,
    },
    {
      nodeId: 'n_rule',
      width: 205,
      height: 148,
      stageTag: '04 · 规则',
      title: '规则裁决与多源聚合',
      accent: 'var(--obs-chart-4)',
      mainText: formatCount(rule?.primary ?? 0),
      unitText: '独立结果',
      sub1: `告警 ${formatCount(flow.kpis.alarms)} · 消息 ${formatCount(flow.kpis.messages)}`,
      sub2: `多摄像头聚合 ${formatCount(Number(rule?.extra?.multi_source_merged || 0))} 组`,
    },
    {
      nodeId: 'n_mq',
      width: 205,
      height: 138,
      stageTag: '05 · 投递',
      title: 'RabbitMQ 告警总线',
      accent: 'var(--obs-success)',
      mainText: formatCount(mq?.primary ?? 0),
      unitText: `/ ${formatCount(mq?.secondary ?? 0)} 已发`,
      sub1: `实际尝试 ${formatCount(Number(mq?.extra?.attempts || 0))} 次 (去重)`,
      sub2: pubP50 != null ? `结果→发布 P50 ${Math.round(pubP50)}ms` : 'exchange.publish',
    },
    {
      nodeId: 'n_plat_consume',
      width: 205,
      height: 140,
      stageTag: '06 · 消费',
      title: '平台告警消费接纳',
      accent: 'var(--obs-primary)',
      mainText: formatCount(pcon?.primary ?? 0),
      unitText: '已接纳',
      sub1: `进审核 ${formatCount(Number(pcon?.extra?.to_review || 0))} · 直入库 ${formatCount(Number(pcon?.extra?.direct_persist || 0))}`,
      sub2: pconP50 != null ? `消费处理 P50 ${Math.round(pconP50)}ms` : 'alarm-worker 消费',
      warnValue: Number(n.s_plat_drop?.primary || 0) > 0,
    },
    {
      nodeId: 'n_plat_review',
      width: 205,
      height: 140,
      stageTag: '07 · 审核',
      title: '人工审核与免审门禁',
      accent: 'var(--obs-primary)',
      mainText: formatCount(prev?.primary ?? 0),
      unitText: '放行落库',
      sub1: `免审 ${formatCount(Number(prev?.extra?.bypassed || 0))} · 人工通过 ${formatCount(Number(prev?.extra?.approved || 0))}`,
      sub2: `待审入队 ${formatCount(Number(prev?.extra?.pending || 0))} · 合并 ${formatCount(Number(prev?.extra?.merged || 0))}`,
    },
    {
      nodeId: 'n_plat_alarm',
      width: 205,
      height: 140,
      stageTag: '08 · 上屏',
      title: '正式告警落库与上屏',
      accent: 'var(--obs-success)',
      mainText: formatCount(palm?.primary ?? 0),
      unitText: '正式上屏',
      sub1: `告警 ${formatCount(Number(palm?.extra?.alarms || 0))} · 消息 ${formatCount(Number(palm?.extra?.messages || 0))}`,
      sub2: 'alarm_events · SSE 实时通知',
    },
  ]

  const stageNodes: Node<StageNodeData>[] = stageSpecs.map((spec) => ({
    id: spec.nodeId,
    type: 'telemetryStage',
    position: pos(spec.nodeId),
    width: spec.width,
    height: spec.height,
    initialWidth: spec.width,
    initialHeight: spec.height,
    selected: selectedNodeId === spec.nodeId,
    data: {
      ...spec,
      handles: deriveNodeHandles(spec.nodeId, sourceScope),
      ...stateFlags(spec.nodeId),
    },
    zIndex: 10,
  }))

  const sinkSpecs: SinkSpec[] = [
    {
      nodeId: 's_skip',
      width: 205,
      height: 88,
      stageTag: '正常收敛',
      title: '静默滤除 / 通道淘汰',
      accent: 'var(--obs-muted)',
      mainText: formatCount(n.s_skip?.primary ?? 0),
      unitText: '通道淘汰',
      sub1: '静默滤除 + 限频/满载淘汰',
      handlePos: 'top',
    },
    {
      nodeId: 's_nodet',
      width: 205,
      height: 88,
      stageTag: '自然终止',
      title: '无检出 / 复核驳回',
      accent: 'var(--obs-muted)',
      mainText: formatCount(n.s_nodet?.primary ?? 0),
      unitText: '帧自然终止',
      sub1:
        flow.data_source === 'daily'
          ? '日报合并自然终止统计'
          : `初筛直停 ${formatCount(Number(n.s_nodet?.extra?.screen_stop || 0))} · 驳回 ${formatCount(Number(n.s_nodet?.extra?.review_reject || 0))}`,
      handlePos: 'top',
    },
    {
      nodeId: 's_ingerr',
      width: 205,
      height: 88,
      stageTag: '重复/失败',
      title: '重复事件 & 接入失败',
      accent: 'var(--obs-error)',
      mainText: `${formatCount(n.s_ingerr?.secondary ?? 0)} / ${formatCount(n.s_ingerr?.primary ?? 0)}`,
      unitText: '重复/失败',
      sub1: '失败留存 device_id + tenant_id',
      handlePos: 'top',
    },
    {
      nodeId: 's_rfilt',
      width: 205,
      height: 88,
      stageTag: '规则拦截',
      title: '区域 / 时间 / 条件未中',
      accent: 'var(--obs-warning)',
      mainText: formatCount(n.s_rfilt?.primary ?? 0),
      unitText: '条被拦截',
      sub1: 'region / time / condition',
      handlePos: 'top',
    },
    {
      nodeId: 's_dlvfail',
      width: 205,
      height: 88,
      stageTag: '发送前失败',
      title: '连接 / 准备 / 序列化',
      accent: 'var(--obs-error)',
      mainText: formatCount(n.s_dlvfail?.primary ?? 0),
      unitText: '次发送前失败',
      sub1: '仅 prepare / connect / serialize',
      handlePos: 'top',
    },
    {
      nodeId: 's_plat_drop',
      width: 205,
      height: 88,
      stageTag: '消费异常',
      title: '消费拒收 / 丢弃 / 重入队',
      accent: 'var(--obs-error)',
      mainText: formatCount(n.s_plat_drop?.primary ?? 0),
      unitText: '条消费异常',
      sub1: `拒收/丢弃 ${formatCount(Number(n.s_plat_drop?.extra?.rejected || 0) + Number(n.s_plat_drop?.extra?.dropped || 0))} · 重队 ${formatCount(Number(n.s_plat_drop?.extra?.requeued || 0))}`,
      handlePos: 'top',
    },
    {
      nodeId: 's_plat_rej',
      width: 205,
      height: 88,
      stageTag: '审核驳回',
      title: '人工 / 视觉审核驳回',
      accent: 'var(--obs-warning)',
      mainText: formatCount(n.s_plat_rej?.primary ?? 0),
      unitText: '条已驳回',
      sub1: '误报 / 重复 / 人工忽略',
      handlePos: 'top',
    },
    {
      nodeId: 's_plat_dedup',
      width: 205,
      height: 88,
      stageTag: '去重合并',
      title: '同 Key 告警去重吸收',
      accent: 'var(--obs-muted)',
      mainText: formatCount(n.s_plat_dedup?.primary ?? 0),
      unitText: '次去重合并',
      sub1: '累加触发次数不重复建单',
      handlePos: 'top',
    },
  ]

  if (sourceScope === 'all') {
    sinkSpecs.push({
      nodeId: 'n_other_src',
      width: 205,
      height: 84,
      stageTag: '非视觉汇入',
      title: '其他设备事件源',
      accent: 'var(--obs-chart-6)',
      mainText: `+${formatCount(n.n_other_src?.primary ?? 0)}`,
      unitText: '条非视觉事件',
      sub1: 'MQTT / HTTP / WS / YOLO 汇入',
      handlePos: 'bottom',
    })
  }

  const sinkNodes: Node<SinkNodeData>[] = sinkSpecs.map((spec) => ({
    id: spec.nodeId,
    type: 'branchSink',
    position: pos(spec.nodeId),
    width: spec.width,
    height: spec.height,
    initialWidth: spec.width,
    initialHeight: spec.height,
    selected: selectedNodeId === spec.nodeId,
    data: { ...spec, ...stateFlags(spec.nodeId) },
    zIndex: 10,
  }))

  return [...groupNodes, ...stageNodes, ...sinkNodes]
}

/** 构建 React Flow 动态光流边集合。 */
export function buildFlowEdges(
  flow: ObservabilityFlowResponse,
  sourceScope: ObservabilitySourceScope,
  spotlight: ObservabilityTraceResponse | null,
  flowing: boolean,
): Edge<PulseEdgeData>[] {
  const edgeById = new Map(flow.edges.map((e) => [e.id, e]))
  const alertEdgeSet = new Set(flow.health.alerts.flatMap((a) => a.edge_ids))
  const spotEdgeSet = spotlight ? new Set(spotlight.highlight_edges) : null

  return EDGE_SPECS.filter((spec) => spec.kind !== 'bypass' || sourceScope === 'all').map((spec) => {
    const metric = edgeById.get(spec.id)
    const isAlert = alertEdgeSet.has(spec.id) || metric?.status === 'error'
    const isSpotlight = Boolean(spotEdgeSet && spotEdgeSet.has(spec.id))
    const isDimmed = Boolean(spotEdgeSet && !spotEdgeSet.has(spec.id))

    return {
      id: spec.id,
      type: 'pulseFlow',
      source: spec.source,
      sourceHandle: spec.sourceHandle,
      target: spec.target,
      targetHandle: spec.targetHandle,
      zIndex: isSpotlight ? 6 : 5,
      data: {
        accent: isAlert ? 'var(--obs-error)' : spec.accent,
        label: metric?.label || '',
        kind: spec.kind,
        isAlert,
        isDimmed,
        isSpotlight,
        flowing,
      },
    }
  })
}
