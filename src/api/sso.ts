/**
 * 复用 hos-platform /#/sso/authorize 的 PKCE shared_session 单点免登工具。
 *
 * 严格遵循 hos-platform《单点登录接入指南》：
 * - 授权入口：${VITE_HOS_PLATFORM_URL}/#/sso/authorize
 * - 固定回调：${VITE_SSO_REDIRECT_URI || `${origin}/sso/callback`}
 * - 服务端换码：POST /api/sso/exchange（带 credentials: 'include' 接收 HttpOnly 绑定 Cookie）
 */

import { clearAccessToken, getAccessToken, setAccessToken } from '@/api/client'

const PENDING_SSO_KEY = 'hos-sso:pending'
const AUTO_SSO_ATTEMPTED_KEY = 'hos-sso:auto-attempted'

let inflightCallbackPromise: Promise<SsoCallbackResult> | null = null

/** 判断当前地址栏是否带有主平台单点登录回跳参数。 */
export function hasPendingSsoCallback(): boolean {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  return Boolean(params.get('code') || params.get('error'))
}

/** 标记本标签页已尝试过自动单点免登，避免异常场景发生重定向循环。 */
export function hasAttemptedAutoSso(): boolean {
  if (typeof window === 'undefined') return true
  return sessionStorage.getItem(AUTO_SSO_ATTEMPTED_KEY) === '1'
}

export function markAutoSsoAttempted(): void {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(AUTO_SSO_ATTEMPTED_KEY, '1')
}

export function clearAutoSsoAttempted(): void {
  if (typeof window === 'undefined') return
  sessionStorage.removeItem(AUTO_SSO_ATTEMPTED_KEY)
}

interface PendingSsoState {
  state: string
  code_verifier: string
  return_to: string
}

export type SsoCallbackResult =
  | { status: 'none' }
  | { status: 'exchanged' }
  | { status: 'failed'; message: string }

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = ''
  bytes.forEach((b) => {
    binary += String.fromCharCode(b)
  })
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomToken(byteLen = 32): string {
  const buf = new Uint8Array(byteLen)
  crypto.getRandomValues(buf)
  return base64UrlEncode(buf)
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])

/** 纯 JS SHA-256 兜底：在非 HTTPS 内网 IP 访问、浏览器未暴露 crypto.subtle 时仍可生成 S256 摘要。 */
export function sha256BytesFallback(message: Uint8Array): Uint8Array {
  const bitLen = message.length * 8
  const paddedLen = Math.ceil((message.length + 9) / 64) * 64
  const padded = new Uint8Array(paddedLen)
  padded.set(message)
  padded[message.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false)
  view.setUint32(paddedLen - 4, bitLen >>> 0, false)

  let h0 = 0x6a09e667
  let h1 = 0xbb67ae85
  let h2 = 0x3c6ef372
  let h3 = 0xa54ff53a
  let h4 = 0x510e527f
  let h5 = 0x9b05688c
  let h6 = 0x1f83d9ab
  let h7 = 0x5be0cd19
  const w = new Uint32Array(64)

  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false)
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0
    }

    let a = h0
    let b = h1
    let c = h2
    let d = h3
    let e = h4
    let f = h5
    let g = h6
    let h = h7

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0

      h = g
      g = f
      f = e
      e = (d + temp1) >>> 0
      d = c
      c = b
      b = a
      a = (temp1 + temp2) >>> 0
    }

    h0 = (h0 + a) >>> 0
    h1 = (h1 + b) >>> 0
    h2 = (h2 + c) >>> 0
    h3 = (h3 + d) >>> 0
    h4 = (h4 + e) >>> 0
    h5 = (h5 + f) >>> 0
    h6 = (h6 + g) >>> 0
    h7 = (h7 + h) >>> 0
  }

  const out = new Uint8Array(32)
  const outView = new DataView(out.buffer)
  ;[h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => outView.setUint32(idx * 4, val, false))
  return out
}

/** 计算 PKCE S256 code_challenge（标准 43 位 base64url 字符串）。 */
export async function sha256Base64Url(verifier: string): Promise<string> {
  const data = new TextEncoder().encode(verifier)
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data)
    return base64UrlEncode(new Uint8Array(digest))
  }
  return base64UrlEncode(sha256BytesFallback(data))
}

/** 解析本大屏在主平台客户端管理中登记的固定回调地址。 */
export function resolveSsoRedirectUri(origin?: string): string {
  const configured = (import.meta.env?.VITE_SSO_REDIRECT_URI || '').trim()
  if (configured) return configured
  const resolvedOrigin = origin || (typeof window !== 'undefined' ? window.location.origin : '')
  return `${resolvedOrigin.replace(/\/$/, '')}/sso/callback`
}

