/** 与 hos-platform /api/v1/operations/observability/* 严格对齐的 TypeScript 契约。 */

export type ObservabilityWindow = '1h' | '6h' | '24h' | 'today' | '7d' | '30d' | '90d' | '365d'
export type ObservabilityMode = 'realtime' | 'backfill' | 'all'
export type ObservabilitySourceScope = 'vision' | 'all'
export type ObservabilityBucket = 'auto' | '1m' | '5m' | '1h' | '1d'
export type DemoScenario = 'normal' | 'llm_spike' | 'stream_drop' | 'obs_gap'

export type ObservabilityNodeId =
  | 'n_cam'
  | 'n_frame'
  | 'n_screen'
  | 'n_review'
  | 'n_detect'
  | 'n_other_src'
  | 'n_ingest'
  | 'n_rule'
  | 'n_mq'
  | 'n_plat_consume'
  | 'n_plat_review'
  | 'n_plat_alarm'
  | 's_skip'
  | 's_nodet'
  | 's_ingerr'
  | 's_rfilt'
  | 's_dlvfail'
  | 's_plat_drop'
  | 's_plat_rej'
  | 's_plat_dedup'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T | null
  meta?: Record<string, unknown> | null
}

export interface ObservabilityQueryParams {
  window: ObservabilityWindow
  tenant_id?: string | null
  site_id?: string | null
  mode: ObservabilityMode
  source_scope: ObservabilitySourceScope
  all_tenants?: boolean
}

export interface ScopeTenantOption {
  id: string
  name: string
}

export interface ScopeSiteOption {
  id: string
  tenant_id: string
  name: string
  expected_camera_count: number
}

export interface ObservabilityScopeOptionsResponse {
  enabled: boolean
  can_view_all_tenants: boolean
  retention: { detail_days: number; daily_days: number }
  tenants: ScopeTenantOption[]
  sites: ScopeSiteOption[]
}

export interface HealthAlertItem {
  level: 'warning' | 'error'
  code: string
  message: string
  node_ids: string[]
  edge_ids: string[]
}

export interface FlowHealthSummary {
  status: 'healthy' | 'warning' | 'error'
  summary: string
  alerts: HealthAlertItem[]
}

export interface FlowKpiSummary {
  candidate_frames: number
  valid_frames: number
  selected_frames: number
  sent_frames: number
  frame_conversion_rate: number
  model_requests: number
  requests_per_frame: number
  prompt_tokens: number
  completion_tokens: number
  unknown_usage_requests: number
  standard_events: number
  non_vision_events: number
  rule_results: number
  alarms: number
  messages: number
  published_results: number
  publish_attempts: number
  publish_rate: number
  platform_consumed?: number
  platform_review_passed?: number
  platform_alarms_created?: number
  e2e_median_ms: number | null
}

export interface FlowNodeMetrics {
  status: 'ok' | 'warn' | 'error' | 'muted'
  primary: number
  secondary: number
  extra: Record<string, unknown>
}

export interface FlowEdgeMetrics {
  id: string
  volume: number
  median_ms: number | null
  p95_ms: number | null
  status: 'ok' | 'warn' | 'error' | 'muted'
  label: string
}

export interface StageLatencyMetric {
  stage: string
  label: string
  median_ms: number | null
  p95_ms: number | null
  sample_count: number
}

export interface ObservabilityFlowResponse {
  data_source: 'realtime_detail' | 'daily'
  source_scope: ObservabilitySourceScope
  refreshed_at: string
  health: FlowHealthSummary
  kpis: FlowKpiSummary
  nodes: Record<string, FlowNodeMetrics>
  edges: FlowEdgeMetrics[]
  latencies: StageLatencyMetric[]
}

export interface TimeseriesPoint {
  ts: string
  sent_frames: number
  model_requests: number
  unknown_usage: number
  standard_events: number
  rule_results: number
  published_results: number
  platform_alarms?: number
}

export interface ObservabilityTimeseriesResponse {
  bucket: '1m' | '5m' | '1h' | '1d'
  data_source: 'realtime_detail' | 'daily'
  points: TimeseriesPoint[]
}

export interface BreakdownEntry {
  key: string
  label: string
  count: number
  extra: Record<string, unknown>
}

export interface StageDetailResponse {
  node_id: ObservabilityNodeId
  title: string
  data_source: 'realtime_detail' | 'daily'
  summary: Record<string, unknown>
  breakdowns: BreakdownEntry[]
  recent_items: Array<Record<string, unknown>>
  notes: string[]
}

export interface RecentTraceItem {
  identity: string
  category:
    | 'alarm'
    | 'screen_stop'
    | 'rule_filtered'
    | 'ingest_failure'
    | 'platform_alarm'
    | 'platform_rejected'
    | 'platform_dropped'
  title: string
  occurred_at: string
  summary: string
}

export interface RecentTracesResponse {
  items: RecentTraceItem[]
}

export interface TraceCameraRef {
  camera_id: string
  label: string
  site_name?: string | null
}

export interface TraceSummary {
  sent_frames: number
  model_requests: number
  unknown_usage_requests: number
  standard_events: number
  rule_results: number
  publish_attempts: number
  published_results: number
  cameras: TraceCameraRef[]
}

export interface TraceStepItem {
  occurred_at: string
  kind: string
  service: 'hos-analysis' | 'hos-event-hub' | 'hos-platform'
  node_id: string
  fact_id: string
  outcome: string | null
  title: string
  meta: Record<string, unknown>
}

export interface ObservabilityTraceResponse {
  identity: string
  direction: 'forward_from_frame' | 'reverse_from_result' | 'from_event'
  summary: TraceSummary
  highlight_nodes: string[]
  highlight_edges: string[]
  steps: TraceStepItem[]
}

export interface ServiceHeartbeatItem {
  service: 'hos-analysis' | 'hos-event-hub' | 'hos-platform'
  last_seen_at: string | null
  healthy: boolean
  process_count: number
}

export interface CoverageGapItem {
  writer: string
  started_at: string
  until: string | null
  lost: number
}

export interface ObservabilityIntegrityResponse {
  status: 'complete' | 'degraded' | 'gap_detected'
  heartbeats: ServiceHeartbeatItem[]
  gaps: CoverageGapItem[]
  unknown_usage_requests: number
  reconcile_hint: {
    needed: boolean
    suggested_start: string | null
    suggested_end: string | null
  }
}
