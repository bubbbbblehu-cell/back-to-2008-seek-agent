import { defineConfig } from 'vite'
import type { Connect, Plugin } from 'vite'
import react from '@vitejs/plugin-react'
// The Agent uses native Node.js modules.
// @ts-expect-error The Agent server is kept as untyped JavaScript.
import { createServer } from '../agent-demo/server.mjs'

function agentApi(): Plugin {
  const mount = (server: { middlewares: Connect.Server }) => {
    const router = createServer()
    const handle = router.listeners('request')[0]
    server.middlewares.use((req, res, next) => {
      if (!req.url?.startsWith('/api/')) return next()
      handle(req, res)
    })
  }
  return {
    name: 'agent-api',
    configureServer: mount,
    configurePreviewServer: mount,
  }
}

export default defineConfig({
  plugins: [react(), agentApi()],
})