/** 构造 hos-platform HashRouter 授权页地址（/#/sso/authorize）。 */
export function buildSsoAuthorizeUrl(params: {
  platformUrl: string
  clientId: string
  redirectUri: string
  state: string
  codeChallenge: string
}): string {
  const base = params.platformUrl.replace(/\/+$/, '').replace(/\/#$/, '')
  const qs = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    state: params.state,
    code_challenge: params.codeChallenge,
    code_challenge_method: 'S256',
  })
  return `${base}/#/sso/authorize?${qs.toString()}`
}

export function isSsoConfigured(): boolean {
  return Boolean(
    (import.meta.env?.VITE_HOS_PLATFORM_URL || '').trim() &&
      (import.meta.env?.VITE_SSO_CLIENT_ID || '').trim(),
  )
}

/** 跳转到 hos-platform 主平台 /#/sso/authorize 发起共享会话单点免登。 */
export async function redirectToPlatformSso(): Promise<void> {
  const platformUrl = (import.meta.env?.VITE_HOS_PLATFORM_URL || '').trim()
  const clientId = (import.meta.env?.VITE_SSO_CLIENT_ID || '').trim()
  if (!platformUrl || !clientId) {
    throw new Error('未配置主平台单点登录地址或客户端标识')
  }

  const codeVerifier = randomToken(32)
  const state = randomToken(32)
  const codeChallenge = await sha256Base64Url(codeVerifier)
  const currentPath = `${window.location.pathname}${window.location.search}`
  const returnTo = window.location.pathname === '/sso/callback' ? '/' : currentPath || '/'

  const pending: PendingSsoState = {
    state,
    code_verifier: codeVerifier,
    return_to: returnTo,
  }
  sessionStorage.setItem(PENDING_SSO_KEY, JSON.stringify(pending))

  const redirectUri = resolveSsoRedirectUri(window.location.origin)
  window.location.assign(
    buildSsoAuthorizeUrl({
      platformUrl,
      clientId,
      redirectUri,
      state,
      codeChallenge,
    }),
  )
}

/**
 * 处理从主平台回跳至 /sso/callback?code=...&state=... 的一次性授权码，
 * 经由同源服务端换码网关兑换共享会话令牌并接收 HttpOnly 绑定 Cookie。
 * 内部使用单飞 Promise，避免 React StrictMode 重复执行吞掉换码结果。
 */
export function consumeSsoCallbackIfPresent(): Promise<SsoCallbackResult> {
  if (inflightCallbackPromise) return inflightCallbackPromise
  inflightCallbackPromise = runConsumeSsoCallback()
  return inflightCallbackPromise
}

async function runConsumeSsoCallback(): Promise<SsoCallbackResult> {
  const params = new URLSearchParams(window.location.search)
  const code = params.get('code')
  const state = params.get('state')
  const error = params.get('error')
  if (!code && !error) return { status: 'none' }

  let pending: PendingSsoState | null = null
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING_SSO_KEY) || 'null') as PendingSsoState | null
  } catch {
    pending = null
  }
  sessionStorage.removeItem(PENDING_SSO_KEY)

  const restorePath =
    pending?.return_to && pending.return_to.startsWith('/') ? pending.return_to : '/'
  // 清理地址栏中的一次性 code，并还原原业务路径，避免刷新重复换码。
  window.history.replaceState({}, '', restorePath)

  if (error) {
    return { status: 'failed', message: `主平台拒绝单点授权：${error}` }
  }

  if (!code || !pending?.code_verifier || !state || state !== pending.state) {
    return {
      status: 'failed',
      message: '单点登录状态校验失败，请确认使用同一标签页重新发起免登。',
    }
  }

  const exchangeUrl = (import.meta.env?.VITE_SSO_EXCHANGE_URL || '/api/sso/exchange').trim()
  try {
    const resp = await fetch(exchangeUrl, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ code, code_verifier: pending.code_verifier }),
    })
    const body = (await resp.json().catch(() => null)) as {
      code?: number
      message?: string
      data?: { access_token?: string } | null
      access_token?: string
    } | null

    if (!resp.ok) {
      return {
        status: 'failed',
        message: body?.message || `单点免登换码失败 (${resp.status})`,
      }
    }

    const token = body?.data?.access_token || body?.access_token
    if (!token) {
      return { status: 'failed', message: body?.message || '换码响应未返回有效会话令牌' }
    }
    setAccessToken(token)
    clearAutoSsoAttempted()
    return { status: 'exchanged' }
  } catch {
    return { status: 'failed', message: '无法连接本地换码网关，请检查前端服务状态。' }
  }
}

/** 联动退出当前共享会话并清除本地令牌与绑定 Cookie。 */
export async function logoutSsoSession(): Promise<void> {
  const token = getAccessToken()
  try {
    await fetch('/api/sso/logout', {
      method: 'POST',
      credentials: 'include',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
  } finally {
    clearAccessToken()
    sessionStorage.removeItem(PENDING_SSO_KEY)
  }
}
