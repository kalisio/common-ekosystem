import { defineConfig, mergeConfig } from 'vitest/config'
import { baseConfig } from '../../vitest.base-config.js'

export default mergeConfig(baseConfig, defineConfig({
  root: import.meta.dirname,
  test: {
    name: 'common-graphics',
    environment: 'node',
    environmentMatchGlobs: [
      ['**/*.browser.test.js', 'happy-dom']
    ]
  }
}))
