import { useEffect, useRef, useState } from 'react'

import { useDashboardStore } from '@/store/dashboardStore'
import type {
  ObservabilityIntegrityResponse,
  ObservabilityTimeseriesResponse,
  StageLatencyMetric,
} from '@/types/observability'
import { formatShortTime } from '@/utils/format'

interface BottomTelemetryDockProps {
  timeseries: ObservabilityTimeseriesResponse
  latencies: StageLatencyMetric[]
  integrity: ObservabilityIntegrityResponse
}

function formatHeartbeatSeen(iso?: string | null, demoFreshSeconds?: number): string {
  if (typeof demoFreshSeconds === 'number') return `${demoFreshSeconds}s前`
  if (!iso) return '--'
  const ts = Date.parse(iso)
  if (!Number.isNaN(ts)) {
    const diffSec = Math.max(0, Math.round((Date.now() - ts) / 1000))
    if (diffSec < 120) return `${diffSec}s前`
  }
  return formatShortTime(iso)
}

function formatLatencyPair(median?: number | null, p95?: number | null): { p50: string; p95: string } {
  if (median == null && p95 == null) return { p50: '--', p95: '' }
  return {
    p50: median != null ? String(Math.round(median)) : '--',
    p95: p95 != null ? `/${Math.round(p95)}ms` : 'ms',
  }
}

