import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1500,
    license: { fileName: 'third-party-licenses.txt' },
    rollupOptions: { input: ['index.html', 'lab.html', 'rose.html'] },
  },
})
