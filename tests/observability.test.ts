import { describe, expect, it } from 'vitest'

import { buildApiUrl } from '@/api/client'
import { MOCK_TRACES, buildMockFlow } from '@/api/mockData'
import { buildSsoAuthorizeUrl, resolveSsoRedirectUri, sha256Base64Url, sha256BytesFallback } from '@/api/sso'
import {
  EDGE_SPECS,
  buildFlowEdges,
  buildFlowNodes,
  type SinkNodeData,
  type StageNodeData,
} from '@/components/flow/layout'
import { formatCount, formatLatency } from '@/utils/format'
import {
  SSO_BINDING_HEADER,
  SSO_CLIENT_KEY_HEADER,
  applySsoProxyHeaders,
  buildBindingSetCookie,
  extractSsoBindingFromCookie,
} from '../server/ssoGateway'

describe('observability layout & spotlight', () => {
  const baseParams = {
    window: '1h' as const,
    mode: 'realtime' as const,
    source_scope: 'vision' as const,
  }

  it('在仅视觉链路视角隐藏非视觉旁路节点，全源视角显式展示旁路节点与边', () => {
    const visionFlow = buildMockFlow('normal', baseParams)
    const visionNodes = buildFlowNodes(visionFlow, 'vision', 'n_screen', null, {})
    const visionEdges = buildFlowEdges(visionFlow, 'vision', null, true)
    expect(visionNodes.some((n) => n.id === 'n_other_src')).toBe(false)
    expect(visionEdges.some((e) => e.id === 'e_other_ing')).toBe(false)

    const allFlow = buildMockFlow('normal', { ...baseParams, source_scope: 'all' })
    const allNodes = buildFlowNodes(allFlow, 'all', 'n_screen', null, {})
    const allEdges = buildFlowEdges(allFlow, 'all', null, true)
    expect(allNodes.some((n) => n.id === 'n_other_src')).toBe(true)
    expect(allEdges.some((e) => e.id === 'e_other_ing')).toBe(true)
    expect(allNodes.some((n) => n.id === 'g_platform')).toBe(true)
    expect(allNodes.some((n) => n.id === 'g_mq')).toBe(false)
    expect(allNodes.some((n) => n.id === 'n_plat_consume')).toBe(true)
    expect(allNodes.some((n) => n.id === 'n_plat_review')).toBe(true)
    expect(allNodes.some((n) => n.id === 'n_plat_alarm')).toBe(true)
    expect(allEdges.some((e) => e.id === 'e_mq_pcon')).toBe(true)
    expect(allEdges.some((e) => e.id === 'e_pcon_palm')).toBe(true)
    expect(allEdges.some((e) => e.id === 'e_prev_palm')).toBe(true)
    // 验证 02B 复核节点与流入边统一采用“帧”量纲守恒
    const reviewNode = allNodes.find((n) => n.id === 'n_review')
    expect((reviewNode?.data as StageNodeData).unitText).toBe('帧复核')
  })

  it('初筛直停聚光灯点亮 e_scr_nodet 并暗化复核节点 n_review', () => {
    const flow = buildMockFlow('normal', baseParams)
    const trace = MOCK_TRACES['frm_20261203_134012_b71a']
    const nodes = buildFlowNodes(flow, 'vision', 'n_screen', trace, {})
    const edges = buildFlowEdges(flow, 'vision', trace, true)

    const reviewNode = nodes.find((n) => n.id === 'n_review')
    const screenNode = nodes.find((n) => n.id === 'n_screen')
    const stopEdge = edges.find((e) => e.id === 'e_scr_nodet')
    const reviewEdge = edges.find((e) => e.id === 'e_scr_rev')

    expect(screenNode?.data.isSpotlight).toBe(true)
    expect(reviewNode?.data.isDimmed).toBe(true)
    expect(stopEdge?.data?.isSpotlight).toBe(true)
    expect(reviewEdge?.data?.isDimmed).toBe(true)
  })

  it('聚光灯点亮规则拦截链路时自动补齐中转节点 n_rule 高亮', () => {
    const flow = buildMockFlow('normal', baseParams)
    const partialTrace = {
      ...MOCK_TRACES['frm_20261203_134012_b71a'],
      highlight_nodes: ['n_ingest', 's_rfilt'],
      highlight_edges: ['e_ing_rule', 'e_rule_filt'],
    }
    const nodes = buildFlowNodes(flow, 'vision', 'n_screen', partialTrace, {})
    const ruleNode = nodes.find((n) => n.id === 'n_rule')
    expect(ruleNode?.data.isSpotlight).toBe(true)
    expect(ruleNode?.data.isDimmed).toBe(false)
  })

  it('每条拓扑边的 sourceHandle 与 targetHandle 在对应节点上均存在且方向匹配（防止 React Flow 丢弃边）', () => {
    for (const scope of ['vision', 'all'] as const) {
      const flow = buildMockFlow('normal', { ...baseParams, source_scope: scope })
      const nodes = buildFlowNodes(flow, scope, 'n_screen', null, {})
      const edges = buildFlowEdges(flow, scope, null, true)
      const nodeMap = new Map(nodes.map((node) => [node.id, node]))

      for (const edge of edges) {
        const srcNode = nodeMap.get(edge.source)
        const tgtNode = nodeMap.get(edge.target)
        expect(srcNode, `${scope}:${edge.id} missing source ${edge.source}`).toBeDefined()
        expect(tgtNode, `${scope}:${edge.id} missing target ${edge.target}`).toBeDefined()

        const hasHandle = (node: typeof srcNode, handleId: string | null | undefined, expectedType: 'source' | 'target') => {
          if (!node) return false
          if (node.type === 'telemetryStage') {
            const data = node.data as StageNodeData
            return data.handles.some((h) => h.id === handleId && h.type === expectedType)
          }
          if (node.type === 'branchSink') {
            const data = node.data as SinkNodeData
            const actualType = data.handlePos === 'bottom' ? 'source' : 'target'
            return data.handlePos === handleId && actualType === expectedType
          }
          return false
        }

        expect(
          hasHandle(srcNode, edge.sourceHandle, 'source'),
          `${scope}:${edge.id} source ${edge.source} lacks source handle "${edge.sourceHandle}"`,
        ).toBe(true)
        expect(
          hasHandle(tgtNode, edge.targetHandle, 'target'),
          `${scope}:${edge.id} target ${edge.target} lacks target handle "${edge.targetHandle}"`,
        ).toBe(true)
      }
    }

    // 显式校验 3 泳道 8 阶的平台主链路与消息/直入顶弧
    expect(EDGE_SPECS.some((e) => e.id === 'e_mq_pcon')).toBe(true)
    expect(EDGE_SPECS.some((e) => e.id === 'e_pcon_palm')).toBe(true)
  })

  it('API URL 构建忽略空查询参数，格式化输出不包含时区文案', () => {
    const url = buildApiUrl('/api/v1/operations/observability/flow', {
      window: '1h',
      tenant_id: null,
      site_id: '',
      source_scope: 'vision',
    })
    expect(url).toBe('/api/v1/operations/observability/flow?window=1h&source_scope=vision')
    expect(formatCount(148200)).toBe('148.2k')
    expect(formatLatency(1840)).toBe('1.84s')
    expect(formatLatency(310)).toBe('310ms')
  })

  it('PKCE SSO 授权地址对齐 hos-platform HashRouter 且 S256 摘要符合 RFC 7636', async () => {
    // RFC 7636 Appendix B 标准测试向量
    const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
    const expectedChallenge = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'
    expect(await sha256Base64Url(verifier)).toBe(expectedChallenge)

    // 校验纯 JS SHA-256 兜底与标准一致（非 HTTPS 内网场景）
    const fallbackBytes = sha256BytesFallback(new TextEncoder().encode(verifier))
    let binary = ''
    fallbackBytes.forEach((b) => {
      binary += String.fromCharCode(b)
    })
    const fallbackB64Url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    expect(fallbackB64Url).toBe(expectedChallenge)

    expect(resolveSsoRedirectUri('http://localhost:5178')).toBe('http://localhost:5178/sso/callback')
    const url = buildSsoAuthorizeUrl({
      platformUrl: 'http://172.18.6.205:18080/',
      clientId: 'observability-web',
      redirectUri: 'http://localhost:5178/sso/callback',
      state: 'state-123',
      codeChallenge: expectedChallenge,
    })
    expect(url.startsWith('http://172.18.6.205:18080/#/sso/authorize?')).toBe(true)
    const parsed = new URL(url.replace('/#/', '/'))
    expect(parsed.searchParams.get('client_id')).toBe('observability-web')
    expect(parsed.searchParams.get('redirect_uri')).toBe('http://localhost:5178/sso/callback')
    expect(parsed.searchParams.get('code_challenge_method')).toBe('S256')
  })

  it('SSO 服务端代理仅在同时存在 Bearer 与绑定 Cookie 时注入交接头', () => {
    const cookie = buildBindingSetCookie('binding_token_12345678901234567890123456789', false)
    expect(cookie).toContain('hos_sso_binding=binding_token_12345678901234567890123456789')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).not.toContain('Secure')

    expect(
      extractSsoBindingFromCookie('foo=1; hos_sso_binding=abc123; __Host-hos_sso_binding=https_bind'),
    ).toBe('https_bind')

    const injected: Record<string, string> = {}
    const fakeProxyReq = {
      setHeader(name: string, value: string | number | readonly string[]) {
        injected[name] = String(value)
      },
    }
    const ok = applySsoProxyHeaders(
      fakeProxyReq,
      {
        headers: {
          authorization: 'Bearer user-token',
          cookie: 'hos_sso_binding=bind_val_43_chars',
        },
      },
      'secret-client-api-key',
    )
    expect(ok).toBe(true)
    expect(injected[SSO_BINDING_HEADER]).toBe('bind_val_43_chars')
    expect(injected[SSO_CLIENT_KEY_HEADER]).toBe('secret-client-api-key')

    // 缺少 Bearer 时不注入
    const skipped = applySsoProxyHeaders(
      fakeProxyReq,
      { headers: { cookie: 'hos_sso_binding=bind_val_43_chars' } },
      'secret-client-api-key',
    )
    expect(skipped).toBe(false)
  })
})
