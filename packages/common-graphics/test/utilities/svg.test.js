import { svg } from '@kalisio/common-graphics'
import { svg as utilitiesSvg } from '@kalisio/common-graphics/utilities'
import { svg as browserSvg } from '../../src/utilities/index.browser.js'

describe('svg exports', () => {
  it('exports the utility through the root and utility entry points', () => {
    expect(utilitiesSvg).toBe(svg)
    expect(browserSvg).toBe(svg)
  })
})

describe('svg.escape', () => {
  it('escapes all five XML entities', () => {
    expect(svg.escape('&<>"\'')).toBe('&amp;&lt;&gt;&quot;&apos;')
  })
  it('escapes every occurrence without escaping its own replacements', () => {
    expect(svg.escape('<<a&&b>>')).toBe('&lt;&lt;a&amp;&amp;b&gt;&gt;')
  })
  it.each(['', 'plain text', 'Été 東京 🌡️'])('preserves %s', value => {
    expect(svg.escape(value)).toBe(value)
  })
  it.each([[42, '42'], [false, 'false'], [null, 'null'], [undefined, 'undefined']])('converts %s to a string', (value, expected) => {
    expect(svg.escape(value)).toBe(expected)
  })
})

describe('svg.attributes', () => {
  it('returns an empty string for empty attributes', () => {
    expect(svg.attributes()).toBe('')
    expect(svg.attributes({})).toBe('')
  })
  it('serializes values and preserves zero, false and empty strings', () => {
    expect(svg.attributes({ fill: 'blue', width: 10, x: 0, hidden: false, focusable: true, id: '' }))
      .toBe('fill="blue" width="10" x="0" hidden="false" focusable="true" id=""')
  })
  it('omits null and undefined values', () => {
    expect(svg.attributes({ x: null, y: undefined, width: 0 })).toBe('width="0"')
  })
  it('escapes XML in attribute values', () => {
    expect(svg.attributes({ title: 'Été & <hi> "\'' })).toBe('title="Été &amp; &lt;hi&gt; &quot;&apos;"')
  })
  it('accepts hyphenated and namespace-qualified names', () => {
    expect(svg.attributes({ 'stroke-width': 2, 'xml:lang': 'en', 'xlink:href': '#id' }))
      .toBe('stroke-width="2" xml:lang="en" xlink:href="#id"')
  })
  it.each(['', 'has space', '1width', 'x"onclick', 'prefix:', 'a:b:c'])('rejects invalid attribute name %s', name => {
    expect(() => svg.attributes({ [name]: 'value' })).toThrow(/invalid attribute name/)
  })
  it.each([null, [], 42, 'x=0', new Map()])('rejects invalid input %s', attributes => {
    expect(() => svg.attributes(attributes)).toThrow('attributes must be a plain object')
  })
})

describe('svg.element', () => {
  it('creates self-closing elements with or without attributes', () => {
    expect(svg.element('path')).toBe('<path/>')
    expect(svg.element('circle', { r: 5 })).toBe('<circle r="5"/>')
    expect(svg.element('g', {}, null)).toBe('<g/>')
  })
  it('uses opening and closing tags for explicit empty content', () => {
    expect(svg.element('g', {}, '')).toBe('<g></g>')
    expect(svg.element('g', {}, [])).toBe('<g></g>')
  })
  it('inserts raw SVG markup inside the element', () => {
    expect(svg.element('g', { id: 'group' }, '<path d="M0 0"/>')).toBe('<g id="group"><path d="M0 0"/></g>')
  })
  it('composes nested elements and arrays of elements', () => {
    const text = svg.element('text', { x: 0 }, 'Label')
    const inner = svg.element('g', { id: 'inner' }, text)
    expect(svg.element('g', {}, [svg.element('title', {}, 'Map'), inner]))
      .toBe('<g><title>Map</title><g id="inner"><text x="0">Label</text></g></g>')
  })
  it('accepts explicitly escaped text content', () => {
    expect(svg.element('text', {}, svg.escape('A & B < C'))).toBe('<text>A &amp; B &lt; C</text>')
  })
  it.each(['', '2g', 'g onclick', 'g>', null, 2])('rejects invalid element name %s', name => {
    expect(() => svg.element(name)).toThrow('invalid element name')
  })
  it('rejects invalid attribute objects and content', () => {
    expect(() => svg.element('g', [])).toThrow('attributes must be a plain object')
    expect(() => svg.element('g', {}, { text: 'label' })).toThrow('content must be a string or an array of strings')
    expect(() => svg.element('g', {}, [1])).toThrow('content must be a string or an array of strings')
  })
  it('rejects names that would inject markup with a TypeError', () => {
    const attribute = 'x="0" onload="alert(1)" y'
    const element = 'g><script>alert(1)</script><g'
    expect(() => svg.element('rect', { [attribute]: 1 })).toThrow(new TypeError(`invalid attribute name '${attribute}'`))
    expect(() => svg.element(element)).toThrow(new TypeError(`invalid element name '${element}'`))
  })
})

