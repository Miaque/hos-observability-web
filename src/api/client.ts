/** 原生 fetch 轻量封装：统一注入 Bearer Token、解包 ApiResponse 与处理鉴权错误。 */

import type { ApiResponse } from '@/types/observability'

const TOKEN_STORAGE_KEY = 'hos_observability_access_token'
const PLATFORM_SHARED_TOKEN_KEYS = ['access_token', 'hos_access_token', 'token']

export class ApiClientError extends Error {
  status: number
  code: number

  constructor(message: string, status: number, code: number = status) {
    super(message)
    this.name = 'ApiClientError'
    this.status = status
    this.code = code
  }
}

/** 读取当前会话 Token：优先本应用存储，其次复用同域主平台会话键。 */
export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  const own = sessionStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY)
  if (own && own.trim()) return own.trim()
  for (const key of PLATFORM_SHARED_TOKEN_KEYS) {
    const val = localStorage.getItem(key) || sessionStorage.getItem(key)
    if (val && val.trim()) return val.trim()
  }
  return null
}

/** 写入通过单点免登获得的访问令牌。 */
export function setAccessToken(token: string): void {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(TOKEN_STORAGE_KEY, token.trim())
}

/** 清除当前会话令牌。 */
export function clearAccessToken(): void {
  if (typeof window === 'undefined') return
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  localStorage.removeItem(TOKEN_STORAGE_KEY)
}

export function buildApiUrl(path: string, params?: Record<string, unknown>): string {
  const base = (import.meta.env?.VITE_API_BASE_URL || '').replace(/\/$/, '')
  const url = `${base}${path}`
  if (!params) return url
  const search = new URLSearchParams()
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue
    search.set(k, String(v))
  }
  const qs = search.toString()
  return qs ? `${url}?${qs}` : url
}

export async function apiGet<T>(
  path: string,
  params?: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(buildApiUrl(path, params), {
    method: 'GET',
    headers,
    credentials: 'include',
    signal,
  })

  let payload: ApiResponse<T> | null = null
  try {
    payload = (await response.json()) as ApiResponse<T>
  } catch {
    payload = null
  }

  if (!response.ok) {
    if (response.status === 401 && token && getAccessToken() === token) {
      clearAccessToken()
    }
    const message = payload?.message || `请求失败 (${response.status})`
    throw new ApiClientError(message, response.status, payload?.code ?? response.status)
  }

  if (!payload || payload.code !== 0 || payload.data === null) {
    throw new ApiClientError(payload?.message || '观测接口返回格式异常', response.status, payload?.code ?? -1)
  }

  return payload.data
}
