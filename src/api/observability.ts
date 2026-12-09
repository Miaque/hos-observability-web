/** hos-platform 7 个只读观测接口客户端封装。 */

import { apiGet } from '@/api/client'
import type {
  ObservabilityBucket,
  ObservabilityFlowResponse,
  ObservabilityIntegrityResponse,
  ObservabilityNodeId,
  ObservabilityQueryParams,
  ObservabilityScopeOptionsResponse,
  ObservabilityTimeseriesResponse,
  ObservabilityTraceResponse,
  RecentTracesResponse,
  StageDetailResponse,
} from '@/types/observability'

const PREFIX = '/api/v1/operations/observability'

function toQueryRecord(params: ObservabilityQueryParams): Record<string, unknown> {
  return {
    window: params.window,
    tenant_id: params.tenant_id || undefined,
    site_id: params.site_id || undefined,
    mode: params.mode,
    source_scope: params.source_scope,
    all_tenants: params.all_tenants ? 'true' : undefined,
  }
}

export function fetchScopeOptions(
  allTenants = false,
  signal?: AbortSignal,
): Promise<ObservabilityScopeOptionsResponse> {
  return apiGet<ObservabilityScopeOptionsResponse>(
    `${PREFIX}/scope-options`,
    allTenants ? { all_tenants: 'true' } : undefined,
    signal,
  )
}

export function fetchObservabilityFlow(
  params: ObservabilityQueryParams,
  signal?: AbortSignal,
): Promise<ObservabilityFlowResponse> {
  return apiGet<ObservabilityFlowResponse>(`${PREFIX}/flow`, toQueryRecord(params), signal)
}

export function fetchObservabilityTimeseries(
  params: ObservabilityQueryParams,
  bucket: ObservabilityBucket = 'auto',
  signal?: AbortSignal,
): Promise<ObservabilityTimeseriesResponse> {
  return apiGet<ObservabilityTimeseriesResponse>(
    `${PREFIX}/timeseries`,
    { ...toQueryRecord(params), bucket },
    signal,
  )
}

export function fetchStageDetail(
  nodeId: ObservabilityNodeId,
  params: ObservabilityQueryParams,
  limit = 20,
  signal?: AbortSignal,
): Promise<StageDetailResponse> {
  return apiGet<StageDetailResponse>(
    `${PREFIX}/stage-detail/${nodeId}`,
    { ...toQueryRecord(params), limit },
    signal,
  )
}

export function fetchRecentTraces(
  params: ObservabilityQueryParams,
  limit = 10,
  signal?: AbortSignal,
): Promise<RecentTracesResponse> {
  return apiGet<RecentTracesResponse>(
    `${PREFIX}/recent-traces`,
    { ...toQueryRecord(params), limit },
    signal,
  )
}

export function fetchObservabilityTrace(
  identity: string,
  allTenants = false,
  signal?: AbortSignal,
): Promise<ObservabilityTraceResponse> {
  return apiGet<ObservabilityTraceResponse>(
    `${PREFIX}/trace/${encodeURIComponent(identity)}`,
    allTenants ? { all_tenants: 'true' } : undefined,
    signal,
  )
}

export function fetchObservabilityIntegrity(
  params: ObservabilityQueryParams,
  signal?: AbortSignal,
): Promise<ObservabilityIntegrityResponse> {
  return apiGet<ObservabilityIntegrityResponse>(
    `${PREFIX}/integrity`,
    toQueryRecord(params),
    signal,
  )
}
