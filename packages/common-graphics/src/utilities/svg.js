import { assert, ensure, is } from '@kalisio/common-core/predicates'

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg'
const XML_NAME = /^[a-z_][a-z0-9_.-]*(?::[a-z_][a-z0-9_.-]*)?$/i
const XML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;'
}
const TRANSFORM_COUNTS = {
  translate: [1, 2],
  rotate: [1, 3],
  scale: [1, 2],
  skewX: [1],
  skewY: [1],
  matrix: [6]
}

function isName (value) {
  return is.string(value) && XML_NAME.test(value)
}

export const svg = {

  create (attributes = {}, content = '') {
    assert.that(attributes, is.plainObject, 'attributes must be a plain object')
    return svg.element('svg', { ...attributes, xmlns: SVG_NAMESPACE }, content)
  },

  escape (value) {
    return String(value).replace(/[&<>"']/g, character => XML_ENTITIES[character])
  },

  attributes (attributes = {}) {
    assert.that(attributes, is.plainObject, 'attributes must be a plain object')
    return Object.entries(attributes)
      .filter(([, value]) => is.defined(value))
      .map(([name, value]) => {
        ensure.that(name, isName, `invalid attribute name '${name}'`)
        return `${name}="${svg.escape(value)}"`
      })
      .join(' ')
  },

  // Inserts content as raw markup. Use svg.escape() to insert text
  element (name, attributes, content) {
    ensure.that(name, isName, `invalid element name '${String(name)}'`)
    const serialized = svg.attributes(attributes)
    const opening = serialized ? `<${name} ${serialized}` : `<${name}`
    if (is.nil(content)) return `${opening}/>`
    assert.that(content, value => is.string(value) || is.arrayOf(value, is.string), 'content must be a string or an array of strings')
    const markup = is.array(content) ? content.join('') : content
    return `${opening}>${markup}</${name}>`
  },

  // Note - Returns undefined when there is no transformation, so attributes() drops it.
  transform (transforms = {}) {
    assert.that(transforms, is.plainObject, 'transforms must be a plain object')
    const serialized = Object.entries(transforms)
      .filter(([, value]) => is.defined(value))
      .map(([name, value]) => {
        assert.that(name, key => Object.hasOwn(TRANSFORM_COUNTS, key), `unsupported transformation '${name}'`)
        const args = is.array(value) ? value : [value]
        assert.that(args.length, count => TRANSFORM_COUNTS[name].includes(count), `invalid argument count for '${name}'`)
        assert.that(args, values => Array.from(values).every(is.number), `arguments for '${name}' must be finite numbers`)
        return `${name}(${args.join(' ')})`
      })
      .join(' ')
    return serialized || undefined
  },

  toDataURL (markup) {
    assert.that(markup, is.string, 'markup must be a string')
    return `data:image/svg+xml,${encodeURIComponent(markup)}`
  }

}
