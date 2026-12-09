/**
 * 开发与本地预览服务端 SSO 换码网关与代理头注入工具。
 *
 * 严格遵循 hos-platform《单点登录接入指南》shared_session 约定：
 * 1. 客户端 API Key 仅保留在服务端环境变量 SSO_CLIENT_API_KEY，不暴露给浏览器；
 * 2. POST /api/sso/exchange 负责向 hos-platform /api/v1/sso/exchange 换码，并写入 HttpOnly 绑定 Cookie；
 * 3. /api/v1/* 代理转发时自动把绑定 Cookie 与服务端 API Key 注入为 X-HOS-SSO-Binding / X-HOS-Client-Key。
 */

export const SSO_BINDING_HEADER = 'X-HOS-SSO-Binding'
export const SSO_CLIENT_KEY_HEADER = 'X-HOS-Client-Key'
export const SSO_HTTP_BINDING_COOKIE = 'hos_sso_binding'
export const SSO_HTTPS_BINDING_COOKIE = '__Host-hos_sso_binding'

export interface SsoGatewayConfig {
  target: string
  clientApiKey: string
  secureCookie?: boolean
}

export interface HeaderSetterLike {
  setHeader(name: string, value: string | number | readonly string[]): unknown
}

export interface IncomingRequestLike {
  url?: string
  method?: string
  headers: Record<string, string | string[] | undefined>
  on?(event: string, listener: (...args: unknown[]) => void): unknown
}

export interface ServerResponseLike {
  statusCode: number
  setHeader(name: string, value: string | number | readonly string[]): unknown
  end(chunk?: string): unknown
}

type NextFunction = (err?: unknown) => void

/** 解析 Cookie 请求头为键值字典。 */
export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {}
  if (!cookieHeader) return result
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx <= 0) continue
    const key = part.slice(0, idx).trim()
    const value = part.slice(idx + 1).trim()
    if (key) {
      result[key] = decodeURIComponent(value)
    }
  }
  return result
}

function getHeaderString(
  headers: Record<string, string | string[] | undefined>,
  name: string,
): string | undefined {
  const value = headers[name]
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value[0]
  return undefined
}

/** 从请求 Cookie 中提取共享会话绑定标识（优先 HTTPS __Host 前缀）。 */
export function extractSsoBindingFromCookie(cookieHeader: string | undefined): string | null {
  const cookies = parseCookieHeader(cookieHeader)
  const raw = cookies[SSO_HTTPS_BINDING_COOKIE] || cookies[SSO_HTTP_BINDING_COOKIE] || ''
  return raw.trim() || null
}

