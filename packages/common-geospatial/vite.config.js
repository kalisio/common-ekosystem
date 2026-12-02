import { fileURLToPath } from 'node:url'
import { dirname } from 'node:path'
import { defineConfig, mergeConfig } from 'vite'
import { baseConfig } from '../../vite.base-config.js'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default mergeConfig(baseConfig, defineConfig({
  root: __dirname,
  build: {
    lib: {
      entry: {
        index: 'src/index.js',
        'foundation/index': 'src/foundation/index.js',
        'operators/index': 'src/operators/index.js',
        'io/geojson': 'src/io/geojson.js',
        'io/gpx': 'src/io/gpx.js',
        'io/kml': 'src/io/kml.js',
        setup: 'src/setup.js'
      }
    }
  }
}))
