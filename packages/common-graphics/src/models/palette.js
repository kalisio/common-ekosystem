import { assert, ensure, is } from '@kalisio/common-core/predicates'
import { color } from '../utilities/colors.js'

export class Palette {
  #colors = new Map()

  constructor (colors = {}) {
    this.add(colors)
  }

  add (colors) {
    assert.that(colors, is.plainObject, 'colors must be a plain object')
    const entries = Object.entries(colors).map(([name, value]) => {
      assert.that(name, is.nonEmptyString, 'name must be a non-empty string')
      ensure.that(value, color.is, `invalid color for palette entry '${name}'`)
      return [name, color.hex(value)]
    })
    for (const [name, value] of entries) this.#colors.set(name, value)
    return this
  }

  remove (name) {
    assert.that(name, is.nonEmptyString, 'name must be a non-empty string')
    this.#colors.delete(name)
    return this
  }

  clear () {
    this.#colors.clear()
    return this
  }

  has (name) {
    assert.that(name, is.nonEmptyString, 'name must be a non-empty string')
    return this.#colors.has(name)
  }

  get (name) {
    assert.that(name, is.nonEmptyString, 'name must be a non-empty string')
    return this.#colors.get(name)
  }

  resolve (value) {
    if (this.#colors.has(value)) return this.#colors.get(value)
    if (color.is(value)) return color.hex(value)
  }

  find (value) {
    return this.#nameOf(this.resolve(value))
  }

  nearest (value, options) {
    return this.#compare(value, options, color.nearest)
  }

  farthest (value, options) {
    return this.#compare(value, options, color.farthest)
  }

  names () {
    return [...this.#colors.keys()]
  }

  values () {
    return [...this.#colors.values()]
  }

  entries () {
    return [...this.#colors.entries()]
  }

  #nameOf (value) {
    for (const [name, candidate] of this.#colors) {
      if (value === candidate) return name
    }
  }

  #compare (value, options, compare) {
    if (this.#colors.size === 0) return undefined
    const resolved = this.resolve(value)
    if (resolved === undefined) return undefined
    return this.#nameOf(compare(resolved, this.values(), options))
  }
}
