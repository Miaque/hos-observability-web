/** 内置 4 态势 + 5 链路聚光灯演示数据，严格对齐后端接口契约（支持无后端预览与联调对照）。 */

import type {
  DemoScenario,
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
import { formatCount } from '@/utils/format'

export const MOCK_SCOPE_OPTIONS: ObservabilityScopeOptionsResponse = {
  enabled: true,
  can_view_all_tenants: true,
  retention: { detail_days: 30, daily_days: 365 },
  tenants: [
    { id: 'tenant-ec-01', name: '华东智慧园区' },
    { id: 'tenant-sc-02', name: '华南物流枢纽' },
  ],
  sites: [
    { id: 'site-a', tenant_id: 'tenant-ec-01', name: 'A区北门主入口', expected_camera_count: 8 },
    { id: 'site-b', tenant_id: 'tenant-ec-01', name: 'B区货运装卸港', expected_camera_count: 10 },
    { id: 'site-c', tenant_id: 'tenant-sc-02', name: 'C区消防主通道', expected_camera_count: 6 },
  ],
}

interface ScenarioSeed {
  healthStatus: 'healthy' | 'warning' | 'error'
  healthSummary: string
  alertBanner?: string
  alertCode?: string
  alertNodes?: string[]
  alertEdges?: string[]
  onlineCams: number
  interrupted: number
  cand: number
  valid: number
  selected: number
  sent: number
  skip: number
  screenReqs: number
  reviewReqs: number
  reviewFrames: number
  reviewRetries: number
  unknownUsage: number
  modelErrors: number
  promptTokens: number
  completionTokens: number
  detections: number
  stdEvents: number
  nonVisionEvents: number
  dupEvents: number
  ingestFail: number
  ruleMatches: number
  results: number
  alarms: number
  messages: number
  merged: number
  ruleFilt: number
  published: number
  attempts: number
  prePublishFail: number
  waitP50: number
  waitP95: number
  llmP50: number
  llmP95: number
  pushP50: number
  pushP95: number
  pubP50: number
  pubP95: number
  gapLost: number
}

const SEEDS: Record<DemoScenario, ScenarioSeed> = {
  normal: {
    healthStatus: 'healthy',
    healthSummary: '全链路畅通 · 观测完整',
    onlineCams: 24,
    interrupted: 0,
    cand: 148200,
    valid: 142890,
    selected: 1310,
    sent: 1248,
    skip: 62,
    screenReqs: 1248,
    reviewReqs: 946,
    reviewFrames: 262,
    reviewRetries: 38,
    unknownUsage: 12,
    modelErrors: 5,
    promptTokens: 3240000,
    completionTokens: 580000,
    detections: 74,
    stdEvents: 56,
    nonVisionEvents: 184,
    dupEvents: 15,
    ingestFail: 3,
    ruleMatches: 51,
    results: 42,
    alarms: 29,
    messages: 13,
    merged: 9,
    ruleFilt: 14,
    published: 41,
    attempts: 46,
    prePublishFail: 1,
    waitP50: 310,
    waitP95: 920,
    llmP50: 1360,
    llmP95: 3180,
    pushP50: 128,
    pushP95: 385,
    pubP50: 42,
    pubP95: 135,
    gapLost: 0,
  },
  llm_spike: {
    healthStatus: 'warning',
    healthSummary: '复核重试高峰 · 业务降级推进',
    alertBanner:
      '⚡ 模型复核重试升高至 2.48×/帧，87 次超时请求已记入 unknown_usage（用量未知），抽帧与告警主链路未阻塞。',
    alertCode: 'MODEL_UNKNOWN_USAGE_HIGH',
    alertNodes: ['n_review'],
    alertEdges: ['e_scr_rev', 'e_rev_det'],
    onlineCams: 24,
    interrupted: 0,
    cand: 152400,
    valid: 147100,
    selected: 1580,
    sent: 1412,
    skip: 168,
    screenReqs: 1412,
    reviewReqs: 2090,
    reviewFrames: 370,
    reviewRetries: 246,
    unknownUsage: 87,
    modelErrors: 41,
    promptTokens: 5420000,
    completionTokens: 890000,
    detections: 96,
    stdEvents: 78,
    nonVisionEvents: 192,
    dupEvents: 21,
    ingestFail: 4,
    ruleMatches: 68,
    results: 53,
    alarms: 38,
    messages: 15,
    merged: 12,
    ruleFilt: 18,
    published: 52,
    attempts: 63,
    prePublishFail: 1,
    waitP50: 1120,
    waitP95: 3450,
    llmP50: 3240,
    llmP95: 5840,
    pushP50: 145,
    pushP95: 420,
    pubP50: 56,
    pubP95: 190,
    gapLost: 0,
  },
  stream_drop: {
    healthStatus: 'error',
    healthSummary: '3 路视频输入中断 · 待排查接入',
    alertBanner:
      '⚠ B区货运装卸港 3 路预期运行摄像头触发 input_interruption（连续 14 分钟无帧）。仅标示接入链路待排查，不等同摄像机断电。',
    alertCode: 'INPUT_INTERRUPTION',
    alertNodes: ['n_cam', 'n_frame'],
    alertEdges: ['e_cam_frame'],
    onlineCams: 21,
    interrupted: 3,
    cand: 112600,
    valid: 108400,
    selected: 980,
    sent: 942,
    skip: 38,
    screenReqs: 942,
    reviewReqs: 698,
    reviewFrames: 198,
    reviewRetries: 18,
    unknownUsage: 6,
    modelErrors: 2,
    promptTokens: 2380000,
    completionTokens: 410000,
    detections: 52,
    stdEvents: 41,
    nonVisionEvents: 165,
    dupEvents: 9,
    ingestFail: 2,
    ruleMatches: 39,
    results: 31,
    alarms: 21,
    messages: 10,
    merged: 6,
    ruleFilt: 11,
    published: 31,
    attempts: 33,
    prePublishFail: 0,
    waitP50: 260,
    waitP95: 780,
    llmP50: 1290,
    llmP95: 2940,
    pushP50: 119,
    pushP95: 340,
    pubP50: 39,
    pubP95: 120,
    gapLost: 0,
  },
  obs_gap: {
    healthStatus: 'warning',
    healthSummary: '业务畅通 · 存在观测写入缺口',
    alertBanner:
      '🛡 观测库写入出现短暂 coverage_gap（丢失 238 条观测事实），业务告警投递零中断；恢复后可运行 reconcile_observations 按主键幂等补算。',
    alertCode: 'COVERAGE_GAP',
    alertNodes: ['n_ingest', 'n_rule'],
    alertEdges: ['e_det_ing', 'e_ing_rule'],
    onlineCams: 24,
    interrupted: 0,
    cand: 146800,
    valid: 141200,
    selected: 1295,
    sent: 1236,
    skip: 59,
    screenReqs: 1236,
    reviewReqs: 932,
    reviewFrames: 256,
    reviewRetries: 31,
    unknownUsage: 14,
    modelErrors: 6,
    promptTokens: 3190000,
    completionTokens: 565000,
    detections: 71,
    stdEvents: 49,
    nonVisionEvents: 178,
    dupEvents: 12,
    ingestFail: 2,
    ruleMatches: 45,
    results: 37,
    alarms: 26,
    messages: 11,
    merged: 8,
    ruleFilt: 12,
    published: 36,
    attempts: 40,
    prePublishFail: 1,
    waitP50: 320,
    waitP95: 950,
    llmP50: 1380,
    llmP95: 3210,
    pushP50: 132,
    pushP95: 405,
    pubP50: 44,
    pubP95: 142,
    gapLost: 238,
  },
}

function scaleFactor(params: ObservabilityQueryParams): number {
  let f = 1
  if (params.tenant_id === 'tenant-ec-01') f *= 0.68
  if (params.tenant_id === 'tenant-sc-02') f *= 0.32
  if (params.site_id === 'site-a') f *= 0.35
  if (params.site_id === 'site-b') f *= 0.42
  if (params.site_id === 'site-c') f *= 0.23
  if (params.mode === 'backfill') f *= 0.16
  if (params.window === '6h') f *= 4.8
  if (params.window === '24h' || params.window === 'today') f *= 12
  if (params.window === '7d') f *= 68
  if (params.window === '30d') f *= 210
  if (params.window === '90d') f *= 620
  if (params.window === '365d') f *= 2100
  return f
}

export function buildMockFlow(
  scenario: DemoScenario,
  params: ObservabilityQueryParams,
): ObservabilityFlowResponse {
  const seed = SEEDS[scenario]
  const f = scaleFactor(params)
  const s = (n: number) => Math.max(0, Math.round(n * f))

  const cand = s(seed.cand)
  const valid = s(seed.valid)
  const selected = s(seed.selected)
  const sent = Math.max(1, s(seed.sent))
  const skip = s(seed.skip)
  const screenReqs = s(seed.screenReqs)
  const reviewReqs = s(seed.reviewReqs)
  const reviewFrames = s(seed.reviewFrames)
  const totalReqs = screenReqs + reviewReqs
  const unknownUsage = s(seed.unknownUsage)
  const detections = s(seed.detections)
  const screenStop = Math.max(0, sent - reviewFrames)
  const reviewReject = Math.max(0, reviewFrames - detections)
  const noDetect = screenStop + reviewReject

  const nonVision = s(seed.nonVisionEvents)
  const extraRes = params.source_scope === 'all' ? s(62) : 0
  const extraPub = params.source_scope === 'all' ? s(61) : 0
  const stdEvents = s(seed.stdEvents) + (params.source_scope === 'all' ? nonVision : 0)
  const results = s(seed.results) + extraRes
  const alarms = s(seed.alarms) + Math.round(extraRes * 0.7)
  const messages = Math.max(0, results - alarms)
  const published = Math.min(results, s(seed.published) + extraPub)
  const attempts = Math.max(published, s(seed.attempts) + extraPub)
  const dupEvents = s(seed.dupEvents)
  const ingestFail = s(seed.ingestFail)
  const ruleFilt = s(seed.ruleFilt)
  const preFail = s(seed.prePublishFail)

  // hos-platform P0 前三阶段演示数据（消费接纳 → 人工/免审门禁 → 正式落库与去重合并）
  const pconDrop = Math.max(0, Math.round(published * 0.02))
  const pconAccepted = Math.max(0, published - pconDrop)
  const pconDirect = Math.min(pconAccepted, messages)
  const pconToReview = Math.max(0, pconAccepted - pconDirect)
  const prevRejected = Math.round(pconToReview * 0.14)
  const prevPending = Math.round(pconToReview * 0.08)
  const prevPassed = Math.max(0, pconToReview - prevRejected - prevPending)
  const prevBypassed = Math.round(prevPassed * 0.65)
  const prevApproved = Math.max(0, prevPassed - prevBypassed)
  const palmTotalIn = pconDirect + prevPassed
  const palmDedup = Math.round(palmTotalIn * 0.12)
  const palmCreated = Math.max(0, palmTotalIn - palmDedup)
  const palmMessages = Math.min(palmCreated, pconDirect)
  const palmAlarms = Math.max(0, palmCreated - palmMessages)
  const pconP50 = 24
  const pconP95 = 78

  const alerts =
    seed.alertCode && seed.alertNodes && seed.alertEdges
      ? [
          {
            level: seed.healthStatus === 'error' ? ('error' as const) : ('warning' as const),
            code: seed.alertCode,
            message: seed.alertBanner || seed.healthSummary,
            node_ids: seed.alertNodes,
            edge_ids: seed.alertEdges,
          },
        ]
      : []

  const dataSource = params.window === '90d' || params.window === '365d' ? 'daily' : 'realtime_detail'

  return {
    data_source: dataSource,
    source_scope: params.source_scope,
    refreshed_at: new Date().toISOString(),
    health: {
      status: seed.healthStatus,
      summary: seed.healthSummary,
      alerts,
    },
    kpis: {
      candidate_frames: cand,
      valid_frames: valid,
      selected_frames: selected,
      sent_frames: sent,
      frame_conversion_rate: Number((sent / Math.max(1, cand)).toFixed(4)),
      model_requests: totalReqs,
      requests_per_frame: Number((totalReqs / sent).toFixed(2)),
      prompt_tokens: s(seed.promptTokens),
      completion_tokens: s(seed.completionTokens),
      unknown_usage_requests: unknownUsage,
      standard_events: stdEvents,
      non_vision_events: nonVision,
      rule_results: results,
      alarms,
      messages,
      published_results: published,
      publish_attempts: attempts,
      publish_rate: Number((published / Math.max(1, results)).toFixed(4)),
      platform_consumed: pconAccepted,
      platform_review_passed: prevPassed,
      platform_alarms_created: palmCreated,
      e2e_median_ms: seed.waitP50 + seed.llmP50 + seed.pushP50 + seed.pubP50 + pconP50,
    },
    nodes: {
      n_cam: {
        status: seed.interrupted > 0 ? 'error' : 'ok',
        primary: seed.onlineCams,
        secondary: 24,
        extra: { interrupted: seed.interrupted },
      },
      n_frame: {
        status: seed.interrupted > 0 ? 'error' : 'ok',
        primary: sent,
        secondary: selected,
        extra: { candidate: cand, valid, admitted: sent, wait_p50_ms: seed.waitP50 },
      },
      n_screen: {
        status: 'ok',
        primary: screenReqs,
        secondary: sent,
        extra: { unknown_usage: Math.round(unknownUsage * 0.15) },
      },
      n_review: {
        status: scenario === 'llm_spike' ? 'warn' : 'ok',
        primary: reviewReqs,
        secondary: reviewFrames,
        extra: {
          total_requests: totalReqs,
          requests_per_frame: Number((totalReqs / sent).toFixed(2)),
          retries: s(seed.reviewRetries),
          unknown_usage: unknownUsage,
          errors: s(seed.modelErrors),
        },
      },
      n_detect: { status: 'ok', primary: detections, secondary: 0, extra: {} },
      n_other_src: { status: 'ok', primary: nonVision, secondary: 0, extra: {} },
      n_ingest: {
        status: seed.gapLost > 0 ? 'warn' : 'ok',
        primary: stdEvents,
        secondary: nonVision,
        extra: { push_p50_ms: seed.pushP50, gap_count: seed.gapLost > 0 ? 1 : 0 },
      },
      n_rule: {
        status: 'ok',
        primary: results,
        secondary: s(seed.ruleMatches),
        extra: { alarms, messages, multi_source_merged: s(seed.merged) },
      },
      n_mq: {
        status: attempts > published ? 'ok' : 'ok',
        primary: published,
        secondary: results,
        extra: { attempts, failed_attempts: Math.max(0, attempts - published), publish_p50_ms: seed.pubP50 },
      },
      s_skip: { status: 'muted', primary: skip, secondary: Math.max(0, cand - selected), extra: {} },
      s_nodet: {
        status: 'muted',
        primary: noDetect,
        secondary: 0,
        extra: { screen_stop: screenStop, review_reject: reviewReject },
      },
      s_ingerr: { status: ingestFail > 0 ? 'error' : 'muted', primary: ingestFail, secondary: dupEvents, extra: {} },
      s_rfilt: {
        status: 'muted',
        primary: ruleFilt,
        secondary: 0,
        extra: { by_reason: { region: Math.round(ruleFilt * 0.5), time: Math.round(ruleFilt * 0.29), condition: Math.max(0, ruleFilt - Math.round(ruleFilt * 0.79)) } },
      },
      s_dlvfail: { status: preFail > 0 ? 'error' : 'muted', primary: preFail, secondary: 0, extra: {} },
      n_plat_consume: {
        status: pconDrop > 0 ? 'warn' : 'ok',
        primary: pconAccepted,
        secondary: pconToReview,
        extra: {
          to_review: pconToReview,
          direct_persist: pconDirect,
          rejected: 0,
          dropped: pconDrop,
          requeued: 0,
          consume_p50_ms: pconP50,
        },
      },
      n_plat_review: {
        status: 'ok',
        primary: prevPassed,
        secondary: prevPending,
        extra: {
          bypassed: prevBypassed,
          approved: prevApproved,
          pending: prevPending,
          merged: Math.round(pconToReview * 0.05),
          rejected: prevRejected,
          review_p50_ms: 820,
        },
      },
      n_plat_alarm: {
        status: 'ok',
        primary: palmCreated,
        secondary: palmDedup,
        extra: { alarms: palmAlarms, messages: palmMessages, dedup_merged: palmDedup },
      },
      s_plat_drop: {
        status: pconDrop > 0 ? 'error' : 'muted',
        primary: pconDrop,
        secondary: 0,
        extra: { rejected: 0, dropped: pconDrop, requeued: 0 },
      },
      s_plat_rej: {
        status: 'muted',
        primary: prevRejected,
        secondary: 0,
        extra: { by_reason: { false_alarm: prevRejected } },
      },
      s_plat_dedup: {
        status: 'muted',
        primary: palmDedup,
        secondary: Math.round(pconToReview * 0.05),
        extra: {},
      },
    },
    edges: [
      {
        id: 'e_cam_frame',
        volume: cand,
        median_ms: null,
        p95_ms: null,
        status: seed.interrupted > 0 ? 'error' : 'ok',
        label: seed.interrupted > 0 ? `${seed.interrupted}路无帧中断` : `${formatCount(cand)} 候选帧`,
      },
      {
        id: 'e_frame_scr',
        volume: sent,
        median_ms: seed.waitP50,
        p95_ms: seed.waitP95,
        status: 'ok',
        label: `${formatCount(sent)} 送模 · ${seed.waitP50}ms`,
      },
      {
        id: 'e_scr_rev',
        volume: reviewFrames,
        median_ms: null,
        p95_ms: null,
        status: scenario === 'llm_spike' ? 'warn' : 'ok',
        label: scenario === 'llm_spike' ? `复核+重试 ${formatCount(reviewReqs)}次` : `候选进复核 ${formatCount(reviewFrames)}帧`,
      },
      {
        id: 'e_rev_det',
        volume: detections,
        median_ms: seed.llmP50,
        p95_ms: seed.llmP95,
        status: scenario === 'llm_spike' ? 'warn' : 'ok',
        label: `${formatCount(detections)} 组检出`,
      },
      {
        id: 'e_det_ing',
        volume: detections,
        median_ms: seed.pushP50,
        p95_ms: seed.pushP95,
        status: seed.gapLost > 0 ? 'warn' : 'ok',
        label: seed.gapLost > 0 ? '观测缺口(可补算)' : `推送→标准 ${seed.pushP50}ms`,
      },
      {
        id: 'e_ing_rule',
        volume: stdEvents,
        median_ms: null,
        p95_ms: null,
        status: seed.gapLost > 0 ? 'warn' : 'ok',
        label: `${formatCount(stdEvents)} 标准事件`,
      },
      {
        id: 'e_rule_mq',
        volume: results,
        median_ms: seed.pubP50,
        p95_ms: seed.pubP95,
        status: 'ok',
        label: `${formatCount(results)} 结果 · ${seed.pubP50}ms`,
      },
      {
        id: 'e_other_ing',
        volume: nonVision,
        median_ms: null,
        p95_ms: null,
        status: 'ok',
        label: `+${formatCount(nonVision)} 非视觉事件`,
      },
      {
        id: 'e_frame_skip',
        volume: skip,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `静默/淘汰 ${formatCount(skip)}`,
      },
      {
        id: 'e_scr_nodet',
        volume: screenStop,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `初筛直停 ${formatCount(screenStop)}帧`,
      },
      {
        id: 'e_rev_nodet',
        volume: reviewReject,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `复核驳回 ${formatCount(reviewReject)}帧`,
      },
      {
        id: 'e_ing_err',
        volume: dupEvents + ingestFail,
        median_ms: null,
        p95_ms: null,
        status: ingestFail > 0 ? 'error' : 'muted',
        label: `重复${dupEvents} / 败${ingestFail}`,
      },
      {
        id: 'e_rule_filt',
        volume: ruleFilt,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `拦截 ${ruleFilt} 条`,
      },
      {
        id: 'e_mq_fail',
        volume: preFail,
        median_ms: null,
        p95_ms: null,
        status: preFail > 0 ? 'error' : 'muted',
        label: `发送前失败 ${preFail}`,
      },
      {
        id: 'e_mq_pcon',
        volume: pconAccepted + pconDrop,
        median_ms: pconP50,
        p95_ms: pconP95,
        status: pconDrop > 0 ? 'warn' : 'ok',
        label: `平台接收 ${formatCount(pconAccepted)} · ${pconP50}ms`,
      },
      {
        id: 'e_pcon_drop',
        volume: pconDrop,
        median_ms: null,
        p95_ms: null,
        status: pconDrop > 0 ? 'error' : 'muted',
        label: `拒收/丢弃 ${pconDrop} · 重试 0`,
      },
      {
        id: 'e_pcon_prev',
        volume: pconToReview,
        median_ms: null,
        p95_ms: null,
        status: 'ok',
        label: `进审核 ${formatCount(pconToReview)}`,
      },
      {
        id: 'e_prev_rej',
        volume: prevRejected,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `审核驳回 ${formatCount(prevRejected)}`,
      },
      {
        id: 'e_prev_palm',
        volume: prevPassed,
        median_ms: 820,
        p95_ms: 4200,
        status: 'ok',
        label: `审核放行 ${formatCount(prevPassed)}`,
      },
      {
        id: 'e_pcon_palm',
        volume: pconDirect,
        median_ms: null,
        p95_ms: null,
        status: 'ok',
        label: `消息/直入 ${formatCount(pconDirect)}`,
      },
      {
        id: 'e_palm_dedup',
        volume: palmDedup,
        median_ms: null,
        p95_ms: null,
        status: 'muted',
        label: `重复合并 ${formatCount(palmDedup)}`,
      },
    ],
    latencies: [
      { stage: 'wait_to_model_ms', label: '抽帧等待', median_ms: seed.waitP50, p95_ms: seed.waitP95, sample_count: sent },
      { stage: 'model_request_ms', label: '模型推理', median_ms: seed.llmP50, p95_ms: seed.llmP95, sample_count: totalReqs },
      { stage: 'push_to_standard_ms', label: '事件标准化', median_ms: seed.pushP50, p95_ms: seed.pushP95, sample_count: stdEvents },
      { stage: 'result_to_publish_ms', label: '总线投递', median_ms: seed.pubP50, p95_ms: seed.pubP95, sample_count: published },
      { stage: 'mq_to_platform_ms', label: '平台接收', median_ms: pconP50, p95_ms: pconP95, sample_count: pconAccepted },
      { stage: 'platform_review_ms', label: '审核耗时', median_ms: 820, p95_ms: 4200, sample_count: prevPassed },
    ],
  }
}

export function buildMockTimeseries(scenario: DemoScenario): ObservabilityTimeseriesResponse {
  const seed = SEEDS[scenario]
  const now = Date.now()
  const points = Array.from({ length: 28 }, (_, i) => {
    const wave = Math.sin(i * 0.45)
    const sent = Math.max(100, Math.round(seed.sent * (0.92 + wave * 0.11)))
    const reqs = Math.max(sent, Math.round((seed.screenReqs + seed.reviewReqs) * (0.93 + Math.sin(i * 0.45 + 0.5) * 0.12)))
    const res = Math.max(6, Math.round(seed.results * (0.86 + Math.sin(i * 0.5) * 0.18)))
    return {
      ts: new Date(now - (27 - i) * 60_000).toISOString(),
      sent_frames: sent,
      model_requests: reqs,
      unknown_usage: scenario === 'llm_spike' ? Math.max(0, Math.round(2 + wave * 2)) : 0,
      standard_events: Math.max(res, Math.round(res * 1.35)),
      rule_results: res,
      published_results: res,
      platform_alarms: Math.max(4, Math.round(res * 0.85)),
    }
  })
  return { bucket: '1m', data_source: 'realtime_detail', points }
}

export function buildMockIntegrity(scenario: DemoScenario): ObservabilityIntegrityResponse {
  const now = Date.now()
  const seed = SEEDS[scenario]
  const hasGap = seed.gapLost > 0
  return {
    status: hasGap ? 'gap_detected' : 'complete',
    heartbeats: [
      { service: 'hos-analysis', last_seen_at: new Date(now - 12_000).toISOString(), healthy: true, process_count: 2 },
      { service: 'hos-event-hub', last_seen_at: new Date(now - 8_000).toISOString(), healthy: true, process_count: 2 },
      { service: 'hos-platform', last_seen_at: new Date(now - 5_000).toISOString(), healthy: true, process_count: 2 },
    ],
    gaps: hasGap
      ? [
          {
            writer: 'event_hub_writer',
            started_at: new Date(now - 15 * 60_000).toISOString(),
            until: new Date(now - 12 * 60_000).toISOString(),
            lost: seed.gapLost,
          },
        ]
      : [],
    unknown_usage_requests: seed.unknownUsage,
    reconcile_hint: hasGap
      ? {
          needed: true,
          suggested_start: '2026-12-03 13:00:00',
          suggested_end: '2026-12-03 15:00:00',
        }
      : { needed: false, suggested_start: null, suggested_end: null },
  }
}

export const MOCK_TRACES: Record<string, ObservabilityTraceResponse> = {
  'frm_20261203_091422_a8f1': {
    identity: 'frm_20261203_091422_a8f1',
    direction: 'forward_from_frame',
    summary: {
      sent_frames: 1,
      model_requests: 3,
      unknown_usage_requests: 1,
      standard_events: 1,
      rule_results: 1,
      publish_attempts: 2,
      published_results: 1,
      cameras: [{ camera_id: 'cam-02', label: '通道-CAM02', site_name: 'A区北门主入口' }],
    },
    highlight_nodes: ['n_cam', 'n_frame', 'n_screen', 'n_review', 'n_detect', 'n_ingest', 'n_rule', 'n_mq', 'n_plat_consume', 'n_plat_review', 'n_plat_alarm'],
    highlight_edges: ['e_cam_frame', 'e_frame_scr', 'e_scr_rev', 'e_rev_det', 'e_det_ing', 'e_ing_rule', 'e_rule_mq', 'e_mq_pcon', 'e_pcon_prev', 'e_prev_palm'],
    steps: [
      { occurred_at: '2026-12-03T13:51:04.110+08:00', kind: 'selected_frame', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'frm_20261203_091422_a8f1', outcome: 'scene_change', title: '场景变化选中帧', meta: { site: 'A区北门主入口' } },
      { occurred_at: '2026-12-03T13:51:04.390+08:00', kind: 'frame_admission', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'tsk_8819c', outcome: 'queued', title: '正式接纳为检测任务 (等待 280ms)', meta: {} },
      { occurred_at: '2026-12-03T13:51:04.410+08:00', kind: 'model_request', service: 'hos-analysis', node_id: 'n_screen', fact_id: 'req_10a1', outcome: 'ok', title: '模型快速初筛完成', meta: { prompt_tokens: 1420, completion_tokens: 186 } },
      { occurred_at: '2026-12-03T13:51:05.170+08:00', kind: 'model_request', service: 'hos-analysis', node_id: 'n_review', fact_id: 'req_10a2', outcome: 'unknown_usage', title: '二次复核超时 · Token 未返回', meta: { unknown_usage: '+1' } },
      { occurred_at: '2026-12-03T13:51:07.820+08:00', kind: 'model_request', service: 'hos-analysis', node_id: 'n_review', fact_id: 'req_10a3', outcome: 'ok', title: '二次复核重试成功', meta: { prompt_tokens: 2680, completion_tokens: 340 } },
      { occurred_at: '2026-12-03T13:51:08.840+08:00', kind: 'detection', service: 'hos-analysis', node_id: 'n_detect', fact_id: 'det_grp_7741', outcome: 'published', title: '检出汇总并上报事件中心', meta: { group_key: 'det_grp_7741' } },
      { occurred_at: '2026-12-03T13:51:08.965+08:00', kind: 'standard_event', service: 'hos-event-hub', node_id: 'n_ingest', fact_id: 'std_evt_99201', outcome: 'created', title: '标准化入库 (125ms)', meta: { event_id: 'std_evt_99201' } },
      { occurred_at: '2026-12-03T13:51:09.020+08:00', kind: 'rule_result', service: 'hos-event-hub', node_id: 'n_rule', fact_id: 'alt_55012', outcome: 'alarm', title: '命中规则生成告警', meta: { alert_id: 'alt_55012' } },
      { occurred_at: '2026-12-03T13:51:09.060+08:00', kind: 'alert_publish_attempt', service: 'hos-event-hub', node_id: 'n_mq', fact_id: 'att_01', outcome: 'failed', title: '告警总线首次投递瞬断', meta: { published: false } },
      { occurred_at: '2026-12-03T13:51:09.280+08:00', kind: 'alert_publish_attempt', service: 'hos-event-hub', node_id: 'n_mq', fact_id: 'att_02', outcome: 'published', title: '二次重试投递成功 (业务去重计 1)', meta: { published: true } },
      { occurred_at: '2026-12-03T13:51:09.302+08:00', kind: 'platform_alarm_consume', service: 'hos-platform', node_id: 'n_plat_consume', fact_id: 'pcon_55012', outcome: 'to_review', title: '主平台接收并进入审核门禁 (22ms)', meta: { alert_id: 'alt_55012' } },
      { occurred_at: '2026-12-03T13:51:09.318+08:00', kind: 'platform_alarm_review', service: 'hos-platform', node_id: 'n_plat_review', fact_id: 'rev_55012:bypassed', outcome: 'bypassed', title: '命中免审规则自动放行', meta: { review_id: 'rev_55012' } },
      { occurred_at: '2026-12-03T13:51:09.335+08:00', kind: 'platform_alarm_persist', service: 'hos-platform', node_id: 'n_plat_alarm', fact_id: 'alm_90012:created', outcome: 'created_alarm', title: '正式告警入库并实时推送大屏', meta: { alarm_id: 'alm_90012' } },
    ],
  },
  alt_55089: {
    identity: 'alt_55089',
    direction: 'reverse_from_result',
    summary: {
      sent_frames: 2,
      model_requests: 4,
      unknown_usage_requests: 0,
      standard_events: 2,
      rule_results: 1,
      publish_attempts: 1,
      published_results: 1,
      cameras: [
        { camera_id: 'cam-01', label: '通道-CAM01', site_name: 'A区北门主入口' },
        { camera_id: 'cam-03', label: '通道-CAM03', site_name: 'A区北门主入口' },
      ],
    },
    highlight_nodes: ['n_cam', 'n_frame', 'n_screen', 'n_review', 'n_detect', 'n_ingest', 'n_rule', 'n_mq'],
    highlight_edges: ['e_cam_frame', 'e_frame_scr', 'e_scr_rev', 'e_rev_det', 'e_det_ing', 'e_ing_rule', 'e_rule_mq'],
    steps: [
      { occurred_at: '2026-12-03T13:44:10.200+08:00', kind: 'selected_frame', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'frm_cam01_401', outcome: 'selected', title: '来源支路 A · 通道-CAM01', meta: { event_id: 'std_evt_88101' } },
      { occurred_at: '2026-12-03T13:44:18.650+08:00', kind: 'selected_frame', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'frm_cam03_912', outcome: 'selected', title: '来源支路 B · 通道-CAM03', meta: { event_id: 'std_evt_88109' } },
      { occurred_at: '2026-12-03T13:44:20.110+08:00', kind: 'rule_decision', service: 'hos-event-hub', node_id: 'n_rule', fact_id: 'rd_dual', outcome: 'generated', title: '双路标准事件通过规则校验', meta: { matches: 2 } },
      { occurred_at: '2026-12-03T13:44:20.165+08:00', kind: 'rule_result', service: 'hos-event-hub', node_id: 'n_rule', fact_id: 'alt_55089', outcome: 'alarm', title: '多源汇聚去重生成 1 条告警', meta: { source_count: 2 } },
      { occurred_at: '2026-12-03T13:44:20.208+08:00', kind: 'alert_publish_attempt', service: 'hos-event-hub', node_id: 'n_mq', fact_id: 'att_8891', outcome: 'published', title: 'RabbitMQ 首次发布成功 (43ms)', meta: { published: true } },
    ],
  },
  'frm_20261203_134012_b71a': {
    identity: 'frm_20261203_134012_b71a',
    direction: 'forward_from_frame',
    summary: {
      sent_frames: 1,
      model_requests: 1,
      unknown_usage_requests: 0,
      standard_events: 0,
      rule_results: 0,
      publish_attempts: 0,
      published_results: 0,
      cameras: [{ camera_id: 'cam-05', label: '通道-CAM05', site_name: 'B区货运装卸港' }],
    },
    highlight_nodes: ['n_cam', 'n_frame', 'n_screen', 's_nodet'],
    highlight_edges: ['e_cam_frame', 'e_frame_scr', 'e_scr_nodet'],
    steps: [
      { occurred_at: '2026-12-03T13:40:12.080+08:00', kind: 'selected_frame', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'frm_20261203_134012_b71a', outcome: 'scene_change', title: '场景变化选中帧', meta: {} },
      { occurred_at: '2026-12-03T13:40:12.310+08:00', kind: 'model_request', service: 'hos-analysis', node_id: 'n_screen', fact_id: 'req_scr_01', outcome: 'ok', title: '模型初筛返回 0 候选事件 (580ms)', meta: { prompt_tokens: 1340 } },
      { occurred_at: '2026-12-03T13:40:12.900+08:00', kind: 'analysis_finished', service: 'hos-analysis', node_id: 's_nodet', fact_id: 'af_01', outcome: 'no_event', title: '初筛直停自然终止（未触发复核）', meta: {} },
    ],
  },
  'frm_20261203_133805_c20e': {
    identity: 'frm_20261203_133805_c20e',
    direction: 'forward_from_frame',
    summary: {
      sent_frames: 1,
      model_requests: 2,
      unknown_usage_requests: 0,
      standard_events: 1,
      rule_results: 0,
      publish_attempts: 0,
      published_results: 0,
      cameras: [{ camera_id: 'cam-19', label: '通道-CAM19', site_name: 'C区消防主通道' }],
    },
    highlight_nodes: ['n_cam', 'n_frame', 'n_screen', 'n_review', 'n_detect', 'n_ingest', 'n_rule', 's_rfilt'],
    highlight_edges: ['e_cam_frame', 'e_frame_scr', 'e_scr_rev', 'e_rev_det', 'e_det_ing', 'e_ing_rule', 'e_rule_filt'],
    steps: [
      { occurred_at: '2026-12-03T13:38:05.012+08:00', kind: 'selected_frame', service: 'hos-analysis', node_id: 'n_frame', fact_id: 'frm_20261203_133805_c20e', outcome: 'scene_change', title: '场景变化选中帧', meta: {} },
      { occurred_at: '2026-12-03T13:38:05.290+08:00', kind: 'model_request', service: 'hos-analysis', node_id: 'n_review', fact_id: 'req_rev_19', outcome: 'ok', title: '初筛与复核检出短暂逗留', meta: {} },
      { occurred_at: '2026-12-03T13:38:06.920+08:00', kind: 'standard_event', service: 'hos-event-hub', node_id: 'n_ingest', fact_id: 'std_evt_87640', outcome: 'created', title: '标准化入库并进入规则路由', meta: {} },
      { occurred_at: '2026-12-03T13:38:06.968+08:00', kind: 'rule_decision', service: 'hos-event-hub', node_id: 's_rfilt', fact_id: 'rd_time', outcome: 'no_result', title: '不在夜间规则时间窗 (reason=time) 正常拦截', meta: {} },
    ],
  },
  'rcpt_20261203_132911_04': {
    identity: 'rcpt_20261203_132911_04',
    direction: 'from_event',
    summary: {
      sent_frames: 1,
      model_requests: 2,
      unknown_usage_requests: 0,
      standard_events: 0,
      rule_results: 0,
      publish_attempts: 0,
      published_results: 0,
      cameras: [{ camera_id: 'cam-07', label: '通道-CAM07', site_name: 'B区货运装卸港' }],
    },
    highlight_nodes: ['n_cam', 'n_frame', 'n_screen', 'n_review', 'n_detect', 'n_ingest', 's_ingerr'],
    highlight_edges: ['e_cam_frame', 'e_frame_scr', 'e_scr_rev', 'e_rev_det', 'e_det_ing', 'e_ing_err'],
    steps: [
      { occurred_at: '2026-12-03T13:29:10.420+08:00', kind: 'source_publish', service: 'hos-analysis', node_id: 'n_detect', fact_id: 'det_grp_6988', outcome: 'published', title: '推送源事件组', meta: { device_label: '设备-b07a91c2' } },
      { occurred_at: '2026-12-03T13:29:10.545+08:00', kind: 'ingest_receipt', service: 'hos-event-hub', node_id: 'n_ingest', fact_id: 'rcpt_20261203_132911_04', outcome: 'received', title: '事件中心收到批次', meta: {} },
      { occurred_at: '2026-12-03T13:29:10.610+08:00', kind: 'ingest_failure', service: 'hos-event-hub', node_id: 's_ingerr', fact_id: 'rcpt_20261203_132911_04/0', outcome: 'DeviceAssetSceneNotConfiguredError', title: '接入标准化失败（已留存设备与租户归属）', meta: { device_label: '设备-b07a91c2' } },
    ],
  },
}

export const MOCK_RECENT_TRACES: RecentTracesResponse = {
  items: [
    { identity: 'frm_20261203_091422_a8f1', category: 'alarm', title: '① 单帧 3 请求 (复核重试 + 未知用量 + 重复投递)', occurred_at: '2026-12-03T13:51:09+08:00', summary: '1送模帧 → 3请求 → 1告警 → 2投递尝试(去重计1)' },
    { identity: 'alt_55089', category: 'alarm', title: '② 双摄像头聚合成 1 条告警 (反向溯源)', occurred_at: '2026-12-03T13:44:20+08:00', summary: '2路摄像头来源事件汇聚为 1 条去重告警' },
    { identity: 'frm_20261203_134012_b71a', category: 'screen_stop', title: '③ 初筛无候选直接终止 (跳过复核)', occurred_at: '2026-12-03T13:40:12+08:00', summary: '初筛返回 0 候选，直达无检出终止节点' },
    { identity: 'frm_20261203_133805_c20e', category: 'rule_filtered', title: '④ 选中帧未出告警 (规则时间窗拦截)', occurred_at: '2026-12-03T13:38:06+08:00', summary: '规则裁决留痕 reason=time，已确认零产出' },
    { identity: 'rcpt_20261203_132911_04', category: 'ingest_failure', title: '⑤ 标准化接入失败 (留存设备与租户归属)', occurred_at: '2026-12-03T13:29:10+08:00', summary: '设备未配置场景，支持按租户精准回查' },
  ],
}

export function buildMockStageDetail(
  nodeId: ObservabilityNodeId,
  scenario: DemoScenario,
  params: ObservabilityQueryParams,
): StageDetailResponse {
  const flow = buildMockFlow(scenario, params)
  const node = flow.nodes[nodeId]
  const titles: Record<ObservabilityNodeId, string> = {
    n_cam: '视频源接入矩阵',
    n_frame: '抽帧与任务接纳',
    n_screen: '多模态模型初筛',
    n_review: '复核与框定位',
    n_detect: 'Detection 与源推送',
    n_other_src: '其他设备事件源',
    n_ingest: '接收与事件标准化',
    n_rule: '规则裁决与多源聚合',
    n_mq: 'RabbitMQ 告警总线',
    n_plat_consume: '平台告警消费接纳',
    n_plat_review: '人工审核与免审门禁',
    n_plat_alarm: '正式告警落库与上屏',
    s_skip: '静默滤除 / 通道淘汰',
    s_nodet: '无检出 / 复核驳回',
    s_ingerr: '重复事件 & 接入失败',
    s_rfilt: '规则拦截分流',
    s_dlvfail: '发送前投递失败',
    s_plat_drop: '消费拒收 / 丢弃 / 重入队',
    s_plat_rej: '人工 / 视觉审核驳回',
    s_plat_dedup: '同 Key 告警去重吸收',
  }

  const breakdownsMap: Partial<Record<ObservabilityNodeId, StageDetailResponse['breakdowns']>> = {
    n_frame: [
      { key: 'scene_static', label: '场景静默滤除 (frame_minute)', count: Math.round(flow.kpis.candidate_frames * 0.984), extra: {} },
      { key: 'invalid_frame', label: '解码/无效帧过滤', count: Math.round(flow.kpis.candidate_frames * 0.007), extra: {} },
      { key: 'skipped:channel_full', label: '有界队列满载淘汰', count: Math.round(flow.nodes.s_skip.primary * 0.45), extra: {} },
      { key: 'skipped:minimum_interval', label: '限频间隔跳过', count: Math.round(flow.nodes.s_skip.primary * 0.55), extra: {} },
    ],
    n_screen: [
      { key: 'qwen_screening', label: '初筛模型 · qwen_screening', count: flow.nodes.n_screen.primary, extra: { unknown_usage: flow.nodes.n_screen.extra.unknown_usage } },
    ],
    n_review: [
      { key: 'qwen_event_verification', label: '事件复核 · qwen_event_verification', count: Math.round(flow.nodes.n_review.primary * 0.72), extra: {} },
      { key: 'kimi_grounding', label: '框定位 · kimi_initial_grounding', count: Math.round(flow.nodes.n_review.primary * 0.18), extra: {} },
      { key: 'qwen_verification', label: '框复核 · qwen_verification', count: Math.round(flow.nodes.n_review.primary * 0.1), extra: {} },
    ],
    s_rfilt: [
      { key: 'region', label: '不在生效区域 (region)', count: Math.round(flow.nodes.s_rfilt.primary * 0.5), extra: {} },
      { key: 'time', label: '不在生效时间段 (time)', count: Math.round(flow.nodes.s_rfilt.primary * 0.29), extra: {} },
      { key: 'condition', label: '触发条件未满 (condition)', count: Math.max(0, flow.nodes.s_rfilt.primary - Math.round(flow.nodes.s_rfilt.primary * 0.79)), extra: {} },
    ],
    s_ingerr: [
      { key: 'DeviceAssetSceneNotConfiguredError', label: '设备未配置归属站点', count: Math.max(1, Math.round(flow.nodes.s_ingerr.primary * 0.6)), extra: {} },
      { key: 'HosBasePayloadError', label: '载荷格式校验不通过', count: Math.max(0, flow.nodes.s_ingerr.primary - Math.round(flow.nodes.s_ingerr.primary * 0.6)), extra: {} },
    ],
    s_dlvfail: [
      { key: 'connect', label: 'Broker 连接建立失败', count: flow.nodes.s_dlvfail.primary, extra: {} },
    ],
  }

  const notesMap: Partial<Record<ObservabilityNodeId, string[]>> = {
    n_cam: ['预期运行摄像头 ≠ 当前活动流：无帧仅代表接入链路需排查。', '支持按租户/站点下钻每台摄像头的连续无帧时长。'],
    n_frame: ['按分钟提交累计快照，覆盖更新避免重复上报放大计数。', 'FrameChannel 有界队列满载淘汰属于未接纳原始帧，单列在 frame_skipped。'],
    n_screen: ['每次实际 HTTP 请求写入独立 model_request 行。', '同一帧参与初筛、复核或重试时，sent_frames 仅计 1 帧。'],
    n_review: ['复核超时未返回 Token 时字段保留 NULL，并单独计入 unknown_usage。', '即使业务 JSON 解析失败，只要响应含 usage 依然保留用量统计。'],
    n_detect: ['持久化 Detection 后绑定稳定 group_key，并与子事件逐一关联；任务补发同步携带 tenant_id、device_id、camera_id。', '跨服务耗时 push_to_standard_ms 从 source_publish_start 开始计时。'],
    n_other_src: ['hos-event-hub 同时汇聚 MQTT、HTTP Pull/Push、WebSocket 及 YOLO 等非多模态视觉事件。', '切换到「仅视觉分析链路」可严格对齐左侧视觉检出与右侧衍生告警；切换到「全源事件总览」可查看完整平台事件入口。'],
    n_ingest: ['standard_event 按持久化 ID 去重，duplicate_event 单独记账。', 'ingest_failure 已同步留存已知 device_id、tenant_id 与 site_id，支持按租户/场景精准定位。'],
    n_rule: ['rule_result 区分 alarm 与 message，支持多个 source_event_ids 汇聚为 1 条告警。', '单摄像头各自可查到关联告警，租户总览按结果 ID 去重。'],
    n_mq: ['alert_publish_attempt 记录实际调用 exchange.publish 的每次尝试。', '连接/声明交换机失败单列在 delivery_failure，不与 publish_attempt 相加。'],
    s_skip: ['包含场景未变化静默滤除、画质无效帧及通道限频淘汰。'],
    s_nodet: ['选中帧经模型判断未发现异常事件，属于正常业务收敛，可按 frame_id 正查验证。'],
    s_ingerr: ['区分重复推送（无害去重）与接入失败（需按 device_id 排查资产或载荷）。'],
    s_rfilt: ['rule_decision.trace 完整记录 region/time/condition 未命中原因，消除误判漏报。'],
    s_dlvfail: ['独立展示 Broker 连接与序列化阶段错误，保障发布口径严谨。'],
    n_plat_consume: ['消费 RabbitMQ 告警消息后按审核开关与类别分流，永久失败与临时重入队独立统计。'],
    n_plat_review: ['汇总人工审核通过、免审规则自动放行、待审队列与驳回拦截状态。'],
    n_plat_alarm: ['记录正式告警与消息落库及 SSE 实时上屏，同 dedup_key 活动告警仅累加触发次数。'],
    s_plat_drop: ['定位“MQ 已发送但平台无告警”的边界原因：格式校验拒收、设备缺失丢弃或临时异常重入队。'],
    s_plat_rej: ['按误报 / 重复 / 忽略拆分审核驳回原因，用于反向优化上游视觉模型准确率。'],
    s_plat_dedup: ['同 dedup_key 合并吸收不产生重复告警单，保持运营工作台清爽。'],
  }

  return {
    node_id: nodeId,
    title: titles[nodeId],
    data_source: flow.data_source,
    summary: { primary: node.primary, secondary: node.secondary, ...node.extra },
    breakdowns: breakdownsMap[nodeId] || [],
    recent_items:
      nodeId === 's_ingerr'
        ? [
            { occurred_at: '2026-12-03T13:29:10+08:00', device_label: '设备-b07a91c2', group_key: 'det_grp_6988', category: 'DeviceAssetSceneNotConfiguredError' },
            { occurred_at: '2026-12-03T13:12:44+08:00', device_label: '设备-a04e18f0', group_key: 'det_grp_6912', category: 'HosBasePayloadError' },
          ]
        : [],
    notes: notesMap[nodeId] || ['明细保留 30 天，固定日报保留 365 天。'],
  }
}
