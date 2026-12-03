import { defineConfig } from 'vite'

export default defineConfig({
  root: import.meta.dirname,
  server: {
    port: 8080
  },
  resolve: {
    conditions: ['development', 'module', 'browser', 'import']
  }
})
