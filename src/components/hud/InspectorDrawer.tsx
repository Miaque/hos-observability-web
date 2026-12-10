import { useMemo, useState } from 'react'

import { MOCK_TRACES } from '@/api/mockData'
import { NODE_STATIC_META, buildFlowNodes, type SinkNodeData, type StageNodeData } from '@/components/flow/layout'
import { useDashboardStore } from '@/store/dashboardStore'
import type {
  ObservabilityFlowResponse,
  ObservabilityTraceResponse,
  RecentTracesResponse,
  StageDetailResponse,
} from '@/types/observability'
import { formatCount, formatShortTime } from '@/utils/format'

type TraceStep = ObservabilityTraceResponse['steps'][number]

interface InspectorDrawerProps {
  flow: ObservabilityFlowResponse
  stageDetail?: StageDetailResponse
  recentTraces?: RecentTracesResponse
  spotlightTrace: ObservabilityTraceResponse | null
  traceError?: string | null
  isLoadingTrace: boolean
}

function stepToneColor(step: TraceStep): string {
  const outcome = (step.outcome || '').toLowerCase()
  if (
    step.kind === 'ingest_failure' ||
    step.node_id === 's_plat_drop' ||
    outcome === 'failed' ||
    outcome.includes('error')
  ) {
    return 'var(--obs-error)'
  }
  if (outcome === 'unknown_usage' || step.node_id === 's_rfilt' || step.node_id === 's_plat_rej') {
    return 'var(--obs-warning)'
  }
  if (step.node_id === 'n_plat_alarm' || (step.node_id === 'n_mq' && outcome === 'published')) {
    return 'var(--obs-success)'
  }
  if (step.node_id === 's_nodet' || step.node_id === 's_skip' || step.node_id === 's_plat_dedup') {
    return 'var(--obs-muted)'
  }
  if (step.node_id === 'n_plat_consume' || step.node_id === 'n_plat_review') {
    return 'var(--obs-primary)'
  }
  if (step.node_id === 'n_rule') return 'var(--obs-chart-4)'
  if (step.node_id === 'n_ingest' || step.node_id === 'n_detect') return 'var(--obs-chart-3)'
  if (step.node_id === 'n_screen' || step.node_id === 'n_review') return 'var(--obs-chart-2)'
  return 'var(--obs-chart-1)'
}

const STEP_KIND_LABELS: Record<string, string> = {
  selected_frame: '01 · 场景选帧',
  frame_skipped: '01 · 通道淘汰',
  frame_admission: '01 · 任务接纳',
  model_request: '02 · 模型推理',
  analysis_finished: '02 · 分析完成',
  analysis_error: '02 · 分析异常',
  detection: '03 · 视觉检出',
  source_publish_start: '03 · 开始推送',
  source_publish: '03 · 推送结果',
  ingest_receipt: '03 · 事件接收',
  ingest_site: '03 · 站点绑定',
  ingest_failure: '03 · 接入失败',
  standard_event: '03 · 事件标准化',
  duplicate_event: '03 · 重复去重',
  rule_decision: '04 · 规则裁决',
  rule_result: '04 · 告警产出',
  alert_publish_attempt: '05 · 总线投递',
  delivery_failure: '05 · 投递失败',
  platform_alarm_consume: '06 · 平台消费',
  platform_alarm_review: '07 · 审核门禁',
  platform_alarm_persist: '08 · 正式上屏',
}

const OUTCOME_LABELS: Record<string, string> = {
  ok: '正常',
  queued: '已入队',
  published: '投递成功',
  failed: '处理失败',
  no_result: '未命中规则（已拦截）',
  no_event: '未检出异常（自然终止）',
  no_detection: '未检出异常（自然终止）',
  unknown_usage: '用量未知（超时或未返回）',
  scene_change: '场景变化触发',
  to_review: '送入审核门禁',
  direct_persist: '免审 / 消息直入',
  rejected_invalid: '格式校验拒收',
  rejected_unroutable: '无归属拒收',
  dropped_permanent: '永久入库失败丢弃',
  requeued: '临时异常重入队',
  pending: '进入待审核队列',
  merged: '待审期间同 Key 合并',
  bypassed: '命中免审自动放行',
  approved: '人工审核通过',
  rejected: '审核驳回终止',
  created_alarm: '新建正式告警',
  created_message: '新建通知消息',
  dedup_merged: '同 Key 去重合并吸收',
}

