import { useEffect, useState } from 'react'

import { getAccessToken } from '@/api/client'
import {
  consumeSsoCallbackIfPresent,
  hasAttemptedAutoSso,
  hasPendingSsoCallback,
  isSsoConfigured,
  markAutoSsoAttempted,
  redirectToPlatformSso,
} from '@/api/sso'
import { PipelineCanvas } from '@/components/flow/PipelineCanvas'
import { BottomTelemetryDock } from '@/components/hud/BottomTelemetryDock'
import { InspectorDrawer } from '@/components/hud/InspectorDrawer'
import { TopCommandBar } from '@/components/hud/TopCommandBar'
import { useObservabilityData } from '@/hooks/useObservabilityData'
import { useDashboardStore } from '@/store/dashboardStore'

/** HOS 视觉分析与告警数据流监控大屏主页面。 */
export function BigScreenPage() {
  const { demoMode, setDemoMode } = useDashboardStore()
  const [ssoExchanging, setSsoExchanging] = useState<boolean>(() => hasPendingSsoCallback())
  const [ssoMessage, setSsoMessage] = useState<string | null>(null)
  const {
    scopeOptions,
    flow,
    timeseries,
    stageDetail,
    recentTraces,
    spotlightTrace,
    traceError,
    isLoadingTrace,
    integrity,
    liveError,
    authNeeded,
    isFetching,
    refreshAll,
  } = useObservabilityData(ssoExchanging)

  // 启动时检测是否从 hos-platform /#/sso/authorize 单点免登回跳；单飞 Promise 兼容 StrictMode。
  useEffect(() => {
    let active = true
    void consumeSsoCallbackIfPresent().then((result) => {
      if (!active) return
      setSsoExchanging(false)
      if (result.status === 'exchanged') {
        setDemoMode(false)
        setSsoMessage(null)
        refreshAll()
      } else if (result.status === 'failed') {
        setSsoMessage(result.message)
      }
    })
    return () => {
      active = false
    }
  }, [refreshAll, setDemoMode])

  // 实时模式下若无本地令牌且已配置 SSO，首次自动发起单点免登（带防循环标记）。
  useEffect(() => {
    if (demoMode || ssoExchanging || ssoMessage) return
    if (!isSsoConfigured() || getAccessToken() || hasAttemptedAutoSso()) return
    if (authNeeded) {
      markAutoSsoAttempted()
      void redirectToPlatformSso()
    }
  }, [authNeeded, demoMode, ssoExchanging, ssoMessage])

  const quickTraceId = recentTraces?.items[1]?.identity || recentTraces?.items[0]?.identity

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-[var(--obs-bg)] text-[var(--obs-fg)]">
      <TopCommandBar
        flow={flow}
        scopeOptions={scopeOptions}
        authNeeded={authNeeded}
        onRefresh={refreshAll}
        isFetching={isFetching}
      />

      {/* 实时接口异常或免登提示条 */}
      {(!demoMode && liveError) || ssoMessage ? (
        <div className="shrink-0 px-4 py-2 bg-[var(--obs-warning)]/12 border-b border-[var(--obs-warning)]/35 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="text-[var(--obs-fg)]">
            {ssoMessage ||
              (authNeeded
                ? isSsoConfigured()
                  ? '当前未检测到有效主平台会话，请点击右侧按钮发起单点免登，或先切至演示模式查看。'
                  : '当前尚未完成单点免登客户端配置，请在本地环境配置客户端标识与密钥并重启前端服务，或先切至演示模式查看。'
                : `实时观测接口暂不可用：${liveError?.message}`)}
          </span>
          <div className="flex items-center gap-2">
            {authNeeded && isSsoConfigured() && (
              <button
                type="button"
                onClick={() => void redirectToPlatformSso()}
                className="px-2.5 py-1 rounded-lg bg-[var(--obs-primary)] text-[var(--obs-primary-fg)] font-semibold cursor-pointer"
              >
                前往主平台单点免登
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSsoMessage(null)
                setDemoMode(true)
              }}
              className="px-2.5 py-1 rounded-lg border border-[var(--obs-border)] bg-[var(--obs-card)] text-[var(--obs-fg)] cursor-pointer"
            >
              切换演示模式
            </button>
          </div>
        </div>
      ) : null}

        <div className="relative flex-1 min-h-0 flex overflow-hidden">
          <PipelineCanvas flow={flow} spotlight={spotlightTrace} quickTraceId={quickTraceId} />
          <InspectorDrawer
            flow={flow}
            stageDetail={stageDetail}
            recentTraces={recentTraces}
            spotlightTrace={spotlightTrace}
            traceError={traceError}
            isLoadingTrace={isLoadingTrace}
          />
        </div>

        <BottomTelemetryDock
          timeseries={timeseries}
          latencies={flow.latencies}
          integrity={integrity}
        />
    </div>
  )
}
