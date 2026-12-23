import { defineConfig } from 'vite'
import { buildInfo, stamp } from './scripts/build-info.mjs'
import { musePlugin } from './scripts/muse.mjs'

export default defineConfig(({ command }) => {
  const info = command === 'build' && buildInfo()
  const time = new Date().toISOString()
  return {
    plugins: [{
      name: 'game-build',
      transformIndexHtml: (html) => info ? stamp(html, info, time) : html,
    }, musePlugin()],
    build: {
      chunkSizeWarningLimit: 1500,
      license: { fileName: 'third-party-licenses.txt' },
      rollupOptions: { input: ['index.html', 'lab.html', 'rose.html'] },
    },
  }
})