/** 构造绑定 Cookie 的 Set-Cookie 字符串。 */
export function buildBindingSetCookie(
  bindingId: string,
  secure: boolean,
  maxAgeSeconds?: number,
): string {
  const name = secure ? SSO_HTTPS_BINDING_COOKIE : SSO_HTTP_BINDING_COOKIE
  const attrs = [
    `${name}=${encodeURIComponent(bindingId)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ]
  if (secure) attrs.push('Secure')
  if (typeof maxAgeSeconds === 'number') attrs.push(`Max-Age=${maxAgeSeconds}`)
  return attrs.join('; ')
}

/**
 * 为发往 hos-platform 的 /api/v1/* 代理请求注入共享会话交接头。
 * 仅在浏览器请求同时带有 Authorization: Bearer 与本地绑定 Cookie 时注入。
 */
export function applySsoProxyHeaders(
  proxyReq: HeaderSetterLike,
  req: Pick<IncomingRequestLike, 'headers'>,
  clientApiKey: string,
): boolean {
  const apiKey = clientApiKey.trim()
  if (!apiKey) return false
  const auth = getHeaderString(req.headers, 'authorization') || ''
  if (!auth.toLowerCase().startsWith('bearer ')) return false
  const bindingId = extractSsoBindingFromCookie(getHeaderString(req.headers, 'cookie'))
  if (!bindingId) return false
  proxyReq.setHeader(SSO_BINDING_HEADER, bindingId)
  proxyReq.setHeader(SSO_CLIENT_KEY_HEADER, apiKey)
  return true
}

function sendJson(
  res: ServerResponseLike,
  statusCode: number,
  body: unknown,
  cookies?: string[],
): void {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  if (cookies && cookies.length > 0) {
    res.setHeader('Set-Cookie', cookies)
  }
  res.end(JSON.stringify(body))
}

function readJsonBody(req: IncomingRequestLike): Promise<Record<string, unknown> | null> {
  return new Promise((resolve) => {
    if (!req.on) {
      resolve({})
      return
    }
    const chunks: Uint8Array[] = []
    let total = 0
    const decoder = new TextDecoder('utf-8')
    req.on('data', (chunk: unknown) => {
      const bytes =
        chunk instanceof Uint8Array
          ? chunk
          : typeof chunk === 'string'
            ? new TextEncoder().encode(chunk)
            : new Uint8Array()
      total += bytes.length
      if (total <= 16_384) chunks.push(bytes)
    })
    req.on('end', () => {
      try {
        const merged = new Uint8Array(chunks.reduce((acc, c) => acc + c.length, 0))
        let offset = 0
        for (const c of chunks) {
          merged.set(c, offset)
          offset += c.length
        }
        const raw = decoder.decode(merged)
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {})
      } catch {
        resolve(null)
      }
    })
    req.on('error', () => resolve(null))
  })
}

function isSameOriginRequest(req: IncomingRequestLike): boolean {
  const origin = getHeaderString(req.headers, 'origin')
  const host = getHeaderString(req.headers, 'host')
  if (!origin || !host) return true
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function isSecureRequest(req: IncomingRequestLike, override?: boolean): boolean {
  if (typeof override === 'boolean') return override
  const proto = getHeaderString(req.headers, 'x-forwarded-proto')
  if (proto) return proto.split(',')[0].trim() === 'https'
  const origin = getHeaderString(req.headers, 'origin')
  return Boolean(origin && origin.startsWith('https://'))
}

/** 创建处理 /api/sso/exchange 与 /api/sso/logout 的 Connect 中间件。 */
export function createSsoGatewayMiddleware(
  config: SsoGatewayConfig,
): (req: IncomingRequestLike, res: ServerResponseLike, next: NextFunction) => void {
  const upstreamBase = config.target.replace(/\/$/, '')
  const apiKey = config.clientApiKey.trim()

  return (req, res, next) => {
    const urlPath = (req.url || '').split('?')[0]
    if (urlPath !== '/api/sso/exchange' && urlPath !== '/api/sso/logout') {
      next()
      return
    }

    if (req.method !== 'POST') {
      sendJson(res, 405, { code: 405, message: '仅支持 POST 请求', data: null })
      return
    }

    if (!isSameOriginRequest(req)) {
      sendJson(res, 403, { code: 403, message: '拒绝跨站单点登录请求', data: null })
      return
    }

    const secure = isSecureRequest(req, config.secureCookie)

    if (urlPath === '/api/sso/logout') {
      void (async () => {
        const auth = getHeaderString(req.headers, 'authorization') || ''
        if (auth.toLowerCase().startsWith('bearer ')) {
          try {
            await fetch(`${upstreamBase}/api/v1/login/logout`, {
              method: 'GET',
              headers: { Authorization: auth, Accept: 'application/json' },
            })
          } catch {
            // 原会话失效或网络波动时仍清理本地绑定 Cookie。
          }
        }
        sendJson(
          res,
          200,
          { code: 0, message: 'success', data: null },
          [buildBindingSetCookie('', secure, 0)],
        )
      })()
      return
    }

    // POST /api/sso/exchange
    if (!apiKey) {
      sendJson(res, 503, {
        code: 503,
        message: '服务端未配置 SSO_CLIENT_API_KEY，请在 .env.local 填写客户端密钥后重启前端服务',
        data: null,
      })
      return
    }

    void (async () => {
      const body = await readJsonBody(req)
      const code = typeof body?.code === 'string' ? body.code.trim() : ''
      const codeVerifier = typeof body?.code_verifier === 'string' ? body.code_verifier.trim() : ''
      if (!code || !codeVerifier) {
        sendJson(res, 400, { code: 400, message: '缺少单点登录码或 PKCE 校验参数', data: null })
        return
      }

      try {
        const upstream = await fetch(`${upstreamBase}/api/v1/sso/exchange`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ code, code_verifier: codeVerifier }),
        })

        const payload = (await upstream.json().catch(() => null)) as {
          code?: number
          message?: string
          data?: {
            sso_type?: string
            access_token?: string
            token_type?: string
            session_binding_id?: string
          } | null
        } | null

        if (!upstream.ok || !payload || payload.code !== 0 || !payload.data) {
          sendJson(res, upstream.status >= 400 ? upstream.status : 502, {
            code: payload?.code ?? upstream.status,
            message: payload?.message || `主平台换码失败 (${upstream.status})`,
            data: null,
          })
          return
        }

        if (
          payload.data.sso_type !== 'shared_session' ||
          !payload.data.access_token ||
          !payload.data.session_binding_id
        ) {
          sendJson(res, 502, {
            code: 502,
            message: '客户端未配置为 shared_session 共享会话模式，请在主平台客户端管理核对',
            data: null,
          })
          return
        }

        sendJson(
          res,
          200,
          {
            code: 0,
            message: 'success',
            data: {
              access_token: payload.data.access_token,
              token_type: payload.data.token_type || 'Bearer',
            },
          },
          [buildBindingSetCookie(payload.data.session_binding_id, secure)],
        )
      } catch {
        sendJson(res, 502, {
          code: 502,
          message: '无法连接主平台换码接口，请检查网络或研发环境服务状态',
          data: null,
        })
      }
    })()
  }
}