function stepKindLabel(kind: string): string {
  return STEP_KIND_LABELS[kind] || kind
}

function compactBatchRef(raw: string): string {
  // 对含冒号/设备编码片段的长批次键做脱敏摘要，避免展示内部编码或撑破卡片。
  const trimmed = raw.trim()
  if (/^[0-9a-f-]{16,}$/i.test(trimmed)) {
    return `批次 ${trimmed.slice(0, 8)}…${trimmed.slice(-4)}`
  }
  let hash = 0
  for (let i = 0; i < trimmed.length; i++) {
    hash = (hash * 31 + trimmed.charCodeAt(i)) >>> 0
  }
  return `批次 #${hash.toString(16).padStart(8, '0')}`
}

function compactIdRef(prefix: string, raw: string): string {
  const trimmed = raw.trim()
  if (trimmed.length <= 18) return `${prefix} ${trimmed}`
  return `${prefix} ${trimmed.slice(0, 8)}…${trimmed.slice(-4)}`
}

function stepBadgeText(step: TraceStep): string {
  const meta = step.meta || {}
  if (meta.unknown_usage || step.outcome === 'unknown_usage') return '用量未知（超时或未返回）'
  if (typeof meta.prompt_tokens === 'number') {
    const total = meta.prompt_tokens + (typeof meta.completion_tokens === 'number' ? meta.completion_tokens : 0)
    return `Token 消耗 ${formatCount(total)}`
  }
  if (typeof meta.published === 'boolean') return meta.published ? '投递成功' : '投递失败'
  if (step.outcome && OUTCOME_LABELS[step.outcome]) return OUTCOME_LABELS[step.outcome]
  if (meta.alert_id) return compactIdRef('告警', String(meta.alert_id))
  if (meta.event_id) return compactIdRef('事件', String(meta.event_id))
  if (meta.group_key) return compactBatchRef(String(meta.group_key))
  if (meta.matches != null) return `命中规则 ${String(meta.matches)} 条`
  if (meta.source_count != null) return `关联来源 ${String(meta.source_count)} 路`
  if (meta.device_label) return String(meta.device_label)
  if (step.outcome) return `结果：${step.outcome}`
  return compactIdRef('记录', step.fact_id)
}

function categoryDirectionText(category: string): string {
  if (category === 'alarm') return '链路追踪 · 帧 ↔ 告警'
  if (category === 'screen_stop') return '正向追踪 · 初筛直达终止'
  if (category === 'rule_filtered') return '正向追踪 · 终止于规则分流'
  if (category === 'ingest_failure') return '异常定位 · 接入失败分流'
  if (category === 'platform_alarm') return '端到端溯源 · 已落库上屏'
  if (category === 'platform_rejected') return '审核门禁 · 驳回终止'
  if (category === 'platform_dropped') return '入站异常 · 消费拒收/丢弃'
  return '全链路双向追溯'
}