/** 大屏底部实时遥测舱（1:1 对齐原型：分层脉冲曲线 + 阶段耗时 + 真实 coverage 心跳舱）。 */
export function BottomTelemetryDock({
  timeseries,
  latencies,
  integrity,
}: BottomTelemetryDockProps) {
  const { demoMode, flowing } = useDashboardStore()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [livePoints, setLivePoints] = useState(() => timeseries.points)
  const [resizeTick, setResizeTick] = useState(0)
  const [demoPulseTick, setDemoPulseTick] = useState(0)

  // 当后端/场景时间序列刷新时同步基线点位。
  useEffect(() => {
    setLivePoints(timeseries.points)
  }, [timeseries])

  // 演示模式且脉冲运行时每 1.5s 柔和滚动推进曲线（避免基线随机漂移放大）。
  useEffect(() => {
    if (!demoMode || !flowing) return
    const timer = window.setInterval(() => {
      setDemoPulseTick((n) => n + 1)
      setLivePoints((prev) => {
        if (prev.length < 2) return prev
        const base = timeseries.points[timeseries.points.length - 1] || prev[prev.length - 1]
        const wave = (amp: number) => 1 - amp / 2 + Math.random() * amp
        return [
          ...prev.slice(1),
          {
            ...base,
            ts: new Date().toISOString(),
            sent_frames: Math.max(1, Math.round((base.sent_frames || 20) * wave(0.14))),
            model_requests: Math.max(1, Math.round((base.model_requests || 36) * wave(0.16))),
            published_results: Math.max(0, Math.round((base.published_results || 2) * wave(0.24))),
          },
        ]
      })
    }, 1500)
    return () => window.clearInterval(timer)
  }, [demoMode, flowing, timeseries])

  // 容器尺寸变化（窗口缩放、右侧透视舱开关）时触发清晰重绘。
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => setResizeTick((n) => n + 1))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const width = Math.max(200, rect.width || 400)
    const height = 68
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    ctx.strokeStyle = 'rgba(30, 46, 77, 0.85)'
    ctx.lineWidth = 1
    ;[18, 42, 62].forEach((y) => {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    })

    if (livePoints.length < 2) return

    // 按原型层次绘制三条曲线：紫色模型调用居上、蓝色已分析帧居中、绿色正式上屏（缺省回退总线发布）居下。
    const reqVals = livePoints.map((p) => p.model_requests)
    const frameVals = livePoints.map((p) => p.sent_frames)
    const hasPlatformSeries = livePoints.some((p) => (p.platform_alarms ?? 0) > 0)
    const alarmVals = livePoints.map((p) => (hasPlatformSeries ? (p.platform_alarms ?? 0) : p.published_results))

    const plotBand = (
      values: number[],
      ceilingMultiplier: number,
      color: string,
      fillAlpha: number,
    ) => {
      const peak = Math.max(1, ...values)
      const maxVal = peak * ceilingMultiplier
      const step = width / (values.length - 1)
      ctx.beginPath()
      values.forEach((v, i) => {
        const x = i * step
        const y = height - 6 - (Math.min(v, maxVal) / maxVal) * (height - 14)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.lineTo(width, height)
      ctx.lineTo(0, height)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.globalAlpha = fillAlpha
      ctx.fill()
      ctx.globalAlpha = 1
    }

    plotBand(reqVals, 1.45, '#a78bfa', 0.14)
    plotBand(frameVals, 1.7, '#38bdf8', 0.16)
    plotBand(alarmVals, 2.1, '#22c55e', 0.18)
  }, [livePoints, resizeTick])

  const latencyMaxMap: Record<string, { max: number; color: string }> = {
    wait_to_model_ms: { max: 3600, color: 'var(--obs-chart-1)' },
    model_request_ms: { max: 6000, color: 'var(--obs-chart-2)' },
    push_to_standard_ms: { max: 1000, color: 'var(--obs-chart-3)' },
    result_to_publish_ms: { max: 500, color: 'var(--obs-chart-4)' },
    mq_to_platform_ms: { max: 500, color: 'var(--obs-chart-5)' },
    platform_review_ms: { max: 10000, color: 'var(--obs-success)' },
  }

  const totalLost = integrity.gaps.reduce((acc, g) => acc + g.lost, 0)
  const integrityBadgeText =
    integrity.status === 'gap_detected'
      ? `存在缺口 (${totalLost} 条)`
      : integrity.status === 'complete'
        ? '心跳完整 · 0 缺口'
        : '心跳待确认'
  const integrityColor =
    integrity.status === 'complete' ? 'var(--obs-success)' : 'var(--obs-warning)'

  return (
    <footer className="shrink-0 z-30 border-t border-[var(--obs-card-border)] bg-[var(--obs-bg)]/92 backdrop-blur-md px-3 sm:px-4 py-2.5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* 左 5 列：实时滚动脉冲吞吐曲线 */}
        <div className="lg:col-span-5 hud-glass hud-corner rounded-xl p-2.5 sm:p-3 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
            <span className="font-semibold text-[var(--obs-fg)]">
              实时数据流脉冲曲线（每分钟吞吐）
            </span>
            <div className="flex items-center gap-3 text-[var(--obs-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-0.5 bg-[var(--obs-chart-1)] inline-block" />已分析帧
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-0.5 bg-[var(--obs-chart-2)] inline-block" />模型调用
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-0.5 bg-[var(--obs-success)] inline-block" />正式上屏
              </span>
            </div>
          </div>
          <canvas ref={canvasRef} height={68} className="w-full block" />
        </div>

        {/* 中 4 列：端到端 6 段对称耗时分布 P50 / P95 */}
        <div className="lg:col-span-4 hud-glass hud-corner rounded-xl p-2.5 sm:p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-[var(--obs-fg)]">各阶段耗时分布 (P50 / P95)</span>
            <span className="text-[var(--obs-muted)]">全链路分段</span>
          </div>
          <div
            className={`grid gap-x-3 gap-y-2 text-xs ${
              latencies.length >= 6 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
          >
            {latencies.map((item, idx) => {
              const cfg = latencyMaxMap[item.stage] || { max: 3000, color: 'var(--obs-primary)' }
              const barColor =
                item.stage === 'model_request_ms' && (item.median_ms ?? 0) > 2000
                  ? 'var(--obs-error)'
                  : cfg.color
              const p50Pct = item.median_ms ? Math.min(100, (item.median_ms / cfg.max) * 100) : 0
              const p95Pct = item.p95_ms ? Math.min(100, (item.p95_ms / cfg.max) * 100) : 0
              const pair = formatLatencyPair(item.median_ms, item.p95_ms)
              const fullWidth =
                latencies.length < 6 && latencies.length % 2 === 1 && idx === latencies.length - 1
              return (
                <div key={item.stage} className={`space-y-0.5 ${fullWidth ? 'col-span-2' : ''}`}>
                  <div className="flex flex-nowrap justify-between gap-1 whitespace-nowrap">
                    <span className="text-[var(--obs-muted)] truncate">{item.label}</span>
                    <span className="mono-num shrink-0">
                      <b className="text-[var(--obs-fg)]">{pair.p50}</b>
                      <span className="text-[var(--obs-muted)]">{pair.p95}</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--obs-border)] relative overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full opacity-35"
                      style={{ width: `${p95Pct}%`, background: barColor }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{ width: `${p50Pct}%`, background: barColor }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* 右 3 列：三服务采集心跳与健康度 */}
        <div className="lg:col-span-3 hud-glass hud-corner rounded-xl p-2.5 sm:p-3 flex flex-col justify-between text-xs">
          <div className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap mb-1">
            <span className="font-semibold text-[var(--obs-fg)] truncate">
              服务采集健康度
            </span>
            <span className="font-mono shrink-0" style={{ color: integrityColor }}>
              {integrityBadgeText}
            </span>
          </div>
          <div className="space-y-1">
            {integrity.heartbeats.map((hb) => {
              const hasGapForHub = integrity.status === 'gap_detected' && hb.service === 'hos-event-hub'
              const demoSec = demoMode
                ? (hb.service === 'hos-analysis' ? 10 : hb.service === 'hos-event-hub' ? 6 : 4) +
                  (demoPulseTick % 5)
                : undefined
              return (
                <div
                  key={hb.service}
                  className="flex flex-nowrap items-center justify-between gap-2 whitespace-nowrap"
                >
                  <span className="font-mono text-[var(--obs-muted)]">{hb.service}</span>
                  <span
                    className="mono-num truncate"
                    style={{
                      color: hasGapForHub || !hb.healthy ? 'var(--obs-warning)' : 'var(--obs-success)',
                    }}
                  >
                    {hasGapForHub
                      ? `▲ 刚恢复 · 曾丢 ${totalLost} 条`
                      : `${hb.healthy ? '● 正常' : '▲ 未接入/滞后'} · ${hb.process_count} 进程 · ${formatHeartbeatSeen(hb.last_seen_at, demoSec)}`}
                  </span>
                </div>
              )
            })}
          </div>
          <div className="mt-1.5 pt-1.5 border-t border-[var(--obs-card-border)] text-[var(--obs-muted)] truncate">
            {integrity.reconcile_hint.needed
              ? '采集曾短暂中断（不影响业务），可按时间段执行补算'
              : '🟢 心跳正常=已确认零产出 · 🟡 Token异常单列 · 🔴 缺口可补算'}
          </div>
        </div>
      </div>
    </footer>
  )
}
