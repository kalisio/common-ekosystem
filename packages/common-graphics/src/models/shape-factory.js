import { assert, is, has } from '@kalisio/common-core/predicates'
import { string } from '@kalisio/common-core/utilities'
import { Factory, Cache } from '@kalisio/common-core/structures'
import * as BUILTIN_SHAPES from '../renderers/shapes/builtin-shapes/index.js'
import { renderCacheKey } from '../renderers/shapes/helpers.js'
import { toPNG } from '../renderers/shapes/to-png.js'
import { toSVG } from '../renderers/shapes/to-svg.js'

export class ShapeFactory {
  constructor (options) {
    this.registry = new Factory('shapes')
    this.svgCache = new Cache('svg', { max: options?.svgCacheSize || 100 })
    this.pngCache = new Cache('png', { max: options?.pngCacheSize || 100 })
    for (const [name, shape] of Object.entries(BUILTIN_SHAPES)) {
      this.registry.register(string.kebabCase(name), shape)
    }
    for (const name of ['star3', 'star4', 'star5', 'star6', 'star8']) {
      this.registry.register(name, BUILTIN_SHAPES[name])
    }
  }

  list () {
    return [...this.registry.keys()]
  }

  has (type) {
    assert.that(type, is.string, 'type must be a string')
    return this.registry.has(type)
  }

  register (type, buildFn) {
    assert.all([
      { value: type, validator: is.string, message: 'type must be a string' },
      { value: buildFn, validator: is.function, message: 'buildFn must be a function' }
    ])
    if (this.registry.has(type)) {
      this.registry.replace(type, buildFn)
    } else {
      this.registry.register(type, buildFn)
    }
  }

  build (params) {
    assert.that(params, (v) => is.object(v) && has.key(v, 'shape'), 'params must be an object with the property shape')
    const { [renderCacheKey]: cacheKey, ...built } = this.registry.create(params.shape, params) ?? {}
    const shape = { ...params, ...built }
    assert.all([
      { value: shape.width, validator: is.positive, message: 'shape.width must be a positive number' },
      { value: shape.height, validator: is.positive, message: 'shape.height must be a positive number' },
      { value: shape.margin, validator: is.nonNegative, message: 'shape.margin must be a non negative number' },
      { value: shape.margin, validator: (v) => v < Math.min(shape.width, shape.height), message: 'shape.margin must be lower than shape.width and shape.height' }
    ])
    const renderParams = cacheKey ? { ...shape, key: cacheKey } : shape
    return {
      ...shape,
      toSVG: () => toSVG(renderParams, { pngCache: this.pngCache, svgCache: this.svgCache }),
      toPNG: () => toPNG(renderParams, { pngCache: this.pngCache, svgCache: this.svgCache })
    }
  }
}