/** 右侧可折叠大屏透视舱（1:1 还原原型：Hero 核心指标卡 + 来源表 + 防误读口径 + 快捷联动 + 彩色链路时间轴）。 */
export function InspectorDrawer({
  flow,
  stageDetail,
  recentTraces,
  spotlightTrace,
  traceError,
  isLoadingTrace,
}: InspectorDrawerProps) {
  const {
    demoMode,
    sourceScope,
    inspectorOpen,
    setInspectorOpen,
    inspectorTab,
    setInspectorTab,
    selectedNodeId,
    spotlightIdentity,
    activateSpotlight,
    clearSpotlight,
  } = useDashboardStore()

  const [searchInput, setSearchInput] = useState('')

  // 复用画布节点展示数据，保证右侧透视舱 Hero 卡片与画布数字 100% 一致。
  const selectedNodeDisplay = useMemo(() => {
    const nodes = buildFlowNodes(flow, sourceScope, selectedNodeId, null, {})
    const found = nodes.find((node) => node.id === selectedNodeId)
    if (!found) return null
    const data = found.data as Partial<StageNodeData & SinkNodeData>
    return {
      mainText: data.mainText || '--',
      unitText: data.unitText || '',
      sub1: data.sub1 || '',
      sub2: data.sub2 || '',
    }
  }, [flow, sourceScope, selectedNodeId])

  if (!inspectorOpen) return null

  const nodeMeta = NODE_STATIC_META[selectedNodeId]
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = searchInput.trim()
    if (trimmed) activateSpotlight(trimmed)
  }

  const retryQuickId = recentTraces?.items[0]?.identity || 'frm_20261203_091422_a8f1'
  const multiCamQuickId = recentTraces?.items[1]?.identity || 'alt_55089'

  // 演示模式下未激活画布聚光灯时，默认预览首条样例时间轴避免大片留白。
  const displayedTrace =
    spotlightTrace ||
    (demoMode && !spotlightIdentity ? MOCK_TRACES['frm_20261203_091422_a8f1'] : null)

  return (
    <aside className="z-30 w-full sm:w-[390px] xl:w-[420px] shrink-0 h-full hud-glass border-l border-[var(--obs-card-border)] flex flex-col overflow-hidden">
      {/* 顶部 Tab 栏 */}
      <div className="p-3 border-b border-[var(--obs-card-border)] flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap">
        <div className="flex items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setInspectorTab('node')}
            className={`pill-btn ${inspectorTab === 'node' ? 'active' : ''} px-3 py-1.5 rounded-lg font-medium cursor-pointer`}
          >
            节点透视
          </button>
          <button
            type="button"
            onClick={() => setInspectorTab('trace')}
            className={`pill-btn ${inspectorTab === 'trace' ? 'active' : ''} px-3 py-1.5 rounded-lg font-medium cursor-pointer inline-flex items-center gap-1.5`}
          >
            <span>链路聚光灯</span>
            <span className="px-1.5 py-0.2 rounded-full bg-[var(--obs-primary)]/20 text-[var(--obs-primary)] font-mono">
              {recentTraces?.items.length ?? 0}
            </span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setInspectorOpen(false)}
          className="pill-btn w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer"
          title="收起右侧舱"
        >
          ✕
        </button>
      </div>

      {/* 主体内容 */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-xs">
        {inspectorTab === 'node' ? (
          <>
            {/* 原型同款 Hero 节点核心指标大卡 */}
            <div
              className="rounded-xl p-3.5 border bg-[var(--obs-content)]/60 space-y-2"
              style={{
                borderColor: `color-mix(in srgb, ${nodeMeta.accent} 45%, var(--obs-border))`,
              }}
            >
              <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap">
                <span
                  className="font-mono font-semibold truncate min-w-0"
                  style={{ color: nodeMeta.accent }}
                >
                  {nodeMeta.stageTag}
                </span>
                <span className="font-mono text-[var(--obs-muted)] shrink-0">{selectedNodeId}</span>
              </div>
              <div className="text-base font-bold text-[var(--obs-fg)] truncate whitespace-nowrap">
                {stageDetail?.title || nodeMeta.title}
              </div>
              <div className="text-[var(--obs-muted)]">{nodeMeta.sub}</div>
              <div className="pt-2 border-t border-[var(--obs-card-border)] flex items-baseline gap-2">
                <span className="text-2xl font-bold mono-num text-[var(--obs-fg)]">
                  {selectedNodeDisplay?.mainText ?? '--'}
                </span>
                <span className="text-[var(--obs-muted)]">{selectedNodeDisplay?.unitText}</span>
              </div>
              <div className="text-[var(--obs-muted)]">
                {selectedNodeDisplay?.sub1}
                {selectedNodeDisplay?.sub2 ? ` · ${selectedNodeDisplay.sub2}` : ''}
              </div>
            </div>

            {/* 观测数据来源表卡片 */}
            <div className="rounded-xl p-3 border border-[var(--obs-card-border)] bg-[var(--obs-card)]/70 space-y-2">
              <div className="font-semibold text-[var(--obs-fg)]">观测数据来源表</div>
              <div className="font-mono px-2.5 py-1.5 rounded-lg bg-[var(--obs-bg)] border border-[var(--obs-border)] text-[var(--obs-primary)]">
                {nodeMeta.table}
              </div>
              <div className="text-[var(--obs-muted)]">
                明细保留 30 天 · 固定日报 (pipeline_daily) 保留 365 天
              </div>
            </div>

            {/* 细粒度分组统计（仅在存在多维子项拆分时展示，避免与主指标卡重复） */}
            {stageDetail && stageDetail.breakdowns.length > 1 && (
              <div className="rounded-xl p-3 border border-[var(--obs-card-border)] bg-[var(--obs-card)]/70 space-y-2">
                <div className="font-semibold text-[var(--obs-fg)]">细粒度分组统计</div>
                <div className="space-y-1.5">
                  {stageDetail.breakdowns.map((b) => (
                    <div
                      key={b.key}
                      className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap"
                    >
                      <span className="text-[var(--obs-muted)] truncate">{b.label}</span>
                      <span className="mono-num font-semibold text-[var(--obs-fg)] shrink-0">
                        {formatCount(b.count)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 近期明细记录（如接入失败 / 无帧中断设备） */}
            {stageDetail && stageDetail.recent_items.length > 0 && (
              <div className="rounded-xl p-3 border border-[var(--obs-card-border)] bg-[var(--obs-card)]/70 space-y-2">
                <div className="font-semibold text-[var(--obs-fg)]">近期明细记录</div>
                <div className="space-y-1.5">
                  {stageDetail.recent_items.slice(0, 6).map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-lg bg-[var(--obs-content)] border border-[var(--obs-border)] space-y-0.5 font-mono"
                    >
                      <div className="flex justify-between gap-2">
                        <span className="text-[var(--obs-warning)] truncate">
                          {String(item.device_label || item.camera_label || '记录')}
                        </span>
                        <span className="text-[var(--obs-muted)] shrink-0">
                          {formatShortTime(String(item.occurred_at || ''))}
                        </span>
                      </div>
                      <div className="text-[var(--obs-fg)] truncate">
                        {String(item.category || item.seconds_without_frame || '')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 口径设计与防误读说明 */}
            <div className="rounded-xl p-3 border border-[var(--obs-card-border)] bg-[var(--obs-card)]/70 space-y-2">
              <div className="font-semibold text-[var(--obs-fg)]">口径设计与防误读说明</div>
              <ul className="space-y-1.5 text-[var(--obs-muted)] list-disc pl-4 leading-relaxed">
                {(stageDetail?.notes || ['明细保留 30 天，固定日报保留 365 天。']).map(
                  (note, idx) => (
                    <li key={idx}>{note}</li>
                  ),
                )}
              </ul>
            </div>

            {/* 快捷联动按钮（演示模式保留双原型样例，实时模式动态绑定近期真实链路） */}
            <div className="rounded-xl p-3 border border-[var(--obs-card-border)] bg-[var(--obs-card)]/70 space-y-2">
              <div className="font-semibold text-[var(--obs-fg)]">快捷联动</div>
              {demoMode ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => activateSpotlight(retryQuickId)}
                    className="pill-btn px-2.5 py-2 rounded-lg text-left cursor-pointer"
                  >
                    <div className="font-medium text-[var(--obs-fg)]">点亮复核重试</div>
                    <div className="text-[var(--obs-muted)] mt-0.5">1帧→3请求→2投递</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => activateSpotlight(multiCamQuickId)}
                    className="pill-btn px-2.5 py-2 rounded-lg text-left cursor-pointer"
                  >
                    <div className="font-medium text-[var(--obs-fg)]">点亮双源聚合</div>
                    <div className="text-[var(--obs-muted)] mt-0.5">2摄像头→1告警</div>
                  </button>
                </div>
              ) : (recentTraces?.items.length ?? 0) > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {recentTraces!.items.slice(0, 2).map((item) => (
                    <button
                      key={item.identity}
                      type="button"
                      onClick={() => activateSpotlight(item.identity)}
                      className="pill-btn px-2.5 py-2 rounded-lg text-left cursor-pointer min-w-0"
                    >
                      <div className="font-medium text-[var(--obs-fg)] truncate">{item.title}</div>
                      <div className="text-[var(--obs-muted)] mt-0.5 truncate font-mono">
                        {item.identity.slice(0, 14)}
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-[var(--obs-muted)]">当前时间窗口暂无可点亮的近期链路</div>
              )}
            </div>
          </>
        ) : (
          <>
            {/* 双向 ID 检索表单 */}
            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="输入 frame_id / event_id / alert_id..."
                className="flex-1 min-w-0 hud-select rounded-lg px-2.5 py-1.5 font-mono"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-lg bg-[var(--obs-primary)] text-[var(--obs-primary-fg)] font-semibold cursor-pointer shrink-0"
              >
                点亮
              </button>
            </form>

            {/* 近期典型链路快捷点亮 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[var(--obs-fg)]">
                  {demoMode ? '选择验收样例 · 在画布上点亮路径' : '近期真实链路 · 点击在画布点亮路径'}
                </span>
                {spotlightIdentity && (
                  <button
                    type="button"
                    onClick={clearSpotlight}
                    className="text-[var(--obs-primary)] hover:underline cursor-pointer"
                  >
                    取消高亮
                  </button>
                )}
              </div>
              <div className="space-y-1.5">
                {(recentTraces?.items || []).map((item) => {
                  const active = spotlightIdentity === item.identity
                  return (
                    <button
                      key={item.identity}
                      type="button"
                      onClick={() => activateSpotlight(item.identity)}
                      className={`w-full text-left pill-btn ${active ? 'active' : ''} p-2.5 rounded-xl cursor-pointer space-y-0.5`}
                    >
                      <div className="font-medium text-[var(--obs-fg)] truncate">{item.title}</div>
                      <div className="flex items-center justify-between gap-2 text-[var(--obs-muted)] font-mono">
                        <span className="truncate">{categoryDirectionText(item.category)}</span>
                        <span className="shrink-0">{item.identity.slice(0, 18)}</span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {isLoadingTrace && (
              <div className="p-3 rounded-xl border border-[var(--obs-border)] text-[var(--obs-muted)] text-center">
                正在追溯上下游数据流…
              </div>
            )}

            {traceError && (
              <div className="p-3 rounded-xl border border-[var(--obs-error)]/50 bg-[var(--obs-error)]/10 text-[var(--obs-error)]">
                {traceError}
              </div>
            )}

            {displayedTrace && (
              <div className="space-y-2.5">
                <div className="rounded-xl p-3 border border-[var(--obs-primary)]/40 bg-[var(--obs-primary)]/8 space-y-2">
                  <div className="flex items-center justify-between gap-2 font-mono">
                    <span
                      className="text-[var(--obs-primary)] font-semibold truncate min-w-0"
                      title={displayedTrace.identity}
                    >
                      {displayedTrace.identity}
                    </span>
                    <span className="text-[var(--obs-muted)] shrink-0">
                      {displayedTrace.direction === 'reverse_from_result'
                        ? '反向溯源'
                        : displayedTrace.direction === 'from_event'
                          ? '事件追溯'
                          : '正向追踪'}
                    </span>
                  </div>
                  {displayedTrace.summary.sent_frames === 0 &&
                    displayedTrace.summary.model_requests === 0 && (
                      <div className="text-[var(--obs-muted)]">
                        非视觉来源事件 · 直接进入事件中心（不经过抽帧与视觉模型）
                      </div>
                    )}
                  <div className="flex flex-wrap gap-1.5 font-mono">
                    <span className="px-2 py-0.5 rounded bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-fg)]">
                      送模帧 {displayedTrace.summary.sent_frames}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-fg)]">
                      模型请求 {displayedTrace.summary.model_requests}
                    </span>
                    {displayedTrace.summary.unknown_usage_requests > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-warning)]">
                        未知用量 {displayedTrace.summary.unknown_usage_requests}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[var(--obs-card)] border border-[var(--obs-border)] text-[var(--obs-success)]">
                      {displayedTrace.summary.publish_attempts > 0
                        ? `已发 ${displayedTrace.summary.published_results}/${displayedTrace.summary.publish_attempts}尝试`
                        : '未触发投递'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--obs-fg)]">全链路流转时间轴</span>
                    <span className="font-mono text-[var(--obs-muted)]">
                      共 {displayedTrace.steps.length} 步
                    </span>
                  </div>
                  {displayedTrace.steps.map((st, idx) => {
                    const tone = stepToneColor(st)
                    return (
                      <div
                        key={`${st.fact_id}-${idx}`}
                        className="p-2.5 rounded-xl border border-[var(--obs-card-border)] bg-[var(--obs-card)]/80 space-y-1 overflow-hidden"
                      >
                        <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap">
                          <span className="font-semibold truncate min-w-0" style={{ color: tone }}>
                            {stepKindLabel(st.kind)}
                          </span>
                          <span className="font-mono text-[var(--obs-muted)] shrink-0">
                            {formatShortTime(st.occurred_at)}
                          </span>
                        </div>
                        <div className="text-[var(--obs-fg)]">{st.title}</div>
                        <div className="max-w-full inline-block font-mono px-2 py-0.5 rounded bg-[var(--obs-content)] border border-[var(--obs-border)] text-[var(--obs-muted)] truncate align-bottom">
                          {stepBadgeText(st)}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </aside>
  )
}
