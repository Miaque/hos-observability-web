import { useEffect, useState } from 'react'

import { isSsoConfigured, redirectToPlatformSso } from '@/api/sso'
import { useDashboardStore } from '@/store/dashboardStore'
import type {
  DemoScenario,
  ObservabilityFlowResponse,
  ObservabilityMode,
  ObservabilityScopeOptionsResponse,
  ObservabilitySourceScope,
  ObservabilityWindow,
} from '@/types/observability'
import { formatClock, formatCount, formatLatency, formatPercent } from '@/utils/format'

interface TopCommandBarProps {
  flow: ObservabilityFlowResponse
  scopeOptions?: ObservabilityScopeOptionsResponse
  authNeeded: boolean
  onRefresh: () => void
  isFetching: boolean
}

const SCENARIO_ITEMS: Array<{ key: DemoScenario; label: string }> = [
  { key: 'normal', label: '常规' },
  { key: 'llm_spike', label: '复核高峰' },
  { key: 'stream_drop', label: '视频中断' },
  { key: 'obs_gap', label: '观测缺口' },
]

/** 大屏顶部指挥栏（1:1 对齐原型视觉密度：健康脉冲 + 4 项北极星 KPI + 紧凑筛选与态势切换）。 */
export function TopCommandBar({
  flow,
  scopeOptions,
  authNeeded,
  onRefresh,
  isFetching,
}: TopCommandBarProps) {
  const {
    demoMode,
    setDemoMode,
    demoScenario,
    setDemoScenario,
    window: timeWindow,
    setWindow,
    tenantId,
    setTenantId,
    siteId,
    setSiteId,
    mode,
    setMode,
    sourceScope,
    setSourceScope,
    inspectorOpen,
    setInspectorOpen,
  } = useDashboardStore()

  const [clock, setClock] = useState(() => formatClock())

  useEffect(() => {
    const id = window.setInterval(() => setClock(formatClock()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const healthColor =
    flow.health.status === 'error'
      ? 'var(--obs-error)'
      : flow.health.status === 'warning'
        ? 'var(--obs-warning)'
        : 'var(--obs-success)'

  const visibleSites = (scopeOptions?.sites || []).filter(
    (s) => !tenantId || s.tenant_id === tenantId,
  )

  return (
    <header className="shrink-0 z-40 px-3 sm:px-4 pt-2.5 pb-2 bg-[var(--obs-bg)]/90 border-b border-[var(--obs-card-border)] backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* 左侧标题与运行态 */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center border border-[var(--obs-primary)]/50 bg-[var(--obs-primary)]/15 text-[var(--obs-primary)] font-mono font-bold text-base shadow-[0_0_16px_-4px_var(--obs-primary)] shrink-0">
            ⚡
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold tracking-wide text-[var(--obs-fg)] truncate">
                HOS PULSE · 视觉分析与告警数据流监控大屏
              </h1>
              <button
                type="button"
                onClick={() => setDemoMode(!demoMode)}
                title={demoMode ? '点击切换至 hos-platform 实时接口' : '点击切换至内置演示数据'}
                className="hidden md:inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border border-[var(--obs-primary)]/40 bg-[var(--obs-primary)]/10 text-[var(--obs-primary)] hover:bg-[var(--obs-primary)]/20 cursor-pointer transition-colors"
              >
                {demoMode ? '演示预览 ⇄ 切实时' : 'hos-platform 实时 ⇄ 切演示'}
              </button>
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium whitespace-nowrap"
                style={{
                  border: `1px solid color-mix(in srgb, ${healthColor} 45%, transparent)`,
                  background: `color-mix(in srgb, ${healthColor} 12%, transparent)`,
                  color: healthColor,
                }}
              >
                <span className="live-dot">
                  <span />
                </span>
                <span>{flow.health.summary}</span>
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[var(--obs-muted)] mt-0.5">
              <span>全链路实时监测</span>
              <span className="hidden sm:inline">·</span>
              <span className="hidden sm:inline">拖拽节点 / 滚轮缩放 / 点击透视 / 溯源聚光灯</span>
              <button
                type="button"
                onClick={onRefresh}
                disabled={isFetching}
                className="text-[var(--obs-primary)] hover:underline cursor-pointer disabled:opacity-50 font-mono"
              >
                {isFetching ? '同步中…' : '↻ 刷新'}
              </button>
            </div>
          </div>
        </div>

        {/* 中央 4 个大屏实时脉冲 KPI 胶囊（1280px+ 即展示，与原型一致） */}
        <div className="hidden xl:flex items-center gap-2.5">
          <div className="px-3 py-1.5 rounded-xl border border-[var(--obs-card-border)] bg-[var(--obs-card)]/90 flex items-center gap-2.5">
            <span className="w-2 h-6 rounded-full bg-[var(--obs-chart-1)]" />
            <div>
              <div className="text-xs text-[var(--obs-muted)] leading-none">已分析关键帧</div>
              <div className="text-sm font-bold mono-num mt-0.5">
                {formatCount(flow.kpis.sent_frames)}{' '}
                <span className="text-xs font-normal text-[var(--obs-chart-1)]">
                  {formatPercent(flow.kpis.frame_conversion_rate, 2)}
                </span>
              </div>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl border border-[var(--obs-card-border)] bg-[var(--obs-card)]/90 flex items-center gap-2.5">
            <span className="w-2 h-6 rounded-full bg-[var(--obs-chart-2)]" />
            <div>
              <div className="text-xs text-[var(--obs-muted)] leading-none">模型调用 · Token 异常</div>
              <div className="text-sm font-bold mono-num mt-0.5">
                {formatCount(flow.kpis.model_requests)}{' '}
                <span className="text-xs font-normal text-[var(--obs-warning)]">
                  · {formatCount(flow.kpis.unknown_usage_requests)}未返回
                </span>
              </div>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl border border-[var(--obs-card-border)] bg-[var(--obs-card)]/90 flex items-center gap-2.5">
            <span className="w-2 h-6 rounded-full bg-[var(--obs-chart-4)]" />
            <div>
              <div className="text-xs text-[var(--obs-muted)] leading-none">规则产出（告警 / 通知）</div>
              <div className="text-sm font-bold mono-num mt-0.5">
                {formatCount(flow.kpis.rule_results)}{' '}
                <span className="text-xs font-normal text-[var(--obs-muted)]">
                  ({formatCount(flow.kpis.alarms)} / {formatCount(flow.kpis.messages)})
                </span>
              </div>
            </div>
          </div>
          <div className="px-3 py-1.5 rounded-xl border border-[var(--obs-card-border)] bg-[var(--obs-card)]/90 flex items-center gap-2.5">
            <span className="w-2 h-6 rounded-full bg-[var(--obs-success)]" />
            <div>
              <div className="text-xs text-[var(--obs-muted)] leading-none">正式上屏 · 触达率</div>
              <div className="text-sm font-bold mono-num mt-0.5 text-[var(--obs-success)]">
                {formatCount(flow.kpis.platform_alarms_created ?? flow.kpis.published_results)}{' '}
                <span className="text-xs font-normal text-[var(--obs-muted)]">
                  {flow.kpis.publish_attempts > 0 ? formatPercent(flow.kpis.publish_rate, 1) : '--'} · P50{' '}
                  {formatLatency(flow.kpis.e2e_median_ms)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：视角 / 维度筛选 / 态势切换 / 抽屉开关 / 时钟 */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="事件源口径"
            value={sourceScope}
            onChange={(e) => setSourceScope(e.target.value as ObservabilitySourceScope)}
            className="hud-select rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="vision">仅视觉分析链路</option>
            <option value="all">全源事件总览 (含其他设备)</option>
          </select>

          <select
            aria-label="时间范围"
            value={timeWindow}
            onChange={(e) => setWindow(e.target.value as ObservabilityWindow)}
            className="hud-select rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="1h">近 1 小时</option>
            <option value="6h">近 6 小时</option>
            <option value="24h">近 24 小时</option>
            <option value="today">今日</option>
            <option value="7d">近 7 天 (日报)</option>
            <option value="30d">近 30 天 (日报)</option>
            <option value="90d">近 90 天 (日报)</option>
            <option value="365d">近 365 天 (日报)</option>
          </select>

          <select
            aria-label="租户筛选"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            className="hud-select rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="">全部租户 (去重)</option>
            {(scopeOptions?.tenants || []).map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          {tenantId && visibleSites.length > 0 && (
            <select
              aria-label="站点筛选"
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="hud-select rounded-lg px-2 py-1.5 text-xs"
            >
              <option value="">全部站点</option>
              {visibleSites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="数据口径模式"
            value={mode}
            onChange={(e) => setMode(e.target.value as ObservabilityMode)}
            className="hud-select rounded-lg px-2 py-1.5 text-xs"
          >
            <option value="realtime">实时业务 (realtime)</option>
            <option value="backfill">历史补算 (backfill)</option>
            <option value="all">全部口径 (all)</option>
          </select>

          {demoMode && (
            <div className="flex items-center gap-1 p-0.5 rounded-lg border border-[var(--obs-border)] bg-[var(--obs-content)]/60">
              {SCENARIO_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setDemoScenario(item.key)}
                  className={`pill-btn ${demoScenario === item.key ? 'active' : ''} px-2 py-1 rounded-md border-0 cursor-pointer`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {!demoMode && authNeeded && isSsoConfigured() && (
            <button
              type="button"
              onClick={() => void redirectToPlatformSso()}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--obs-primary)] text-[var(--obs-primary-fg)] font-semibold cursor-pointer"
            >
              主平台单点免登
            </button>
          )}

          <button
            type="button"
            onClick={() => setInspectorOpen(!inspectorOpen)}
            className={`pill-btn ${inspectorOpen ? 'active' : ''} px-2.5 py-1.5 rounded-lg cursor-pointer font-medium`}
          >
            右侧透视舱
          </button>

          <div className="hidden sm:block mono-num px-2.5 py-1.5 rounded-lg border border-[var(--obs-border)] bg-[var(--obs-content)]/70 text-[var(--obs-fg)]">
            {clock}
          </div>
        </div>
      </div>
    </header>
  )
}