describe('svg.create', () => {
  it('creates an empty SVG document with a namespace', () => {
    expect(svg.create()).toBe('<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  })
  it('sets dimensions and composes multiple elements', () => {
    const elements = [svg.element('title', {}, 'Map'), svg.element('circle', { r: 5 })]
    const markup = svg.create({ width: 100, height: 50, viewBox: '0 0 100 50' }, elements)
    expect(markup).toBe('<svg width="100" height="50" viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg"><title>Map</title><circle r="5"/></svg>')
  })
  it.each(['urn:other', null, undefined])('enforces the SVG namespace when supplied %s', xmlns => {
    expect(svg.create({ xmlns })).toBe('<svg xmlns="http://www.w3.org/2000/svg"></svg>')
  })
  it.each([null, []])('rejects invalid attribute objects (%s)', attributes => {
    expect(() => svg.create(attributes)).toThrow('attributes must be a plain object')
  })
})

describe('svg.transform', () => {
  it.each([
    ['translate', -3.5, 'translate(-3.5)'],
    ['translate', [10, -5], 'translate(10 -5)'],
    ['rotate', 45, 'rotate(45)'],
    ['rotate', [-90, 2.5, 0], 'rotate(-90 2.5 0)'],
    ['scale', 2, 'scale(2)'],
    ['scale', [1.5, 0.5], 'scale(1.5 0.5)'],
    ['skewX', [0], 'skewX(0)'],
    ['skewY', -10, 'skewY(-10)'],
    ['matrix', [1, 0, 0, 1, -3, 5], 'matrix(1 0 0 1 -3 5)']
  ])('serializes %s arguments %s', (name, value, expected) => {
    expect(svg.transform({ [name]: value })).toBe(expected)
  })
  it('preserves insertion order and omits null or undefined transformations', () => {
    expect(svg.transform({ scale: 2, skewX: null, rotate: 45, skewY: undefined, translate: [10, 5] }))
      .toBe('scale(2) rotate(45) translate(10 5)')
  })
  it('omits the transform attribute when there are no transformations', () => {
    expect(svg.transform()).toBeUndefined()
    expect(svg.transform({})).toBeUndefined()
    expect(svg.transform({ scale: null, translate: undefined })).toBeUndefined()
    expect(svg.element('g', { transform: svg.transform({}) })).toBe('<g/>')
  })
  it.each(['perspective', 'toString', 'constructor'])('rejects unsupported transformation %s', name => {
    expect(() => svg.transform({ [name]: 1 })).toThrow(/unsupported transformation/)
  })
  it.each([
    ['translate', []],
    ['translate', [1, 2, 3]],
    ['rotate', [1, 2]],
    ['scale', [1, 2, 3]],
    ['skewX', [1, 2]],
    ['skewY', [1, 2]],
    ['matrix', [1, 0, 0, 1, 0]]
  ])('rejects invalid argument counts for %s', (name, args) => {
    expect(() => svg.transform({ [name]: args })).toThrow(/invalid argument count/)
  })
  it.each(['2', false, {}, NaN, Infinity, -Infinity, [1, '2'], Array(1)])('rejects invalid arguments (%s)', value => {
    expect(() => svg.transform({ translate: value })).toThrow(/must be finite numbers/)
  })
  it.each([null, [], 'scale(2)', 1])('rejects invalid input (%s)', transforms => {
    expect(() => svg.transform(transforms)).toThrow('transforms must be a plain object')
  })
})

describe('svg.toDataURL', () => {
  it('uses the SVG MIME type and URI-encodes special characters', () => {
    expect(svg.toDataURL('<svg fill="#fff">&amp;</svg>'))
      .toBe('data:image/svg+xml,%3Csvg%20fill%3D%22%23fff%22%3E%26amp%3B%3C%2Fsvg%3E')
  })
  it('round-trips markup with Unicode and URI-sensitive characters', () => {
    const markup = svg.create({}, svg.element('text', {}, svg.escape('Été 東京 🌡️ 100% & #?')))
    const dataURL = svg.toDataURL(markup)
    expect(dataURL).toContain('%E6%9D%B1%E4%BA%AC')
    expect(decodeURIComponent(dataURL.slice(dataURL.indexOf(',') + 1))).toBe(markup)
  })
  it.each([undefined, null, [], {}, 42])('rejects non-string markup (%s)', markup => {
    expect(() => svg.toDataURL(markup)).toThrow('markup must be a string')
  })
})

describe('svg in production', () => {
  it('rejects invalid names and omits empty transforms with assertions disabled', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.resetModules()
    try {
      const { assert } = await import('@kalisio/common-core/predicates')
      const { svg } = await import('@kalisio/common-graphics/utilities')
      expect(() => assert.that(false, () => false, 'assertions are disabled')).not.toThrow()
      const attribute = 'x="0" onload="alert(1)" y'
      const element = 'g><script>alert(1)</script><g'
      expect(() => svg.element('rect', { [attribute]: 1 })).toThrow(new TypeError(`invalid attribute name '${attribute}'`))
      expect(() => svg.element(element)).toThrow(new TypeError(`invalid element name '${element}'`))
      expect(() => svg.element(Symbol('g'))).toThrow(new TypeError("invalid element name 'Symbol(g)'"))
      expect(svg.element('g', { transform: svg.transform({}) })).toBe('<g/>')
    } finally {
      vi.unstubAllEnvs()
      vi.resetModules()
    }
  })
})
