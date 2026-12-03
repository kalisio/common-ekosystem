import { COLOR_BREWER, ColorScale, color } from '@kalisio/common-graphics'

describe('ColorScale', () => {
  it('defaults to Spectral without options or with an empty options object', () => {
    const explicit = new ColorScale({ colors: 'Spectral' })
    expect(explicit.getColors()).toEqual(COLOR_BREWER.Spectral)
    for (const scale of [new ColorScale(), new ColorScale({})]) {
      expect(scale.getColors()).toEqual(explicit.getColors())
      expect(scale.sample(3)).toEqual(explicit.sample(3))
    }
  })

  it('uses the default colors with a custom domain, classes and mode', () => {
    expect(new ColorScale({ domain: [0, 100] }).get(100)).toBe(COLOR_BREWER.Spectral.at(-1))
    const options = { domain: [0, 100], classes: 4, mode: 'lab' }
    const scale = new ColorScale(options)
    const explicit = new ColorScale({ ...options, colors: 'Spectral' })
    expect(scale.getDomain()).toEqual(options.domain)
    expect(scale.getClasses()).toEqual([0, 25, 50, 75, 100])
    expect(scale.getIntervals()).toEqual(explicit.getIntervals())
  })

  it('uses the unit domain and RGB interpolation by default', () => {
    const scale = new ColorScale({ colors: ['black', 'white'] })
    expect(scale.getDomain()).toEqual([0, 1])
    expect(scale.getColors()).toEqual(['#000000', '#ffffff'])
    expect(scale.sample(3)).toEqual(['#000000', '#808080', '#ffffff'])
    expect(scale.getClasses()).toBeUndefined()
    expect(scale.getIntervals()).toBeUndefined()
  })

  it('distributes reference colors uniformly across two bounds', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 20] })
    expect(scale.getStops()).toEqual([
      { value: -20, color: '#0000ff' },
      { value: 0, color: '#ffffff' },
      { value: 20, color: '#ff0000' }
    ])
    expect(scale.sample(5)).toEqual(['#0000ff', '#8080ff', '#ffffff', '#ff8080', '#ff0000'])
  })

  it('matches explicit non-uniform stops exactly and interpolates each segment', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40] })
    expect(scale.getDomain()).toEqual([-20, 0, 40])
    expect(scale.getStops()).toEqual([
      { value: -20, color: '#0000ff' },
      { value: 0, color: '#ffffff' },
      { value: 40, color: '#ff0000' }
    ])
    expect([-20, -10, 0, 20, 40].map(value => scale.get(value))).toEqual([
      '#0000ff', '#8080ff', '#ffffff', '#ff8080', '#ff0000'
    ])
    expect(scale.sample(1)).toEqual([scale.get(10)])
  })

  it.each(['rgb', 'lrgb', 'lab', 'lch', 'hcl', 'num', 'hcg', 'hsi', 'hsl', 'hsv', 'oklab', 'oklch'])('uses Chroma interpolation in %s mode', mode => {
    const colors = ['#0082ff', '#ff8800']
    const scale = new ColorScale({ colors, mode })
    expect(scale.get(0.5)).toBe(color.hex(color.scale({ colors, mode })(0.5)))
  })

  it('does not reuse cached colors for nearby values', () => {
    const scale = new ColorScale({ colors: ['black', 'white'] })
    expect(scale.get(0.00195)).toBe('#000000')
    expect(scale.get(0.00197)).toBe('#010101')
  })

  it('supports a constant scale with one reference color', () => {
    const scale = new ColorScale({ colors: ['#ABC8'], domain: [0, 10] })
    expect(scale.sample(3)).toEqual(['#aabbcc88', '#aabbcc88', '#aabbcc88'])
    expect(scale.getStops()).toEqual([{ value: 5, color: '#aabbcc88' }])
    expect(new ColorScale({ colors: ['red'], classes: 3 }).sample(3)).toEqual(['#ff0000', '#ff0000', '#ff0000'])
  })

  it('resolves ColorBrewer collections case-insensitively', () => {
    const scale = new ColorScale({ colors: 'sPeCtRaL', domain: [0, 100], mode: 'lab' })
    expect(scale.getColors()).toEqual(COLOR_BREWER.Spectral)
    expect(scale.get(0)).toBe(COLOR_BREWER.Spectral[0])
    expect(scale.get(100)).toBe(COLOR_BREWER.Spectral.at(-1))
  })

  it('generates regular class boundaries and uses exact reference colors when counts match', () => {
    const scale = new ColorScale({ colors: ['green', 'yellow', 'orange', 'red'], domain: [0, 100], classes: 4, mode: 'lab' })
    expect(scale.getClasses()).toEqual([0, 25, 50, 75, 100])
    expect(scale.getStops()).toBeUndefined()
    expect(scale.sample(5)).toEqual(['#008000', '#ffff00', '#ffa500', '#ff0000', '#ff0000'])
    expect(scale.sample(1)).toEqual(['#ffa500'])
  })

  it('derives the domain and exact interval colors from custom class boundaries', () => {
    const scale = new ColorScale({ colors: ['green', 'yellow', 'red'], classes: [0, 20, 50, 100] })
    expect(scale.getDomain()).toEqual([0, 100])
    expect(scale.getClasses()).toEqual([0, 20, 50, 100])
    expect(scale.getIntervals()).toEqual([
      { min: 0, max: 20, color: '#008000' },
      { min: 20, max: 50, color: '#ffff00' },
      { min: 50, max: 100, color: '#ff0000' }
    ])
    for (const { min, max, color } of scale.getIntervals()) {
      expect(scale.get(min)).toBe(color)
      expect(scale.get(min + (max - min) / 2)).toBe(color)
      expect(scale.get(max - 1e-8)).toBe(color)
      expect(scale.get(min + 1e-8)).toBe(color)
    }
    expect(scale.get(100)).toBe('#ff0000')
    expect(scale.get(-1)).toBe('#008000')
    expect(scale.get(101)).toBe('#ff0000')
  })

  it('samples class colors independently of class widths', () => {
    const colors = ['black', 'white']
    const regular = new ColorScale({ colors, domain: [0, 100], classes: 3 })
    const custom = new ColorScale({ colors, domain: [0, 100], classes: [0, 10, 90, 100] })
    const expected = ['#000000', '#808080', '#ffffff']
    expect(regular.getIntervals().map(({ color }) => color)).toEqual(expected)
    expect(custom.getIntervals().map(({ color }) => color)).toEqual(expected)
    expect(custom.getColors()).toEqual(colors.map(value => color.hex(value)))
    expect(custom.sample(3)).toEqual(expected)
  })

  it('samples the underlying continuous scale with explicit stops for class colors', () => {
    const options = { colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], mode: 'lab' }
    const discrete = new ColorScale({ ...options, classes: [-20, -10, 0, 30, 40] })
    expect(discrete.getDomain()).toEqual(options.domain)
    expect(discrete.getIntervals().map(({ color }) => color)).toEqual(new ColorScale(options).sample(4))
  })

  it('uses the domain midpoint color for a single class', () => {
    const scale = new ColorScale({ colors: ['black', 'white'], domain: [10, 20], classes: 1 })
    expect(scale.getClasses()).toEqual([10, 20])
    expect(scale.getIntervals()).toEqual([{ min: 10, max: 20, color: '#808080' }])
    expect(scale.sample(3)).toEqual(['#808080', '#808080', '#808080'])
  })

  it('uses no-data for missing and non-finite values without coercion', () => {
    const scale = new ColorScale({ colors: ['black', 'white'], noDataColor: '#ABC0' })
    for (const value of [undefined, null, NaN, Infinity, -Infinity, '0', false, {}, [], 0n]) {
      expect(scale.get(value)).toBe('#aabbcc00')
    }
    expect(scale.get(0)).toBe('#000000')
    expect(new ColorScale({ colors: ['red'] }).get()).toBeUndefined()
  })

  it('clamps finite values by default and supports no-data outside the domain', () => {
    const colors = ['black', 'white']
    const clamped = new ColorScale({ colors })
    expect(clamped.get(-1)).toBe('#000000')
    expect(clamped.get(2)).toBe('#ffffff')
    const unclamped = new ColorScale({ colors, clamp: false })
    expect(unclamped.get(-1)).toBeUndefined()
    const discrete = new ColorScale({ colors, classes: [0, 1, 2], clamp: false, noDataColor: 'transparent' })
    expect(discrete.get(-1)).toBe('#00000000')
    expect(discrete.get(3)).toBe('#00000000')
    expect(discrete.get(2)).toBe('#ffffff')
  })

  it('packs samples in RGBA order and returns a fresh buffer each time', () => {
    const scale = new ColorScale({ colors: ['#ff000000', '#0000ff'] })
    expect(scale.sample(3)).toEqual(['#ff000000', '#80008080', '#0000ff'])
    const bytes = scale.toRGBA(3)
    expect(bytes).toBeInstanceOf(Uint8Array)
    expect([...bytes]).toEqual([255, 0, 0, 0, 128, 0, 128, 128, 0, 0, 255, 255])
    bytes.fill(0)
    expect([...scale.toRGBA(1)]).toEqual([128, 0, 128, 128])
    expect(scale.toRGBA(256)).toHaveLength(1024)
  })

  it('preserves hexadecimal alpha bytes through interpolation and packing', () => {
    const scale = new ColorScale({ colors: ['#ff000001', '#ff000003'] })
    expect(scale.sample(3)).toEqual(['#ff000001', '#ff000002', '#ff000003'])
    expect([...scale.toRGBA(3)]).toEqual([255, 0, 0, 1, 255, 0, 0, 2, 255, 0, 0, 3])
  })

  it('reverses reference colors while retaining stops and configuration', () => {
    const scale = new ColorScale({ colors: ['blue', 'white', 'red'], domain: [-20, 0, 40], mode: 'lab', clamp: false, noDataColor: 'transparent' })
    const reversed = scale.reverse()
    expect(reversed).not.toBe(scale)
    expect(reversed.getDomain()).toEqual([-20, 0, 40])
    expect(reversed.getColors()).toEqual(['#ff0000', '#ffffff', '#0000ff'])
    expect(reversed.get(-10)).toBe(color.hex(color.scale({ colors: ['red', 'white'], mode: 'lab' })(0.5)))
    expect(reversed.get(50)).toBe('#00000000')
    expect(scale.get(-20)).toBe('#0000ff')
  })

  it('reverses exact discrete colors and keeps interval boundaries', () => {
    const scale = new ColorScale({ colors: ['blue', 'red'], classes: [0, 20, 100] })
    const reversed = scale.reverse()
    expect(reversed.getClasses()).toEqual([0, 20, 100])
    expect(reversed.sample(3)).toEqual(['#ff0000', '#0000ff', '#0000ff'])
    expect(scale.sample(3)).toEqual(['#0000ff', '#ff0000', '#ff0000'])
  })

  it('keeps instances independent of supplied and returned collections', () => {
    const colors = [[0, 0, 0], 'white']
    const domain = [0, 100]
    const classes = [0, 20, 100]
    const scale = new ColorScale({ colors, domain, classes })
    const continuous = new ColorScale({ colors, domain })
    expect(Reflect.ownKeys(colors[0])).toEqual(['0', '1', '2', 'length'])
    colors[0][0] = 255
    domain[0] = -1
    classes[1] = 80
    scale.getColors().reverse()
    scale.getDomain().reverse()
    scale.getClasses().reverse()
    scale.getIntervals()[0].color = '#ff0000'
    continuous.getStops()[0].value = -1
    expect(Object.isFrozen(scale)).toBe(true)
    expect(scale.getIntervals()[0]).toEqual({ min: 0, max: 20, color: '#000000' })
    expect(continuous.getStops()[0]).toEqual({ value: 0, color: '#000000' })
  })

  it('handles finite domains with spans beyond the maximum finite number', () => {
    const limit = Number.MAX_VALUE
    const scale = new ColorScale({ colors: ['black', 'white'], domain: [-limit, limit] })
    expect(scale.sample(3)).toEqual(['#000000', '#808080', '#ffffff'])
    expect(scale.get(0)).toBe('#808080')
  })

  it.each([
    [null, 'options must be a plain object'],
    [{ colors: null }, 'colors must be a non-empty array or a ColorBrewer name'],
    [{ colors: [] }, 'colors must be a non-empty array'],
    [{ colors: ['unknown'] }, 'value must be a color'],
    [{ colors: Array(1) }, 'value must be a color'],
    [{ colors: 'toString' }, 'unknown ColorBrewer collection'],
    [{ colors: 'Spectral', mode: 'unknown' }, 'unsupported interpolation mode'],
    [{ colors: ['red'], domain: null }, 'domain must be an array'],
    [{ colors: ['red'], domain: [0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, Infinity] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, 0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [1, 0] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], domain: [0, 1, 2] }, 'one stop per color'],
    [{ colors: ['red'], classes: [0, '1'] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: [0, 2, 1] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: [0, NaN] }, 'finite, strictly increasing values'],
    [{ colors: ['red'], classes: 0 }, 'classes must be a positive integer'],
    [{ colors: ['red'], classes: 1.5 }, 'classes must be a positive integer'],
    [{ colors: ['red'], classes: null }, 'classes must be a positive integer'],
    [{ colors: ['red'], domain: [0, Number.MIN_VALUE], classes: 2 }, 'domain is too narrow'],
    [{ colors: ['red'], domain: [0, 100], classes: [1, 50, 100] }, 'domain bounds must match'],
    [{ colors: ['red'], domain: [0, 100], classes: [0, 50, 101] }, 'domain bounds must match'],
    [{ colors: ['red'], clamp: 'true' }, 'clamp must be a boolean'],
    [{ colors: ['red'], noDataColor: 'unknown' }, 'value must be a color']
  ])('rejects invalid options %#', (options, message) => {
    expect(() => new ColorScale(options)).toThrow(message)
  })

  it.each([undefined, 0, -1, 0.5, '2', NaN, Infinity])('rejects invalid sample counts (%s)', count => {
    const scale = new ColorScale({ colors: ['red'] })
    expect(() => scale.sample(count)).toThrow('count must be a positive integer')
    expect(() => scale.toRGBA(count)).toThrow('count must be a positive integer')
  })
})
