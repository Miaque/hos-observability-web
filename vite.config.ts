import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'

import { applySsoProxyHeaders, createSsoGatewayMiddleware } from './server/ssoGateway'

/** 注册同源 /api/sso/exchange 与 /api/sso/logout 换码网关（仅运行于 Node 服务端）。 */
function ssoGatewayPlugin(target: string, clientApiKey: string): Plugin {
  const middleware = createSsoGatewayMiddleware({ target, clientApiKey })
  return {
    name: 'hos-observability-sso-gateway',
    configureServer(server) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware)
    },
  }
}

function buildApiProxy(target: string, clientApiKey: string): Record<string, ProxyOptions> {
  return {
    '/api/v1': {
      target,
      changeOrigin: true,
      configure(proxy) {
        proxy.on('proxyReq', (proxyReq, req) => {
          applySsoProxyHeaders(proxyReq, req, clientApiKey)
        })
      },
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const target = env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:8300'
  // 仅由 Node 代理读取，禁止使用 VITE_ 前缀避免泄露到浏览器包体。
  const clientApiKey = env.SSO_CLIENT_API_KEY || ''
  const proxy = buildApiProxy(target, clientApiKey)

  return {
    plugins: [react(), tailwindcss(), ssoGatewayPlugin(target, clientApiKey)],
    resolve: {
      alias: {
        '@': resolve(__dirname, 'src'),
      },
    },
    server: {
      port: 5178,
      proxy,
    },
    preview: {
      port: 5178,
      proxy,
    },
  }
})
