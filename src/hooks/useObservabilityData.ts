/** 基于 TanStack Query 的 60 秒轮询数据订阅层（实时接口与演示模式无缝切换）。 */

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo } from 'react'

import { ApiClientError } from '@/api/client'
import {
  MOCK_RECENT_TRACES,
  MOCK_SCOPE_OPTIONS,
  MOCK_TRACES,
  buildMockFlow,
  buildMockIntegrity,
  buildMockStageDetail,
  buildMockTimeseries,
} from '@/api/mockData'
import {
  fetchObservabilityFlow,
  fetchObservabilityIntegrity,
  fetchObservabilityTimeseries,
  fetchObservabilityTrace,
  fetchRecentTraces,
  fetchScopeOptions,
  fetchStageDetail,
} from '@/api/observability'
import { useDashboardStore } from '@/store/dashboardStore'
import type { ObservabilityQueryParams } from '@/types/observability'

const POLL_INTERVAL_MS = 60_000

export function useObservabilityData(paused = false) {
  const queryClient = useQueryClient()
  const {
    demoMode,
    demoScenario,
    window: timeWindow,
    tenantId,
    siteId,
    mode,
    sourceScope,
    allTenants,
    selectedNodeId,
    spotlightIdentity,
    flowing,
  } = useDashboardStore()

  const params: ObservabilityQueryParams = useMemo(
    () => ({
      window: timeWindow,
      tenant_id: tenantId || null,
      site_id: siteId || null,
      mode,
      source_scope: sourceScope,
      all_tenants: allTenants,
    }),
    [timeWindow, tenantId, siteId, mode, sourceScope, allTenants],
  )

  const queriesEnabled = demoMode || !paused
  const refetchInterval = !demoMode && !paused && flowing ? POLL_INTERVAL_MS : false

  const scopeQuery = useQuery({
    queryKey: ['obs', 'scope-options', demoMode, allTenants],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode ? Promise.resolve(MOCK_SCOPE_OPTIONS) : fetchScopeOptions(allTenants, signal),
    staleTime: 60_000,
    retry: false,
  })

  const flowQuery = useQuery({
    queryKey: ['obs', 'flow', demoMode, demoScenario, params],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode
        ? Promise.resolve(buildMockFlow(demoScenario, params))
        : fetchObservabilityFlow(params, signal),
    refetchInterval,
    placeholderData: keepPreviousData,
    retry: false,
  })

  const tsQuery = useQuery({
    queryKey: ['obs', 'timeseries', demoMode, demoScenario, params],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode
        ? Promise.resolve(buildMockTimeseries(demoScenario))
        : fetchObservabilityTimeseries(params, 'auto', signal),
    refetchInterval,
    placeholderData: keepPreviousData,
    retry: false,
  })

  const detailQuery = useQuery({
    queryKey: ['obs', 'stage-detail', demoMode, demoScenario, selectedNodeId, params],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode
        ? Promise.resolve(buildMockStageDetail(selectedNodeId, demoScenario, params))
        : fetchStageDetail(selectedNodeId, params, 20, signal),
    refetchInterval,
    placeholderData: keepPreviousData,
    retry: false,
  })

  const recentTracesQuery = useQuery({
    queryKey: ['obs', 'recent-traces', demoMode, params],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode ? Promise.resolve(MOCK_RECENT_TRACES) : fetchRecentTraces(params, 10, signal),
    refetchInterval,
    retry: false,
  })

  const traceQuery = useQuery({
    queryKey: ['obs', 'trace', demoMode, spotlightIdentity, allTenants],
    enabled: queriesEnabled && Boolean(spotlightIdentity),
    queryFn: ({ signal }) => {
      if (!spotlightIdentity) return null
      if (demoMode) {
        const hit = MOCK_TRACES[spotlightIdentity]
        if (!hit) {
          throw new ApiClientError('演示模式未找到该标识，请点选下方预设样例', 404)
        }
        return Promise.resolve(hit)
      }
      return fetchObservabilityTrace(spotlightIdentity, allTenants, signal)
    },
    retry: false,
  })

  const integrityQuery = useQuery({
    queryKey: ['obs', 'integrity', demoMode, demoScenario, params],
    enabled: queriesEnabled,
    queryFn: ({ signal }) =>
      demoMode
        ? Promise.resolve(buildMockIntegrity(demoScenario))
        : fetchObservabilityIntegrity(params, signal),
    refetchInterval,
    placeholderData: keepPreviousData,
    retry: false,
  })

  const refreshAll = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['obs'] })
  }, [queryClient])

  const liveError = !demoMode
    ? (flowQuery.error || scopeQuery.error) instanceof Error
      ? ((flowQuery.error || scopeQuery.error) as Error)
      : null
    : null

  const authNeeded = liveError instanceof ApiClientError && liveError.status === 401

  return {
    scopeOptions: scopeQuery.data,
    flow: flowQuery.data ?? buildMockFlow(demoScenario, params),
    timeseries: tsQuery.data ?? buildMockTimeseries(demoScenario),
    stageDetail: detailQuery.data,
    recentTraces: recentTracesQuery.data,
    spotlightTrace: spotlightIdentity ? (traceQuery.data ?? null) : null,
    traceError: traceQuery.error instanceof Error ? traceQuery.error.message : null,
    isLoadingTrace: traceQuery.isFetching,
    integrity: integrityQuery.data ?? buildMockIntegrity(demoScenario),
    liveError,
    authNeeded,
    isFetching: flowQuery.isFetching || tsQuery.isFetching,
    refreshAll,
  }
}
